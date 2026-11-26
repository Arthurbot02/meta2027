'use strict';

const icons = {
  heart: '<path d="M20.8 4.6a5.4 5.4 0 0 0-7.6 0L12 5.8l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.8a5.4 5.4 0 0 0 0-7.6Z"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5h.01m3 0h.01m3 0h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  wallet: '<path d="M20 8V6a2 2 0 0 0-2-2H6a3 3 0 0 0 0 6h13a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V7m18 6h-5a1 1 0 0 0 0 2h5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  trend: '<path d="m3 16 6-6 4 4 8-8m-5 0h5v5"/>',
  edit: '<path d="m14 6 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  trash: '<path d="M3 6h18m-2 0-1 14H6L5 6m4 0V3h6v3m-5 4v6m4-6v6"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12m3-9h-4.5a1.5 1.5 0 0 0 0 3h3a1.5 1.5 0 0 1 0 3H9"/>'
};

const $ = (selector, parent = document) => parent.querySelector(selector);
const months = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const percentNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const dateFormat = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const todayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' });
const goal = 600_000;
const monthlyGoal = 50_000;
let state = null;
let selectedMonth = null;
let deleteEntry = null;
let toastTimer;
let entryId;
let dataStore;
let changeVersion = 0;
let pendingWrite = false;
let refreshing = false;

function icon(element, name) {
  element.dataset.icon = name;
  element.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  return element;
}

function create(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

const currency = (cents) => money.format(cents / 100);
const monthIndex = (date) => Number(date.slice(5, 7)) - 1;

function avatar(name, person) {
  return create('span', person === 2 ? 'avatar second' : 'avatar', Array.from(name)[0].toLocaleUpperCase('pt-BR'));
}

function render() {
  const byMonth = Array(12).fill(0);
  const byPerson = [0, 0];
  for (const entry of state.entries) {
    byMonth[monthIndex(entry.date)] += entry.cents;
    byPerson[entry.person - 1] += entry.cents;
  }
  const total = byPerson[0] + byPerson[1];
  const ratio = 100 * total / goal;
  $('#total').textContent = currency(total);
  $('#remaining').textContent = currency(Math.max(0, goal - total));
  $('#percent').textContent = `${percentNumber.format(ratio)}%`;
  $('#progress').setAttribute('aria-valuenow', Math.min(100, ratio));
  $('#progress > span').style.width = `${Math.min(100, ratio)}%`;
  $('#add').disabled = false;
  $('#edit-names').disabled = false;
  renderChart(byMonth);
  $('#people-list').replaceChildren(...state.names.map((name, index) => {
    const row = create('div', 'person');
    row.append(avatar(name, index + 1), create('span', 'person-name', name), create('strong', '', currency(byPerson[index])));
    return row;
  }));
  renderHistory();
}

function renderChart(byMonth) {
  const max = Math.max(monthlyGoal, ...byMonth);
  for (const [index, button] of Array.from($('#chart').children).entries()) {
    const value = byMonth[index];
    button.setAttribute('aria-pressed', String(selectedMonth === index));
    button.setAttribute('aria-label', `${months[index]}, ${currency(value)}`);
    button.title = `${months[index]} · ${currency(value)}`;
    button.style.setProperty('--bar', `${value ? Math.max(3, value / max * 100) : 0}%`);
  }
  const detail = $('#month-detail > span:last-child');
  if (selectedMonth === null) {
    detail.textContent = 'Selecione um mês para ver os detalhes.';
    return;
  }
  const value = byMonth[selectedMonth];
  const remaining = Math.max(0, monthlyGoal - value);
  detail.textContent = `${months[selectedMonth]} · ${currency(value)} guardados · ${remaining ? `faltam ${currency(remaining)}` : 'meta do mês atingida!'}`;
}

function renderHistory() {
  if (!state) return;
  const filter = $('#filter').value;
  const entries = filter === '' ? state.entries : state.entries.filter((entry) => monthIndex(entry.date) === Number(filter));
  const list = $('#history-list');
  if (entries.length === 0) {
    const empty = create('p', 'empty');
    empty.append(icon(create('span'), 'coin'), filter ? ' Nenhum aporte neste mês.' : ' Nenhum aporte registrado ainda.');
    list.replaceChildren(empty);
    return;
  }
  list.replaceChildren(...entries.map((entry) => {
    const row = create('article', 'history-row');
    const name = state.names[entry.person - 1];
    const description = create('div');
    const date = dateFormat.format(new Date(`${entry.date}T00:00:00Z`)).replaceAll('.', '');
    description.append(create('strong', '', name), create('small', '', entry.note ? `${date} · ${entry.note}` : date));
    const remove = icon(create('button', 'icon-button'), 'trash');
    remove.type = 'button';
    remove.title = 'Excluir aporte';
    remove.setAttribute('aria-label', `Excluir aporte de ${currency(entry.cents)} de ${name}`);
    remove.addEventListener('click', () => {
      deleteEntry = entry;
      $('#delete-description').textContent = `O aporte de ${currency(entry.cents)} de ${name} será removido do histórico e do total guardado.`;
      openDialog('#delete-dialog');
    });
    row.append(avatar(name, entry.person), description, create('strong', 'history-amount', `+ ${currency(entry.cents)}`), remove);
    return row;
  }));
}

function openDialog(selector) {
  const dialog = $(selector);
  const error = $('.form-error', dialog);
  if (error) error.hidden = true;
  dialog.showModal();
}

function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 3500);
}

function wireForm(selector, submit, message) {
  const form = $(selector);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const dialog = form.closest('dialog');
    const error = $('.form-error', form);
    const button = $('button[type=submit]', form);
    if (button.disabled || pendingWrite) return;
    const data = Object.fromEntries(new FormData(form));
    const version = ++changeVersion;
    pendingWrite = true;
    form.querySelectorAll('input,select,button').forEach((element) => { element.disabled = true; });
    error.hidden = true;
    try {
      const update = await submit(data);
      if (version !== changeVersion) return;
      state = update;
      render();
      dialog.close();
      toast(message);
    } catch (failure) {
      if (version === changeVersion) {
        if (failure.cause === 'restricted') showAccess(failure.message);
        else {
          error.textContent = failure.message;
          error.hidden = false;
        }
      }
    } finally {
      pendingWrite = false;
      form.querySelectorAll('input,select,button').forEach((element) => { element.disabled = false; });
    }
  });
}

function parseMoney(input) {
  let value = input.trim();
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(value)) value = value.replaceAll('.', '');
  if (!/^\d+([,.]\d{1,2})?$/.test(value)) return 0;
  const [whole, fraction = ''] = value.split(/[,.]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

async function load() {
  if (!dataStore || pendingWrite || refreshing || $('#site-content').hidden) return;
  refreshing = true;
  const version = changeVersion;
  $('#load-error').hidden = true;
  try {
    const update = await dataStore.read();
    if (version === changeVersion) {
      state = update;
      render();
    }
  } catch (failure) {
    if (version === changeVersion) {
      if (failure.cause === 'restricted') showAccess(failure.message);
      else $('#load-error').hidden = false;
    }
  } finally {
    refreshing = false;
  }
}

function showAccess(message = '') {
  changeVersion++;
  state = null;
  selectedMonth = null;
  deleteEntry = null;
  entryId = null;
  $('#site-content').hidden = true;
  $('#share').hidden = true;
  $('#signout').hidden = true;
  $('#access').hidden = false;
  $('#access-error').textContent = message;
  $('#access-error').hidden = !message;
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  for (const id of ['#entry-form', '#names-form', '#login-form']) $(id).reset();
  $('#delete-description').textContent = '';
  $('#people-list').replaceChildren();
  $('#history-list').replaceChildren();
  $('#filter').value = '';
  $('#add').disabled = true;
  $('#edit-names').disabled = true;
  $('#toast').textContent = '';
  for (const id of ['#total', '#remaining', '#percent']) $(id).textContent = '—';
  $('#progress').removeAttribute('aria-valuenow');
  $('#progress > span').style.width = '0%';
  renderChart(Array(12).fill(0));
}

function showDashboard() {
  $('#access').hidden = true;
  $('#site-content').hidden = false;
  $('#share').hidden = location.protocol === 'file:';
  $('#signout').hidden = !dataStore.shared;
  $('#data-mode').textContent = dataStore.shared ? 'Histórico compartilhado entre vocês' : 'Modo local · aportes salvos neste navegador';
}

async function enterDashboard() {
  const version = changeVersion;
  const data = await dataStore.read();
  if (version !== changeVersion) return;
  state = data;
  showDashboard();
  render();
}

async function initialize() {
  try {
    dataStore = await CofrinhoData.connect();
    if (!dataStore.shared) {
      showDashboard();
      await load();
      return;
    }
    dataStore.onSignOut(showAccess);
    if (await dataStore.session()) await enterDashboard();
    else showAccess();
  } catch (failure) {
    showAccess(failure.message);
    $('#login-form').hidden = !dataStore;
  }
}

for (const element of document.querySelectorAll('[data-icon]')) icon(element, element.dataset.icon);
for (const [index, month] of months.entries()) {
  $('#filter').add(new Option(month, index));
  const button = create('button', 'month');
  button.type = 'button';
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', month);
  const track = create('span', 'bar-track');
  track.append(create('span', 'bar-fill'));
  button.append(track, create('span', '', month.slice(0, 3)));
  button.addEventListener('click', () => {
    if (!state) return;
    selectedMonth = selectedMonth === index ? null : index;
    $('#filter').value = selectedMonth ?? '';
    render();
  });
  $('#chart').append(button);
}

$('#filter').addEventListener('change', () => {
  selectedMonth = $('#filter').value === '' ? null : Number($('#filter').value);
  if (state) render();
});
$('#retry').addEventListener('click', load);
$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = $('button[type=submit]', form);
  const error = $('.form-error', form);
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (!dataStore?.shared || button.disabled) return;
  button.disabled = true;
  error.hidden = true;
  $('#access-error').hidden = true;
  try {
    await dataStore.signIn(email, password);
    form.reset();
    await enterDashboard();
  } catch (failure) {
    error.textContent = failure.message;
    error.hidden = false;
  } finally {
    form.elements.password.value = '';
    button.disabled = false;
  }
});
$('#signout').addEventListener('click', async () => {
  const button = $('#signout');
  button.disabled = true;
  try { await dataStore.signOut(); } catch (failure) { toast(failure.message); }
  finally { button.disabled = false; }
});
for (const button of document.querySelectorAll('.close')) button.addEventListener('click', () => {
  const dialog = button.closest('dialog');
  if (!$('button[type=submit]:disabled', dialog)) dialog.close();
});
for (const dialog of document.querySelectorAll('dialog')) dialog.addEventListener('cancel', (event) => {
  if ($('button[type=submit]:disabled', dialog)) event.preventDefault();
});

$('#add').addEventListener('click', () => {
  const form = $('#entry-form');
  form.reset();
  entryId = crypto.randomUUID();
  const date = todayFormat.format(new Date());
  form.elements.date.value = date.startsWith('2027-') ? date : '';
  $('#person-select').replaceChildren(...state.names.map((name, index) => new Option(name, index + 1)));
  openDialog('#entry-dialog');
});
$('#edit-names').addEventListener('click', () => {
  const form = $('#names-form');
  [form.elements.first.value, form.elements.second.value] = state.names;
  openDialog('#names-dialog');
});
$('#share').addEventListener('click', () => {
  $('#share-url').value = new URL('.', location.href).href;
  $('#share-description').textContent = dataStore.shared ?
    'Envie este link à outra pessoa. Ela pode entrar com a conta autorizada e ver o mesmo histórico.' :
    'Este link abre o painel. Para ver o mesmo histórico em outro aparelho, configure o Supabase conforme o README.';
  openDialog('#share-dialog');
});
$('#copy-link').addEventListener('click', async () => {
  const input = $('#share-url');
  try {
    await navigator.clipboard.writeText(input.value);
    $('#share-dialog').close();
    toast('Link copiado.');
  } catch {
    input.focus();
    input.select();
  }
});

wireForm('#entry-form', (data) => {
  const cents = parseMoney(data.amount);
  if (!cents || cents > 99_999_999) throw new Error('Digite um valor entre R$ 0,01 e R$ 999.999,99.');
  return dataStore.add({ id: entryId, cents, person: Number(data.person), date: data.date, note: data.note.trim() });
}, 'Aporte registrado.');
wireForm('#names-form', (data) => {
  const names = [data.first.trim(), data.second.trim()];
  if (names.some((name) => !name || name.length > 30)) throw new Error('Preencha os dois nomes, com até 30 caracteres cada.');
  return dataStore.rename(names);
}, 'Nomes atualizados.');
wireForm('#delete-form', () => dataStore.remove(deleteEntry.id), 'Aporte excluído.');

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !document.querySelector('dialog[open]')) load();
});
window.addEventListener('storage', (event) => {
  if (dataStore && !dataStore.shared && event.key === CofrinhoData.storageKey) load();
});
setInterval(() => {
  if (dataStore?.shared && !document.hidden && !document.querySelector('dialog[open]')) load();
}, 30_000);
initialize();

'use strict';

window.CofrinhoData = (() => {
  const defaultNames = ['Pessoa 1', 'Pessoa 2'];
  const storageKey = `nosso-cofrinho-2027:${new URL('.', location.href).href}`;

  function localStore() {
    function read() {
      const data = JSON.parse(localStorage.getItem(storageKey) || 'null');
      const names = data?.names ?? defaultNames;
      const entries = (data?.entries ?? []).sort((a, b) => b.date.localeCompare(a.date));
      return { names: [...names], entries };
    }

    function update(edit) {
      const data = read();
      edit(data);
      localStorage.setItem(storageKey, JSON.stringify(data));
      return read();
    }

    return {
      shared: false,
      read: async () => read(),
      add: async (entry) => update((data) => {
        if (!data.entries.some(({ id }) => id === entry.id)) data.entries.unshift(entry);
      }),
      rename: async (names) => update((data) => { data.names = names; }),
      remove: async (id) => update((data) => { data.entries = data.entries.filter((entry) => entry.id !== id); })
    };
  }

  async function sdk() {
    if (window.supabase?.createClient) return window.supabase;
    await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = './vendor/supabase.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('Não foi possível carregar o serviço de login.'));
      document.head.append(script);
    });
    return window.supabase;
  }

  function checked(result, message = 'Não foi possível acessar o histórico. Tente novamente.') {
    if (!result.error) return result.data;
    if (result.error.code === '42501' || result.error.code === 'PGRST301') {
      throw new Error('Esta conta precisa de acesso ao cofrinho.', { cause: 'restricted' });
    }
    throw new Error(message);
  }

  async function connect() {
    const url = window.COFRINHO_CONFIG?.supabaseUrl?.trim();
    const key = window.COFRINHO_CONFIG?.supabasePublishableKey?.trim();
    if (!url && !key) return localStore();
    if (!/^https:\/\/[^/]+\/?$/.test(url ?? '') || !key?.startsWith('sb_publishable_')) {
      throw new Error('Preencha a URL HTTPS e a chave publicável do Supabase no arquivo config.js.');
    }
    const { createClient } = await sdk();
    const client = createClient(url, key, {
      auth: { storageKey: `${storageKey}:${new URL(url).host}`, detectSessionInUrl: false }
    });
    const read = async () => checked(await client.rpc('cofrinho_dashboard'));

    return {
      shared: true,
      read,
      async session() {
        const { data } = await client.auth.getSession();
        return data.session;
      },
      async signIn(email, password) {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error?.status === 400 || error?.status === 401) throw new Error('Confira o e-mail e a senha.');
        if (error) throw new Error('O serviço de login está indisponível. Tente novamente.');
      },
      async signOut() {
        checked(await client.auth.signOut({ scope: 'local' }), 'Não foi possível sair. Tente novamente.');
      },
      onSignOut(callback) {
        client.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') callback();
        });
      },
      async add(entry) {
        checked(await client.from('cofrinho_entries').upsert(entry, { onConflict: 'id', ignoreDuplicates: true }));
        return read();
      },
      async rename([first, second]) {
        checked(await client.from('cofrinho_settings').upsert({ id: 1, first, second }));
        return read();
      },
      async remove(id) {
        checked(await client.from('cofrinho_entries').delete().eq('id', id));
        return read();
      }
    };
  }

  return { connect, storageKey };
})();

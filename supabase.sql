begin;

create table public.cofrinho_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.cofrinho_entries (
  id uuid primary key,
  person smallint not null check (person in (1, 2)),
  cents integer not null check (cents between 1 and 99999999),
  date date not null check (date between date '2027-01-01' and date '2027-12-31'),
  note text not null default '' check (char_length(note) <= 100),
  created_at timestamptz not null default now()
);

create table public.cofrinho_settings (
  id integer primary key check (id = 1),
  first text not null check (char_length(btrim(first)) between 1 and 30),
  second text not null check (char_length(btrim(second)) between 1 and 30)
);

alter table public.cofrinho_members enable row level security;
alter table public.cofrinho_entries enable row level security;
alter table public.cofrinho_settings enable row level security;

revoke all on public.cofrinho_members, public.cofrinho_entries, public.cofrinho_settings from anon, authenticated, public;
grant select on public.cofrinho_members to authenticated;
grant select, insert, delete on public.cofrinho_entries to authenticated;
grant select, insert, update on public.cofrinho_settings to authenticated;

create policy cofrinho_members_read on public.cofrinho_members
  for select to authenticated using (user_id = (select auth.uid()));

create policy cofrinho_entries_access on public.cofrinho_entries
  for all to authenticated
  using (exists (select 1 from public.cofrinho_members where user_id = (select auth.uid())))
  with check (exists (select 1 from public.cofrinho_members where user_id = (select auth.uid())));

create policy cofrinho_settings_access on public.cofrinho_settings
  for all to authenticated
  using (exists (select 1 from public.cofrinho_members where user_id = (select auth.uid())))
  with check (exists (select 1 from public.cofrinho_members where user_id = (select auth.uid())));

create function public.cofrinho_dashboard() returns jsonb
language plpgsql stable security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.cofrinho_members where user_id = (select auth.uid())) then
    raise exception 'Acesso ao cofrinho não autorizado' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'names', coalesce(
      (select jsonb_build_array(first, second) from public.cofrinho_settings where id = 1),
      '["Pessoa 1", "Pessoa 2"]'::jsonb
    ),
    'entries', coalesce(
      (select jsonb_agg(
        jsonb_build_object('id', id, 'person', person, 'cents', cents, 'date', date, 'note', note)
        order by date desc, created_at desc, id desc
      ) from public.cofrinho_entries),
      '[]'::jsonb
    )
  );
end;
$$;

revoke all on function public.cofrinho_dashboard() from anon, authenticated, public;
grant execute on function public.cofrinho_dashboard() to authenticated;

-- Substitua os dois valores ao colar o SQL no editor do Supabase.
insert into public.cofrinho_members (user_id) values
  ('COLE_SEU_UID_AQUI'),
  ('COLE_O_UID_DA_OUTRA_PESSOA_AQUI');

commit;

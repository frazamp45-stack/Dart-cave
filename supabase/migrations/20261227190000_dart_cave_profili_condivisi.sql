-- Un profilo solo su tutti i telefoni: nome, soprannome, colori, maglia e sponsor.
-- Li cambia solo chi ha l'account; li vede il suo gruppo. Si può rieseguire.
alter table public.dc_profili add column if not exists dati jsonb;
alter table public.dc_profili drop constraint if exists dc_profili_dati;
alter table public.dc_profili add constraint dc_profili_dati
  check (dati is null or (jsonb_typeof(dati) = 'object' and octet_length(dati::text) <= 2000));

create or replace function dc_privato.dc_aspetto(nickname text, aspetto jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.dc_profili(id,nome,dati) values (auth.uid(), btrim(nickname), aspetto)
  on conflict (id) do update set nome = excluded.nome, dati = excluded.dati;
$$;

-- Il gruppo è quello delle statistiche: i miei amici e gli amici degli amici. Niente e-mail né codici.
create or replace function dc_privato.dc_persone() returns table(id uuid, nome text, dati jsonb)
language sql stable security definer set search_path = '' as $$
  with recursive gruppo(persona) as (
    select auth.uid()
    union
    select case when c.da = g.persona then c.a else c.da end
    from gruppo g join public.dc_amici c on c.accettata and g.persona in (c.da, c.a)
  )
  select p.id, p.nome, p.dati from public.dc_profili p join gruppo g on g.persona = p.id
  where p.id <> auth.uid() order by p.nome, p.id;
$$;
revoke all on function dc_privato.dc_aspetto(text,jsonb), dc_privato.dc_persone() from public, anon;
grant execute on function dc_privato.dc_aspetto(text,jsonb), dc_privato.dc_persone() to authenticated;

create or replace function public.dc_aspetto(nickname text, aspetto jsonb) returns void
language sql security invoker set search_path = '' as $$
  select * from dc_privato.dc_aspetto($1,$2);
$$;
create or replace function public.dc_persone() returns table(id uuid, nome text, dati jsonb)
language sql stable security invoker set search_path = '' as $$
  select * from dc_privato.dc_persone();
$$;
revoke all on function public.dc_aspetto(text,jsonb), public.dc_persone() from public, anon;
grant execute on function public.dc_aspetto(text,jsonb), public.dc_persone() to authenticated;

-- PostgREST vede subito le funzioni nuove.
notify pgrst, 'reload schema';

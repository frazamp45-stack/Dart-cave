-- Lo schema pubblico contiene solo dati visibili ai partecipanti. Nessuna e-mail.
create table public.dc_profili (
  id uuid primary key references auth.users on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 1 and 28 and nome !~ '[[:cntrl:]]'),
  codice text not null unique default upper(left(replace(gen_random_uuid()::text, '-', ''),12))
);

create table public.dc_amici (
  id uuid primary key default gen_random_uuid(),
  da uuid not null references public.dc_profili on delete cascade,
  a uuid not null references public.dc_profili on delete cascade,
  accettata boolean not null default false,
  check (da <> a)
);
create unique index dc_amici_coppia on public.dc_amici(least(da,a), greatest(da,a));
create index dc_richieste on public.dc_amici(a);
create index dc_inviate on public.dc_amici(da);

create table public.dc_stanze (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references public.dc_profili on delete cascade,
  ospite uuid not null references public.dc_profili on delete cascade,
  punti int not null check (punti in (501,301,170)),
  leg int not null check (leg between 1 and 9),
  set_vittoria int not null check (set_vittoria between 1 and 9),
  fase text not null default 'invito' check (fase in ('invito','in_corso','finita','abbandonata')),
  revisione int not null default 0,
  partita jsonb,
  aggiornata timestamptz not null default now(),
  check (host <> ospite)
);
create unique index dc_duello on public.dc_stanze(least(host,ospite),greatest(host,ospite))
  where fase in ('invito','in_corso');
create index dc_host on public.dc_stanze(host, aggiornata desc);
create index dc_ospite on public.dc_stanze(ospite, aggiornata desc);

alter table public.dc_profili enable row level security;
alter table public.dc_amici enable row level security;
alter table public.dc_stanze enable row level security;
revoke all on public.dc_profili, public.dc_amici, public.dc_stanze from public, anon, authenticated;
grant select on public.dc_profili, public.dc_amici, public.dc_stanze to authenticated;
grant select, update on public.dc_stanze to service_role;
grant select on public.dc_profili to service_role;
create policy profilo_personale on public.dc_profili for select to authenticated using (id = (select auth.uid()));
create policy contatti_personali on public.dc_amici for select to authenticated using ((select auth.uid()) in (da,a));
create policy duelli_privati on public.dc_stanze for select to authenticated using ((select auth.uid()) in (host,ospite));

create schema dc_privato;
revoke all on schema dc_privato from public, anon;
grant usage on schema dc_privato to authenticated;

-- Un profilo per account. Il codice non compare né negli inviti né nelle partite.
create function dc_privato.dc_profilo(nickname text) returns void language sql security definer set search_path = '' as $$
  insert into public.dc_profili(id,nome) values (auth.uid(), btrim(nickname))
  on conflict (id) do update set nome = excluded.nome;
$$;
create function dc_privato.dc_contatti() returns table(id uuid, da uuid, a uuid, accettata boolean, nome text)
language sql stable security definer set search_path = '' as $$
  select c.id,c.da,c.a,c.accettata,p.nome from public.dc_amici c
  join public.dc_profili p on p.id = case when c.da = auth.uid() then c.a else c.da end
  where auth.uid() in (c.da,c.a) order by p.nome;
$$;
create function dc_privato.dc_aggiungi(codice_amico text) returns void language plpgsql security definer set search_path = '' as $$
declare destinatario uuid;
begin
  select id into destinatario from public.dc_profili where codice = upper(btrim(codice_amico));
  if destinatario is null or destinatario = auth.uid() then raise exception 'Codice non valido'; end if;
  insert into public.dc_amici(da,a) values (auth.uid(),destinatario);
end;
$$;
create function dc_privato.dc_rispondi(richiesta uuid, accetta boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if accetta then
    update public.dc_amici set accettata=true where id=richiesta and a=auth.uid() and not accettata;
  else
    update public.dc_stanze s set fase='abbandonata', revisione=revisione+1, aggiornata=now()
      from public.dc_amici c where c.id=richiesta and auth.uid() in (c.da,c.a)
      and s.fase='invito' and s.host in (c.da,c.a) and s.ospite in (c.da,c.a);
    delete from public.dc_amici where id=richiesta and auth.uid() in (da,a);
  end if;
  if not found then raise exception 'Richiesta non disponibile'; end if;
end;
$$;
create function dc_privato.dc_invita(amico uuid, punteggio int, numero_leg int, numero_set int)
returns uuid language plpgsql security definer set search_path = '' as $$
declare stanza uuid;
begin
  perform 1 from public.dc_amici where accettata and
    ((da=auth.uid() and a=amico) or (a=auth.uid() and da=amico)) for update;
  if not found then raise exception 'Amicizia richiesta'; end if;
  insert into public.dc_stanze(host,ospite,punti,leg,set_vittoria)
    values (auth.uid(),amico,punteggio,numero_leg,numero_set) returning id into stanza;
  return stanza;
end;
$$;

revoke all on function dc_privato.dc_profilo(text),dc_privato.dc_contatti(),dc_privato.dc_aggiungi(text),
 dc_privato.dc_rispondi(uuid,boolean),dc_privato.dc_invita(uuid,int,int,int) from public,anon;
grant execute on function dc_privato.dc_profilo(text),dc_privato.dc_contatti(),dc_privato.dc_aggiungi(text),
 dc_privato.dc_rispondi(uuid,boolean),dc_privato.dc_invita(uuid,int,int,int) to authenticated;
alter publication supabase_realtime add table public.dc_amici, public.dc_stanze;

-- Solo i wrapper invoker sono esposti via PostgREST.
create function public.dc_profilo(nickname text) returns void
language sql security invoker set search_path = '' as $$
  select * from dc_privato.dc_profilo($1);
$$;
revoke all on function public.dc_profilo(text) from public, anon;
grant execute on function public.dc_profilo(text) to authenticated;
create function public.dc_aggiungi(codice_amico text) returns void
language sql security invoker set search_path = '' as $$
  select * from dc_privato.dc_aggiungi($1);
$$;
revoke all on function public.dc_aggiungi(text) from public, anon;
grant execute on function public.dc_aggiungi(text) to authenticated;
create function public.dc_rispondi(richiesta uuid, accetta boolean) returns void
language sql security invoker set search_path = '' as $$
  select * from dc_privato.dc_rispondi($1,$2);
$$;
revoke all on function public.dc_rispondi(uuid,boolean) from public, anon;
grant execute on function public.dc_rispondi(uuid,boolean) to authenticated;
create function public.dc_invita(amico uuid, punteggio int, numero_leg int, numero_set int) returns uuid
language sql security invoker set search_path = '' as $$
  select * from dc_privato.dc_invita($1,$2,$3,$4);
$$;
revoke all on function public.dc_invita(uuid,int,int,int) from public, anon;
grant execute on function public.dc_invita(uuid,int,int,int) to authenticated;

create function public.dc_contatti() returns table(id uuid, da uuid, a uuid, accettata boolean, nome text)
language sql stable security invoker set search_path = '' as $$
  select * from dc_privato.dc_contatti();
$$;
revoke all on function public.dc_contatti() from public, anon;
grant execute on function public.dc_contatti() to authenticated;

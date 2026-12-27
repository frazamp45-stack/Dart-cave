-- Le sfide concluse del gruppo, per statistiche e classifica uguali per tutti.
-- Il gruppo sono io, i miei amici e gli amici degli amici. Si può rieseguire.
create or replace function dc_privato.dc_sfide_gruppo(dopo uuid) returns table(id uuid, partita jsonb)
language sql stable security definer set search_path = '' as $$
  with recursive gruppo(persona) as (
    select auth.uid()
    union
    select case when c.da = g.persona then c.a else c.da end
    from gruppo g join public.dc_amici c on c.accettata and g.persona in (c.da, c.a)
  )
  select s.id, s.partita from public.dc_stanze s
  where s.fase = 'finita' and s.partita is not null and (dopo is null or s.id > dopo)
    and (auth.uid() in (s.host, s.ospite)
      or (s.host in (select persona from gruppo) and s.ospite in (select persona from gruppo)))
  order by s.id limit 50;
$$;
revoke all on function dc_privato.dc_sfide_gruppo(uuid) from public, anon;
grant execute on function dc_privato.dc_sfide_gruppo(uuid) to authenticated;

create or replace function public.dc_sfide_gruppo(dopo uuid default null) returns table(id uuid, partita jsonb)
language sql stable security invoker set search_path = '' as $$
  select * from dc_privato.dc_sfide_gruppo($1);
$$;
revoke all on function public.dc_sfide_gruppo(uuid) from public, anon;
grant execute on function public.dc_sfide_gruppo(uuid) to authenticated;

-- PostgREST vede subito la funzione nuova.
notify pgrst, 'reload schema';

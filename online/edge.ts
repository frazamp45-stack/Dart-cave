import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.121.0/cors';
import { transizione } from './gioco';

const url = Deno.env.get('SUPABASE_URL')!;
const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const db = createClient(url, keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});
const risposta = (status: number, messaggio: string) =>
  Response.json({ messaggio }, { status, headers: corsHeaders });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return risposta(405, 'Metodo non valido');
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return risposta(401, 'Accedi di nuovo');
  try {
    const { data: { user }, error } = await db.auth.getUser(token);
    if (error || !user) return risposta(401, 'Sessione non valida');
    const c = await req.json().catch(() => null);
    if (typeof c?.id !== 'string' || !/^[0-9a-f-]{36}$/i.test(c.id)) return risposta(400, 'ID non valido');
    const partecipante = `host.eq.${user.id},ospite.eq.${user.id}`;
    const { data: stanza, error: lettura } = await db.from('dc_stanze')
      .select('*').eq('id', c.id).or(partecipante).maybeSingle();
    if (lettura) throw lettura;
    if (!stanza) return risposta(404, 'Stanza non disponibile');
    const nomi: Record<string, string> = {};
    if (c.azione === 'accetta') {
      const { data, error } = await db.from('dc_profili').select('id,nome').in('id', [stanza.host, stanza.ospite]);
      if (error) throw error;
      for (const p of data) nomi[p.id] = p.nome;
    }
    let modifica;
    try {
      modifica = transizione(stanza, user.id, c, nomi);
    } catch (e) {
      return risposta(409, e instanceof Error ? e.message : 'Turno non valido');
    }
    // Confronto atomico sulla revisione anche se due dispositivi inviano in parallelo.
    const { data, error: scrittura } = await db.from('dc_stanze').update(modifica)
      .eq('id', stanza.id).eq('revisione', stanza.revisione).or(partecipante).select('id').maybeSingle();
    // Riaprire una sfida finita non si può se la coppia ne ha già un'altra aperta.
    if (scrittura?.code === '23505') return risposta(409, 'Avete già un’altra sfida aperta.');
    if (scrittura) throw scrittura;
    return data ? risposta(200, 'OK') : risposta(409, 'Lo stato è cambiato. Controlla la partita.');
  } catch {
    return risposta(503, 'Servizio non disponibile. Ricarica prima di riprovare.');
  }
});

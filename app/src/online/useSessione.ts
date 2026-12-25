import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { client } from './client';

/** undefined finché non si sa, null se non si è entrati. */
export function useSessione() {
  const [sessione, aggiorna] = useState<Session | null>();
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_, session) => aggiorna(session));
    return () => data.subscription.unsubscribe();
  }, []);
  return sessione;
}

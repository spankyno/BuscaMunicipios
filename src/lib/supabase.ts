import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Only create the client if we have the credentials to avoid crashing on load
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. Auth and Hi-Scores will be disabled. Ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set.');
}

// Esquema, RLS, trigger y vista pública de 'hiscores': ver supabase/hiscores-security.sql
// La app solo LEE de la vista 'hiscores_public' (sin email ni IP) e INSERTA en 'hiscores'.

export const supabase = (supabaseUrl && supabaseAnonKey) 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

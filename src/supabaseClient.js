import { createClient } from '@supabase/supabase-js';

// Estas variables se configuran en .env (local) y en Vercel (producción).
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

import { createClient } from '@supabase/supabase-js';

// Estas variables se configuran en .env (local) y en Vercel (producción).
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Si la página se abrió desde un correo de invitación o de recuperación de contraseña,
// Supabase pone el tipo de enlace en la URL. Se lee antes de crear el cliente, que la limpia.
function leerTipoEnlace() {
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    return hash.get('type') || query.get('type') || null;
  } catch {
    return null;
  }
}
export const tipoEnlaceInicial = leerTipoEnlace();

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

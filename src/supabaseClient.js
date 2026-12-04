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

// Si el enlace del correo ya se usó o caducó, Supabase regresa un error en la URL.
function leerErrorEnlace() {
  try {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const query = new URLSearchParams(window.location.search);
    const codigo = hash.get('error_code') || query.get('error_code') || hash.get('error') || query.get('error');
    if (!codigo) return null;
    window.history.replaceState(null, '', window.location.pathname);
    return codigo;
  } catch {
    return null;
  }
}
export const errorEnlaceInicial = leerErrorEnlace();

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

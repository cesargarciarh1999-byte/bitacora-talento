import { useState } from 'react';
import { supabase, errorEnlaceInicial } from './supabaseClient';

const GRADIENT = 'linear-gradient(135deg, #007cc7 0%, #4da8da 100%)';
const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';
const GRADIENT_SHADOW = '0 10px 22px rgba(0,124,199,0.35)';
const NEU_INSET = 'inset 4px 4px 9px rgba(32,54,71,0.14), inset -4px -4px 9px rgba(255,255,255,0.75)';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // Si llegó desde un enlace de correo vencido o ya usado, se abre directo la opción para crear contraseña.
  const [modoRecuperar, setModoRecuperar] = useState(Boolean(errorEnlaceInicial));
  const [aviso, setAviso] = useState('');
  const [avisoEnlace, setAvisoEnlace] = useState(Boolean(errorEnlaceInicial));

  const enviarRecuperacion = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    setLoading(false);
    if (err) { setError('No se pudo enviar el correo. Intenta de nuevo en unos minutos.'); return; }
    setAviso('Si el correo está registrado, te llegará un enlace para crear una nueva contraseña. Revisa también la carpeta de spam.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setError('Correo o contraseña incorrectos');
    }

    setLoading(false);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-5"
      style={{ background: GRADIENT_DARK, fontFamily: "'Inter', sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');
      `}</style>

      <div
        className="w-full max-w-md rounded-3xl p-8 sm:p-10"
        style={{ backgroundColor: 'rgba(255,255,255,0.06)', boxShadow: '0 24px 48px rgba(0,0,0,0.25)' }}
      >
        <div className="text-center mb-8">
          <h1
            className="text-3xl font-extrabold leading-tight mb-1"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#fff' }}
          >
            Bitácora
          </h1>
          <p className="text-xs font-semibold" style={{ color: '#4da8da', letterSpacing: '0.1em' }}>
            DE TALENTO
          </p>
        </div>

        {modoRecuperar ? (
          <form onSubmit={enviarRecuperacion} className="flex flex-col gap-4">
            {avisoEnlace && (
              <p className="text-sm text-center font-medium rounded-2xl px-4 py-3" style={{ color: '#fbbf24', backgroundColor: 'rgba(251,191,36,0.1)' }}>
                El enlace del correo ya se usó o caducó. No pasa nada: pide uno nuevo aquí abajo.
              </p>
            )}
            <p className="text-sm text-center" style={{ color: 'rgba(255,255,255,0.6)' }}>Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.</p>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-sm focus:outline-none"
              style={{ backgroundColor: '#eefbfb', boxShadow: NEU_INSET, color: '#12232e' }}
              placeholder="tu@empresa.com"
            />
            <button type="submit" disabled={loading || !!aviso} className="w-full py-3.5 rounded-2xl text-sm font-bold text-white mt-2 disabled:opacity-60" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
              {loading ? 'Enviando…' : 'Enviar enlace'}
            </button>
            {aviso && <p className="text-sm text-center" style={{ color: '#6FBF8F' }}>{aviso}</p>}
            {error && <p className="text-sm text-center font-medium" style={{ color: '#f87171' }}>{error}</p>}
            <button type="button" onClick={() => { setModoRecuperar(false); setAviso(''); setError(''); setAvisoEnlace(false); }} className="text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>
              Volver a iniciar sesión
            </button>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold mb-2" style={{ color: 'rgba(255,255,255,0.55)' }}>
              Correo
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-sm focus:outline-none"
              style={{ backgroundColor: '#eefbfb', boxShadow: NEU_INSET, color: '#12232e' }}
              placeholder="tu@empresa.com"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-semibold mb-2" style={{ color: 'rgba(255,255,255,0.55)' }}>
              Contraseña
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-sm focus:outline-none"
              style={{ backgroundColor: '#eefbfb', boxShadow: NEU_INSET, color: '#12232e' }}
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl text-sm font-bold text-white mt-2 transition-opacity disabled:opacity-60"
            style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}
          >
            {loading ? 'Iniciando sesión…' : 'Iniciar sesión'}
          </button>

          {error && (
            <p className="text-sm text-center font-medium" style={{ color: '#f87171' }}>
              {error}
            </p>
          )}
          <button type="button" onClick={() => { setModoRecuperar(true); setError(''); }} className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.5)' }}>
            ¿Olvidaste tu contraseña?
          </button>
        </form>
        )}
      </div>
    </div>
  );
}

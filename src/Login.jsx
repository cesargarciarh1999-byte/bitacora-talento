import { useState } from 'react';
import { supabase, errorEnlaceInicial } from './supabaseClient';
import LogoMicelio from './LogoMicelio';

const GRADIENT = 'linear-gradient(135deg, #007cc7 0%, #4da8da 100%)';
const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';
// Logos de las empresas del grupo (blancos, fondo transparente). La altura compensa la forma:
// los anchos se ven más bajos y los verticales más altos, para que todos pesen parecido.
const LOGOS_EMPRESAS = [
  { src: '/logos/seza.png', nombre: 'Grupo SEZA', alto: 32 },
  { src: '/logos/gsg.png', nombre: 'GSG Logística', alto: 44 },
  { src: '/logos/ship.png', nombre: 'SHIP', alto: 26 },
  { src: '/logos/ac.png', nombre: 'Dar es lo que quiero', alto: 45 },
  { src: '/logos/construcivil.png', nombre: 'Construcivil', alto: 46 },
  { src: '/logos/maquila.png', nombre: 'Arte & Estilo', alto: 32 },
];

function LogosEmpresas({ claro = false, escala = 1 }) {
  return (
    <ul className="logos-empresas flex flex-wrap items-center gap-x-7 gap-y-4" aria-label="Empresas del grupo" data-claro={claro || undefined}>
      {LOGOS_EMPRESAS.map((l) => (
        <li key={l.src} className="flex items-center">
          <img src={l.src} alt={l.nombre} title={l.nombre} style={{ height: Math.round(l.alto * escala), width: 'auto' }} draggable="false" />
        </li>
      ))}
    </ul>
  );
}

const GRADIENT_SHADOW = '0 10px 22px rgba(0,124,199,0.35)';
const NEU_INSET = 'inset 4px 4px 9px rgba(32,54,71,0.14), inset -4px -4px 9px rgba(255,255,255,0.75)';
const TEXTO = '#12232e';
const SUBTEXTO = '#5C7A8A';
const CAMPO = { backgroundColor: '#eefbfb', boxShadow: NEU_INSET, color: TEXTO };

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
    <div className="min-h-screen flex" style={{ backgroundColor: '#eefbfb', fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap');
        @keyframes giroRed { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .logo-giro { animation: giroRed 60s linear infinite; transform-origin: 50% 50%; }
        .logos-empresas img { opacity: 0.85; transition: opacity .25s, transform .25s; }
        .logos-empresas img:hover { opacity: 1; transform: translateY(-1px); }
        .logos-empresas[data-claro] img { filter: brightness(0); opacity: 0.45; }
        .logos-empresas[data-claro] img:hover { opacity: 0.7; }
        @media (prefers-reduced-motion: reduce) { .logo-giro { animation: none; } }
      `}</style>

      {/* Panel de marca (solo en pantallas medianas o grandes) */}
      <div className="hidden md:flex flex-col justify-between relative overflow-hidden p-14 shrink-0" style={{ width: '44%', maxWidth: 560, background: GRADIENT_DARK, color: '#fff' }}>
        <LogoMicelio size={520} tenue className="logo-giro" style={{ position: 'absolute', right: -170, bottom: -150, opacity: 0.14 }} />
        <div className="flex items-center gap-3 relative">
          <LogoMicelio size={40} />
          <span className="text-3xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>micelio</span>
        </div>
        <div className="relative flex flex-col gap-4">
          <h2 className="text-5xl font-bold leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif", letterSpacing: '-0.02em' }}>Lo que nos conecta.</h2>
          <p className="text-base leading-relaxed" style={{ color: '#C9DCE6', maxWidth: 400 }}>Clima laboral, evaluaciones y bienestar de todo el grupo en un solo lugar.</p>
        </div>
        <div className="relative flex flex-col gap-5">
          <p className="text-sm" style={{ color: '#9FBCCB' }}>Evolución · Profesionalización · Cultura</p>
          <LogosEmpresas />
        </div>
      </div>

      {/* Formulario */}
      <div className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full" style={{ maxWidth: 380 }}>
          <div className="md:hidden flex items-center justify-center gap-3 mb-8">
            <div className="rounded-2xl p-2" style={{ background: GRADIENT_DARK }}><LogoMicelio size={32} /></div>
            <span className="text-3xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: TEXTO }}>micelio</span>
          </div>

          {modoRecuperar ? (
            <form onSubmit={enviarRecuperacion} className="flex flex-col gap-4">
              <div className="mb-2">
                <h1 className="text-3xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: TEXTO }}>Recupera tu acceso</h1>
                <p className="text-sm mt-1" style={{ color: SUBTEXTO }}>Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.</p>
              </div>
              {avisoEnlace && (
                <p className="text-sm font-medium rounded-2xl px-4 py-3" style={{ color: '#8A6212', backgroundColor: '#FBEFD9' }}>
                  El enlace del correo ya se usó o caducó. No pasa nada: pide uno nuevo aquí abajo.
                </p>
              )}
              <input
                type="email"
                required
                autoComplete="email"
                aria-label="Correo"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl text-sm focus:outline-none"
                style={CAMPO}
                placeholder="tu@empresa.com"
              />
              <button type="submit" disabled={loading || !!aviso} className="w-full py-3.5 rounded-2xl text-sm font-bold text-white mt-2 disabled:opacity-60" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
                {loading ? 'Enviando…' : 'Enviar enlace'}
              </button>
              {aviso && <p className="text-sm text-center" style={{ color: '#2F9E6E' }}>{aviso}</p>}
              {error && <p className="text-sm text-center font-medium" style={{ color: '#D1495B' }}>{error}</p>}
              <button type="button" onClick={() => { setModoRecuperar(false); setAviso(''); setError(''); setAvisoEnlace(false); }} className="text-sm font-semibold" style={{ color: '#007cc7' }}>
                Volver a iniciar sesión
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="mb-2">
                <h1 className="text-3xl font-bold" style={{ fontFamily: "'Space Grotesk', sans-serif", color: TEXTO }}>Bienvenido de nuevo</h1>
                <p className="text-sm mt-1" style={{ color: SUBTEXTO }}>Entra con tu correo de la empresa.</p>
              </div>
              <div>
                <label htmlFor="email" className="block text-xs font-semibold mb-2" style={{ color: SUBTEXTO }}>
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
                  style={CAMPO}
                  placeholder="tu@empresa.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold mb-2" style={{ color: SUBTEXTO }}>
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
                  style={CAMPO}
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl text-sm font-bold text-white mt-2 transition-opacity disabled:opacity-60"
                style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}
              >
                {loading ? 'Iniciando sesión…' : 'Entrar'}
              </button>

              {error && (
                <p className="text-sm text-center font-medium" style={{ color: '#D1495B' }}>
                  {error}
                </p>
              )}
              <button type="button" onClick={() => { setModoRecuperar(true); setError(''); }} className="text-sm font-semibold" style={{ color: '#007cc7' }}>
                ¿Olvidaste tu contraseña?
              </button>
            </form>
          )}

          {/* En celular el panel oscuro no aparece: los logos van al pie del formulario. */}
          <div className="md:hidden mt-10 pt-6 flex justify-center" style={{ borderTop: '1px solid rgba(18,35,46,0.08)' }}>
            <LogosEmpresas claro escala={0.68} />
          </div>
        </div>
      </div>
    </div>
  );
}

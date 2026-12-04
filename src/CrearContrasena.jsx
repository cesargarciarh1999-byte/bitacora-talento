import { useState } from 'react';
import { supabase } from './supabaseClient';

// Crear o cambiar la contraseña del usuario con sesión iniciada.
// modo "pantalla": después de abrir el correo de invitación o de recuperación.
// modo "ventana": desde "Cambiar contraseña" dentro de la plataforma.

const GRADIENT = 'linear-gradient(135deg, #007cc7 0%, #4da8da 100%)';
const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';
const GRADIENT_SHADOW = '0 10px 22px rgba(0,124,199,0.35)';
const NEU_INSET = 'inset 4px 4px 9px rgba(32,54,71,0.14), inset -4px -4px 9px rgba(255,255,255,0.75)';
const MINIMO = 8;

export default function CrearContrasena({ modo = 'pantalla', tipoEnlace = null, onListo, onCancelar }) {
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [listo, setListo] = useState(false);

  const esInvitacion = tipoEnlace === 'invite';
  const titulo = modo === 'ventana' ? 'Cambiar contraseña' : esInvitacion ? 'Bienvenida(o) a Bitácora de Talento' : 'Crea una nueva contraseña';
  const subtitulo = modo === 'ventana'
    ? 'Escribe tu nueva contraseña.'
    : esInvitacion
      ? 'Para terminar de activar tu cuenta, crea tu contraseña.'
      : 'Escribe la contraseña que usarás a partir de ahora.';

  async function guardar(e) {
    e.preventDefault();
    setError('');
    if (contrasena.length < MINIMO) { setError(`La contraseña debe tener al menos ${MINIMO} caracteres.`); return; }
    if (contrasena !== confirmacion) { setError('Las contraseñas no coinciden.'); return; }
    setGuardando(true);
    const { error: err } = await supabase.auth.updateUser({ password: contrasena });
    setGuardando(false);
    if (err) {
      setError(/same/i.test(err.message) ? 'La nueva contraseña debe ser distinta a la anterior.' : 'No se pudo guardar la contraseña. Intenta de nuevo.');
      return;
    }
    setListo(true);
    setTimeout(() => onListo?.(), 1200);
  }

  const tarjeta = (
    <div className="w-full max-w-md rounded-3xl p-8 sm:p-10" style={{ backgroundColor: modo === 'ventana' ? '#12232e' : 'rgba(255,255,255,0.06)', boxShadow: '0 24px 48px rgba(0,0,0,0.25)' }}>
      <h1 className="text-2xl font-extrabold leading-tight mb-1 text-center" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#fff' }}>{titulo}</h1>
      <p className="text-sm text-center mb-7" style={{ color: 'rgba(255,255,255,0.55)' }}>{subtitulo}</p>
      {listo ? (
        <p className="text-center font-semibold" style={{ color: '#6FBF8F' }}>Contraseña guardada.</p>
      ) : (
        <form onSubmit={guardar} className="flex flex-col gap-4">
          <div>
            <label htmlFor="nueva" className="block text-xs font-semibold mb-2" style={{ color: 'rgba(255,255,255,0.55)' }}>Nueva contraseña</label>
            <input id="nueva" type="password" required autoComplete="new-password" value={contrasena} onChange={(e) => setContrasena(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-sm focus:outline-none" style={{ backgroundColor: '#eefbfb', boxShadow: NEU_INSET, color: '#12232e' }} placeholder={`Mínimo ${MINIMO} caracteres`} />
          </div>
          <div>
            <label htmlFor="confirmar" className="block text-xs font-semibold mb-2" style={{ color: 'rgba(255,255,255,0.55)' }}>Confírmala</label>
            <input id="confirmar" type="password" required autoComplete="new-password" value={confirmacion} onChange={(e) => setConfirmacion(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl text-sm focus:outline-none" style={{ backgroundColor: '#eefbfb', boxShadow: NEU_INSET, color: '#12232e' }} />
          </div>
          <button type="submit" disabled={guardando} className="w-full py-3.5 rounded-2xl text-sm font-bold text-white mt-2 disabled:opacity-60" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
            {guardando ? 'Guardando…' : 'Guardar contraseña'}
          </button>
          {modo === 'ventana' && (
            <button type="button" onClick={onCancelar} className="text-sm font-semibold" style={{ color: 'rgba(255,255,255,0.55)' }}>Cancelar</button>
          )}
          {error && <p className="text-sm text-center font-medium" style={{ color: '#f87171' }}>{error}</p>}
        </form>
      )}
    </div>
  );

  if (modo === 'ventana') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-5" style={{ background: 'rgba(18,35,46,0.7)' }} role="dialog" aria-modal="true">
        {tarjeta}
      </div>
    );
  }
  return (
    <div className="min-h-screen flex items-center justify-center px-5" style={{ background: GRADIENT_DARK, fontFamily: "'Inter', sans-serif" }}>
      {tarjeta}
    </div>
  );
}

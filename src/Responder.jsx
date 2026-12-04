import { useState, useEffect } from 'react';
import { GRADIENT_DARK } from './tema';
import { FormularioEncuesta, PantallaGracias } from './FormularioEncuesta';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

// Marca local (solo en este navegador) para avisar si alguien intenta responder dos veces.
// No guarda quién respondió ni qué contestó, así que no rompe el anonimato.
function claveRespondido(token) { return `bitacora:respondido:${token}`; }
function yaRespondio(token) {
  try { return !!window.localStorage.getItem(claveRespondido(token)); } catch { return false; }
}
function marcarRespondido(token) {
  try { window.localStorage.setItem(claveRespondido(token), new Date().toISOString()); } catch { /* sin almacenamiento disponible */ }
}
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export default function Responder({ token }) {
  const [estado, setEstado] = useState('cargando');
  const [encuesta, setEncuesta] = useState(null);
  const [preguntas, setPreguntas] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    fetch(`${SUPABASE_URL}/functions/v1/responder-encuesta?token=${encodeURIComponent(token)}`, {
      headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (!data.ok) {
          setErrorMsg(data.error || 'Este enlace no es válido.');
          setEstado('error');
          return;
        }
        setEncuesta(data.encuesta);
        setPreguntas(data.preguntas);
        setEstado(yaRespondio(token) ? 'ya_respondio' : 'listo');
      })
      .catch(() => {
        setErrorMsg('No se pudo conectar. Revisa tu internet e intenta de nuevo.');
        setEstado('error');
      });
  }, [token]);

  async function enviarTodo(respuestasFinal) {
    setEnviando(true);
    try {
      const payload = Object.entries(respuestasFinal).map(([pregunta_id, valor]) => ({ pregunta_id, valor }));
      const res = await fetch(`${SUPABASE_URL}/functions/v1/responder-encuesta`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, respuestas: payload }),
      });
      const data = await res.json();
      if (!data.ok) {
        setErrorMsg(data.error || 'No se pudieron guardar tus respuestas.');
        setEstado('error');
        return;
      }
      marcarRespondido(token);
      setEstado('enviado');
    } catch {
      setErrorMsg('No se pudo conectar. Revisa tu internet e intenta de nuevo.');
      setEstado('error');
    } finally {
      setEnviando(false);
    }
  }

  if (estado === 'cargando') {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: GRADIENT_DARK }}>
        <p style={{ color: 'rgba(255,255,255,0.6)' }}>Cargando...</p>
      </div>
    );
  }
  if (estado === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: GRADIENT_DARK }}>
        <div className="text-center max-w-md">
          <p className="text-xl font-bold mb-2" style={{ color: '#fff' }}>No pudimos abrir esta encuesta</p>
          <p style={{ color: 'rgba(255,255,255,0.6)' }}>{errorMsg}</p>
        </div>
      </div>
    );
  }
  if (estado === 'ya_respondio') {
    return (
      <PantallaGracias anonima={encuesta?.anonima !== false} titulo="Ya respondiste esta encuesta">
        <p className="text-sm mt-3 max-w-sm mx-auto" style={{ color: 'rgba(255,255,255,0.5)' }}>
          Desde este dispositivo ya se envió una respuesta. Solo se cuenta una por persona.
        </p>
        <button
          onClick={() => setEstado('listo')}
          className="mt-8 text-xs font-semibold underline"
          style={{ color: 'rgba(255,255,255,0.55)' }}
        >
          Comparto este dispositivo y otra persona necesita responder
        </button>
      </PantallaGracias>
    );
  }
  if (estado === 'enviado') {
    return <PantallaGracias anonima={encuesta?.anonima !== false} />;
  }

  return <FormularioEncuesta encuesta={encuesta} preguntas={preguntas} onTerminar={enviarTodo} enviando={enviando} />;
}

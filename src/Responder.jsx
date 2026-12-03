import { useState, useEffect } from 'react';
import { GRADIENT_DARK } from './tema';
import { FormularioEncuesta, PantallaGracias } from './FormularioEncuesta';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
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
        setEstado('listo');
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
  if (estado === 'enviado') {
    return <PantallaGracias anonima={encuesta?.anonima !== false} />;
  }

  return <FormularioEncuesta encuesta={encuesta} preguntas={preguntas} onTerminar={enviarTodo} enviando={enviando} />;
}

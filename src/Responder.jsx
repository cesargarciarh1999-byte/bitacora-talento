import { useState, useEffect } from 'react';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

const COLORS = { primary: '#007cc7', primaryLight: '#4da8da' };
const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';
const GRADIENT = `linear-gradient(135deg, ${COLORS.primary}, ${COLORS.primaryLight})`;
const LIKERT_OPTIONS = [
  { value: 1, label: 'Totalmente en desacuerdo' },
  { value: 2, label: 'En desacuerdo' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'De acuerdo' },
  { value: 5, label: 'Totalmente de acuerdo' },
];
const LIKERT_COLORS = ['#D1495B', '#E08A4D', '#D9A441', '#6FBF8F', '#2F9E6E'];

export default function Responder({ token }) {
  const [estado, setEstado] = useState('cargando');
  const [encuesta, setEncuesta] = useState(null);
  const [preguntas, setPreguntas] = useState([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [paso, setPaso] = useState(0);
  const [respuestas, setRespuestas] = useState({});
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

  const actual = preguntas[paso];
  const total = preguntas.length;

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

  function goNext() {
    if (paso < total - 1) setPaso((p) => p + 1);
    else enviarTodo(respuestas);
  }
  function seleccionar(valor) {
    const actualizado = { ...respuestas, [actual.id]: valor };
    setRespuestas(actualizado);
    setTimeout(() => {
      if (paso < total - 1) setPaso((p) => p + 1);
      else enviarTodo(actualizado);
    }, 400);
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
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: GRADIENT_DARK }}>
        <div className="text-center">
          <div className="mx-auto mb-5 flex items-center justify-center rounded-full" style={{ width: 72, height: 72, background: GRADIENT }}>
            <span style={{ fontSize: 32, color: '#fff' }}>✓</span>
          </div>
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#fff' }}>¡Gracias por responder!</h2>
          <p style={{ color: 'rgba(255,255,255,0.6)' }}>Tus respuestas son anónimas y ayudan a mejorar al equipo.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: GRADIENT_DARK }}>
      <div className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-xl">
          {paso === 0 && (
            <div className="mb-7">
              <p className="text-sm font-semibold" style={{ color: COLORS.primaryLight }}>{encuesta.titulo}</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{encuesta.descripcion}</p>
            </div>
          )}
          <div className="flex gap-1.5 mb-10">
            {preguntas.map((p, i) => (
              <div key={p.id} className="h-1 flex-1 rounded-full" style={{ backgroundColor: i <= paso ? COLORS.primaryLight : 'rgba(255,255,255,0.15)' }} />
            ))}
          </div>
          <p className="text-xs font-semibold uppercase mb-3" style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>Pregunta {paso + 1} de {total}</p>
          <h2 className="text-2xl sm:text-3xl font-bold mb-9 leading-snug" style={{ color: '#fff' }}>{actual.texto}</h2>

          {actual.tipo_respuesta === 'Likert 5 puntos' && (
            <div className="grid grid-cols-5 gap-2 sm:gap-3">
              {LIKERT_OPTIONS.map((opt, i) => {
                const selected = respuestas[actual.id] === opt.value;
                const size = 16 + i * 5;
                return (
                  <button key={opt.value} onClick={() => seleccionar(opt.value)} className="flex flex-col items-center gap-2.5">
                    <span className="rounded-full transition-all" style={{ width: size, height: size, backgroundColor: selected ? LIKERT_COLORS[i] : 'transparent', border: `2px solid ${LIKERT_COLORS[i]}`, transform: selected ? 'scale(1.15)' : 'scale(1)' }} />
                    <span className="text-[10px] sm:text-[11px] text-center leading-tight" style={{ color: selected ? '#fff' : 'rgba(255,255,255,0.4)' }}>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {actual.tipo_respuesta === 'Escala 1-10' && (
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                const selected = respuestas[actual.id] === n;
                return (
                  <button key={n} onClick={() => seleccionar(n)} className="w-10 h-10 rounded-xl text-sm font-bold" style={{ background: selected ? GRADIENT : 'rgba(255,255,255,0.06)', color: '#fff', border: selected ? 'none' : '1px solid rgba(255,255,255,0.16)' }}>{n}</button>
                );
              })}
            </div>
          )}

          {actual.tipo_respuesta === 'Sí/No' && (
            <div className="flex gap-3">
              {['Sí', 'No'].map((opt) => {
                const selected = respuestas[actual.id] === opt;
                return (
                  <button key={opt} onClick={() => seleccionar(opt)} className="px-8 py-3 rounded-xl text-sm font-bold" style={{ background: selected ? GRADIENT : 'rgba(255,255,255,0.06)', color: '#fff', border: selected ? 'none' : '1px solid rgba(255,255,255,0.16)' }}>{opt}</button>
                );
              })}
            </div>
          )}

          {actual.tipo_respuesta === 'Opción múltiple' && (
            <div className="flex flex-col gap-2.5">
              {(actual.opciones || []).map((opt) => {
                const selected = respuestas[actual.id] === opt;
                return (
                  <button key={opt} onClick={() => seleccionar(opt)} className="text-left px-4 py-3 rounded-xl text-sm" style={{ background: selected ? 'rgba(0,124,199,0.25)' : 'rgba(255,255,255,0.06)', color: '#fff', border: `1px solid ${selected ? COLORS.primaryLight : 'rgba(255,255,255,0.16)'}` }}>{opt}</button>
                );
              })}
              {(!actual.opciones || actual.opciones.length === 0) && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Esta pregunta no tiene opciones configuradas.</p>}
            </div>
          )}

          {actual.tipo_respuesta === 'Texto abierto' && (
            <>
              <textarea rows={4} value={respuestas[actual.id] || ''} onChange={(e) => setRespuestas((r) => ({ ...r, [actual.id]: e.target.value }))} placeholder="Escribe tu respuesta..." className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', border: '1px solid rgba(255,255,255,0.16)' }} />
              <div className="flex justify-end mt-6">
                <button onClick={goNext} disabled={enviando} className="px-5 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: GRADIENT }}>
                  {paso < total - 1 ? 'Continuar' : 'Enviar respuestas'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
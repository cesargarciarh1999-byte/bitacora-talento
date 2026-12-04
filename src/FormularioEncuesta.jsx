import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { GRADIENT, GRADIENT_DARK, COLORS } from './tema';

// Pantalla para contestar una encuesta, pregunta por pregunta.
// La usan la página pública del link (Responder.jsx) y la vista previa de la plataforma,
// para que la vista previa sea idéntica a lo que ve el colaborador.

const LIKERT_OPTIONS = [
  { value: 1, label: 'Totalmente en desacuerdo' },
  { value: 2, label: 'En desacuerdo' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'De acuerdo' },
  { value: 5, label: 'Totalmente de acuerdo' },
];
const LIKERT_COLORS = ['#D1495B', '#E08A4D', '#D9A441', '#6FBF8F', '#2F9E6E'];

export function FormularioEncuesta({ encuesta, preguntas, onTerminar, enviando = false }) {
  const [paso, setPaso] = useState(0);
  const [respuestas, setRespuestas] = useState({});

  const actual = preguntas[paso];
  const total = preguntas.length;

  function goNext() {
    if (paso < total - 1) setPaso((p) => p + 1);
    else onTerminar(respuestas);
  }
  function seleccionar(valor) {
    const actualizado = { ...respuestas, [actual.id]: valor };
    setRespuestas(actualizado);
    setTimeout(() => {
      if (paso < total - 1) setPaso((p) => p + 1);
      else onTerminar(actualizado);
    }, 400);
  }

  if (!actual) return null;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: GRADIENT_DARK }}>
      <div className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-xl">
          {paso === 0 && (
            <div className="mb-7">
              <p className="text-sm font-semibold" style={{ color: COLORS.primaryLight }}>{encuesta.titulo}</p>
              {encuesta.descripcion && <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{encuesta.descripcion}</p>}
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

          {actual.tipo_respuesta === 'Área' && (
            <p className="text-xs -mt-6 mb-6" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Solo se usa para ver resultados de grupos de 5 personas o más; nunca de forma individual.
            </p>
          )}

          {(actual.tipo_respuesta === 'Opción múltiple' || actual.tipo_respuesta === 'Área') && (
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

          {paso > 0 && (
            <button onClick={() => setPaso((p) => p - 1)} disabled={enviando} className="mt-10 text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.45)' }}>
              ← Pregunta anterior
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PantallaGracias({ anonima = true, titulo = '¡Gracias por responder!', children }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ background: GRADIENT_DARK }}>
      <div className="text-center">
        <div className="mx-auto mb-5 flex items-center justify-center rounded-full" style={{ width: 72, height: 72, background: GRADIENT }}>
          <span style={{ fontSize: 32, color: '#fff' }}>✓</span>
        </div>
        <h2 className="text-2xl font-bold mb-2" style={{ color: '#fff' }}>{titulo}</h2>
        <p style={{ color: 'rgba(255,255,255,0.6)' }}>
          {anonima ? 'Tus respuestas son anónimas y ayudan a mejorar al equipo.' : 'Tus respuestas ayudan a mejorar al equipo.'}
        </p>
        {children}
      </div>
    </div>
  );
}

// Vista previa a pantalla completa, idéntica a la del link. No guarda respuestas.
export function VistaPreviaEncuesta({ encuesta, preguntas: preguntasBase, empresaId, onCerrar }) {
  const [terminado, setTerminado] = useState(false);
  const [ciclo, setCiclo] = useState(0);
  const [areas, setAreas] = useState(null);

  // La pregunta de área muestra las áreas reales de la empresa, igual que en el link.
  const tieneArea = preguntasBase.some((p) => p.tipo_respuesta === 'Área');
  useEffect(() => {
    if (!tieneArea || !empresaId) { setAreas(null); return; }
    supabase.from('areas').select('nombre').eq('empresa_id', empresaId).then(({ data }) => {
      const nombres = [...new Set((data || []).map((a) => (a.nombre || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
      setAreas([...nombres, 'Prefiero no decirlo']);
    });
  }, [tieneArea, empresaId]);
  const preguntas = preguntasBase.map((p) => (p.tipo_respuesta === 'Área' ? { ...p, opciones: areas || ['Área 1', 'Área 2', 'Prefiero no decirlo'] } : p));

  function reiniciar() { setTerminado(false); setCiclo((c) => c + 1); }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" style={{ background: GRADIENT_DARK }}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3" style={{ background: 'rgba(18,35,46,0.94)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <p className="text-xs font-semibold" style={{ color: 'rgba(255,255,255,0.7)' }}>
          <span className="px-2 py-0.5 rounded-full mr-2" style={{ background: 'rgba(77,168,218,0.2)', color: COLORS.primaryLight }}>Vista previa</span>
          Así lo verá el colaborador. Las respuestas no se guardan.
        </p>
        <button onClick={onCerrar} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-white" style={{ background: 'rgba(255,255,255,0.1)' }}>Cerrar ✕</button>
      </div>
      {preguntas.length === 0 && (
        <p className="text-center mt-20" style={{ color: 'rgba(255,255,255,0.6)' }}>Esta encuesta todavía no tiene preguntas.</p>
      )}
      {preguntas.length > 0 && terminado && (
        <PantallaGracias anonima={encuesta.anonima !== false}>
          <div className="flex gap-3 justify-center mt-8">
            <button onClick={reiniciar} className="px-4 py-2 rounded-xl text-sm font-bold text-white" style={{ background: 'rgba(255,255,255,0.1)' }}>Volver a empezar</button>
            <button onClick={onCerrar} className="px-4 py-2 rounded-xl text-sm font-bold text-white" style={{ background: GRADIENT }}>Cerrar vista previa</button>
          </div>
        </PantallaGracias>
      )}
      {preguntas.length > 0 && !terminado && (
        <FormularioEncuesta key={ciclo} encuesta={encuesta} preguntas={preguntas} onTerminar={() => setTerminado(true)} />
      )}
    </div>
  );
}

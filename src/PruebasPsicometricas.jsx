import { useState, useMemo } from 'react';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  BarChart, Bar, XAxis, YAxis, Cell, Tooltip,
} from 'recharts';
import {
  Brain, Clock, ListChecks, Send, X, Users, Sparkles, Target, Puzzle, Eye, Heart,
  CheckCircle2, Hourglass, Mail, FlaskConical, Lock,
} from 'lucide-react';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';

// Módulo de pruebas psicométricas — DEMO.
// Todo lo que aparece aquí son datos de ejemplo con personas ficticias; nada se guarda.

const PRUEBAS = [
  {
    id: 'personalidad', nombre: 'Perfil de personalidad', modelo: 'Cinco grandes factores (modelo IPIP, de dominio público)',
    Icon: Sparkles, color: '#7C5CC4', minutos: 15, reactivos: 50, uso: ['Selección', 'Desarrollo'],
    mide: 'Apertura, responsabilidad, extraversión, amabilidad y estabilidad emocional.',
  },
  {
    id: 'disc', nombre: 'Estilo de comportamiento', modelo: 'Modelo DISC',
    Icon: Target, color: '#D1495B', minutos: 10, reactivos: 28, uso: ['Selección', 'Equipos'],
    mide: 'Dominancia, influencia, estabilidad y cumplimiento en el trabajo.',
  },
  {
    id: 'emocional', nombre: 'Inteligencia emocional', modelo: 'Autopercepción, autorregulación, empatía y relaciones',
    Icon: Heart, color: '#2F9E6E', minutos: 12, reactivos: 33, uso: ['Desarrollo', 'Liderazgo'],
    mide: 'Cómo la persona reconoce y maneja sus emociones y las de los demás.',
  },
  {
    id: 'razonamiento', nombre: 'Razonamiento lógico', modelo: 'Series, analogías y problemas numéricos',
    Icon: Puzzle, color: '#007cc7', minutos: 20, reactivos: 30, uso: ['Selección'],
    mide: 'Capacidad para resolver problemas nuevos y sacar conclusiones con datos.',
  },
  {
    id: 'atencion', nombre: 'Atención y concentración', modelo: 'Tarea de búsqueda visual con tiempo',
    Icon: Eye, color: '#D9A441', minutos: 8, reactivos: 40, uso: ['Selección', 'Puestos operativos'],
    mide: 'Rapidez y precisión para detectar detalles durante un tiempo sostenido.',
  },
];
const pruebaPorId = Object.fromEntries(PRUEBAS.map((p) => [p.id, p]));

// Personas ficticias para la demo.
const APLICACIONES_INICIALES = [
  { id: 1, persona: 'Andrea Solís Montes', tipo: 'Candidata', puesto: 'Analista de nómina', pruebas: ['personalidad', 'razonamiento', 'atencion'], estado: 'Completada', avance: 100, fecha: '2026-12-01' },
  { id: 2, persona: 'Luis Ortega Rivas', tipo: 'Colaborador', puesto: 'Coordinador de operaciones', pruebas: ['personalidad', 'disc', 'emocional'], estado: 'Completada', avance: 100, fecha: '2026-11-28' },
  { id: 3, persona: 'Mariana Pech Cano', tipo: 'Candidata', puesto: 'Ejecutiva comercial', pruebas: ['disc', 'emocional'], estado: 'En curso', avance: 50, fecha: '2026-12-09' },
  { id: 4, persona: 'Jorge Ibarra Lugo', tipo: 'Candidato', puesto: 'Monitorista', pruebas: ['atencion', 'razonamiento'], estado: 'Enviada', avance: 0, fecha: '2026-12-10' },
  { id: 5, persona: 'Sofía Duarte Leal', tipo: 'Colaboradora', puesto: 'Subgerente de RH', pruebas: ['emocional', 'personalidad'], estado: 'Completada', avance: 100, fecha: '2026-11-25' },
];

const RESULTADOS = {
  1: {
    resumen: 'Perfil analítico y ordenado, con buena tolerancia a tareas repetitivas. Ajuste alto para nómina: precisión y responsabilidad por encima del promedio.',
    ajuste: 86,
    personalidad: { Apertura: 58, Responsabilidad: 88, Extraversión: 41, Amabilidad: 72, 'Estabilidad emocional': 76 },
    razonamiento: 79, atencion: 91,
  },
  2: {
    resumen: 'Estilo directo y orientado a resultados, con buena lectura del equipo. Área de desarrollo: escucha activa en momentos de presión.',
    ajuste: 81,
    personalidad: { Apertura: 70, Responsabilidad: 78, Extraversión: 74, Amabilidad: 55, 'Estabilidad emocional': 68 },
    disc: { Dominancia: 78, Influencia: 62, Estabilidad: 38, Cumplimiento: 55 },
    emocional: { Autopercepción: 72, Autorregulación: 58, Empatía: 66, Relaciones: 75 },
  },
  5: {
    resumen: 'Alta empatía y manejo de relaciones; perfil sólido para acompañar procesos de gente. Fortalecer la toma de decisiones rápidas.',
    ajuste: 88,
    personalidad: { Apertura: 76, Responsabilidad: 80, Extraversión: 63, Amabilidad: 89, 'Estabilidad emocional': 71 },
    emocional: { Autopercepción: 84, Autorregulación: 77, Empatía: 92, Relaciones: 88 },
  },
};

const ESTADO_ESTILO = {
  Completada: { color: COLORS.success, Icon: CheckCircle2 },
  'En curso': { color: COLORS.primary, Icon: Hourglass },
  Enviada: { color: COLORS.subtext, Icon: Mail },
};

function Pestana({ activa, onClick, Icon, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap transition-all"
      style={activa ? { background: GRADIENT, color: '#fff', boxShadow: GRADIENT_SHADOW } : { backgroundColor: COLORS.base, color: COLORS.subtext, boxShadow: NEU_SMALL }}
    >
      <Icon size={15} /> {children}
    </button>
  );
}

function Medidor({ valor, color, etiqueta }) {
  return (
    <div className="rounded-2xl p-4" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
      <p className="text-xs font-semibold" style={{ color: COLORS.subtext }}>{etiqueta}</p>
      <p className="text-2xl font-extrabold mt-1" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>{valor}<span className="text-sm font-semibold" style={{ color: COLORS.subtext }}> / 100</span></p>
      <div className="h-2 rounded-full overflow-hidden mt-2" style={{ boxShadow: NEU_INSET }}>
        <div className="h-full rounded-full" style={{ width: `${valor}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}

function ModalAsignar({ prueba, onCerrar, onAsignar }) {
  const [persona, setPersona] = useState('');
  const [correo, setCorreo] = useState('');
  const [puesto, setPuesto] = useState('');
  const [error, setError] = useState('');
  const enviar = (e) => {
    e.preventDefault();
    if (!persona.trim() || !correo.trim()) { setError('Escribe el nombre y el correo de la persona.'); return; }
    onAsignar({ persona: persona.trim(), puesto: puesto.trim() || 'Sin puesto', correo: correo.trim() });
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: 'rgba(18,35,46,0.45)' }} onClick={onCerrar}>
      <form onSubmit={enviar} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-3xl p-6 q-anim" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: prueba.color }}>Asignar prueba</p>
            <h3 className="text-xl font-bold mt-1" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>{prueba.nombre}</h3>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="p-1.5 rounded-full" style={{ color: COLORS.subtext }}><X size={18} /></button>
        </div>
        <div className="flex flex-col gap-3">
          {[['Nombre de la persona', persona, setPersona, 'text', 'Nombre completo'], ['Correo', correo, setCorreo, 'email', 'persona@correo.com'], ['Puesto al que aplica o que ocupa', puesto, setPuesto, 'text', 'Opcional']].map(([etq, val, set, tipo, ph]) => (
            <label key={etq} className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold" style={{ color: COLORS.subtext }}>{etq}</span>
              <input type={tipo} value={val} placeholder={ph} onChange={(e) => { set(e.target.value); setError(''); }} className="px-4 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET, color: COLORS.text }} />
            </label>
          ))}
          {error && <p className="text-xs font-medium" style={{ color: COLORS.danger }}>{error}</p>}
          <p className="text-xs" style={{ color: COLORS.subtext }}>En la demo no se envía ningún correo; solo se agrega a la lista de aplicaciones.</p>
          <button type="submit" className="mt-1 flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
            <Send size={15} /> Asignar y enviar enlace
          </button>
        </div>
      </form>
    </div>
  );
}

export default function PruebasPsicometricas() {
  const [pestana, setPestana] = useState('catalogo');
  const [aplicaciones, setAplicaciones] = useState(APLICACIONES_INICIALES);
  const [asignando, setAsignando] = useState(null);
  const [seleccion, setSeleccion] = useState(1);
  const [aviso, setAviso] = useState('');

  const completadas = aplicaciones.filter((a) => a.estado === 'Completada' && RESULTADOS[a.id]);
  const actual = aplicaciones.find((a) => a.id === seleccion) || completadas[0];
  const res = actual ? RESULTADOS[actual.id] : null;

  const conteo = useMemo(() => ({
    total: aplicaciones.length,
    completadas: aplicaciones.filter((a) => a.estado === 'Completada').length,
    pendientes: aplicaciones.filter((a) => a.estado !== 'Completada').length,
  }), [aplicaciones]);

  const asignar = ({ persona, puesto }) => {
    const id = Date.now();
    setAplicaciones((lista) => [{ id, persona, tipo: 'Candidato', puesto, pruebas: [asignando.id], estado: 'Enviada', avance: 0, fecha: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10) }, ...lista]);
    setAviso(`Se asignó "${asignando.nombre}" a ${persona}.`);
    setAsignando(null);
    setPestana('aplicaciones');
    setTimeout(() => setAviso(''), 4000);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Aviso de demo */}
      <div className="flex items-start gap-3 rounded-2xl px-5 py-4" style={{ backgroundColor: '#FBEFD9', color: '#8A6212' }}>
        <FlaskConical size={18} className="shrink-0 mt-0.5" />
        <p className="text-sm"><strong>Versión demo.</strong> Las pruebas, personas y resultados son de ejemplo y nada se guarda. Sirve para validar cómo se vería el módulo antes de construirlo con datos reales.</p>
      </div>

      {/* Indicadores */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          ['Pruebas disponibles', PRUEBAS.length, ListChecks],
          ['Aplicaciones', conteo.total, Users],
          ['Completadas', conteo.completadas, CheckCircle2],
          ['Pendientes', conteo.pendientes, Hourglass],
        ].map(([etq, val, Icon]) => (
          <div key={etq} className="rounded-2xl p-4 flex items-center gap-3" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
            <span className="flex items-center justify-center rounded-xl w-10 h-10 shrink-0" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}><Icon size={18} color="#fff" /></span>
            <div>
              <p className="text-2xl font-extrabold leading-none" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>{val}</p>
              <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>{etq}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        <Pestana activa={pestana === 'catalogo'} onClick={() => setPestana('catalogo')} Icon={Brain}>Catálogo de pruebas</Pestana>
        <Pestana activa={pestana === 'aplicaciones'} onClick={() => setPestana('aplicaciones')} Icon={Send}>Aplicaciones</Pestana>
        <Pestana activa={pestana === 'resultados'} onClick={() => setPestana('resultados')} Icon={Target}>Resultados</Pestana>
      </div>

      {aviso && <p className="text-sm font-medium rounded-2xl px-4 py-3 q-anim" style={{ color: COLORS.success, backgroundColor: 'rgba(47,158,110,0.1)' }}>{aviso}</p>}

      {pestana === 'catalogo' && (
        <div key="catalogo" className="grid gap-5 q-anim" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          {PRUEBAS.map((p) => (
            <article key={p.id} className="rounded-3xl p-5 flex flex-col gap-3" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center rounded-2xl w-11 h-11 shrink-0" style={{ backgroundColor: `${p.color}1F`, color: p.color }}><p.Icon size={20} /></span>
                <div className="min-w-0">
                  <h3 className="font-bold leading-tight" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>{p.nombre}</h3>
                  <p className="text-xs mt-0.5" style={{ color: COLORS.subtext }}>{p.modelo}</p>
                </div>
              </div>
              <p className="text-sm" style={{ color: COLORS.text }}>{p.mide}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: COLORS.subtext }}>
                <span className="flex items-center gap-1"><Clock size={13} /> {p.minutos} min</span>
                <span className="flex items-center gap-1"><ListChecks size={13} /> {p.reactivos} reactivos</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.uso.map((u) => <span key={u} className="text-[11px] font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: `${p.color}14`, color: p.color }}>{u}</span>)}
              </div>
              <button type="button" onClick={() => setAsignando(p)} className="mt-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-bold" style={{ color: p.color, backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
                <Send size={14} /> Asignar a una persona
              </button>
            </article>
          ))}
        </div>
      )}

      {pestana === 'aplicaciones' && (
        <div key="aplicaciones" className="rounded-3xl p-2 sm:p-4 overflow-x-auto q-anim" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
          <table className="w-full text-sm" style={{ minWidth: 720 }}>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider" style={{ color: COLORS.subtext }}>
                <th className="px-3 py-3 font-semibold">Persona</th>
                <th className="px-3 py-3 font-semibold">Pruebas</th>
                <th className="px-3 py-3 font-semibold">Avance</th>
                <th className="px-3 py-3 font-semibold">Estado</th>
                <th className="px-3 py-3 font-semibold">Fecha</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {aplicaciones.map((a) => {
                const est = ESTADO_ESTILO[a.estado];
                return (
                  <tr key={a.id} style={{ borderTop: '1px solid rgba(18,35,46,0.06)' }}>
                    <td className="px-3 py-3">
                      <p className="font-semibold" style={{ color: COLORS.text }}>{a.persona}</p>
                      <p className="text-xs" style={{ color: COLORS.subtext }}>{a.tipo} · {a.puesto}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {a.pruebas.map((id) => { const p = pruebaPorId[id]; return <span key={id} title={p.nombre} className="flex items-center justify-center rounded-lg w-7 h-7" style={{ backgroundColor: `${p.color}1F`, color: p.color }}><p.Icon size={14} /></span>; })}
                      </div>
                    </td>
                    <td className="px-3 py-3" style={{ minWidth: 120 }}>
                      <div className="h-2 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}><div className="h-full rounded-full" style={{ width: `${a.avance}%`, background: GRADIENT }} /></div>
                      <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>{a.avance}%</p>
                    </td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: est.color }}><est.Icon size={14} /> {a.estado}</span></td>
                    <td className="px-3 py-3 text-xs" style={{ color: COLORS.subtext }}>{a.fecha}</td>
                    <td className="px-3 py-3 text-right">
                      {RESULTADOS[a.id] ? (
                        <button type="button" onClick={() => { setSeleccion(a.id); setPestana('resultados'); }} className="text-xs font-bold" style={{ color: COLORS.primary }}>Ver resultados</button>
                      ) : (
                        <span className="text-xs" style={{ color: COLORS.subtext }}>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pestana === 'resultados' && actual && res && (
        <div key={`res-${actual.id}`} className="flex flex-col gap-5 q-anim">
          <div className="flex flex-wrap gap-2">
            {completadas.map((a) => (
              <button key={a.id} type="button" onClick={() => setSeleccion(a.id)} aria-pressed={a.id === actual.id} className="px-4 py-2 rounded-2xl text-sm font-semibold" style={a.id === actual.id ? { background: GRADIENT, color: '#fff', boxShadow: GRADIENT_SHADOW } : { backgroundColor: COLORS.base, color: COLORS.subtext, boxShadow: NEU_SMALL }}>
                {a.persona}
              </button>
            ))}
          </div>

          <div className="rounded-3xl p-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
            <div className="flex flex-col gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.primary }}>{actual.tipo} · {actual.puesto}</p>
                <h3 className="text-2xl font-bold mt-1" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>{actual.persona}</h3>
              </div>
              <div className="rounded-2xl p-5 text-white" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
                <p className="text-xs font-semibold opacity-80">Ajuste al puesto</p>
                <p className="text-4xl font-extrabold mt-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{res.ajuste}%</p>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: COLORS.text }}>{res.resumen}</p>
              <div className="grid grid-cols-2 gap-3">
                {res.razonamiento != null && <Medidor etiqueta="Razonamiento lógico" valor={res.razonamiento} color={pruebaPorId.razonamiento.color} />}
                {res.atencion != null && <Medidor etiqueta="Atención" valor={res.atencion} color={pruebaPorId.atencion.color} />}
              </div>
              <p className="flex items-center gap-1.5 text-xs" style={{ color: COLORS.subtext }}><Lock size={12} /> Resultados confidenciales: solo los ven administradores.</p>
            </div>

            <div className="flex flex-col gap-6">
              <div>
                <p className="text-sm font-bold mb-1" style={{ color: COLORS.text }}>Perfil de personalidad</p>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer>
                    <RadarChart data={Object.entries(res.personalidad).map(([rasgo, valor]) => ({ rasgo, valor }))} outerRadius="72%">
                      <PolarGrid stroke="rgba(18,35,46,0.12)" />
                      <PolarAngleAxis dataKey="rasgo" tick={{ fontSize: 11, fill: COLORS.subtext }} />
                      <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                      <Radar dataKey="valor" stroke={pruebaPorId.personalidad.color} fill={pruebaPorId.personalidad.color} fillOpacity={0.28} isAnimationActive />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              {[['disc', 'Estilo de comportamiento (DISC)'], ['emocional', 'Inteligencia emocional']].filter(([k]) => res[k]).map(([k, titulo]) => (
                <div key={k}>
                  <p className="text-sm font-bold mb-2" style={{ color: COLORS.text }}>{titulo}</p>
                  <div style={{ height: 150 }}>
                    <ResponsiveContainer>
                      <BarChart data={Object.entries(res[k]).map(([factor, valor]) => ({ factor, valor }))} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <XAxis type="number" domain={[0, 100]} hide />
                        <YAxis type="category" dataKey="factor" width={110} tick={{ fontSize: 11, fill: COLORS.subtext }} axisLine={false} tickLine={false} />
                        <Tooltip cursor={{ fill: 'rgba(18,35,46,0.04)' }} formatter={(v) => [`${v} / 100`, 'Puntaje']} />
                        <Bar dataKey="valor" radius={[0, 8, 8, 0]} barSize={14}>
                          {Object.keys(res[k]).map((f) => <Cell key={f} fill={pruebaPorId[k].color} />)}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {asignando && <ModalAsignar prueba={asignando} onCerrar={() => setAsignando(null)} onAsignar={asignar} />}
    </div>
  );
}

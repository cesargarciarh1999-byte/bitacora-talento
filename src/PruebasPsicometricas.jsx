import { useState, useMemo } from 'react';
import {
  ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend,
} from 'recharts';
import {
  Clock, Send, Users, Target, Gamepad2, Clapperboard, ListChecks, MessagesSquare,
  CheckCircle2, Hourglass, Mail, FlaskConical, Lock, HardHat, Briefcase, UsersRound, Crown,
  PlayCircle, ShieldCheck, Sparkles, ArrowLeft, Eye, Trophy, Compass,
} from 'lucide-react';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';
import ExperienciaAtencion from './psicometria/ExperienciaAtencion';
import ExperienciaDiaPuesto, { COMPETENCIAS_TURNO } from './psicometria/ExperienciaDiaPuesto';

// Módulo de pruebas psicométricas — DEMO.
// Baterías por nivel del puesto, experiencias interactivas y comparación contra el perfil ideal.
// Todo son datos de ejemplo con personas ficticias; nada se guarda.

const FORMATOS = {
  juego: { etiqueta: 'Minijuego', Icon: Gamepad2 },
  simulacion: { etiqueta: 'Simulación', Icon: Clapperboard },
  cuestionario: { etiqueta: 'Cuestionario', Icon: ListChecks },
  entrevista: { etiqueta: 'Entrevista guiada', Icon: MessagesSquare },
};

const BATERIAS = [
  {
    id: 'operativo', nivel: 'Operativo', ejemplos: 'Monitorista, chofer, auxiliar', Icon: HardHat, color: '#2BA7B8', jugable: true,
    objetivo: 'Confiabilidad, atención y buen juicio en el día a día.',
    instrumentos: [
      { nombre: 'Torre de control', mide: 'Atención sostenida y precisión', formato: 'juego', minutos: 2 },
      { nombre: 'Un día como monitorista', mide: 'Juicio, seguridad, comunicación y equipo', formato: 'simulacion', minutos: 5 },
      { nombre: 'Estilo de trabajo', mide: 'Responsabilidad y estabilidad (IPIP)', formato: 'cuestionario', minutos: 6 },
    ],
  },
  {
    id: 'especialista', nivel: 'Administrativo / especialista', ejemplos: 'Analista, coordinador, reclutador', Icon: Briefcase, color: '#007cc7',
    objetivo: 'Razonamiento, organización y forma de trabajar.',
    instrumentos: [
      { nombre: 'Razonamiento interactivo', mide: 'Lógica y datos numéricos', formato: 'juego', minutos: 10 },
      { nombre: 'Bandeja de entrada', mide: 'Priorización y organización', formato: 'simulacion', minutos: 12 },
      { nombre: 'Perfil de personalidad', mide: 'Cinco grandes factores (IPIP)', formato: 'cuestionario', minutos: 12 },
    ],
  },
  {
    id: 'mandos', nivel: 'Mandos medios', ejemplos: 'Subgerente, gerente de área', Icon: UsersRound, color: '#7C5CC4',
    objetivo: 'Liderar personas, manejar conflictos y regular emociones.',
    instrumentos: [
      { nombre: 'Conversaciones difíciles', mide: 'Liderazgo y manejo de conflicto', formato: 'simulacion', minutos: 15 },
      { nombre: 'Inteligencia emocional', mide: 'Autorregulación y empatía', formato: 'cuestionario', minutos: 10 },
      { nombre: 'Perfil de personalidad', mide: 'Cinco grandes factores (IPIP)', formato: 'cuestionario', minutos: 12 },
    ],
  },
  {
    id: 'directivos', nivel: 'Directivos', ejemplos: 'Director, subdirector', Icon: Crown, color: '#243A85',
    objetivo: 'Visión estratégica, valores y cómo actúa bajo presión.',
    instrumentos: [
      { nombre: 'Caso de negocio', mide: 'Visión y toma de decisiones', formato: 'simulacion', minutos: 30 },
      { nombre: 'Personalidad y valores', mide: 'Motivadores y riesgos bajo presión', formato: 'cuestionario', minutos: 20 },
      { nombre: 'Entrevista estructurada', mide: 'Evidencia de logros y liderazgo', formato: 'entrevista', minutos: 45 },
    ],
  },
];
const bateriaPorId = Object.fromEntries(BATERIAS.map((b) => [b.id, b]));

// Perfil ideal del puesto "Monitorista": rango esperado por competencia (calibrado con quienes mejor rinden).
const PERFIL_MONITORISTA = {
  puesto: 'Monitorista',
  calibrado: 'Calibrado con 8 monitoristas de alto desempeño (ejemplo)',
  competencias: {
    Atención: [70, 95],
    'Juicio y prioridades': [65, 90],
    Seguridad: [70, 95],
    Comunicación: [55, 85],
    'Trabajo en equipo': [55, 85],
  },
};

function ajusteAlPerfil(resultados, perfil) {
  const claves = Object.keys(perfil.competencias);
  const parciales = claves.map((c) => {
    const v = resultados[c] ?? 0;
    const [min, max] = perfil.competencias[c];
    if (v >= min && v <= max) return 1;
    if (v > max) return 0.95;
    return Math.max(0, 1 - (min - v) / 30); // cada punto por debajo del mínimo pesa
  });
  return Math.round((parciales.reduce((a, b) => a + b, 0) / claves.length) * 100);
}

// Personas ficticias para la demo.
const APLICACIONES_INICIALES = [
  { id: 1, persona: 'Jorge Ibarra Lugo', tipo: 'Candidato', puesto: 'Monitorista', bateria: 'operativo', estado: 'Completada', avance: 100, fecha: '2026-12-02',
    resultados: { Atención: 88, 'Juicio y prioridades': 79, Seguridad: 84, Comunicación: 51, 'Trabajo en equipo': 70 } },
  { id: 2, persona: 'Daniela Fuentes Ríos', tipo: 'Candidata', puesto: 'Monitorista', bateria: 'operativo', estado: 'Completada', avance: 100, fecha: '2026-12-03',
    resultados: { Atención: 61, 'Juicio y prioridades': 58, Seguridad: 66, Comunicación: 81, 'Trabajo en equipo': 77 } },
  { id: 3, persona: 'Andrea Solís Montes', tipo: 'Candidata', puesto: 'Analista de nómina', bateria: 'especialista', estado: 'En curso', avance: 60, fecha: '2026-12-09' },
  { id: 4, persona: 'Luis Ortega Rivas', tipo: 'Colaborador', puesto: 'Subgerente de operaciones', bateria: 'mandos', estado: 'Enviada', avance: 0, fecha: '2026-12-11' },
];

const ESTADO_ESTILO = {
  Completada: { color: COLORS.success, Icon: CheckCircle2 },
  'En curso': { color: COLORS.primary, Icon: Hourglass },
  Enviada: { color: COLORS.subtext, Icon: Mail },
};

const boton = { background: GRADIENT, boxShadow: GRADIENT_SHADOW };
const panel = { backgroundColor: COLORS.base, boxShadow: NEU_RAISED };
const titulo = { color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" };

function Pestana({ activa, onClick, Icon, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa}
      className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap transition-all"
      style={activa ? { ...boton, color: '#fff' } : { backgroundColor: COLORS.base, color: COLORS.subtext, boxShadow: NEU_SMALL }}>
      <Icon size={15} /> {children}
    </button>
  );
}

// Barras contra el rango ideal del puesto.
function BarrasContraPerfil({ resultados, perfil, color }) {
  return (
    <div className="flex flex-col gap-3.5">
      {Object.entries(perfil.competencias).map(([c, [min, max]]) => {
        const v = resultados[c] ?? 0;
        const dentro = v >= min && v <= max;
        return (
          <div key={c}>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="font-semibold" style={{ color: COLORS.text }}>{c}</span>
              <span className="font-bold tabular-nums" style={{ color: dentro || v > max ? COLORS.success : COLORS.warning }}>{v}</span>
            </div>
            <div className="relative h-3 rounded-full" style={{ boxShadow: NEU_INSET }}>
              <div className="absolute top-0.5 bottom-0.5 left-0.5 rounded-full transition-all duration-700" style={{ width: `calc(${v}% - 4px)`, backgroundColor: color, opacity: 0.85 }} />
              <div className="absolute -top-1 -bottom-1 rounded-md" style={{ left: `${min}%`, width: `${max - min}%`, border: '2px solid #2F9E6E', backgroundColor: 'rgba(47,158,110,0.12)' }} title={`Rango ideal: ${min}–${max}`} />
            </div>
          </div>
        );
      })}
      <p className="flex items-center gap-2 text-[11px]" style={{ color: COLORS.subtext }}>
        <span className="inline-block w-5 h-3 rounded" style={{ border: '2px solid #2F9E6E', backgroundColor: 'rgba(47,158,110,0.12)' }} /> Rango ideal del puesto · {perfil.calibrado}
      </p>
    </div>
  );
}

// Recorrido completo del candidato: consentimiento → minijuego → simulación → reporte.
function RecorridoCandidato({ onCerrar, onCompletar }) {
  const [paso, setPaso] = useState('consentimiento');
  const [acepta, setAcepta] = useState(false);
  const [error, setError] = useState('');
  const [atencion, setAtencion] = useState(null);
  const [turno, setTurno] = useState(null);
  const [vista, setVista] = useState('candidato');

  const resultados = useMemo(() => (atencion && turno ? { Atención: atencion.total, ...turno } : null), [atencion, turno]);
  const ajuste = resultados ? ajusteAlPerfil(resultados, PERFIL_MONITORISTA) : 0;
  const pasos = ['consentimiento', 'atencion', 'turno', 'reporte'];
  const idx = pasos.indexOf(paso);

  const fortalezas = resultados ? Object.entries(resultados).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => k) : [];
  const aDesarrollar = resultados ? Object.entries(resultados).sort((a, b) => a[1] - b[1])[0][0] : '';

  return (
    <div className="rounded-3xl p-5 sm:p-7 q-anim" style={panel}>
      <div className="flex items-center justify-between gap-3 mb-5">
        <button type="button" onClick={onCerrar} className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: COLORS.subtext }}><ArrowLeft size={15} /> Volver a baterías</button>
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: bateriaPorId.operativo.color }}>Batería operativa · Monitorista</span>
      </div>

      <div className="flex gap-1.5 mb-6" aria-hidden="true">
        {pasos.map((p, i) => <div key={p} className="h-1 flex-1 rounded-full transition-all duration-500" style={{ background: i <= idx ? GRADIENT : 'rgba(18,35,46,0.1)' }} />)}
      </div>

      <div className="max-w-2xl mx-auto">
        {paso === 'consentimiento' && (
          <div className="flex flex-col gap-5 q-anim">
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center rounded-2xl w-12 h-12" style={boton}><ShieldCheck size={22} color="#fff" /></span>
              <div>
                <h3 className="text-xl font-bold" style={titulo}>Antes de empezar</h3>
                <p className="text-sm" style={{ color: COLORS.subtext }}>Unos 7 minutos · 2 actividades · desde tu celular o computadora</p>
              </div>
            </div>
            <ul className="flex flex-col gap-2 text-sm" style={{ color: COLORS.text }}>
              <li className="flex gap-2"><Gamepad2 size={16} className="shrink-0 mt-0.5" color={COLORS.primary} /> Un minijuego de atención: <strong>Torre de control</strong>.</li>
              <li className="flex gap-2"><Clapperboard size={16} className="shrink-0 mt-0.5" color={COLORS.primary} /> Una simulación: <strong>un día como monitorista</strong>.</li>
              <li className="flex gap-2"><Trophy size={16} className="shrink-0 mt-0.5" color={COLORS.primary} /> Al final recibes un reporte con tus fortalezas.</li>
            </ul>
            <label className="flex items-start gap-3 rounded-2xl p-4 cursor-pointer" style={{ boxShadow: NEU_INSET }}>
              <input type="checkbox" checked={acepta} onChange={(e) => { setAcepta(e.target.checked); setError(''); }} className="mt-1 w-4 h-4 accent-sky-600" />
              <span className="text-sm" style={{ color: COLORS.text }}>
                Acepto que mis resultados se usen solo para este proceso de selección, que únicamente los vea el equipo de Recursos Humanos y que pueda pedir su eliminación. Leí el aviso de privacidad.
              </span>
            </label>
            {error && <p className="text-xs font-medium" style={{ color: COLORS.danger }}>{error}</p>}
            <button type="button" onClick={() => (acepta ? setPaso('atencion') : setError('Para continuar, marca que aceptas el uso de tus resultados.'))} className="self-start flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white" style={boton}>
              <PlayCircle size={16} /> Comenzar
            </button>
          </div>
        )}

        {paso === 'atencion' && <ExperienciaAtencion onTerminar={(r) => { setAtencion(r); setPaso('turno'); }} />}
        {paso === 'turno' && <ExperienciaDiaPuesto onTerminar={(r) => { setTurno(r); setPaso('reporte'); }} />}

        {paso === 'reporte' && resultados && (
          <div className="flex flex-col gap-5 q-anim">
            <div className="flex gap-2 self-center">
              <Pestana activa={vista === 'candidato'} onClick={() => setVista('candidato')} Icon={Sparkles}>Lo que ve el candidato</Pestana>
              <Pestana activa={vista === 'reclutador'} onClick={() => setVista('reclutador')} Icon={Eye}>Lo que ve RH</Pestana>
            </div>

            {vista === 'candidato' ? (
              <div className="flex flex-col items-center text-center gap-4">
                <span className="flex items-center justify-center rounded-3xl w-16 h-16" style={boton}><Trophy size={30} color="#fff" /></span>
                <h3 className="text-2xl font-bold" style={titulo}>¡Gracias por completar tu evaluación!</h3>
                <p className="text-sm max-w-md" style={{ color: COLORS.subtext }}>Esto es lo que aprendimos de tu forma de trabajar. No es una calificación: son pistas para que sigas creciendo.</p>
                <div className="grid sm:grid-cols-2 gap-3 w-full text-left">
                  <div className="rounded-2xl p-4" style={{ backgroundColor: 'rgba(47,158,110,0.08)' }}>
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.success }}>Tus fortalezas</p>
                    {fortalezas.map((f) => <p key={f} className="text-sm font-semibold mt-1.5" style={{ color: COLORS.text }}>{f}</p>)}
                  </div>
                  <div className="rounded-2xl p-4" style={{ backgroundColor: 'rgba(0,124,199,0.08)' }}>
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.primary }}>Para seguir creciendo</p>
                    <p className="text-sm font-semibold mt-1.5" style={{ color: COLORS.text }}>{aDesarrollar}</p>
                    <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>Practícalo en situaciones del día a día: es una habilidad que se entrena.</p>
                  </div>
                </div>
                <p className="text-xs" style={{ color: COLORS.subtext }}>El equipo de Recursos Humanos te contactará para los siguientes pasos.</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-[auto_1fr] items-start">
                <div className="rounded-2xl p-5 text-white text-center" style={boton}>
                  <p className="text-xs font-semibold opacity-80">Ajuste al perfil</p>
                  <p className="text-4xl font-extrabold mt-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{ajuste}%</p>
                  <p className="text-[11px] opacity-80 mt-1">{PERFIL_MONITORISTA.puesto}</p>
                </div>
                <BarrasContraPerfil resultados={resultados} perfil={PERFIL_MONITORISTA} color={bateriaPorId.operativo.color} />
                <p className="md:col-span-2 text-xs" style={{ color: COLORS.subtext }}>
                  Atención: precisión {atencion.precision} · rapidez {atencion.rapidez}. Usa el ajuste como apoyo para la entrevista, no como única decisión.
                </p>
              </div>
            )}

            <div className="flex justify-center gap-3 flex-wrap">
              <button type="button" onClick={() => onCompletar(resultados)} className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white" style={boton}>
                <CheckCircle2 size={16} /> Guardar en Aplicaciones (demo)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PruebasPsicometricas() {
  const [pestana, setPestana] = useState('baterias');
  const [aplicaciones, setAplicaciones] = useState(APLICACIONES_INICIALES);
  const [jugando, setJugando] = useState(false);
  const [seleccion, setSeleccion] = useState(1);
  const [aviso, setAviso] = useState('');

  const completadas = aplicaciones.filter((a) => a.resultados);
  const actual = completadas.find((a) => a.id === seleccion) || completadas[0];

  const conteo = {
    baterias: BATERIAS.length,
    total: aplicaciones.length,
    completadas: aplicaciones.filter((a) => a.estado === 'Completada').length,
    pendientes: aplicaciones.filter((a) => a.estado !== 'Completada').length,
  };

  const completarRecorrido = (resultados) => {
    const id = Date.now();
    setAplicaciones((l) => [{ id, persona: 'Tú (prueba de la demo)', tipo: 'Candidato', puesto: 'Monitorista', bateria: 'operativo', estado: 'Completada', avance: 100, fecha: new Date().toISOString().slice(0, 10), resultados }, ...l]);
    setSeleccion(id);
    setJugando(false);
    setPestana('resultados');
    setAviso('Tu recorrido se agregó a Aplicaciones. Así se vería en el reporte de RH.');
    setTimeout(() => setAviso(''), 5000);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-3 rounded-2xl px-5 py-4" style={{ backgroundColor: '#FBEFD9', color: '#8A6212' }}>
        <FlaskConical size={18} className="shrink-0 mt-0.5" />
        <p className="text-sm"><strong>Versión demo.</strong> Las baterías, personas y resultados son de ejemplo y nada se guarda. La batería operativa sí se puede jugar completa.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[['Baterías por nivel', conteo.baterias, ListChecks], ['Aplicaciones', conteo.total, Users], ['Completadas', conteo.completadas, CheckCircle2], ['Pendientes', conteo.pendientes, Hourglass]].map(([etq, val, Icon]) => (
          <div key={etq} className="rounded-2xl p-4 flex items-center gap-3" style={panel}>
            <span className="flex items-center justify-center rounded-xl w-10 h-10 shrink-0" style={boton}><Icon size={18} color="#fff" /></span>
            <div>
              <p className="text-2xl font-extrabold leading-none" style={titulo}>{val}</p>
              <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>{etq}</p>
            </div>
          </div>
        ))}
      </div>

      {!jugando && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <Pestana activa={pestana === 'baterias'} onClick={() => setPestana('baterias')} Icon={Compass}>Baterías por nivel</Pestana>
          <Pestana activa={pestana === 'aplicaciones'} onClick={() => setPestana('aplicaciones')} Icon={Send}>Aplicaciones</Pestana>
          <Pestana activa={pestana === 'resultados'} onClick={() => setPestana('resultados')} Icon={Target}>Resultados</Pestana>
        </div>
      )}

      {aviso && <p className="text-sm font-medium rounded-2xl px-4 py-3 q-anim" style={{ color: COLORS.success, backgroundColor: 'rgba(47,158,110,0.1)' }}>{aviso}</p>}

      {jugando && <RecorridoCandidato onCerrar={() => setJugando(false)} onCompletar={completarRecorrido} />}

      {!jugando && pestana === 'baterias' && (
        <div key="baterias" className="grid gap-5 q-anim" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
          {BATERIAS.map((b) => {
            const minutos = b.instrumentos.reduce((a, i) => a + i.minutos, 0);
            return (
              <article key={b.id} className="rounded-3xl p-5 flex flex-col gap-4 relative overflow-hidden" style={panel}>
                <span className="absolute left-0 top-0 right-0 h-1" style={{ backgroundColor: b.color }} />
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center rounded-2xl w-12 h-12 shrink-0" style={{ backgroundColor: `${b.color}1F`, color: b.color }}><b.Icon size={22} /></span>
                  <div className="min-w-0">
                    <h3 className="font-bold leading-tight" style={titulo}>{b.nivel}</h3>
                    <p className="text-xs mt-0.5" style={{ color: COLORS.subtext }}>{b.ejemplos}</p>
                  </div>
                </div>
                <p className="text-sm" style={{ color: COLORS.text }}>{b.objetivo}</p>
                <ol className="flex flex-col gap-2">
                  {b.instrumentos.map((ins, i) => {
                    const F = FORMATOS[ins.formato];
                    return (
                      <li key={ins.nombre} className="flex items-center gap-3 rounded-2xl px-3 py-2.5" style={{ boxShadow: NEU_INSET }}>
                        <span className="text-xs font-bold w-4 text-center self-start mt-0.5" style={{ color: b.color }}>{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold leading-snug" style={{ color: COLORS.text }}>{ins.nombre}</p>
                          <p className="text-[11px] leading-snug mt-0.5" style={{ color: COLORS.subtext }}>{ins.mide}</p>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1.5" style={{ backgroundColor: `${b.color}14`, color: b.color }}><F.Icon size={11} /> {F.etiqueta} · {ins.minutos} min</span>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <div className="flex items-center justify-between flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: COLORS.subtext }}>
                  <span className="flex items-center gap-1 whitespace-nowrap"><Clock size={13} /> ~{minutos} min en total</span>
                  <span className="flex items-center gap-1 whitespace-nowrap"><Target size={13} /> Contra perfil ideal</span>
                </div>
                {b.jugable ? (
                  <button type="button" onClick={() => setJugando(true)} className="mt-auto flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-sm font-bold text-white" style={boton}>
                    <PlayCircle size={16} /> Vivir la experiencia del candidato
                  </button>
                ) : (
                  <p className="mt-auto text-center text-xs font-semibold py-3 rounded-2xl" style={{ color: COLORS.subtext, boxShadow: NEU_INSET }}>Experiencia en diseño</p>
                )}
              </article>
            );
          })}
        </div>
      )}

      {!jugando && pestana === 'aplicaciones' && (
        <div key="aplicaciones" className="rounded-3xl p-2 sm:p-4 overflow-x-auto q-anim" style={panel}>
          <table className="w-full text-sm" style={{ minWidth: 720 }}>
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider" style={{ color: COLORS.subtext }}>
                <th className="px-3 py-3 font-semibold">Persona</th>
                <th className="px-3 py-3 font-semibold">Batería</th>
                <th className="px-3 py-3 font-semibold">Avance</th>
                <th className="px-3 py-3 font-semibold">Estado</th>
                <th className="px-3 py-3 font-semibold">Fecha</th>
                <th className="px-3 py-3" />
              </tr>
            </thead>
            <tbody>
              {aplicaciones.map((a) => {
                const est = ESTADO_ESTILO[a.estado];
                const b = bateriaPorId[a.bateria];
                return (
                  <tr key={a.id} style={{ borderTop: '1px solid rgba(18,35,46,0.06)' }}>
                    <td className="px-3 py-3">
                      <p className="font-semibold" style={{ color: COLORS.text }}>{a.persona}</p>
                      <p className="text-xs" style={{ color: COLORS.subtext }}>{a.tipo} · {a.puesto}</p>
                    </td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full" style={{ backgroundColor: `${b.color}14`, color: b.color }}><b.Icon size={13} /> {b.nivel}</span></td>
                    <td className="px-3 py-3" style={{ minWidth: 120 }}>
                      <div className="h-2 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}><div className="h-full rounded-full" style={{ width: `${a.avance}%`, background: GRADIENT }} /></div>
                      <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>{a.avance}%</p>
                    </td>
                    <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: est.color }}><est.Icon size={14} /> {a.estado}</span></td>
                    <td className="px-3 py-3 text-xs" style={{ color: COLORS.subtext }}>{a.fecha}</td>
                    <td className="px-3 py-3 text-right">
                      {a.resultados ? (
                        <button type="button" onClick={() => { setSeleccion(a.id); setPestana('resultados'); }} className="text-xs font-bold" style={{ color: COLORS.primary }}>Ver resultados</button>
                      ) : <span className="text-xs" style={{ color: COLORS.subtext }}>—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!jugando && pestana === 'resultados' && actual && (
        <div key={`res-${actual.id}`} className="flex flex-col gap-5 q-anim">
          <div className="flex flex-wrap gap-2">
            {completadas.map((a) => (
              <button key={a.id} type="button" onClick={() => setSeleccion(a.id)} aria-pressed={a.id === actual.id} className="px-4 py-2 rounded-2xl text-sm font-semibold"
                style={a.id === actual.id ? { ...boton, color: '#fff' } : { backgroundColor: COLORS.base, color: COLORS.subtext, boxShadow: NEU_SMALL }}>
                {a.persona}
              </button>
            ))}
          </div>

          <div className="rounded-3xl p-6 grid gap-8 lg:grid-cols-2" style={panel}>
            <div className="flex flex-col gap-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider" style={{ color: bateriaPorId[actual.bateria].color }}>{actual.tipo} · {actual.puesto}</p>
                <h3 className="text-2xl font-bold mt-1" style={titulo}>{actual.persona}</h3>
              </div>
              <div className="flex items-center gap-4">
                <div className="rounded-2xl px-6 py-4 text-white" style={boton}>
                  <p className="text-xs font-semibold opacity-80">Ajuste al perfil</p>
                  <p className="text-4xl font-extrabold" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{ajusteAlPerfil(actual.resultados, PERFIL_MONITORISTA)}%</p>
                </div>
                <p className="text-sm" style={{ color: COLORS.subtext }}>Comparado con el perfil ideal de <strong style={{ color: COLORS.text }}>{PERFIL_MONITORISTA.puesto}</strong>, calibrado con quienes mejor rinden hoy en ese puesto.</p>
              </div>
              <BarrasContraPerfil resultados={actual.resultados} perfil={PERFIL_MONITORISTA} color={bateriaPorId[actual.bateria].color} />
              <p className="flex items-center gap-1.5 text-xs" style={{ color: COLORS.subtext }}><Lock size={12} /> Resultados confidenciales: solo los ven administradores y con consentimiento del candidato.</p>
            </div>
            <div>
              <p className="text-sm font-bold mb-1" style={{ color: COLORS.text }}>Candidato vs. perfil ideal</p>
              <div style={{ height: 320 }}>
                <ResponsiveContainer>
                  <RadarChart outerRadius="70%" data={Object.entries(PERFIL_MONITORISTA.competencias).map(([c, [min, max]]) => ({ c, ideal: Math.round((min + max) / 2), persona: actual.resultados[c] ?? 0 }))}>
                    <PolarGrid stroke="rgba(18,35,46,0.12)" />
                    <PolarAngleAxis dataKey="c" tick={{ fontSize: 11, fill: COLORS.subtext }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                    <Radar name="Perfil ideal" dataKey="ideal" stroke="#5C7A8A" fill="#5C7A8A" fillOpacity={0.08} strokeDasharray="5 4" strokeWidth={2} />
                    <Radar name={actual.persona} dataKey="persona" stroke={bateriaPorId[actual.bateria].color} fill={bateriaPorId[actual.bateria].color} fillOpacity={0.3} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

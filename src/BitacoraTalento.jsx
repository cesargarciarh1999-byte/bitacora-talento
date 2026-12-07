import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { COLORS, GRADIENT, GRADIENT_DARK, NEU_RAISED, NEU_SMALL, NEU_INSET, GRADIENT_SHADOW } from './tema';
import AsistenteEncuesta from './AsistenteEncuesta';
import { VistaPreviaEncuesta } from './FormularioEncuesta';
import PanelEncuesta, { EstadoBadge, estadoEfectivo } from './PanelEncuesta';
import ResultadosEncuesta from './ResultadosEncuesta';
import AnalisisEncuesta from './AnalisisEncuesta';
import CrearContrasena from './CrearContrasena';
import OrganigramaColaboradores from './OrganigramaColaboradores';
import PruebasPsicometricas from './PruebasPsicometricas';
import LogoMicelio from './LogoMicelio';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ComposedChart, Line, ScatterChart, Scatter, Cell, ReferenceArea, PieChart, Pie,
} from 'recharts';
import {
  LayoutGrid, ClipboardList, Brain, LineChart as LineChartIcon, Send,
  CircleCheck, Clock, AlertTriangle, Users, TrendingUp,
  ChevronLeft, Grid3x3, Waves, Building2, BarChart2,
  Plus, Trash2, Eye, X, ArrowLeft, ArrowRight, Shield,
  HeartPulse, Activity, ShieldAlert, ChevronDown, Copy, DatabaseBackup, KeyRound, UserRound, RefreshCw,
} from 'lucide-react';


const COMPETENCIES = ['Comunicación', 'Liderazgo', 'Trabajo en equipo', 'Resolución de problemas', 'Adaptabilidad', 'Productividad'];

const AREAS = [
  { id: 'Comercial', departamentos: ['Ventas', 'Marketing'] },
  { id: 'Tecnología', departamentos: ['Desarrollo', 'Soporte'] },
  { id: 'Operaciones', departamentos: ['Logística', 'Atención al cliente'] },
];
const AREA_AXIS_COLORS = { Comercial: COLORS.warning, 'Tecnología': COLORS.primary, Operaciones: COLORS.success };
function seededScores(seed) {
  const scores = {};
  let s = seed;
  COMPETENCIES.forEach((c) => {
    s = (s * 9301 + 49297) % 233280;
    scores[c] = +(4 + (s / 233280) * 6).toFixed(1);
  });
  return scores;
}

const initialEvaluations = [
  { id: 1, employeeId: 1, type: 'Jefe-colaborador', sentDate: '2026-05-20', dueDate: '2026-06-10', status: 'Completada', scores: seededScores(11) },
  { id: 2, employeeId: 2, type: 'Autoevaluación', sentDate: '2026-06-15', dueDate: '2026-07-01', status: 'Pendiente', scores: null },
  { id: 3, employeeId: 3, type: '360°', sentDate: '2026-06-01', dueDate: '2026-06-25', status: 'Completada', scores: seededScores(23) },
  { id: 4, employeeId: 4, type: 'Jefe-colaborador', sentDate: '2026-05-15', dueDate: '2026-06-05', status: 'Vencida', scores: null },
  { id: 5, employeeId: 5, type: 'Autoevaluación', sentDate: '2026-06-20', dueDate: '2026-07-10', status: 'Pendiente', scores: null },
  { id: 6, employeeId: 6, type: '360°', sentDate: '2026-05-28', dueDate: '2026-06-18', status: 'Completada', scores: seededScores(37) },
  { id: 7, employeeId: 7, type: 'Jefe-colaborador', sentDate: '2026-06-22', dueDate: '2026-07-05', status: 'Pendiente', scores: null },
  { id: 8, employeeId: 8, type: 'Autoevaluación', sentDate: '2026-05-25', dueDate: '2026-06-12', status: 'Completada', scores: seededScores(41) },
  { id: 9, employeeId: 3, type: 'Jefe-colaborador', sentDate: '2026-03-02', dueDate: '2026-03-20', status: 'Completada', scores: seededScores(53) },
  { id: 10, employeeId: 1, type: 'Autoevaluación', sentDate: '2026-02-10', dueDate: '2026-02-25', status: 'Completada', scores: seededScores(61) },
  { id: 11, employeeId: 9, type: 'Jefe-colaborador', sentDate: '2026-05-10', dueDate: '2026-05-30', status: 'Completada', scores: seededScores(67) },
  { id: 12, employeeId: 10, type: 'Autoevaluación', sentDate: '2026-04-18', dueDate: '2026-05-05', status: 'Completada', scores: seededScores(79) },
];

const DIMENSIONES_CLIMA = [
  { dimension: 'Trabajo en Equipo', score: 78 },
  { dimension: 'Bienestar Laboral', score: 72 },
  { dimension: 'Cultura Organizacional', score: 68 },
  { dimension: 'Comunicación', score: 61 },
  { dimension: 'Reconocimiento', score: 55 },
  { dimension: 'Compromiso Organizacional', score: 52 },
  { dimension: 'Liderazgo', score: 48 },
  { dimension: 'Desarrollo Profesional', score: 44 },
  { dimension: 'Recursos de Trabajo', score: 38 },
  { dimension: 'Seguridad y Confianza', score: 34 },
  { dimension: 'Equidad y Respeto', score: 27 },
  { dimension: 'Claridad Organizacional', score: 22 },
];
function climaTier(score) {
  if (score >= 65) return { label: 'Fortaleza', color: COLORS.success, bg: COLORS.successSoft };
  if (score >= 50) return { label: 'Positivo', color: COLORS.warning, bg: COLORS.warningSoft };
  if (score >= 30) return { label: 'En riesgo', color: '#E08A4D', bg: '#FBE7D6' };
  return { label: 'Crítico', color: COLORS.danger, bg: COLORS.dangerSoft };
}
const CLIMA_INDICE_ANTERIOR = 46;
const CLIMA_PARTICIPACION = 87;
const TIER_META = [
  { label: 'Fortaleza', color: COLORS.success, bg: COLORS.successSoft },
  { label: 'Positivo', color: COLORS.warning, bg: COLORS.warningSoft },
  { label: 'En riesgo', color: '#E08A4D', bg: '#FBE7D6' },
  { label: 'Crítico', color: COLORS.danger, bg: COLORS.dangerSoft },
];
const CLIMA_TIER_COUNTS = { Fortaleza: 0, Positivo: 0, 'En riesgo': 0, 'Crítico': 0 };
DIMENSIONES_CLIMA.forEach((d) => { CLIMA_TIER_COUNTS[climaTier(d.score).label] += 1; });

function seededPoint(seed, base) {
  let s = seed;
  s = (s * 9301 + 49297) % 233280;
  const x = +(base + ((s / 233280) - 0.5) * 3).toFixed(1);
  s = (s * 9301 + 49297) % 233280;
  const y = +(base + 0.3 + ((s / 233280) - 0.5) * 3).toFixed(1);
  return { x: Math.min(10, Math.max(4, x)), y: Math.min(10, Math.max(4, y)) };
}
const AREA_BASE_SATISFACCION = { Comercial: 5.6, 'Tecnología': 7.4, Operaciones: 6.3 };
const CLIMA_SCATTER = AREAS.map((a, idx) => ({
  area: a.id,
  color: AREA_AXIS_COLORS[a.id],
  points: Array.from({ length: 12 }, (_, i) => seededPoint((idx + 1) * 97 + i * 13, AREA_BASE_SATISFACCION[a.id])),
}));
const CLIMA_BAR_DATA = CLIMA_SCATTER.map((g) => ({
  area: g.area,
  promedio: +(g.points.reduce((a, p) => a + p.x, 0) / g.points.length).toFixed(1),
}));

const PULSE_STATS = { total: 524, positivo: 14.69, negativo: 20.04, neutro: 65.27 };
const PULSE_DONUT_DATA = [
  { name: 'Positivo', value: PULSE_STATS.positivo, color: COLORS.success },
  { name: 'Negativo', value: PULSE_STATS.negativo, color: COLORS.danger },
  { name: 'Neutro', value: PULSE_STATS.neutro, color: '#E08A4D' },
];
const PULSE_MONTHS = ['Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre'];
const PULSE_WEEKDAYS = ['Do', 'Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sa'];
function buildPulseCalendar() {
  let seed = 7;
  const rand = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const weeks = [];
  PULSE_MONTHS.forEach((month) => {
    for (let w = 0; w < 4; w++) {
      const days = [];
      for (let d = 0; d < 7; d++) {
        let filled = true;
        if (d === 6) filled = rand() < 0.08;
        else if (d === 0) filled = rand() < 0.1;
        if (!filled) { days.push(null); continue; }
        const r = rand();
        days.push(r < 0.15 ? 'positivo' : r < 0.35 ? 'negativo' : 'neutro');
      }
      weeks.push({ days, monthLabel: w === 0 ? month : null });
    }
  });
  return weeks;
}
const PULSE_CALENDAR = buildPulseCalendar();

const RISK_USERS_TOTAL = 58;
function seededRiskPoint(seed) {
  let s = seed;
  s = (s * 9301 + 49297) % 233280; const r1 = s / 233280;
  s = (s * 9301 + 49297) % 233280; const r2 = s / 233280;
  return { intensidad: +(1 + Math.pow(r1, 0.7) * 9).toFixed(1), recurrencia: +(r2 * 100).toFixed(1) };
}
const RISK_SCATTER_DATA = Array.from({ length: RISK_USERS_TOTAL }, (_, i) => seededRiskPoint(101 + i * 17));
const RISK_FACTORS_TABLE = [
  { factor: 'Carga y ritmo de tu trabajo', veces: 535, usuarios: 43, valorNegativo: -7.50, representatividad: 24 },
  { factor: 'Funciones y responsabilidades', veces: 328, usuarios: 33, valorNegativo: -7.93, representatividad: 15 },
  { factor: 'Desarrollo profesional', veces: 317, usuarios: 22, valorNegativo: -8.19, representatividad: 14 },
];
const RISK_SUMMARY = { usuariosRiesgo: 54, intensidadMinima: 4, usuariosActivos: 101, porcentaje: 53.47 };
const CLIMA_INDICE_ACTUAL = Math.round(DIMENSIONES_CLIMA.reduce((s, d) => s + d.score, 0) / DIMENSIONES_CLIMA.length);

const QUESTION_TYPES = ['Likert (5 puntos)', 'Escala 1-10', 'Opción múltiple', 'Texto abierto', 'Sí/No'];
const LIKERT_OPTIONS = [
  { value: 1, label: 'Totalmente en desacuerdo' },
  { value: 2, label: 'En desacuerdo' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'De acuerdo' },
  { value: 5, label: 'Totalmente de acuerdo' },
];
const LIKERT_COLORS = ['#D1495B', '#E08A4D', '#D9A441', '#6FBF8F', '#2F9E6E'];

const CLIMA_PREGUNTAS = [
  { text: '¿Siento que mi líder inmediato se interesa genuinamente por mí como persona?', dimension: 'Liderazgo' },
  { text: '¿Tu líder inmediato fomenta un ambiente de respeto?', dimension: 'Liderazgo' },
  { text: '¿Tu líder inmediato escucha tus ideas y sugerencias?', dimension: 'Liderazgo' },
  { text: '¿Tu líder inmediato comunica claramente los objetivos?', dimension: 'Liderazgo' },
  { text: '¿Consideras que existe buena relación con tu líder inmediato?', dimension: 'Liderazgo' },
  { text: '¿Existe buena comunicación entre áreas?', dimension: 'Comunicación' },
  { text: '¿Recibes información oportuna para realizar tu trabajo?', dimension: 'Comunicación' },
  { text: '¿Las políticas y procesos son claros?', dimension: 'Comunicación' },
  { text: '¿En los últimos siete días, he recibido reconocimiento por mi trabajo?', dimension: 'Reconocimiento' },
  { text: '¿Tu trabajo es valorado por la empresa?', dimension: 'Reconocimiento' },
  { text: '¿Consideras justo el reconocimiento al desempeño?', dimension: 'Reconocimiento' },
  { text: '¿Se reconocen los logros del equipo?', dimension: 'Reconocimiento' },
  { text: '¿En el trabajo, tengo la oportunidad de hacer lo que mejor hago cada día?', dimension: 'Desarrollo Profesional' },
  { text: '¿Hay alguien en el trabajo que fomente mi desarrollo?', dimension: 'Desarrollo Profesional' },
  { text: '¿En los últimos seis meses, alguien en el trabajo me ha hablado sobre mi progreso?', dimension: 'Desarrollo Profesional' },
  { text: '¿Durante el último año, he tenido oportunidades de aprender y crecer?', dimension: 'Desarrollo Profesional' },
  { text: '¿Mis compañeros de trabajo están comprometidos con hacer un trabajo de calidad?', dimension: 'Trabajo en Equipo' },
  { text: '¿Existe colaboración entre compañeros?', dimension: 'Trabajo en Equipo' },
  { text: '¿La misión o propósito de la empresa me hace sentir que mi trabajo es importante?', dimension: 'Cultura Organizacional' },
  { text: '¿La empresa impulsa la innovación y mejora continua?', dimension: 'Cultura Organizacional' },
  { text: '¿La empresa actúa conforme a sus valores?', dimension: 'Cultura Organizacional' },
  { text: '¿Consideras que la carga de trabajo es adecuada?', dimension: 'Bienestar Laboral' },
  { text: '¿Te sientes motivado para realizar tus actividades?', dimension: 'Bienestar Laboral' },
  { text: '¿La empresa promueve el bienestar de los colaboradores?', dimension: 'Bienestar Laboral' },
  { text: '¿Consideras que eres feliz en la empresa?', dimension: 'Bienestar Laboral' },
  { text: '¿Consideras que la empresa es un buen lugar para trabajar?', dimension: 'Compromiso Organizacional' },
  { text: '¿Te sientes orgulloso de pertenecer a la empresa?', dimension: 'Compromiso Organizacional' },
  { text: '¿Recomendarías a la empresa como un buen lugar para trabajar?', dimension: 'Compromiso Organizacional', type: 'Escala 1-10' },
  { text: '¿Te visualizas trabajando aquí en los próximos años?', dimension: 'Compromiso Organizacional' },
  { text: '¿Cuento con los materiales y el equipo que necesito para hacer bien mi trabajo?', dimension: 'Recursos de Trabajo' },
  { text: '¿Las herramientas tecnológicas facilitan tu trabajo?', dimension: 'Recursos de Trabajo' },
  { text: '¿Confías en las decisiones de la empresa?', dimension: 'Seguridad y Confianza' },
  { text: '¿Te sientes seguro expresando tus opiniones?', dimension: 'Seguridad y Confianza' },
  { text: '¿Percibes estabilidad laboral en la empresa?', dimension: 'Seguridad y Confianza' },
  { text: '¿Consideras que existe igualdad de oportunidades?', dimension: 'Equidad y Respeto' },
  { text: '¿Te sientes tratado con respeto en tu área?', dimension: 'Equidad y Respeto' },
  { text: '¿Sé qué se espera de mí en el trabajo?', dimension: 'Claridad Organizacional' },
  { text: '¿Las políticas y procesos son claros?', dimension: 'Claridad Organizacional' },
];

const INITIAL_SURVEYS = [
  {
    id: 1,
    title: 'Encuesta de Clima Laboral — Q3 2026',
    type: 'Clima laboral',
    description: 'Tus respuestas son anónimas y nos ayudan a mejorar el ambiente de trabajo.',
    questions: CLIMA_PREGUNTAS.map((q, i) => ({ id: `clima-${i}`, text: q.text, dimension: q.dimension, type: q.type || 'Likert (5 puntos)' })),
  },
  {
    id: 2,
    title: 'Autoevaluación de Desempeño',
    type: 'Evaluación de desempeño',
    description: 'Evalúa tu propio desempeño durante el último periodo.',
    questions: [
      ...COMPETENCIES.map((c, i) => ({ id: `perf-${i}`, text: `¿Cómo calificarías tu nivel de "${c}"?`, type: 'Escala 1-10' })),
      { id: 'perf-open', text: '¿Qué logros destacarías de este periodo?', type: 'Texto abierto' },
    ],
  },
];

const TIPO_DB_A_UI = { 'Likert 5 puntos': 'Likert (5 puntos)' };
const TIPO_UI_A_DB = { 'Likert (5 puntos)': 'Likert 5 puntos' };
function mapEncuesta(e) {
  return {
    id: e.id,
    title: e.titulo,
    type: e.tipo,
    description: e.descripcion || '',
    anonima: e.anonima,
    estado: e.estado || 'Borrador',
    fechaLimite: e.fecha_limite || null,
    metaParticipacion: e.meta_participacion || 70,
    resultadosDesde: e.resultados_desde || null,
    creadoEn: e.creado_en,
    empresaId: e.empresa_id,
    empresaNombre: e.empresas?.nombre || '',
    questions: [...(e.preguntas || [])]
      .sort((a, b) => a.orden - b.orden)
      .map((p) => ({
        id: p.id,
        text: p.texto,
        type: TIPO_DB_A_UI[p.tipo_respuesta] || p.tipo_respuesta,
        dimension: p.dimension,
        options: Array.isArray(p.opciones) ? p.opciones : undefined,
      })),
  };
}

function overallScore(scores) {
  if (!scores) return null;
  const vals = Object.values(scores);
  return +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
}
function scoreColor(score) {
  if (score === null || score === undefined) return COLORS.subtext;
  if (score >= 8) return COLORS.success;
  if (score >= 6.5) return COLORS.warning;
  return COLORS.danger;
}
function formatDate(d) {
  const [y, m, day] = d.split('-');
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  return `${day} ${meses[parseInt(m, 10) - 1]} ${y}`;
}
function employeePerformance(employeeId, evaluations) {
  const scored = evaluations.filter((e) => e.employeeId === employeeId && e.scores).sort((a, b) => (a.sentDate < b.sentDate ? 1 : -1));
  return scored.length ? overallScore(scored[0].scores) : null;
}
function performanceBucket(score) { if (score >= 8) return 'Alto'; if (score >= 6.5) return 'Medio'; return 'Bajo'; }
function potencialBucket(score) { if (score >= 7.5) return 'Alto'; if (score >= 5.5) return 'Medio'; return 'Bajo'; }
const NINE_BOX_LABELS = {
  Alto: { Bajo: 'Enigma', Medio: 'Futuro potencial', Alto: 'Estrella' },
  Medio: { Bajo: 'Dilema', Medio: 'Sólido', Alto: 'Alto desempeño' },
  Bajo: { Bajo: 'Riesgo', Medio: 'Especialista', Alto: 'Ejecutor confiable' },
};
const GOOD_LABELS = ['Estrella', 'Alto desempeño', 'Futuro potencial'];
const WATCH_LABELS = ['Riesgo', 'Enigma', 'Dilema'];

function normalPdf(x, mean, std) { return (1 / (std * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mean) / std) ** 2); }
const BUCKET_EDGES = [4, 5, 6, 7, 8, 9, 10];
function buildDistribution(scores) {
  if (!scores.length) return { data: [], mean: 0, std: 0 };
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance = scores.reduce((a, b) => a + (b - mean) ** 2, 0) / scores.length;
  const std = Math.sqrt(variance) || 0.5;
  const data = BUCKET_EDGES.slice(0, -1).map((edge, i) => {
    const next = BUCKET_EDGES[i + 1];
    const mid = (edge + next) / 2;
    const conteo = scores.filter((s) => s >= edge && s < next).length;
    const curva = +(normalPdf(mid, mean, std) * scores.length * (next - edge)).toFixed(2);
    return { bucket: `${edge}-${next}`, conteo, curva };
  });
  return { data, mean: +mean.toFixed(1), std: +std.toFixed(1) };
}

function StampBadge({ status }) {
  const map = {
    Completada: { color: COLORS.success, bg: COLORS.successSoft, Icon: CircleCheck },
    Pendiente: { color: COLORS.warning, bg: COLORS.warningSoft, Icon: Clock },
    Vencida: { color: COLORS.danger, bg: COLORS.dangerSoft, Icon: AlertTriangle },
  };
  const cfg = map[status] || map.Pendiente;
  const Icon = cfg.Icon;
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase shrink-0" style={{ color: cfg.color, backgroundColor: cfg.bg, letterSpacing: '0.05em' }}>
      <Icon size={12} strokeWidth={2.5} />{status}
    </span>
  );
}

function Avatar({ initials, size = 44, gradient = false }) {
  return (
    <div className="flex items-center justify-center rounded-full font-bold shrink-0" style={{
      width: size, height: size, fontSize: size * 0.36,
      background: gradient ? GRADIENT : COLORS.base,
      color: gradient ? '#fff' : COLORS.primary,
      boxShadow: gradient ? GRADIENT_SHADOW : NEU_SMALL,
      fontFamily: "'Space Grotesk', sans-serif",
    }}>
      {initials}
    </div>
  );
}

function SectionHeader({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-7 flex-wrap gap-4">
      <div className="flex items-center gap-4">
        <div className="flex items-center justify-center rounded-2xl shrink-0" style={{ width: 60, height: 60, background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
          <Icon size={28} color="#fff" strokeWidth={2} />
        </div>
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif", backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{title}</h1>
          {subtitle && <p className="text-sm mt-0.5" style={{ color: COLORS.subtext }}>{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function KpiCard({ label, value, accent, suffix, decimals = 0 }) {
  return (
    <div className="rounded-2xl p-5 card-hover" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <div className="flex items-center gap-2 mb-2">
        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: accent }} />
        <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: COLORS.subtext, letterSpacing: '0.08em' }}>{label}</p>
      </div>
      <p className="text-3xl font-extrabold" style={{ color: COLORS.text, fontFamily: "'IBM Plex Mono', monospace" }}>
        <AnimatedNumber value={value} decimals={decimals} /><span className="text-base font-medium" style={{ color: COLORS.subtext }}>{suffix}</span>
      </p>
    </div>
  );
}

function AnimatedNumber({ value, decimals = 0, suffix = '', duration = 900 }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const from = 0;
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{display.toFixed(decimals)}{suffix}</>;
}

function HeroStat({ icon: Icon, label, value, decimals = 0, suffix = '', accent, note }) {
  return (
    <div className="rounded-2xl p-5 card-hover" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <div className="flex items-center justify-between mb-3">
        <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: COLORS.subtext, letterSpacing: '0.08em' }}>{label}</p>
        <div className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 34, height: 34, background: accent }}>
          <Icon size={16} color="#fff" strokeWidth={2.2} />
        </div>
      </div>
      <p className="text-3xl font-extrabold" style={{ color: COLORS.text, fontFamily: "'IBM Plex Mono', monospace" }}>
        <AnimatedNumber value={value} decimals={decimals} suffix={suffix} />
      </p>
      {note && <p className="text-xs mt-1 font-semibold" style={{ color: COLORS.subtext }}>{note}</p>}
    </div>
  );
}

function Pill({ active, onClick, children, Icon }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold shrink-0 ${active ? 'nav-hover' : 'ghost-hover'}`} style={{
      background: active ? GRADIENT : COLORS.base,
      color: active ? '#fff' : COLORS.text,
      boxShadow: active ? GRADIENT_SHADOW : NEU_SMALL,
    }}>
      {Icon && <Icon size={14} strokeWidth={2.4} />}{children}
    </button>
  );
}

function GhostButton({ onClick, children, Icon, disabled, style }) {
  return (
    <button onClick={onClick} disabled={disabled} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold disabled:opacity-30 ghost-hover" style={{ backgroundColor: COLORS.base, color: COLORS.text, boxShadow: NEU_SMALL, ...style }}>
      {Icon && <Icon size={14} strokeWidth={2.4} />}{children}
    </button>
  );
}

function GradientButton({ onClick, children, Icon, type = 'button', full }) {
  return (
    <button type={type} onClick={onClick} className={`flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white nav-hover ${full ? 'w-full' : ''}`} style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
      {Icon && <Icon size={15} strokeWidth={2.4} />}{children}
    </button>
  );
}

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Resumen', Icon: LayoutGrid },
  { id: 'colaboradores', label: 'Colaboradores', Icon: Users },
  { id: 'evaluaciones', label: 'Evaluaciones', Icon: ClipboardList },
  { id: 'resultados', label: 'Resultados', Icon: LineChartIcon },
  { id: 'salud', label: 'Salud Emocional', Icon: HeartPulse },
  { id: 'psicometria', label: 'Pruebas psicométricas', Icon: Brain },
];
const REPORT_TABS = [
  { id: 'individual', label: 'Individual', Icon: Users },
  { id: 'clima', label: 'Clima laboral', Icon: Waves },
  { id: 'ninebox', label: 'Nine Box', Icon: Grid3x3 },
  { id: 'distribucion', label: 'Distribución', Icon: BarChart2 },
  { id: 'area', label: 'Por área / departamento', Icon: Building2 },
];
const ROLE_OPTIONS = [
  { id: 'Administrador', label: 'Administrador', Icon: Shield },
  { id: 'Invitado', label: 'Vista / Invitado', Icon: Eye },
];

function SurveyPreview({ survey, onClose, onSubmit, mode = 'preview' }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const total = survey.questions.length;
  const current = survey.questions[step];

  function finish(finalAnswers) {
    setSubmitted(true);
    if (mode === 'respond' && onSubmit) onSubmit(finalAnswers);
  }
  function goNext() {
    if (step < total - 1) setStep((s) => s + 1);
    else finish(answers);
  }
  function selectAndAdvance(value) {
    const updated = { ...answers, [current.id]: value };
    setAnswers(updated);
    setTimeout(() => {
      if (step < total - 1) setStep((s) => s + 1);
      else finish(updated);
    }, 420);
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex flex-col" style={{ background: GRADIENT_DARK }}>
      <style>{`
        @keyframes qFade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .q-anim { animation: qFade 0.4s ease-out; }
      `}</style>
      <div className="w-full flex justify-between items-center px-5 py-3 text-xs shrink-0">
        <span className="font-semibold uppercase" style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>
          {mode === 'respond' ? 'Enlace de encuesta · vista del colaborador' : 'Vista previa · así la ven quienes responden'}
        </span>
        <button onClick={onClose} className="flex items-center gap-1.5 font-semibold" style={{ color: COLORS.primaryLight }}>
          <X size={14} /> Salir
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-5 py-8">
        <div className="w-full max-w-xl">
          {!submitted ? (
            <>
              {step === 0 && (
                <div className="mb-7">
                  <p className="text-sm font-semibold" style={{ color: COLORS.primaryLight }}>{survey.title}</p>
                  <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.5)' }}>{survey.description}</p>
                </div>
              )}
              <div className="flex gap-1.5 mb-10">
                {survey.questions.map((q, i) => (
                  <div key={q.id} className="h-1 flex-1 rounded-full transition-colors duration-300" style={{ backgroundColor: i <= step ? COLORS.primaryLight : 'rgba(255,255,255,0.15)' }} />
                ))}
              </div>
              <div key={current.id} className="q-anim">
                <p className="text-xs font-semibold uppercase mb-3" style={{ color: 'rgba(255,255,255,0.4)', letterSpacing: '0.1em' }}>Pregunta {step + 1} de {total}</p>
                <h2 className="text-2xl sm:text-3xl font-bold mb-9 leading-snug" style={{ color: '#fff', fontFamily: "'Space Grotesk', sans-serif" }}>{current.text}</h2>

                {current.type === 'Likert (5 puntos)' && (
                  <div className="grid grid-cols-5 gap-2 sm:gap-3">
                    {LIKERT_OPTIONS.map((opt, i) => {
                      const selected = answers[current.id] === opt.value;
                      const size = 16 + i * 5;
                      return (
                        <button key={opt.value} onClick={() => selectAndAdvance(opt.value)} className="flex flex-col items-center gap-2.5">
                          <span className="rounded-full transition-all" style={{ width: size, height: size, backgroundColor: selected ? LIKERT_COLORS[i] : 'transparent', border: `2px solid ${LIKERT_COLORS[i]}`, transform: selected ? 'scale(1.15)' : 'scale(1)', boxShadow: selected ? `0 0 0 5px ${LIKERT_COLORS[i]}33` : 'none' }} />
                          <span className="text-[10px] sm:text-[11px] text-center leading-tight" style={{ color: selected ? '#fff' : 'rgba(255,255,255,0.4)', fontWeight: selected ? 700 : 500 }}>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {current.type === 'Escala 1-10' && (
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
                      const selected = answers[current.id] === n;
                      return (
                        <button key={n} onClick={() => selectAndAdvance(n)} className="w-10 h-10 rounded-xl text-sm font-bold transition-colors" style={{ background: selected ? GRADIENT : 'rgba(255,255,255,0.06)', color: '#fff', border: selected ? 'none' : '1px solid rgba(255,255,255,0.16)' }}>{n}</button>
                      );
                    })}
                  </div>
                )}
                {current.type === 'Sí/No' && (
                  <div className="flex gap-3">
                    {['Sí', 'No'].map((opt) => {
                      const selected = answers[current.id] === opt;
                      return (
                        <button key={opt} onClick={() => selectAndAdvance(opt)} className="px-8 py-3 rounded-xl text-sm font-bold transition-colors" style={{ background: selected ? GRADIENT : 'rgba(255,255,255,0.06)', color: '#fff', border: selected ? 'none' : '1px solid rgba(255,255,255,0.16)' }}>{opt}</button>
                      );
                    })}
                  </div>
                )}
                {current.type === 'Opción múltiple' && (
                  <div className="flex flex-col gap-2.5">
                    {(current.options || []).map((opt) => {
                      const selected = answers[current.id] === opt;
                      return (
                        <button key={opt} onClick={() => selectAndAdvance(opt)} className="text-left px-4 py-3 rounded-xl text-sm transition-colors" style={{ background: selected ? 'rgba(0,124,199,0.25)' : 'rgba(255,255,255,0.06)', color: '#fff', border: `1px solid ${selected ? COLORS.primaryLight : 'rgba(255,255,255,0.16)'}` }}>{opt}</button>
                      );
                    })}
                    {(!current.options || current.options.length === 0) && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.4)' }}>Esta pregunta no tiene opciones configuradas.</p>}
                  </div>
                )}
                {current.type === 'Texto abierto' && (
                  <textarea rows={4} value={answers[current.id] || ''} onChange={(e) => setAnswers((a) => ({ ...a, [current.id]: e.target.value }))} placeholder="Escribe tu respuesta..." className="w-full px-4 py-3 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: 'rgba(255,255,255,0.06)', color: '#fff', border: '1px solid rgba(255,255,255,0.16)' }} />
                )}
              </div>
              <div className="flex justify-between items-center mt-10">
                <button disabled={step === 0} onClick={() => setStep((s) => s - 1)} className="flex items-center gap-1.5 text-sm font-medium" style={{ color: 'rgba(255,255,255,0.5)', opacity: step === 0 ? 0 : 1 }}>
                  <ArrowLeft size={14} /> Atrás
                </button>
                {current.type === 'Texto abierto' && (
                  <button onClick={goNext} className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-bold text-white" style={{ background: GRADIENT }}>
                    {step < total - 1 ? 'Continuar' : 'Enviar respuestas'} <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="text-center py-20 q-anim">
              <div className="mx-auto mb-5 flex items-center justify-center rounded-full" style={{ width: 72, height: 72, background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
                <CircleCheck size={36} color="#fff" />
              </div>
              <h2 className="text-2xl font-bold mb-2" style={{ color: '#fff', fontFamily: "'Space Grotesk', sans-serif" }}>¡Gracias por responder!</h2>
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.5)' }}>Tus respuestas son anónimas y ayudan a mejorar al equipo.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


export default function BitacoraTalento({ onSignOut }) {
  const [activeRole, setActiveRole] = useState('Administrador');
  const [EMPLOYEES, setEMPLOYEES] = useState([]);
  const [cargandoColaboradores, setCargandoColaboradores] = useState(true);
  const [empresasDisponibles, setEmpresasDisponibles] = useState([]);
  const [activeEmpresaIds, setActiveEmpresaIds] = useState([]);

  useEffect(() => {
    supabase.from('empresas').select('id, nombre').then(({ data }) => {
      if (data) {
        setEmpresasDisponibles(data);
        setActiveEmpresaIds(data.map((e) => e.id));
      }
    });
  }, []);

  useEffect(() => {
    if (activeEmpresaIds.length === 0) { setEMPLOYEES([]); setCargandoColaboradores(false); return; }
    setCargandoColaboradores(true);
    supabase
      .from('colaboradores')
      .select('id, nombre, puesto, email, activo, empresa_id, potencial, departamentos(nombre, areas(nombre))')
      .in('empresa_id', activeEmpresaIds)
      .eq('activo', true)
      .then(({ data, error }) => {
        if (error) { console.error(error); setEMPLOYEES([]); setCargandoColaboradores(false); return; }
        const mapeados = (data || []).map((c) => {
          const partes = c.nombre.trim().split(' ');
          const iniciales = ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase();
          return {
            id: c.id,
            name: c.nombre,
            area: c.departamentos?.areas?.nombre || 'Sin área',
            departamento: c.departamentos?.nombre || 'Sin departamento',
            initials: iniciales,
            potencial: c.potencial ?? 5,
            puesto: c.puesto || '',
            email: c.email || '',
            activo: c.activo !== false,
            empresaId: c.empresa_id,
          };
        });
        setEMPLOYEES(mapeados);
        setCargandoColaboradores(false);
      });
  }, [activeEmpresaIds]);
  useEffect(() => { if (EMPLOYEES.length > 0 && !EMPLOYEES.some((e) => e.id === selectedEmployeeId)) { setSelectedEmployeeId(EMPLOYEES[0].id); } }, [EMPLOYEES]); 
  const canEdit = activeRole === 'Administrador';

  // Rol real de la persona que inició sesión (lo hace respetar la base de datos; aquí solo se adapta la pantalla).
  const [perfil, setPerfil] = useState(null);
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from('usuarios').select('nombre, email, rol').eq('id', user.id).maybeSingle();
      setPerfil(data || { nombre: user.email, email: user.email, rol: null });
    });
  }, []);
  const esAdmin = perfil?.rol === 'Administrador';
  const esClima = perfil?.rol === 'Responsable de clima';
  const navItems = !perfil ? [] : esClima ? NAV_ITEMS.filter((n) => ['evaluaciones', 'resultados'].includes(n.id)) : NAV_ITEMS;
  const reportTabs = esClima ? REPORT_TABS.filter((t) => t.id === 'clima') : REPORT_TABS;
  const [view, setView] = useState('dashboard');
  const [evaluationsTab, setEvaluationsTab] = useState('desempeno');
  const [saludTab, setSaludTab] = useState('pulso');
  const [resultadosReport, setResultadosReport] = useState('individual');
  const [analysisAreaFilter, setAnalysisAreaFilter] = useState('Todas');
  const [selectedArea, setSelectedArea] = useState(null);
  const [selectedDept, setSelectedDept] = useState(null);
  const [evaluations, setEvaluations] = useState(initialEvaluations);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [surveys, setSurveys] = useState([]);
  const [cargandoEncuestas, setCargandoEncuestas] = useState(true);
  const [recargaEncuestas, setRecargaEncuestas] = useState(0);
  const [mostrarEmpresas, setMostrarEmpresas] = useState(false);
  const [panelEncuestaId, setPanelEncuestaId] = useState(null);
  const [descargandoRespaldo, setDescargandoRespaldo] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [climaSeleccion, setClimaSeleccion] = useState([]);
  const [climaVista, setClimaVista] = useState('graficas');
  const [builderMode, setBuilderMode] = useState('lista');
  const [previewSurveyId, setPreviewSurveyId] = useState(null);
  const [previewMode, setPreviewMode] = useState('preview');
  const [respondingEvalId, setRespondingEvalId] = useState(null);
  const [form, setForm] = useState({ employeeId: null, type: 'Autoevaluación', dueDate: '', competencies: Object.fromEntries(COMPETENCIES.map((c) => [c, true])) });
  const [chartView, setChartView] = useState('dispersion');
  const [insightIndex, setInsightIndex] = useState(0);

  useEffect(() => {
    if (activeEmpresaIds.length === 0) { setSurveys([]); setCargandoEncuestas(false); return; }
    setCargandoEncuestas(true);
    supabase
      .from('encuestas')
      .select('id, titulo, tipo, descripcion, anonima, estado, fecha_limite, meta_participacion, resultados_desde, creado_en, empresa_id, empresas(nombre), preguntas(id, texto, tipo_respuesta, opciones, dimension, orden)')
      .in('empresa_id', activeEmpresaIds)
      .order('creado_en', { ascending: false })
      .then(({ data, error }) => {
        if (error) { console.error(error); setSurveys([]); setCargandoEncuestas(false); return; }
        setSurveys((data || []).map(mapEncuesta));
        setCargandoEncuestas(false);
      });
  }, [activeEmpresaIds, recargaEncuestas]);

  useEffect(() => {
    const id = setInterval(() => setChartView((v) => (v === 'dispersion' ? 'barras' : 'dispersion')), 4500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => setInsightIndex((i) => (i + 1) % 6), 5000);
    return () => clearInterval(id);
  }, []);

  // El Responsable de clima entra directo a sus encuestas de clima.
  useEffect(() => {
    if (!esClima) return;
    setView((v) => (['evaluaciones', 'resultados'].includes(v) ? v : 'evaluaciones'));
    setEvaluationsTab((t) => (t === 'desempeno' ? 'clima' : t));
    setResultadosReport('clima');
  }, [esClima]);

  function handleRoleChange(role) {
    setActiveRole(role);
    if (role === 'Invitado' && evaluationsTab === 'crear') setEvaluationsTab('desempeno');
    setView('dashboard');
  }

  const perfSurvey = INITIAL_SURVEYS.find((s) => s.id === 2);

  function openPreview(surveyId) { setPreviewMode('preview'); setPreviewSurveyId(surveyId); }
  function openRespond(surveyId, evalId) { setPreviewMode('respond'); setPreviewSurveyId(surveyId); setRespondingEvalId(evalId); }
  function completeEvaluation(evalId, answers) {
    const scores = {};
    COMPETENCIES.forEach((c, i) => { scores[c] = answers[`perf-${i}`] || 7; });
    setEvaluations((prev) => prev.map((e) => (e.id === evalId ? { ...e, status: 'Completada', scores } : e)));
  }

  const kpis = useMemo(() => {
    const enviadas = evaluations.length;
    const completadas = evaluations.filter((e) => e.status === 'Completada').length;
    const pendientes = evaluations.filter((e) => e.status === 'Pendiente' || e.status === 'Vencida').length;
    const scored = evaluations.filter((e) => e.scores);
    const promedio = scored.length ? +(scored.reduce((sum, e) => sum + overallScore(e.scores), 0) / scored.length).toFixed(1) : 0;
    return { enviadas, completadas, pendientes, promedio };
  }, [evaluations]);

  const dashboardInsights = useMemo(() => {
    const sortedClima = [...DIMENSIONES_CLIMA].sort((a, b) => b.score - a.score);
    const best = sortedClima[0];
    const worst = sortedClima[sortedClima.length - 1];
    const topRisk = RISK_FACTORS_TABLE[0];
    return [
      { type: 'good', Icon: TrendingUp, text: `${best.dimension} es tu dimensión de clima más fuerte`, stat: `${best.score}%` },
      { type: 'alert', Icon: AlertTriangle, text: `evaluaciones siguen pendientes de completar`, stat: `${kpis.pendientes}` },
      { type: 'alert', Icon: ShieldAlert, text: `${topRisk.factor} es el principal factor de riesgo psicosocial`, stat: `${topRisk.representatividad}%` },
      { type: 'good', Icon: HeartPulse, text: `El índice de clima subió vs. el trimestre anterior`, stat: `+${CLIMA_INDICE_ACTUAL - CLIMA_INDICE_ANTERIOR} pts` },
      { type: 'alert', Icon: AlertTriangle, text: `${worst.dimension} es tu dimensión de clima más crítica`, stat: `${worst.score}%` },
      { type: 'good', Icon: CircleCheck, text: `evaluaciones completadas de las enviadas este periodo`, stat: `${kpis.completadas}/${kpis.enviadas}` },
    ];
  }, [kpis]);

  const alertasActivas = kpis.pendientes + (CLIMA_TIER_COUNTS['Crítico'] || 0);
  const climaExtremes = useMemo(() => {
    const sorted = [...DIMENSIONES_CLIMA].sort((a, b) => b.score - a.score);
    return { best: sorted[0], worst: sorted[sorted.length - 1] };
  }, []);

  const areaChartData = useMemo(() => AREAS.map((a) => {
    const ids = EMPLOYEES.filter((e) => e.area === a.id).map((e) => e.id);
    const scored = evaluations.filter((e) => ids.includes(e.employeeId) && e.scores);
    const avg = scored.length ? +(scored.reduce((sum, e) => sum + overallScore(e.scores), 0) / scored.length).toFixed(1) : 0;
    return { area: a.id, promedio: avg };
  }), [evaluations]);

  const recentEvaluations = useMemo(() => [...evaluations].sort((a, b) => (a.sentDate < b.sentDate ? 1 : -1)).slice(0, 6), [evaluations]);

  const selectedEmployee = EMPLOYEES.find((e) => e.id === selectedEmployeeId) || { initials: '', name: 'Cargando...', area: '', departamento: '' };
  const employeeEvals = useMemo(() => evaluations.filter((e) => e.employeeId === selectedEmployeeId).sort((a, b) => (a.sentDate < b.sentDate ? 1 : -1)), [evaluations, selectedEmployeeId]);
  const latestScored = employeeEvals.find((e) => e.scores);
  const radarData = latestScored ? COMPETENCIES.map((c) => ({ competencia: c.split(' ')[0], valor: latestScored.scores[c] })) : [];

  const analysisScope = useMemo(() => (analysisAreaFilter === 'Todas' ? EMPLOYEES : EMPLOYEES.filter((e) => e.area === analysisAreaFilter)), [analysisAreaFilter]);
  const nineBoxData = useMemo(() => analysisScope.map((emp) => ({ emp, perf: employeePerformance(emp.id, evaluations), pot: emp.potencial })).filter((d) => d.perf !== null), [analysisScope, evaluations]);
  const distribution = useMemo(() => buildDistribution(analysisScope.map((emp) => employeePerformance(emp.id, evaluations)).filter((s) => s !== null)), [analysisScope, evaluations]);

  function employeesInScope(area, dept) { return EMPLOYEES.filter((e) => (!area || e.area === area) && (!dept || e.departamento === dept)); }
  function avgPerf(list) {
    const scores = list.map((e) => employeePerformance(e.id, evaluations)).filter((s) => s !== null);
    return scores.length ? +(scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : null;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.dueDate) return;
    const newEval = { id: Math.max(...evaluations.map((ev) => ev.id)) + 1, employeeId: Number(form.employeeId), type: form.type, sentDate: new Date().toISOString().slice(0, 10), dueDate: form.dueDate, status: 'Pendiente', scores: null };
    setEvaluations((prev) => [newEval, ...prev]);
    const emp = EMPLOYEES.find((e2) => e2.id === newEval.employeeId) || { name: '', initials: '', area: '', departamento: '' };
    setConfirmation(`Evaluación enviada a ${emp.name}.`);
    setForm((f) => ({ ...f, dueDate: '' }));
  }
  // Copia a la plataforma los cambios del Google Sheets de colaboradores (solo administradores).
  async function sincronizarColaboradores() {
    if (!window.confirm('¿Sincronizar los colaboradores con el Google Sheets? Se actualizarán nombres, puestos, áreas y empresas.')) return;
    setSincronizando(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-empleados', { method: 'POST' });
      if (error || !data?.ok) throw error || new Error(data?.error || 'Error desconocido');
      const avisos = (data.errores || []).slice(0, 5);
      window.alert(
        `Sincronización terminada.\n\nFilas leídas: ${data.total}\nNuevos: ${data.creados ?? 0}\nActualizados: ${data.actualizados ?? 0}\nDados de baja (ya no están en la hoja o estaban repetidos): ${data.desactivados ?? 0}\nOmitidos: ${data.omitidos ?? 0}` +
        (avisos.length ? `\n\nAvisos:\n- ${avisos.join('\n- ')}${data.errores.length > 5 ? `\n(y ${data.errores.length - 5} más)` : ''}` : '')
      );
      window.location.reload();
    } catch (err) {
      console.error(err);
      window.alert('No se pudo sincronizar. Intenta de nuevo en unos minutos.');
    } finally {
      setSincronizando(false);
    }
  }

  // Descarga una copia completa de la base de datos (solo administradores) para guardarla, por ejemplo, en Drive.
  async function descargarRespaldo() {
    setDescargandoRespaldo(true);
    try {
      const { data, error } = await supabase.functions.invoke('respaldo', { method: 'GET' });
      if (error || !data?.ok) throw error || new Error(data?.error || 'Error desconocido');
      const fecha = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
      const blob = new Blob([JSON.stringify(data.respaldo, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Respaldo Micelio ${fecha}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch (err) {
      console.error(err);
      window.alert('No se pudo descargar el respaldo. Intenta de nuevo en unos minutos.');
    } finally {
      setDescargandoRespaldo(false);
    }
  }
  async function handleGuardarPlantilla(s) {
    const nombre = window.prompt('Nombre de la plantilla:', s.title);
    if (!nombre || !nombre.trim()) return;
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from('plantillas').insert({
      nombre: nombre.trim(),
      tipo: s.type,
      descripcion: s.description || null,
      anonima: !!s.anonima,
      preguntas: s.questions.map((q) => ({ texto: q.text, tipo_respuesta: TIPO_UI_A_DB[q.type] || q.type, opciones: q.options || null, dimension: q.dimension || null })),
      creado_por: user?.id ?? null,
    });
    if (error) { console.error(error); window.alert('No se pudo guardar la plantilla.'); return; }
    window.alert(`Plantilla "${nombre.trim()}" guardada. La encontrarás al crear una nueva encuesta.`);
  }
  async function handleDeleteSurvey(s) {
    const { count, error } = await supabase.from('envios').select('id', { count: 'exact', head: true }).eq('encuesta_id', s.id);
    if (error) { console.error(error); window.alert('No se pudo verificar la encuesta. Intenta de nuevo.'); return; }
    if (count > 0) {
      window.alert('Esta encuesta ya tiene links generados o respuestas, por eso no se puede eliminar. Más adelante podrás cerrarla desde su panel.');
      return;
    }
    if (!window.confirm(`¿Eliminar "${s.title}"? Esta acción no se puede deshacer.`)) return;
    const { error: errorPreguntas } = await supabase.from('preguntas').delete().eq('encuesta_id', s.id);
    const { error: errorBorrado } = errorPreguntas ? { error: errorPreguntas } : await supabase.from('encuestas').delete().eq('id', s.id);
    if (errorPreguntas || errorBorrado) { console.error(errorPreguntas || errorBorrado); window.alert('No se pudo eliminar la encuesta.'); }
    setRecargaEncuestas((n) => n + 1);
  }

  const previewSurvey = previewSurveyId
    ? (previewMode === 'respond' ? { ...perfSurvey, title: `Evaluación de desempeño`, description: 'Responde cada competencia del 1 al 10.' } : (surveys.find((s) => s.id === previewSurveyId) || INITIAL_SURVEYS.find((s) => s.id === previewSurveyId)))
    : null;

  return (
    <>
    <div className="min-h-screen flex flex-col md:flex-row" style={{ backgroundColor: COLORS.base, color: COLORS.text, fontFamily: "'Inter', sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700;800&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap');
        @keyframes qFade { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .q-anim { animation: qFade 0.4s ease-out; }
        .nav-hover { transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease; cursor: pointer; }
        .nav-hover:hover { transform: translateY(-2px); box-shadow: 0 14px 28px rgba(0,124,199,0.45) !important; filter: brightness(1.04); }
        .nav-hover:active { transform: translateY(0) scale(0.97); }
        .ghost-hover { transition: transform 0.18s ease, box-shadow 0.18s ease; cursor: pointer; }
        .ghost-hover:hover { transform: translateY(-2px); box-shadow: 7px 11px 20px rgba(32,54,71,0.22), -6px -6px 15px rgba(255,255,255,0.95) !important; }
        .ghost-hover:active { transform: translateY(0) scale(0.97); }
        .card-hover { transition: transform 0.2s ease, box-shadow 0.2s ease; cursor: pointer; }
        .card-hover:hover { transform: translateY(-3px); box-shadow: 10px 14px 26px rgba(32,54,71,0.22), -6px -6px 16px rgba(255,255,255,0.95) !important; }
        .chip-hover { transition: transform 0.16s ease, box-shadow 0.16s ease; cursor: pointer; }
        .chip-hover:hover { transform: translateY(-2px) scale(1.02); box-shadow: 0 10px 20px rgba(32,54,71,0.2) !important; }
        .sidebar-item { transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease; cursor: pointer; }
        .sidebar-item:hover { background: rgba(255,255,255,0.1) !important; color: #fff !important; transform: translateX(2px); }
        .row-hover { transition: background 0.15s ease; }
        .row-hover:hover { background: rgba(0,124,199,0.06) !important; }
      `}</style>

      <aside className="sidebar-fija md:w-64 w-full flex md:flex-col justify-between md:justify-start shrink-0 md:sticky md:top-0 md:h-screen md:overflow-y-auto" style={{ background: GRADIENT_DARK }}>
        <div className="px-6 py-6 md:pb-3 flex items-center gap-2.5">
          <LogoMicelio size={34} className="shrink-0" />
          <div>
            <p className="font-extrabold text-xl leading-none" style={{ color: '#fff', fontFamily: "'Space Grotesk', sans-serif" }}>micelio</p>
            <p className="text-[10px] mt-1 font-semibold hidden md:block" style={{ color: COLORS.primaryLight, letterSpacing: '0.1em' }}>LO QUE NOS CONECTA</p>
          </div>
        </div>
        <nav className="flex md:flex-col md:mt-2 md:px-3 md:gap-1.5 px-2 gap-1 items-center md:items-stretch">
          {navItems.map(({ id, label, Icon }) => {
            const active = view === id;
            return (
              <button key={id} onClick={() => setView(id)} className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold w-full md:justify-start justify-center ${active ? 'nav-hover' : 'sidebar-item'}`}
                style={{ color: active ? '#fff' : 'rgba(255,255,255,0.55)', background: active ? GRADIENT : 'transparent', boxShadow: active ? GRADIENT_SHADOW : 'none' }}>
                <Icon size={19} strokeWidth={2.2} />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </nav>
        <div className="hidden md:block mt-auto p-4">
          <button
            type="button"
            onClick={() => setMostrarEmpresas((v) => !v)}
            aria-expanded={mostrarEmpresas}
            aria-controls="lista-empresas"
            className="empresas-toggle flex items-center gap-2 w-full px-3 py-2.5 rounded-xl text-xs font-semibold"
            style={{
              background: mostrarEmpresas ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.06)',
              color: 'rgba(255,255,255,0.8)',
            }}
          >
            <Building2 size={14} className="shrink-0" style={{ color: COLORS.primaryLight }} />
            <span className="flex-1 text-left">Empresas</span>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-bold"
              style={{ background: 'rgba(77,168,218,0.18)', color: COLORS.primaryLight }}
            >
              {activeEmpresaIds.length === empresasDisponibles.length
                ? 'Todas'
                : `${activeEmpresaIds.length}/${empresasDisponibles.length}`}
            </span>
            <ChevronDown
              size={14}
              className="shrink-0"
              style={{ transform: mostrarEmpresas ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            />
          </button>
          <div
            id="lista-empresas"
            className="empresas-panel"
            aria-hidden={!mostrarEmpresas}
            style={{
              display: 'grid',
              gridTemplateRows: mostrarEmpresas ? '1fr' : '0fr',
              opacity: mostrarEmpresas ? 1 : 0,
              transition: 'grid-template-rows 380ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease',
            }}
          >
            <div style={{ overflow: 'hidden' }}>
              <div className="empresas-scroll flex flex-col gap-1.5 pt-2 pr-1 -mr-1" style={{ maxHeight: 'max(120px, calc(100vh - 540px))', overflowY: 'auto', overscrollBehavior: 'contain' }}>
                {cargandoColaboradores && <p className="text-[10px] px-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Cargando...</p>}
                {empresasDisponibles.map((emp, i) => {
                  const activa = activeEmpresaIds.includes(emp.id);
                  return (
                    <button
                      key={emp.id}
                      type="button"
                      tabIndex={mostrarEmpresas ? 0 : -1}
                      onClick={() => setActiveEmpresaIds((prev) => (activa ? prev.filter((id) => id !== emp.id) : [...prev, emp.id]))}
                      className={`empresas-item flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left ${activa ? 'nav-hover' : 'sidebar-item'}`}
                      style={{
                        background: activa ? GRADIENT : 'rgba(255,255,255,0.06)',
                        color: activa ? '#fff' : 'rgba(255,255,255,0.6)',
                        opacity: mostrarEmpresas ? 1 : 0,
                        transform: mostrarEmpresas ? 'translateY(0)' : 'translateY(-6px)',
                        transition: `opacity 300ms ease ${mostrarEmpresas ? 60 + i * 40 : 0}ms, transform 380ms cubic-bezier(0.22, 1, 0.36, 1) ${mostrarEmpresas ? 60 + i * 40 : 0}ms, background 200ms ease, color 200ms ease`,
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: activa ? '#fff' : 'rgba(255,255,255,0.3)', transition: 'background-color 200ms ease' }}
                      />
                      <span className="flex-1">{emp.nombre}</span>
                    </button>
                  );
                })}
                {empresasDisponibles.length > 1 && activeEmpresaIds.length < empresasDisponibles.length && (
                  <button
                    type="button"
                    tabIndex={mostrarEmpresas ? 0 : -1}
                    onClick={() => setActiveEmpresaIds(empresasDisponibles.map((e) => e.id))}
                    className="empresas-item text-[11px] font-semibold px-3 py-1.5 text-left"
                    style={{
                      color: COLORS.primaryLight,
                      opacity: mostrarEmpresas ? 1 : 0,
                      transform: mostrarEmpresas ? 'translateY(0)' : 'translateY(-6px)',
                      transition: `opacity 300ms ease ${mostrarEmpresas ? 60 + empresasDisponibles.length * 40 : 0}ms, transform 380ms cubic-bezier(0.22, 1, 0.36, 1) ${mostrarEmpresas ? 60 + empresasDisponibles.length * 40 : 0}ms`,
                    }}
                  >
                    Seleccionar todas
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="mb-4" />
          {perfil && (
            <div className="flex items-center gap-2 px-1 mb-3">
              <UserRound size={14} style={{ color: COLORS.primaryLight }} className="shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate" style={{ color: 'rgba(255,255,255,0.8)' }}>{perfil.nombre || perfil.email}</p>
                <p className="text-[10px]" style={{ color: 'rgba(255,255,255,0.4)' }}>{perfil.rol || 'Sin rol asignado'}</p>
              </div>
            </div>
          )}
          {esAdmin && (<>
          <p className="text-[10px] font-bold uppercase mb-2 px-1" style={{ color: 'rgba(255,255,255,0.35)', letterSpacing: '0.1em' }}>Viendo como</p>
          <div className="flex flex-col gap-1.5 mb-3">
            {ROLE_OPTIONS.map((r) => (
              <button key={r.id} onClick={() => handleRoleChange(r.id)} className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left ${activeRole === r.id ? 'nav-hover' : 'sidebar-item'}`}
                style={{ background: activeRole === r.id ? GRADIENT : 'rgba(255,255,255,0.06)', color: activeRole === r.id ? '#fff' : 'rgba(255,255,255,0.6)' }}>
                <r.Icon size={13} /> {r.label}
              </button>
            ))}
          </div>
          {!canEdit && <p className="text-[10px] px-1 leading-snug" style={{ color: 'rgba(255,255,255,0.4)' }}>Modo de solo lectura: puedes navegar y ver todo, pero no enviar, crear ni eliminar nada.</p>}
          </>)}
          {esClima && <p className="text-[10px] px-1 leading-snug mb-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Tu acceso es para encuestas de clima laboral de todas las empresas.</p>}
          {canEdit && esAdmin && (
            <button
              type="button"
              onClick={sincronizarColaboradores}
              disabled={sincronizando}
              title="Trae los cambios del Google Sheets de colaboradores"
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left sidebar-item mt-3 disabled:opacity-50"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
            >
              <RefreshCw size={13} className={sincronizando ? 'animate-spin' : ''} /> {sincronizando ? 'Sincronizando...' : 'Sincronizar colaboradores'}
            </button>
          )}
          {canEdit && esAdmin && (
            <button
              type="button"
              onClick={descargarRespaldo}
              disabled={descargandoRespaldo}
              title="Copia completa de la base de datos. Además se guarda una copia automática cada lunes."
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left sidebar-item mt-3 disabled:opacity-50"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
            >
              <DatabaseBackup size={13} /> {descargandoRespaldo ? 'Preparando respaldo...' : 'Descargar respaldo'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setCambiandoContrasena(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left sidebar-item mt-3"
            style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
          >
            <KeyRound size={13} /> Cambiar contraseña
          </button>
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-left sidebar-item mt-3"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.6)' }}
            >
              Cerrar sesión
            </button>
          )}
        </div>
      </aside>

      <main className="flex-1 px-5 py-6 md:px-10 md:py-10 max-w-6xl">
        {view === 'dashboard' && (
          <section key="dashboard" className="q-anim">
            <SectionHeader icon={LayoutGrid} title="Resumen" subtitle="Lo más importante de un vistazo: desempeño, clima y salud emocional."
              action={canEdit && (
                <GradientButton onClick={() => setView('evaluaciones')} Icon={Send}>Nueva evaluación</GradientButton>
              )}
            />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              <HeroStat icon={HeartPulse} label="Índice de clima" value={CLIMA_INDICE_ACTUAL} suffix="%" accent={GRADIENT} note={`+${CLIMA_INDICE_ACTUAL - CLIMA_INDICE_ANTERIOR} pts vs. trimestre anterior`} />
              <HeroStat icon={ClipboardList} label="Desempeño promedio" value={kpis.promedio} decimals={1} suffix="/10" accent={GRADIENT} note={`${kpis.completadas} de ${kpis.enviadas} evaluaciones completadas`} />
              <HeroStat icon={Activity} label="Pulso positivo" value={PULSE_STATS.positivo} decimals={1} suffix="%" accent="linear-gradient(135deg,#2F9E6E,#6FBF8F)" note={`de ${PULSE_STATS.total} pulsos medidos`} />
              <HeroStat icon={ShieldAlert} label="Alertas activas" value={alertasActivas} accent="linear-gradient(135deg,#D1495B,#E08A4D)" note="requieren atención" />
            </div>

            <div className="rounded-2xl p-6 mb-5 overflow-hidden" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
              {(() => {
                const current = dashboardInsights[insightIndex];
                const Icon = current.Icon;
                const good = current.type === 'good';
                return (
                  <div key={insightIndex} className="q-anim flex items-center gap-5">
                    <div className="flex items-center justify-center rounded-2xl shrink-0" style={{ width: 56, height: 56, background: good ? GRADIENT : 'linear-gradient(135deg,#D1495B,#E08A4D)', boxShadow: good ? GRADIENT_SHADOW : '0 10px 22px rgba(209,73,91,0.3)' }}>
                      <Icon size={26} color="#fff" strokeWidth={2} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.06em' }}>{good ? 'Logro destacado' : 'Necesita atención'}</p>
                      <p className="text-lg font-bold leading-snug">{current.text}</p>
                    </div>
                    <p className="text-3xl font-extrabold shrink-0" style={{ fontFamily: "'IBM Plex Mono', monospace", color: good ? COLORS.success : COLORS.danger }}>{current.stat}</p>
                  </div>
                );
              })()}
              <div className="flex items-center justify-center gap-2 mt-5">
                {dashboardInsights.map((_, i) => (
                  <button key={i} onClick={() => setInsightIndex(i)} className="rounded-full transition-all" style={{ width: i === insightIndex ? 22 : 6, height: 6, backgroundColor: i === insightIndex ? COLORS.primary : 'rgba(32,54,71,0.15)' }} />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl p-5 flex items-center gap-4" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                <ResponsiveContainer width={110} height={110}>
                  <PieChart>
                    <Pie data={PULSE_DONUT_DATA} dataKey="value" nameKey="name" innerRadius={32} outerRadius={50} paddingAngle={3} stroke="none">
                      {PULSE_DONUT_DATA.map((d) => <Cell key={d.name} fill={d.color} />)}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1">
                  <p className="text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Pulso de la organización</p>
                  {PULSE_DONUT_DATA.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs mb-1">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                      <span>{d.name}</span>
                      <span className="font-bold ml-auto" style={{ color: d.color, fontFamily: "'IBM Plex Mono', monospace" }}>{d.value}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                <p className="text-xs font-bold uppercase mb-3" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Clima: mejor vs. más crítica</p>
                <div className="mb-3">
                  <div className="flex justify-between text-xs font-semibold mb-1"><span className="truncate pr-2">{climaExtremes.best.dimension}</span><span style={{ color: COLORS.success, fontFamily: "'IBM Plex Mono', monospace" }}>{climaExtremes.best.score}%</span></div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}><div className="h-full rounded-full" style={{ width: `${climaExtremes.best.score}%`, backgroundColor: COLORS.success }} /></div>
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1"><span className="truncate pr-2">{climaExtremes.worst.dimension}</span><span style={{ color: COLORS.danger, fontFamily: "'IBM Plex Mono', monospace" }}>{climaExtremes.worst.score}%</span></div>
                  <div className="w-full h-2 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}><div className="h-full rounded-full" style={{ width: `${climaExtremes.worst.score}%`, backgroundColor: COLORS.danger }} /></div>
                </div>
              </div>
            </div>
          </section>
        )}

        {view === 'colaboradores' && esAdmin && (
          <section key="colaboradores" className="q-anim">
            <SectionHeader icon={Users} title="Colaboradores" subtitle="Organigrama de las empresas activas en el selector. Toca una empresa, luego un área, y abre la ficha de cada persona." />
            <OrganigramaColaboradores colaboradores={EMPLOYEES} empresas={empresasDisponibles} cargando={cargandoColaboradores} />
          </section>
        )}

        {view === 'evaluaciones' && (
          <section key="evaluaciones" className="q-anim">
            <SectionHeader icon={ClipboardList} title="Evaluaciones" subtitle="Envía evaluaciones, revisa el clima laboral, o crea tus propias encuestas." />

            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              {!esClima && <Pill active={evaluationsTab === 'desempeno'} onClick={() => setEvaluationsTab('desempeno')} Icon={ClipboardList}>Desempeño</Pill>}
              <Pill active={evaluationsTab === 'clima'} onClick={() => setEvaluationsTab('clima')} Icon={Waves}>Clima laboral</Pill>
              {canEdit && <Pill active={evaluationsTab === 'crear'} onClick={() => setEvaluationsTab('crear')} Icon={Plus}>Crear encuesta/evaluación</Pill>}
            </div>

            {evaluationsTab === 'desempeno' && (
              <div key="desempeno" className="grid grid-cols-1 lg:grid-cols-5 gap-5 q-anim">
                {canEdit && (
                  <form onSubmit={handleSubmit} className="lg:col-span-2 rounded-2xl p-5 h-fit" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                    <p className="text-sm font-bold mb-4">Enviar nueva evaluación</p>
                    <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Colaborador</label>
                    <select className="w-full mb-4 px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} value={form.employeeId} onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}>
                      {EMPLOYEES.map((e) => <option key={e.id} value={e.id}>{e.name} — {e.area}</option>)}
                    </select>
                    <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Tipo de evaluación</label>
                    <select className="w-full mb-4 px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                      <option>Autoevaluación</option><option>Jefe-colaborador</option><option>360°</option>
                    </select>
                    <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Fecha límite</label>
                    <input type="date" required className="w-full mb-4 px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
                    <label className="block text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Competencias a evaluar</label>
                    <div className="grid grid-cols-2 gap-2 mb-5">
                      {COMPETENCIES.map((c) => (
                        <label key={c} className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={form.competencies[c]} onChange={(e) => setForm((f) => ({ ...f, competencies: { ...f.competencies, [c]: e.target.checked } }))} style={{ accentColor: COLORS.primary }} />
                          {c}
                        </label>
                      ))}
                    </div>
                    <GradientButton type="submit" Icon={Send} full>Enviar evaluación</GradientButton>
                    {confirmation && <p className="mt-3 text-sm px-3 py-2 rounded-xl" style={{ backgroundColor: COLORS.successSoft, color: COLORS.success }}>{confirmation}</p>}
                  </form>
                )}

                <div className={canEdit ? 'lg:col-span-3 rounded-2xl overflow-hidden overflow-x-auto' : 'lg:col-span-5 rounded-2xl overflow-hidden overflow-x-auto'} style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                  {!canEdit && <p className="text-xs px-5 pt-4" style={{ color: COLORS.subtext }}>Los colaboradores reciben un enlace directo a su evaluación — aquí solo puedes consultar el estado.</p>}
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        {[...['Colaborador', 'Tipo', 'Enviada', 'Vence', 'Estado'], ...(canEdit ? ['Enlace'] : [])].map((h) => (
                          <th key={h} className="text-left px-5 py-3 text-xs font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.04em' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...evaluations].sort((a, b) => (a.sentDate < b.sentDate ? 1 : -1)).map((ev) => {
                        const emp = EMPLOYEES.find((e) => e.id === ev.employeeId) || { name: 'Colaborador no encontrado', initials: '', area: '', departamento: '' };
                        return (
                          <tr key={ev.id}>
                            <td className="px-5 py-3 font-semibold">{emp.name}</td>
                            <td className="px-5 py-3" style={{ color: COLORS.subtext }}>{ev.type}</td>
                            <td className="px-5 py-3" style={{ color: COLORS.subtext, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{formatDate(ev.sentDate)}</td>
                            <td className="px-5 py-3" style={{ color: COLORS.subtext, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{formatDate(ev.dueDate)}</td>
                            <td className="px-5 py-3"><StampBadge status={ev.status} /></td>
                            {canEdit && (
                              <td className="px-5 py-3">
                                {ev.status === 'Completada' ? <span className="text-xs" style={{ color: COLORS.subtext }}>—</span> : (
                                  <button onClick={() => openRespond(perfSurvey.id, ev.id)} className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full text-white nav-hover" style={{ background: GRADIENT }}>
                                    <Eye size={12} /> Ver enlace
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {evaluationsTab === 'clima' && (() => {
              const encuestasClima = surveys.filter((x) => x.type === 'Clima laboral');
              const activas = encuestasClima.filter((x) => estadoEfectivo(x) === 'Activa').length;
              return (
                <div key="clima" className="q-anim">
                  <p className="text-sm mb-4" style={{ color: COLORS.subtext }}>Encuestas de clima laboral de las empresas seleccionadas. Abre el panel de cada una para compartir su link, ver su avance y cerrarla.</p>
                  <div className="grid grid-cols-2 gap-4 mb-5 max-w-md">
                    <KpiCard label="Encuestas activas" value={activas} accent={COLORS.dark} />
                    <KpiCard label="Encuestas de clima" value={encuestasClima.length} accent={COLORS.primary} />
                  </div>
                  {cargandoEncuestas && <p className="text-sm" style={{ color: COLORS.subtext }}>Cargando encuestas...</p>}
                  {!cargandoEncuestas && encuestasClima.length === 0 && (
                    <p className="text-sm" style={{ color: COLORS.subtext }}>No hay encuestas de clima para las empresas seleccionadas.</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {encuestasClima.map((x) => (
                      <div key={x.id} className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                        <div className="mb-2"><EstadoBadge estado={estadoEfectivo(x)} /></div>
                        <p className="font-bold">{x.title}</p>
                        <p className="text-xs mt-1 mb-4" style={{ color: COLORS.subtext }}>{x.empresaNombre} · {x.questions.length} preguntas{x.fechaLimite ? ` · hasta ${formatDate(x.fechaLimite)}` : ''}</p>
                        <div className="flex flex-wrap gap-2">
                          {canEdit && <GradientButton onClick={() => { setEvaluationsTab('crear'); setPanelEncuestaId(x.id); setBuilderMode('detalle'); }} Icon={LayoutGrid}>Abrir panel</GradientButton>}
                          <GhostButton onClick={() => openPreview(x.id)} Icon={Eye}>Vista previa</GhostButton>
                        </div>
                      </div>
                    ))}
                  </div>
                  {canEdit && (
                    <button onClick={() => { setEvaluationsTab('crear'); setBuilderMode('form'); }} className="flex items-center gap-1.5 text-sm font-bold mt-5" style={{ color: COLORS.primary }}>
                      <Plus size={15} /> Crear una encuesta de clima
                    </button>
                  )}
                </div>
              );
            })()}

            {evaluationsTab === 'crear' && canEdit && builderMode === 'lista' && (
              <div key="crear-lista" className="q-anim">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm" style={{ color: COLORS.subtext }}>Plantillas de evaluaciones y encuestas creadas.</p>
                  <GradientButton onClick={() => setBuilderMode('form')} Icon={Plus}>Nueva encuesta/evaluación</GradientButton>
                </div>
                {cargandoEncuestas && <p className="text-sm mb-4" style={{ color: COLORS.subtext }}>Cargando encuestas...</p>}
                {!cargandoEncuestas && surveys.length === 0 && <p className="text-sm mb-4" style={{ color: COLORS.subtext }}>No hay encuestas para las empresas seleccionadas.</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {surveys.map((s) => (
                    <div key={s.id} className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                      <div className="mb-2"><EstadoBadge estado={estadoEfectivo(s)} /></div>
                      <div className="flex items-start justify-between mb-1 gap-2">
                        <button onClick={() => { setPanelEncuestaId(s.id); setBuilderMode('detalle'); }} className="font-bold text-left hover:underline">{s.title}</button>
                        <button onClick={() => handleDeleteSurvey(s)} title="Eliminar" className="shrink-0"><Trash2 size={15} style={{ color: COLORS.subtext }} /></button>
                      </div>
                      <p className="text-xs mb-2" style={{ color: COLORS.subtext }}>{s.empresaNombre ? `${s.empresaNombre} · ` : ''}{s.type} · {s.questions.length} preguntas{s.anonima ? ' · Anónima' : ''}</p>
                      <p className="text-sm mb-4" style={{ color: COLORS.text }}>{s.description}</p>
                      <div className="flex flex-wrap gap-2">
                        <GradientButton onClick={() => { setPanelEncuestaId(s.id); setBuilderMode('detalle'); }} Icon={LayoutGrid}>Abrir panel</GradientButton>
                        <GhostButton onClick={() => openPreview(s.id)} Icon={Eye}>Vista previa</GhostButton>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {evaluationsTab === 'crear' && canEdit && builderMode === 'detalle' && surveys.find((x) => x.id === panelEncuestaId) && (() => {
              const enc = surveys.find((x) => x.id === panelEncuestaId);
              return (
                <PanelEncuesta
                  puedeExportar={esAdmin}
                  key={enc.id}
                  encuesta={enc}
                  empresas={empresasDisponibles}
                  canEdit={canEdit}
                  onVolver={() => { setBuilderMode('lista'); setPanelEncuestaId(null); }}
                  onCambio={() => setRecargaEncuestas((n) => n + 1)}
                  onVistaPrevia={() => openPreview(enc.id)}
                  onGuardarPlantilla={() => handleGuardarPlantilla(enc)}
                />
              );
            })()}
            {evaluationsTab === 'crear' && canEdit && builderMode === 'detalle' && !cargandoEncuestas && !surveys.find((x) => x.id === panelEncuestaId) && (
              <div className="q-anim">
                <button onClick={() => setBuilderMode('lista')} className="flex items-center gap-1.5 text-sm font-semibold mb-4" style={{ color: COLORS.subtext }}><ArrowLeft size={14} /> Volver a mis encuestas</button>
                <p className="text-sm" style={{ color: COLORS.subtext }}>Esta encuesta no pertenece a las empresas seleccionadas.</p>
              </div>
            )}
            {evaluationsTab === 'crear' && canEdit && builderMode === 'form' && (
              <AsistenteEncuesta
                soloClima={esClima}
                key="asistente"
                empresas={empresasDisponibles}
                empresaInicial={activeEmpresaIds[0] || ''}
                onCancelar={() => setBuilderMode('lista')}
                onGuardado={() => { setRecargaEncuestas((n) => n + 1); setBuilderMode('lista'); }}
              />
            )}
          </section>
        )}

        {view === 'resultados' && (
          <section key="resultados" className="q-anim">
            <SectionHeader icon={LineChartIcon} title="Resultados" subtitle="Elige el reporte que quieres consultar." />

            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              {reportTabs.map((t) => <Pill key={t.id} active={resultadosReport === t.id} onClick={() => setResultadosReport(t.id)} Icon={t.Icon}>{t.label}</Pill>)}
            </div>

            {resultadosReport === 'individual' && (
              <div key="individual" className="q-anim">
                <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
                  {EMPLOYEES.map((emp) => (
                    <button key={emp.id} onClick={() => setSelectedEmployeeId(emp.id)} className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 ${selectedEmployeeId === emp.id ? 'nav-hover' : 'chip-hover'}`}
                      style={{ background: selectedEmployeeId === emp.id ? GRADIENT : COLORS.base, color: selectedEmployeeId === emp.id ? '#fff' : COLORS.text, boxShadow: selectedEmployeeId === emp.id ? GRADIENT_SHADOW : NEU_SMALL }}>
                      <Avatar initials={emp.initials} size={26} gradient={selectedEmployeeId === emp.id} />
                      {emp.name}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                  <div className="lg:col-span-2 rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                    <div className="flex items-center gap-3 mb-4">
                      <Avatar initials={selectedEmployee.initials} size={64} gradient />
                      <div>
                        <p className="font-bold text-lg">{selectedEmployee.name}</p>
                        <p className="text-xs flex items-center gap-1" style={{ color: COLORS.subtext }}><Building2 size={12} /> {selectedEmployee.area} · {selectedEmployee.departamento}</p>
                      </div>
                    </div>
                    {latestScored ? (
                      <>
                        <p className="text-xs font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Promedio general</p>
                        <p className="text-4xl font-extrabold mb-4" style={{ fontFamily: "'IBM Plex Mono', monospace", color: scoreColor(overallScore(latestScored.scores)) }}>
                          {overallScore(latestScored.scores)}<span className="text-lg" style={{ color: COLORS.subtext }}>/10</span>
                        </p>
                        <p className="text-xs mb-4" style={{ color: COLORS.subtext }}>Última evaluación: {latestScored.type} · {formatDate(latestScored.sentDate)}</p>
                      </>
                    ) : <p className="text-sm py-6 text-center" style={{ color: COLORS.subtext }}>Aún no hay evaluaciones completadas para este colaborador.</p>}
                    <p className="text-xs font-bold uppercase mt-2 mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Historial</p>
                    <div className="flex flex-col gap-2">
                      {employeeEvals.map((ev) => (
                        <div key={ev.id} className="flex items-center justify-between py-2 px-3 rounded-xl text-sm" style={{ boxShadow: NEU_INSET }}>
                          <div>
                            <p className="font-semibold">{ev.type}</p>
                            <p className="text-xs" style={{ color: COLORS.subtext }}>{formatDate(ev.sentDate)}</p>
                          </div>
                          {ev.scores ? <span className="font-bold" style={{ fontFamily: "'IBM Plex Mono', monospace", color: scoreColor(overallScore(ev.scores)) }}>{overallScore(ev.scores)}</span> : <StampBadge status={ev.status} />}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-3 rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                    <p className="text-sm font-bold mb-2">Perfil de competencias</p>
                    {radarData.length ? (
                      <ResponsiveContainer width="100%" height={320}>
                        <RadarChart data={radarData}>
                          <PolarGrid stroke={COLORS.border} />
                          <PolarAngleAxis dataKey="competencia" tick={{ fontSize: 12, fill: COLORS.text }} />
                          <PolarRadiusAxis domain={[0, 10]} tick={{ fontSize: 10, fill: COLORS.subtext }} />
                          <Radar dataKey="valor" stroke={COLORS.primary} fill={COLORS.primary} fillOpacity={0.3} />
                        </RadarChart>
                      </ResponsiveContainer>
                    ) : <div className="h-64 flex items-center justify-center text-sm" style={{ color: COLORS.subtext }}>Sin datos suficientes para mostrar el perfil de competencias.</div>}
                  </div>
                </div>
              </div>
            )}

            {resultadosReport === 'clima' && (() => {
              const encuestasClima = surveys.filter((x) => x.type === 'Clima laboral' && x.estado !== 'Borrador');
              const vigentes = climaSeleccion.filter((id) => encuestasClima.some((x) => x.id === id));
              const seleccion = vigentes.length ? encuestasClima.filter((x) => vigentes.includes(x.id)) : encuestasClima.slice(0, 1);
              const ids = seleccion.map((x) => x.id);
              const claveSel = ids.join(',');
              const empresaRepetida = new Set(seleccion.map((x) => x.empresaId)).size < seleccion.length;
              const alternar = (id) => {
                const actual = ids;
                if (actual.includes(id)) { if (actual.length > 1) setClimaSeleccion(actual.filter((x) => x !== id)); }
                else setClimaSeleccion([...actual, id]);
              };
              return (
                <div key="clima" className="q-anim">
                  {cargandoEncuestas && <p className="text-sm" style={{ color: COLORS.subtext }}>Cargando encuestas...</p>}
                  {!cargandoEncuestas && encuestasClima.length === 0 && (
                    <p className="text-sm" style={{ color: COLORS.subtext }}>No hay encuestas de clima activas o cerradas para las empresas seleccionadas.</p>
                  )}
                  {seleccion.length > 0 && (
                    <>
                      <div className="rounded-2xl p-4 mb-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                        <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
                          <div>
                            <p className="text-sm font-bold">Encuestas a analizar</p>
                            <p className="text-xs" style={{ color: COLORS.subtext }}>Selecciona varias para analizar a las empresas juntas como grupo.</p>
                          </div>
                          <div className="flex gap-2">
                            {encuestasClima.length > 1 && seleccion.length < encuestasClima.length && (
                              <button onClick={() => setClimaSeleccion(encuestasClima.map((x) => x.id))} className="text-xs font-bold" style={{ color: COLORS.primary }}>Seleccionar todas</button>
                            )}
                            {seleccion.length > 1 && (
                              <button onClick={() => setClimaSeleccion([ids[0]])} className="text-xs font-bold" style={{ color: COLORS.subtext }}>Solo una</button>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {encuestasClima.map((x) => {
                            const activa = ids.includes(x.id);
                            return (
                              <button
                                key={x.id}
                                type="button"
                                onClick={() => alternar(x.id)}
                                aria-pressed={activa}
                                className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-semibold ${activa ? 'nav-hover' : 'chip-hover'}`}
                                style={{
                                  background: activa ? GRADIENT : COLORS.base,
                                  color: activa ? '#fff' : COLORS.text,
                                  boxShadow: activa ? GRADIENT_SHADOW : NEU_SMALL,
                                  transition: 'background 200ms ease, box-shadow 200ms ease, color 200ms ease',
                                }}
                              >
                                <span className="flex items-center justify-center rounded-full" style={{ width: 16, height: 16, background: activa ? 'rgba(255,255,255,0.25)' : 'rgba(32,54,71,0.08)' }}>
                                  {activa && <CircleCheck size={12} />}
                                </span>
                                <span>{x.empresaNombre} · {x.title}</span>
                                <EstadoBadge estado={estadoEfectivo(x)} />
                              </button>
                            );
                          })}
                        </div>
                        {empresaRepetida && (
                          <p className="text-xs mt-3 rounded-xl px-3 py-2" style={{ background: COLORS.warningSoft, color: '#7a5510' }}>
                            Elegiste dos encuestas de la misma empresa: sus respuestas se sumarán como si fueran un solo periodo.
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
                        <p className="text-sm font-bold">
                          {seleccion.length > 1 ? `Análisis conjunto · ${seleccion.length} encuestas` : `${seleccion[0].empresaNombre} · ${seleccion[0].title}`}
                        </p>
                        <div className="flex gap-2">
                          <Pill active={climaVista === 'graficas'} onClick={() => setClimaVista('graficas')} Icon={BarChart2}>Gráficas</Pill>
                          <Pill active={climaVista === 'analisis'} onClick={() => setClimaVista('analisis')} Icon={ClipboardList}>Análisis y plan de acción</Pill>
                        </div>
                      </div>
                      {climaVista === 'graficas' && <ResultadosEncuesta key={claveSel} encuesta={seleccion[0]} grupo={seleccion} puedeExportar={esAdmin} />}
                      {climaVista === 'analisis' && <AnalisisEncuesta key={`a-${claveSel}`} encuesta={seleccion[0]} grupo={seleccion} puedeExportar={esAdmin} />}
                    </>
                  )}
                </div>
              );
            })()}

            {(resultadosReport === 'ninebox' || resultadosReport === 'distribucion') && (
              <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
                <Pill active={analysisAreaFilter === 'Todas'} onClick={() => setAnalysisAreaFilter('Todas')}>Todas las áreas</Pill>
                {AREAS.map((a) => <Pill key={a.id} active={analysisAreaFilter === a.id} onClick={() => setAnalysisAreaFilter(a.id)}>{a.id}</Pill>)}
              </div>
            )}

            {resultadosReport === 'ninebox' && (
              <div key="ninebox" className="rounded-2xl p-5 q-anim" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                <p className="text-sm font-bold mb-1">Matriz de talento (desempeño x potencial)</p>
                <p className="text-xs mb-4" style={{ color: COLORS.subtext }}>Solo incluye colaboradores con al menos una evaluación completada.</p>
                <div className="flex gap-3">
                  <div className="flex items-center justify-center text-xs font-bold uppercase shrink-0" style={{ color: COLORS.subtext, writingMode: 'vertical-rl', letterSpacing: '0.08em' }}>Potencial</div>
                  <div className="flex-1">
                    <div className="grid grid-cols-3 gap-2">
                      {['Alto', 'Medio', 'Bajo'].map((row) => (['Bajo', 'Medio', 'Alto'].map((col) => {
                        const label = NINE_BOX_LABELS[row][col];
                        const cellEmployees = nineBoxData.filter((d) => potencialBucket(d.pot) === row && performanceBucket(d.perf) === col);
                        const cellBg = GOOD_LABELS.includes(label) ? COLORS.successSoft : WATCH_LABELS.includes(label) ? COLORS.dangerSoft : COLORS.base;
                        return (
                          <div key={`${row}-${col}`} className="rounded-xl p-2.5" style={{ backgroundColor: cellBg, boxShadow: NEU_INSET, minHeight: 108 }}>
                            <p className="text-[11px] font-bold uppercase mb-1.5" style={{ color: COLORS.text, letterSpacing: '0.03em' }}>{label}</p>
                            <div className="flex flex-wrap gap-1">
                              {cellEmployees.map((d) => (
                                <div key={d.emp.id} title={d.emp.name} className="flex items-center gap-1 rounded-full pl-1 pr-2 py-0.5" style={{ backgroundColor: '#fff', boxShadow: NEU_SMALL }}>
                                  <Avatar initials={d.emp.initials} size={18} />
                                  <span className="text-[11px] font-semibold">{d.emp.name.split(' ')[0]}</span>
                                </div>
                              ))}
                              {cellEmployees.length === 0 && <span className="text-[11px]" style={{ color: COLORS.subtext }}>—</span>}
                            </div>
                          </div>
                        );
                      })))}
                    </div>
                    <p className="text-center text-xs font-bold uppercase mt-2" style={{ color: COLORS.subtext, letterSpacing: '0.08em' }}>Desempeño →</p>
                  </div>
                </div>
              </div>
            )}

            {resultadosReport === 'distribucion' && (
              <div key="distribucion" className="rounded-2xl p-5 q-anim" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                <p className="text-sm font-bold mb-1">Distribución de calificaciones</p>
                <p className="text-xs mb-3" style={{ color: COLORS.subtext }}>{distribution.data.length ? `Promedio: ${distribution.mean} · Desviación estándar: ${distribution.std}` : 'Sin evaluaciones completadas en este alcance.'}</p>
                {distribution.data.length > 0 && (
                  <ResponsiveContainer width="100%" height={280}>
                    <ComposedChart data={distribution.data}>
                      <CartesianGrid stroke={COLORS.border} vertical={false} />
                      <XAxis dataKey="bucket" tick={{ fontSize: 12, fill: COLORS.subtext }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: COLORS.subtext }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: 'none', boxShadow: NEU_SMALL }} />
                      <Bar dataKey="conteo" name="Colaboradores" fill={COLORS.primary} radius={[6, 6, 0, 0]} />
                      <Line type="monotone" dataKey="curva" name="Curva normal" stroke={COLORS.danger} strokeWidth={2} dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}

            {resultadosReport === 'area' && (
              <div key="area" className="rounded-2xl p-5 q-anim" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                <div className="flex items-center gap-1.5 mb-4 text-sm flex-wrap">
                  <button onClick={() => { setSelectedArea(null); setSelectedDept(null); }} className="font-semibold" style={{ color: !selectedArea ? COLORS.text : COLORS.subtext }}>Empresa</button>
                  {selectedArea && (<><ChevronLeft size={14} className="rotate-180" style={{ color: COLORS.subtext }} /><button onClick={() => setSelectedDept(null)} className="font-semibold" style={{ color: !selectedDept ? COLORS.text : COLORS.subtext }}>{selectedArea}</button></>)}
                  {selectedDept && (<><ChevronLeft size={14} className="rotate-180" style={{ color: COLORS.subtext }} /><span className="font-semibold">{selectedDept}</span></>)}
                </div>

                {!selectedArea && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {AREAS.map((a) => {
                      const list = employeesInScope(a.id, null); const avg = avgPerf(list);
                      return (
                        <button key={a.id} onClick={() => setSelectedArea(a.id)} className="text-left rounded-xl p-4 card-hover" style={{ boxShadow: NEU_SMALL }}>
                          <p className="font-bold mb-1">{a.id}</p>
                          <p className="text-xs mb-3" style={{ color: COLORS.subtext }}>{list.length} colaboradores</p>
                          <p className="text-2xl font-extrabold" style={{ fontFamily: "'IBM Plex Mono', monospace", color: scoreColor(avg) }}>{avg ?? '—'}<span className="text-sm" style={{ color: COLORS.subtext }}>{avg ? '/10' : ''}</span></p>
                        </button>
                      );
                    })}
                  </div>
                )}
                {selectedArea && !selectedDept && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {AREAS.find((a) => a.id === selectedArea).departamentos.map((dept) => {
                      const list = employeesInScope(selectedArea, dept); const avg = avgPerf(list);
                      return (
                        <button key={dept} onClick={() => setSelectedDept(dept)} className="text-left rounded-xl p-4 card-hover" style={{ boxShadow: NEU_SMALL }}>
                          <p className="font-bold mb-1">{dept}</p>
                          <p className="text-xs mb-3" style={{ color: COLORS.subtext }}>{list.length} colaboradores</p>
                          <p className="text-2xl font-extrabold" style={{ fontFamily: "'IBM Plex Mono', monospace", color: scoreColor(avg) }}>{avg ?? '—'}<span className="text-sm" style={{ color: COLORS.subtext }}>{avg ? '/10' : ''}</span></p>
                        </button>
                      );
                    })}
                  </div>
                )}
                {selectedArea && selectedDept && (
                  <div className="flex flex-col gap-2">
                    {employeesInScope(selectedArea, selectedDept).map((emp) => {
                      const perf = employeePerformance(emp.id, evaluations);
                      return (
                        <div key={emp.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ boxShadow: NEU_INSET }}>
                          <Avatar initials={emp.initials} size={40} />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold">{emp.name}</p>
                            <p className="text-xs" style={{ color: COLORS.subtext }}>Potencial: {emp.potencial}/10</p>
                          </div>
                          <p className="font-bold text-sm" style={{ fontFamily: "'IBM Plex Mono', monospace", color: scoreColor(perf) }}>{perf ?? '—'}</p>
                          <button onClick={() => { setResultadosReport('individual'); setSelectedEmployeeId(emp.id); }} className="text-xs font-bold px-3 py-1.5 rounded-full text-white nav-hover" style={{ background: GRADIENT }}>Ver perfil</button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {view === 'psicometria' && esAdmin && (
          <section key="psicometria" className="q-anim">
            <SectionHeader icon={Brain} title="Pruebas psicométricas" subtitle="Catálogo de pruebas, aplicación a candidatos y colaboradores, y resultados confidenciales." />
            <PruebasPsicometricas />
          </section>
        )}

        {view === 'salud' && (
          <section key="salud" className="q-anim">
            <SectionHeader icon={HeartPulse} title="Salud Emocional" subtitle="Pulso anímico de la organización y prevención de riesgos psicosociales." />

            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              <Pill active={saludTab === 'pulso'} onClick={() => setSaludTab('pulso')} Icon={Activity}>Pulso de la organización</Pill>
              <Pill active={saludTab === 'riesgos'} onClick={() => setSaludTab('riesgos')} Icon={ShieldAlert}>Riesgos psicosociales</Pill>
            </div>

            {saludTab === 'pulso' && (
              <div key="pulso" className="rounded-2xl p-6 q-anim" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                <p className="text-xs mb-4 max-w-2xl" style={{ color: COLORS.subtext }}>
                  Medir el estado anímico de la organización es fundamental para la consecución de los objetivos de negocio. Estados negativos que se repiten en el tiempo y con niveles de intensidad altos son síntomas a tener en cuenta para prevenir la aparición de riesgos psicosociales.
                </p>
                <h2 className="text-3xl font-extrabold mb-5" style={{ fontFamily: "'Space Grotesk', sans-serif", backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  {PULSE_STATS.total} Pulsos medidos
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                  {[
                    { label: 'Pulso positivo', value: PULSE_STATS.positivo, color: COLORS.success },
                    { label: 'Pulso negativo', value: PULSE_STATS.negativo, color: COLORS.danger },
                    { label: 'Pulso neutro', value: PULSE_STATS.neutro, color: '#E08A4D' },
                  ].map((s) => (
                    <div key={s.label}>
                      <p className="text-xl font-extrabold mb-1.5" style={{ color: s.color, fontFamily: "'IBM Plex Mono', monospace" }}>{s.value}%</p>
                      <div className="w-full h-2 rounded-full overflow-hidden mb-1.5" style={{ boxShadow: NEU_INSET }}>
                        <div className="h-full rounded-full" style={{ width: `${s.value}%`, backgroundColor: s.color }} />
                      </div>
                      <p className="text-xs font-semibold" style={{ color: COLORS.subtext }}>{s.label}</p>
                    </div>
                  ))}
                </div>

                <div className="overflow-x-auto pb-2">
                  <div style={{ display: 'grid', gridTemplateColumns: `28px repeat(${PULSE_CALENDAR.length}, 14px)`, gap: '3px', width: 'fit-content' }}>
                    <div />
                    {PULSE_CALENDAR.map((w, i) => (
                      <div key={i} className="text-[9px] whitespace-nowrap" style={{ color: COLORS.subtext }}>{w.monthLabel || ''}</div>
                    ))}
                    {PULSE_WEEKDAYS.map((day, r) => (
                      <React.Fragment key={day}>
                        <div className="text-[9px] flex items-center" style={{ color: COLORS.subtext }}>{day}</div>
                        {PULSE_CALENDAR.map((w, i) => {
                          const status = w.days[r];
                          const color = status === 'positivo' ? COLORS.success : status === 'negativo' ? COLORS.danger : status === 'neutro' ? '#E8A94D' : '#E2E6EC';
                          return <div key={i} style={{ width: 14, height: 14, borderRadius: 4, backgroundColor: color }} />;
                        })}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {saludTab === 'riesgos' && (
              <div key="riesgos" className="flex flex-col gap-5 q-anim">
                <div className="rounded-2xl p-6" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                  <p className="text-xs mb-4 max-w-2xl" style={{ color: COLORS.subtext }}>
                    Esta matriz sirve para la detección temprana y gestión de los riesgos psicosociales de la organización, con el objetivo de facilitar un entorno de trabajo más saludable, seguro y equilibrado para todas las personas.
                  </p>
                  <h2 className="text-3xl font-extrabold mb-5" style={{ fontFamily: "'Space Grotesk', sans-serif", backgroundImage: GRADIENT, WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                    {RISK_USERS_TOTAL} Usuarios en matriz de Riesgos Psicosociales
                  </h2>
                  <ResponsiveContainer width="100%" height={320}>
                    <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                      <ReferenceArea x1={0} x2={5} y1={0} y2={50} fill={COLORS.successSoft} fillOpacity={1} />
                      <ReferenceArea x1={0} x2={5} y1={50} y2={100} fill={COLORS.warningSoft} fillOpacity={1} />
                      <ReferenceArea x1={5} x2={10} y1={0} y2={50} fill={COLORS.warningSoft} fillOpacity={1} />
                      <ReferenceArea x1={5} x2={10} y1={50} y2={100} fill={COLORS.dangerSoft} fillOpacity={1} />
                      <CartesianGrid stroke="rgba(255,255,255,0.6)" />
                      <XAxis type="number" dataKey="intensidad" name="Intensidad" domain={[0, 10]} tick={{ fontSize: 11, fill: COLORS.text }} label={{ value: 'Intensidad', position: 'insideBottom', offset: -6, fontSize: 11, fill: COLORS.text }} />
                      <YAxis type="number" dataKey="recurrencia" name="Recurrencia" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: COLORS.text }} />
                      <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ fontSize: 12, borderRadius: 10, border: 'none', boxShadow: NEU_SMALL }} formatter={(value, name) => [name === 'recurrencia' ? `${value}%` : value, name === 'recurrencia' ? 'Recurrencia' : 'Intensidad']} />
                      <Scatter data={RISK_SCATTER_DATA} fill={COLORS.primary} fillOpacity={0.85} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>

                <div className="rounded-2xl p-6" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                  <p className="text-sm font-bold mb-1">Tabla de Factores de riesgos psicosociales</p>
                  <p className="text-xs mb-4" style={{ color: COLORS.subtext }}>
                    Los datos corresponden a {RISK_SUMMARY.usuariosRiesgo} usuarios que han marcado un riesgo psicosocial con intensidad mayor o igual {RISK_SUMMARY.intensidadMinima} de un total de {RISK_SUMMARY.usuariosActivos} usuarios activos en pulso. (Es decir un {RISK_SUMMARY.porcentaje}% del total de usuarios activos en pulso)
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          {['Factores de riesgo', 'Núm. de veces marcado', 'Núm. usuarios', 'Valor negativo promedio', 'Porcentaje de representatividad'].map((h) => (
                            <th key={h} className="text-left px-4 py-2.5 text-xs font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.03em' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {RISK_FACTORS_TABLE.map((row, i) => (
                          <tr key={row.factor}>
                            <td className="px-4 py-3 font-semibold">{row.factor}</td>
                            <td className="px-4 py-3" style={{ color: COLORS.subtext, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{row.veces}</td>
                            <td className="px-4 py-3" style={{ color: COLORS.subtext, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{row.usuarios}</td>
                            <td className="px-4 py-3" style={{ color: COLORS.danger, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12 }}>{row.valorNegativo.toFixed(2)}</td>
                            <td className="px-4 py-3">
                              <span className="inline-flex items-center justify-center rounded-full text-xs font-bold" style={{
                                width: 40, height: 40,
                                backgroundColor: i === 0 ? COLORS.danger : 'transparent',
                                color: i === 0 ? '#fff' : COLORS.danger,
                                border: i === 0 ? 'none' : `2px solid ${COLORS.danger}`,
                              }}>{row.representatividad}%</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
    {cambiandoContrasena && (
      <CrearContrasena modo="ventana" onListo={() => setCambiandoContrasena(false)} onCancelar={() => setCambiandoContrasena(false)} />
    )}
    {previewSurvey && previewMode === 'preview' && (
      <VistaPreviaEncuesta
        encuesta={{ titulo: previewSurvey.title, descripcion: previewSurvey.description, anonima: previewSurvey.anonima !== false }}
        preguntas={previewSurvey.questions.map((q) => ({ id: String(q.id), texto: q.text, tipo_respuesta: TIPO_UI_A_DB[q.type] || q.type, opciones: q.options || null }))}
        empresaId={previewSurvey.empresaId}
        onCerrar={() => setPreviewSurveyId(null)}
      />
    )}
    {previewSurvey && previewMode === 'respond' && (
      <SurveyPreview
        survey={previewSurvey}
        mode={previewMode}
        onClose={() => setPreviewSurveyId(null)}
        onSubmit={(answers) => { if (respondingEvalId) completeEvaluation(respondingEvalId, answers); }}
      />
    )}
    </>
  );
}

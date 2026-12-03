import React, { useState, useMemo, useEffect } from 'react';
import { supabase } from './supabaseClient';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  ComposedChart, Line, ScatterChart, Scatter, Cell, ReferenceArea, PieChart, Pie,
} from 'recharts';
import {
  LayoutGrid, ClipboardList, LineChart as LineChartIcon, Send,
  CircleCheck, Clock, AlertTriangle, Users, TrendingUp,
  ChevronLeft, Grid3x3, Waves, Building2, BarChart2,
  Plus, Trash2, Eye, X, ArrowLeft, ArrowRight, Shield,
  HeartPulse, Activity, ShieldAlert, ChevronDown,
} from 'lucide-react';

const COLORS = {
  dark: '#12232e',
  darkShadow: '#203647',
  primary: '#007cc7',
  primaryLight: '#4da8da',
  base: '#eefbfb',
  text: '#12232e',
  subtext: '#5C7A8A',
  border: 'rgba(32,54,71,0.08)',
  success: '#2F9E6E',
  successSoft: '#DCF3E9',
  warning: '#D9A441',
  warningSoft: '#FBEFD9',
  danger: '#D1495B',
  dangerSoft: '#FBE1E5',
};
const GRADIENT = 'linear-gradient(135deg, #007cc7 0%, #4da8da 100%)';
const GRADIENT_DARK = 'linear-gradient(160deg, #12232e 0%, #203647 100%)';
const NEU_RAISED = '8px 8px 18px rgba(32,54,71,0.16), -8px -8px 18px rgba(255,255,255,0.9)';
const NEU_SMALL = '4px 4px 10px rgba(32,54,71,0.14), -4px -4px 10px rgba(255,255,255,0.9)';
const NEU_INSET = 'inset 4px 4px 9px rgba(32,54,71,0.14), inset -4px -4px 9px rgba(255,255,255,0.75)';
const GRADIENT_SHADOW = '0 10px 22px rgba(0,124,199,0.35)';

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
  { id: 'evaluaciones', label: 'Evaluaciones', Icon: ClipboardList },
  { id: 'resultados', label: 'Resultados', Icon: LineChartIcon },
  { id: 'salud', label: 'Salud Emocional', Icon: HeartPulse },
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

function emptyQuestion() {
  return { id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, text: '', type: 'Escala 1-10', options: '', dimension: '' };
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
      .select('id, nombre, potencial, departamentos(nombre, areas(nombre))')
      .in('empresa_id', activeEmpresaIds)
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
          };
        });
        setEMPLOYEES(mapeados);
        setCargandoColaboradores(false);
      });
  }, [activeEmpresaIds]);
  useEffect(() => { if (EMPLOYEES.length > 0 && !EMPLOYEES.some((e) => e.id === selectedEmployeeId)) { setSelectedEmployeeId(EMPLOYEES[0].id); } }, [EMPLOYEES]); 
  const canEdit = activeRole === 'Administrador';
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
  const [climaConfirmation, setClimaConfirmation] = useState(null);
  const [climaLink, setClimaLink] = useState('');
  const [surveys, setSurveys] = useState([]);
  const [cargandoEncuestas, setCargandoEncuestas] = useState(true);
  const [recargaEncuestas, setRecargaEncuestas] = useState(0);
  const [guardandoEncuesta, setGuardandoEncuesta] = useState(false);
  const [errorEncuesta, setErrorEncuesta] = useState(null);
  const [mostrarEmpresas, setMostrarEmpresas] = useState(false);
  const [builderMode, setBuilderMode] = useState('lista');
  const [draft, setDraft] = useState({ title: '', type: 'Evaluación de desempeño', description: '', empresaId: '', anonima: false, questions: [emptyQuestion()] });
  const [previewSurveyId, setPreviewSurveyId] = useState(null);
  const [previewMode, setPreviewMode] = useState('preview');
  const [respondingEvalId, setRespondingEvalId] = useState(null);
  const [form, setForm] = useState({ employeeId: null, type: 'Autoevaluación', dueDate: '', competencies: Object.fromEntries(COMPETENCIES.map((c) => [c, true])) });
  const [climaForm, setClimaForm] = useState({ area: '', dueDate: '' });
  const [chartView, setChartView] = useState('dispersion');
  const [insightIndex, setInsightIndex] = useState(0);

  useEffect(() => {
    if (activeEmpresaIds.length === 0) { setSurveys([]); setCargandoEncuestas(false); return; }
    setCargandoEncuestas(true);
    supabase
      .from('encuestas')
      .select('id, titulo, tipo, descripcion, anonima, creado_en, empresa_id, empresas(nombre), preguntas(id, texto, tipo_respuesta, opciones, dimension, orden)')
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
  async function handleClimaSubmit(e) {
    e.preventDefault();
    if (!climaForm.dueDate || !climaForm.area) return;
    setClimaConfirmation(null);
    setClimaLink('');
    const { data: encuesta, error: encuestaError } = await supabase
      .from('encuestas')
      .select('id, empresa_id')
      .eq('tipo', 'Clima laboral')
      .eq('empresa_id', climaForm.area)
      .order('creado_en', { ascending: true })
      .limit(1)
      .maybeSingle();
    if (encuestaError || !encuesta) {
      setClimaConfirmation('Esta empresa aún no tiene una encuesta de clima configurada.');
      return;
    }
    const { data: envio, error: envioError } = await supabase
      .from('envios')
      .insert({ empresa_id: encuesta.empresa_id, encuesta_id: encuesta.id, colaborador_id: null, estado: 'Pendiente', fecha_limite: climaForm.dueDate })
      .select()
      .single();
    if (envioError || !envio) {
      setClimaConfirmation('No se pudo generar el enlace. Intenta de nuevo.');
      return;
    }
    const link = `${window.location.origin}/responder/${envio.token}`;
    setClimaLink(link);
    setClimaConfirmation('Enlace generado correctamente.');
    setClimaForm((f) => ({ ...f, dueDate: '' }));
  }
  function addQuestion() { setDraft((d) => ({ ...d, questions: [...d.questions, emptyQuestion()] })); }
  function removeQuestion(id) { setDraft((d) => ({ ...d, questions: d.questions.filter((q) => q.id !== id) })); }
  function updateQuestion(id, field, value) { setDraft((d) => ({ ...d, questions: d.questions.map((q) => (q.id === id ? { ...q, [field]: value } : q)) })); }
  function abrirNuevaEncuesta() {
    setErrorEncuesta(null);
    setDraft((d) => ({ ...d, empresaId: d.empresaId || activeEmpresaIds[0] || empresasDisponibles[0]?.id || '' }));
    setBuilderMode('form');
  }
  async function handleCreateSurvey(e) {
    e.preventDefault();
    setErrorEncuesta(null);
    const validQuestions = draft.questions.filter((q) => q.text.trim());
    if (!draft.title.trim()) { setErrorEncuesta('Escribe un título.'); return; }
    if (!draft.empresaId) { setErrorEncuesta('Selecciona la empresa.'); return; }
    if (validQuestions.length === 0) { setErrorEncuesta('Agrega al menos una pregunta.'); return; }
    setGuardandoEncuesta(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: encuesta, error } = await supabase
      .from('encuestas')
      .insert({
        empresa_id: draft.empresaId,
        titulo: draft.title.trim(),
        tipo: draft.type,
        descripcion: draft.description.trim() || null,
        anonima: draft.anonima,
        creado_por: user?.id ?? null,
      })
      .select('id')
      .single();
    if (error || !encuesta) {
      console.error(error);
      setErrorEncuesta('No se pudo guardar la encuesta. Intenta de nuevo.');
      setGuardandoEncuesta(false);
      return;
    }
    const filas = validQuestions.map((q, i) => ({
      empresa_id: draft.empresaId,
      encuesta_id: encuesta.id,
      texto: q.text.trim(),
      tipo_respuesta: TIPO_UI_A_DB[q.type] || q.type,
      opciones: q.type === 'Opción múltiple' ? q.options.split(',').map((o) => o.trim()).filter(Boolean) : null,
      dimension: q.dimension?.trim() || null,
      orden: i + 1,
    }));
    const { error: errorPreguntas } = await supabase.from('preguntas').insert(filas);
    if (errorPreguntas) {
      console.error(errorPreguntas);
      await supabase.from('encuestas').delete().eq('id', encuesta.id);
      setErrorEncuesta('No se pudieron guardar las preguntas. Intenta de nuevo.');
      setGuardandoEncuesta(false);
      return;
    }
    setGuardandoEncuesta(false);
    setDraft({ title: '', type: 'Evaluación de desempeño', description: '', empresaId: '', anonima: false, questions: [emptyQuestion()] });
    setRecargaEncuestas((n) => n + 1);
    setBuilderMode('lista');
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

      <aside className="md:w-64 w-full flex md:flex-col justify-between md:justify-start shrink-0" style={{ background: GRADIENT_DARK }}>
        <div className="px-6 py-6 md:pb-3">
          <p className="font-extrabold text-xl leading-none" style={{ color: '#fff', fontFamily: "'Space Grotesk', sans-serif" }}>Bitácora</p>
          <p className="text-xs mt-1 font-semibold" style={{ color: COLORS.primaryLight, letterSpacing: '0.1em' }}>DE TALENTO</p>
        </div>
        <nav className="flex md:flex-col md:mt-2 md:px-3 md:gap-1.5 px-2 gap-1 items-center md:items-stretch">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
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
            onClick={() => setMostrarEmpresas((v) => !v)}
            className="flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs font-semibold mb-2 sidebar-item"
            style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.7)' }}
          >
            <span>
              Empresas:{' '}
              {activeEmpresaIds.length === empresasDisponibles.length
                ? 'Todas'
                : `${activeEmpresaIds.length} de ${empresasDisponibles.length}`}
            </span>
            <ChevronDown size={14} style={{ transform: mostrarEmpresas ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>
          {mostrarEmpresas && (
          <div className="flex flex-col gap-1.5 mb-2">
            {cargandoColaboradores && <p className="text-[10px] px-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Cargando...</p>}
            {empresasDisponibles.map((emp) => {
              const activa = activeEmpresaIds.includes(emp.id);
              return (
                <button
                  key={emp.id}
                  onClick={() => setActiveEmpresaIds((prev) => (activa ? prev.filter((id) => id !== emp.id) : [...prev, emp.id]))}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left ${activa ? 'nav-hover' : 'sidebar-item'}`}
                  style={{ background: activa ? GRADIENT : 'rgba(255,255,255,0.06)', color: activa ? '#fff' : 'rgba(255,255,255,0.6)' }}
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: activa ? '#fff' : 'rgba(255,255,255,0.3)' }} />
                  {emp.nombre}
                </button>
              );
            })}
          </div>
          )}
          <div className="mb-4" />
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

        {view === 'evaluaciones' && (
          <section key="evaluaciones" className="q-anim">
            <SectionHeader icon={ClipboardList} title="Evaluaciones" subtitle="Envía evaluaciones, revisa el clima laboral, o crea tus propias encuestas." />

            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              <Pill active={evaluationsTab === 'desempeno'} onClick={() => setEvaluationsTab('desempeno')} Icon={ClipboardList}>Desempeño</Pill>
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

            {evaluationsTab === 'clima' && (
              <div key="clima" className="q-anim">
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                  <p className="text-sm" style={{ color: COLORS.subtext }}>Envía la encuesta de clima laboral a tu equipo. Los resultados se consultan en el apartado de Resultados.</p>
                  <GhostButton onClick={() => openPreview(1)} Icon={Eye}>Ver como la verían los colaboradores</GhostButton>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-5 max-w-md">
                  <KpiCard label="Encuestas activas" value={1} accent={COLORS.dark} />
                  <KpiCard label="Preguntas" value={CLIMA_PREGUNTAS.length} accent={COLORS.primary} />
                </div>

                {canEdit ? (
                  <form onSubmit={handleClimaSubmit} className="max-w-md rounded-2xl p-5 h-fit" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                    <p className="text-sm font-bold mb-4">Enviar encuesta de clima</p>
                    <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Alcance</label>
                    <select className="w-full mb-4 px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} value={climaForm.area} onChange={(e) => setClimaForm((f) => ({ ...f, area: e.target.value }))}>
                    <option value="">Selecciona una empresa</option>
                    {empresasDisponibles.map((emp) => <option key={emp.id} value={emp.id}>{emp.nombre}</option>)}
                    </select>
                    <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Fecha límite</label>
                    <input type="date" required className="w-full mb-4 px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} value={climaForm.dueDate} onChange={(e) => setClimaForm((f) => ({ ...f, dueDate: e.target.value }))} />
                    <GradientButton type="submit" Icon={Send} full>Enviar encuesta</GradientButton>
                    {climaConfirmation && (
                      <div className="mt-3 text-sm px-3 py-2 rounded-xl" style={{ backgroundColor: COLORS.successSoft, color: COLORS.success }}>
                        <p>{climaConfirmation}</p>
                        {climaLink && (
                          <div className="flex items-center gap-2 mt-2">
                            <input readOnly value={climaLink} className="flex-1 px-2 py-1.5 rounded-lg text-xs" style={{ backgroundColor: '#fff', color: COLORS.text, border: 'none' }} />
                            <button type="button" onClick={() => navigator.clipboard.writeText(climaLink)} className="text-xs font-bold px-3 py-1.5 rounded-lg text-white shrink-0" style={{ background: GRADIENT }}>Copiar</button>
                          </div>
                        )}
                      </div>
                    )}
                  </form>
                ) : (
                  <div className="max-w-md rounded-2xl p-5 h-fit flex items-center" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                    <p className="text-sm" style={{ color: COLORS.subtext }}>El envío de encuestas está disponible solo para el rol Administrador.</p>
                  </div>
                )}
              </div>
            )}

            {evaluationsTab === 'crear' && canEdit && builderMode === 'lista' && (
              <div key="crear-lista" className="q-anim">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm" style={{ color: COLORS.subtext }}>Plantillas de evaluaciones y encuestas creadas.</p>
                  <GradientButton onClick={abrirNuevaEncuesta} Icon={Plus}>Nueva encuesta/evaluación</GradientButton>
                </div>
                {cargandoEncuestas && <p className="text-sm mb-4" style={{ color: COLORS.subtext }}>Cargando encuestas...</p>}
                {!cargandoEncuestas && surveys.length === 0 && <p className="text-sm mb-4" style={{ color: COLORS.subtext }}>No hay encuestas para las empresas seleccionadas.</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {surveys.map((s) => (
                    <div key={s.id} className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                      <div className="flex items-start justify-between mb-1 gap-2">
                        <p className="font-bold">{s.title}</p>
                        <button onClick={() => handleDeleteSurvey(s)} title="Eliminar" className="shrink-0"><Trash2 size={15} style={{ color: COLORS.subtext }} /></button>
                      </div>
                      <p className="text-xs mb-2" style={{ color: COLORS.subtext }}>{s.empresaNombre ? `${s.empresaNombre} · ` : ''}{s.type} · {s.questions.length} preguntas{s.anonima ? ' · Anónima' : ''}</p>
                      <p className="text-sm mb-4" style={{ color: COLORS.text }}>{s.description}</p>
                      <GhostButton onClick={() => openPreview(s.id)} Icon={Eye}>Vista previa</GhostButton>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {evaluationsTab === 'crear' && canEdit && builderMode === 'form' && (
              <div key="crear-form" className="q-anim">
                <button onClick={() => setBuilderMode('lista')} className="flex items-center gap-1.5 text-sm font-semibold mb-4" style={{ color: COLORS.subtext }}><ArrowLeft size={14} /> Volver a mis encuestas</button>
                <form onSubmit={handleCreateSurvey} className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Título</label>
                      <input type="text" required value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} placeholder="Ej. Evaluación 360° - Q3 2026" className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Tipo</label>
                      <select value={draft.type} onChange={(e) => setDraft((d) => ({ ...d, type: e.target.value, anonima: e.target.value === 'Clima laboral' ? true : d.anonima }))} className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }}>
                        <option>Evaluación de desempeño</option><option>Clima laboral</option><option>Otro</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Empresa</label>
                      <select required value={draft.empresaId} onChange={(e) => setDraft((d) => ({ ...d, empresaId: e.target.value }))} className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }}>
                        <option value="" disabled>Selecciona una empresa</option>
                        {empresasDisponibles.map((emp) => <option key={emp.id} value={emp.id}>{emp.nombre}</option>)}
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm font-semibold sm:pt-6 cursor-pointer">
                      <input type="checkbox" checked={draft.anonima} onChange={(e) => setDraft((d) => ({ ...d, anonima: e.target.checked }))} />
                      Respuestas anónimas
                    </label>
                  </div>
                  <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Descripción / instrucciones</label>
                  <textarea rows={2} value={draft.description} onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))} placeholder="Instrucciones para quien responde..." className="w-full px-3 py-2.5 rounded-xl text-sm mb-5 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} />
                  <p className="text-sm font-bold mb-2">Preguntas</p>
                  <div className="flex flex-col gap-3 mb-4">
                    {draft.questions.map((q, i) => (
                      <div key={q.id} className="rounded-xl p-3" style={{ boxShadow: NEU_INSET }}>
                        <div className="flex gap-2 mb-2 items-start">
                          <span className="text-xs font-bold pt-2 shrink-0" style={{ color: COLORS.subtext }}>{i + 1}.</span>
                          <input type="text" value={q.text} onChange={(e) => updateQuestion(q.id, 'text', e.target.value)} placeholder="Escribe la pregunta..." className="flex-1 px-3 py-2 rounded-lg text-sm min-w-0 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }} />
                          <select value={q.type} onChange={(e) => updateQuestion(q.id, 'type', e.target.value)} className="px-2 py-2 rounded-lg text-sm shrink-0 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
                            {QUESTION_TYPES.map((t) => <option key={t}>{t}</option>)}
                          </select>
                          <button type="button" onClick={() => removeQuestion(q.id)} className="shrink-0 pt-2"><Trash2 size={15} style={{ color: COLORS.danger }} /></button>
                        </div>
                        <input type="text" value={q.dimension} onChange={(e) => updateQuestion(q.id, 'dimension', e.target.value)} placeholder="Dimensión (opcional): Liderazgo, Comunicación..." className="px-3 py-1.5 rounded-lg text-xs ml-6 mb-2 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL, width: 'calc(100% - 1.5rem)' }} />
                        {q.type === 'Opción múltiple' && (
                          <input type="text" value={q.options} onChange={(e) => updateQuestion(q.id, 'options', e.target.value)} placeholder="Opciones separadas por coma: Excelente, Bueno, Regular, Malo" className="w-full px-3 py-2 rounded-lg text-sm ml-6 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL, width: 'calc(100% - 1.5rem)' }} />
                        )}
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={addQuestion} className="flex items-center gap-1.5 text-sm font-bold mb-5" style={{ color: COLORS.primary }}><Plus size={15} /> Agregar pregunta</button>
                  {errorEncuesta && <p className="text-sm font-semibold mb-3" style={{ color: COLORS.danger }}>{errorEncuesta}</p>}
                  <GradientButton type="submit" full>{guardandoEncuesta ? 'Guardando...' : 'Guardar encuesta/evaluación'}</GradientButton>
                </form>
              </div>
            )}
          </section>
        )}

        {view === 'resultados' && (
          <section key="resultados" className="q-anim">
            <SectionHeader icon={LineChartIcon} title="Resultados" subtitle="Elige el reporte que quieres consultar." />

            <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
              {REPORT_TABS.map((t) => <Pill key={t.id} active={resultadosReport === t.id} onClick={() => setResultadosReport(t.id)} Icon={t.Icon}>{t.label}</Pill>)}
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

            {resultadosReport === 'clima' && (
              <div key="clima-resultados" className="q-anim">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div className="rounded-2xl p-5 col-span-2 lg:col-span-2" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                    <p className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.08em' }}>Índice de clima</p>
                    <div className="flex items-end gap-3 flex-wrap">
                      <p className="text-3xl font-extrabold" style={{ color: COLORS.text, fontFamily: "'IBM Plex Mono', monospace" }}>
                        {CLIMA_INDICE_ACTUAL}<span className="text-base font-medium" style={{ color: COLORS.subtext }}>%</span>
                      </p>
                      <span className="flex items-center gap-1 text-sm font-bold mb-1" style={{ color: COLORS.success }}>
                        <TrendingUp size={15} strokeWidth={2.4} />
                        +{CLIMA_INDICE_ACTUAL - CLIMA_INDICE_ANTERIOR} pts vs. trimestre anterior
                      </span>
                    </div>
                  </div>
                  <KpiCard label="Participación" value={CLIMA_PARTICIPACION} suffix="%" accent={COLORS.primary} />
                  <KpiCard label="Encuestas activas" value={1} accent={COLORS.dark} />
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
                  {TIER_META.map((t) => (
                    <div key={t.label} className="rounded-2xl p-4" style={{ backgroundColor: t.bg, boxShadow: NEU_SMALL }}>
                      <p className="text-[11px] font-bold uppercase mb-1" style={{ color: t.color, letterSpacing: '0.06em' }}>{t.label}</p>
                      <p className="text-2xl font-extrabold" style={{ color: t.color, fontFamily: "'IBM Plex Mono', monospace" }}>{CLIMA_TIER_COUNTS[t.label]}<span className="text-xs font-semibold" style={{ color: t.color }}> dimensiones</span></p>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl p-5 mb-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                  <p className="text-sm font-bold mb-1">Resultados por dimensión</p>
                  <p className="text-xs mb-3" style={{ color: COLORS.subtext }}>Fortaleza ≥65 · Positivo 50-64 · En riesgo 30-49 · Crítico &lt;30</p>
                  <ResponsiveContainer width="100%" height={340}>
                    <BarChart data={[...DIMENSIONES_CLIMA].sort((a, b) => b.score - a.score)} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid horizontal={false} stroke={COLORS.border} />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: COLORS.subtext }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="dimension" width={160} tick={{ fontSize: 11, fill: COLORS.text }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: 'none', boxShadow: NEU_SMALL }} formatter={(value) => [`${value}%`, 'Puntuación']} />
                      <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                        {[...DIMENSIONES_CLIMA].sort((a, b) => b.score - a.score).map((d) => <Cell key={d.dimension} fill={climaTier(d.score).color} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="flex gap-4 mt-2 justify-center text-xs flex-wrap" style={{ color: COLORS.subtext }}>
                    {TIER_META.map((t) => <span key={t.label} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: t.color }} /> {t.label}</span>)}
                  </div>
                </div>

                <div className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
                  <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                    <div>
                      <p className="text-sm font-bold">Satisfacción vs. compromiso por área</p>
                      <p className="text-xs" style={{ color: COLORS.subtext }}>Mapa de respuestas anónimas — cambia de vista sola cada 4.5s, o elígela tú.</p>
                    </div>
                    <div className="flex gap-2">
                      <Pill active={chartView === 'dispersion'} onClick={() => setChartView('dispersion')}>Dispersión</Pill>
                      <Pill active={chartView === 'barras'} onClick={() => setChartView('barras')}>Barras</Pill>
                    </div>
                  </div>
                  <div key={chartView} className="q-anim">
                    {chartView === 'dispersion' ? (
                      <ResponsiveContainer width="100%" height={300}>
                        <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
                          <CartesianGrid stroke={COLORS.border} />
                          <XAxis type="number" dataKey="x" name="Satisfacción" domain={[4, 10]} tick={{ fontSize: 11, fill: COLORS.subtext }} label={{ value: 'Satisfacción', position: 'insideBottom', offset: -6, fontSize: 11, fill: COLORS.subtext }} />
                          <YAxis type="number" dataKey="y" name="Compromiso" domain={[4, 10]} tick={{ fontSize: 11, fill: COLORS.subtext }} label={{ value: 'Compromiso', angle: -90, position: 'insideLeft', fontSize: 11, fill: COLORS.subtext }} />
                          <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ fontSize: 12, borderRadius: 10, border: 'none', boxShadow: NEU_SMALL }} formatter={(value, name) => [`${value}/10`, name === 'x' ? 'Satisfacción' : 'Compromiso']} />
                          {CLIMA_SCATTER.map((g) => <Scatter key={g.area} name={g.area} data={g.points} fill={g.color} />)}
                        </ScatterChart>
                      </ResponsiveContainer>
                    ) : (
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={CLIMA_BAR_DATA}>
                          <CartesianGrid stroke={COLORS.border} vertical={false} />
                          <XAxis dataKey="area" tick={{ fontSize: 12, fill: COLORS.subtext }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
                          <YAxis domain={[0, 10]} tick={{ fontSize: 12, fill: COLORS.subtext }} axisLine={false} tickLine={false} />
                          <Tooltip contentStyle={{ fontSize: 12, borderRadius: 10, border: 'none', boxShadow: NEU_SMALL }} formatter={(value) => `${value}/10`} />
                          <Bar dataKey="promedio" radius={[6, 6, 0, 0]}>
                            {CLIMA_BAR_DATA.map((d) => <Cell key={d.area} fill={AREA_AXIS_COLORS[d.area]} />)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                  <div className="flex gap-4 mt-1 justify-center text-xs flex-wrap" style={{ color: COLORS.subtext }}>
                    {AREAS.map((a) => <span key={a.id} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: AREA_AXIS_COLORS[a.id] }} /> {a.id}</span>)}
                  </div>
                </div>
              </div>
            )}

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
    {previewSurvey && (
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

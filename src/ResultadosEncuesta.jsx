import { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine, LabelList } from 'recharts';
import { TrendingUp, TrendingDown, Minus, Download, ShieldCheck, MessageSquare, Award, AlertTriangle, Grid3x3, ListChecks, Gauge, Building2 } from 'lucide-react';
import { supabase } from './supabaseClient';
import { COLORS, NEU_RAISED, NEU_SMALL, NEU_INSET, GRADIENT } from './tema';

// Resultados de una encuesta: índice, dimensiones con semáforo, fortalezas y oportunidades,
// distribución por pregunta, mapa de calor por área, eNPS y comentarios.
// Los cálculos vienen de la función resultados_encuesta (Supabase), que respeta el mínimo de 5 respuestas.

const AREAS_EXCLUIDAS = ['Sin área', 'Sin respuesta', 'Prefiero no decirlo'];

export function nivel(favorable) {
  if (favorable === null || favorable === undefined) return { label: 'Sin datos', color: COLORS.subtext, bg: 'rgba(92,122,138,0.12)' };
  if (favorable >= 65) return { label: 'Fortaleza', color: COLORS.success, bg: COLORS.successSoft };
  if (favorable >= 50) return { label: 'Positivo', color: COLORS.warning, bg: COLORS.warningSoft };
  if (favorable >= 30) return { label: 'En riesgo', color: '#E08A4D', bg: '#FBE7D6' };
  return { label: 'Crítico', color: COLORS.danger, bg: COLORS.dangerSoft };
}
const NIVELES = ['Fortaleza', 'Positivo', 'En riesgo', 'Crítico'].map((l) => ({ label: l, ...nivel({ Fortaleza: 70, Positivo: 55, 'En riesgo': 35, 'Crítico': 10 }[l]) }));

const PALABRAS_VACIAS = new Set('a al algo algun alguna algunas alguno algunos ante antes aqui asi aun bien cada como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estaba estan estar este esto estos fue ha hay hace hacer han hasta la las le les lo los mas me mi mis mucho muy nada ni no nos o otra otro para pero poco por porque que quien se sea ser si sin sobre son su sus tambien tan te tener tengo tiene tienen todo todos tu un una uno unos y ya yo'.split(' '));

function quitarAcentos(t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, ''); }

function Tarjeta({ titulo, Icon, children, accion, nota }) {
  return (
    <div className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <div className="flex items-center justify-between gap-2 mb-1">
        <p className="text-sm font-bold flex items-center gap-2">{Icon && <Icon size={16} style={{ color: COLORS.primary }} />}{titulo}</p>
        {accion}
      </div>
      {nota && <p className="text-xs mb-3" style={{ color: COLORS.subtext }}>{nota}</p>}
      {!nota && <div className="mb-3" />}
      {children}
    </div>
  );
}
function Kpi({ etiqueta, valor, nota, color, extra }) {
  return (
    <div className="rounded-2xl p-4" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <p className="text-[10px] font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.06em' }}>{etiqueta}</p>
      <p className="text-3xl font-extrabold mt-1" style={{ color: color || COLORS.text, fontFamily: "'IBM Plex Mono', monospace" }}>{valor}</p>
      {nota && <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>{nota}</p>}
      {extra}
    </div>
  );
}
function Delta({ actual, anterior }) {
  if (actual === null || actual === undefined || anterior === null || anterior === undefined) return null;
  const d = Math.round((actual - anterior) * 10) / 10;
  const Icon = d > 0 ? TrendingUp : d < 0 ? TrendingDown : Minus;
  const color = d > 0 ? COLORS.success : d < 0 ? COLORS.danger : COLORS.subtext;
  return <span className="inline-flex items-center gap-0.5 text-xs font-bold" style={{ color }}><Icon size={12} />{d > 0 ? '+' : ''}{d} pts</span>;
}
function BarraDivergente({ p }) {
  const fav = p.favorable || 0;
  const desf = p.desfavorable || 0;
  const neutro = Math.max(0, 100 - fav - desf);
  return (
    <div className="flex h-3.5 rounded-full overflow-hidden w-full" style={{ boxShadow: NEU_INSET }} title={`Desfavorable ${desf}% · Neutral ${Math.round(neutro)}% · Favorable ${fav}%`}>
      <div style={{ width: `${desf}%`, background: COLORS.danger }} />
      <div style={{ width: `${neutro}%`, background: 'rgba(92,122,138,0.28)' }} />
      <div style={{ width: `${fav}%`, background: COLORS.success }} />
    </div>
  );
}

// Tabla de mapa de calor: filas = dimensiones, columnas = áreas o empresas.
export function MapaCalor({ celdas, columna, dimensiones }) {
  const columnas = [...new Set(celdas.map((c) => c[columna]))];
  const valor = Object.fromEntries(celdas.map((c) => [`${c[columna]}|${c.dimension}`, c.favorable]));
  return (
    <div className="overflow-x-auto">
      <table className="text-xs border-separate" style={{ borderSpacing: 4 }}>
        <thead>
          <tr>
            <th />
            {columnas.map((a) => <th key={a} className="font-bold px-1 pb-1 text-center align-bottom" style={{ color: COLORS.subtext, minWidth: 72 }}>{a}</th>)}
          </tr>
        </thead>
        <tbody>
          {dimensiones.map((d) => (
            <tr key={d}>
              <td className="font-semibold pr-2 whitespace-nowrap">{d}</td>
              {columnas.map((a) => {
                const v = valor[`${a}|${d}`];
                const n = nivel(v);
                return <td key={a} className="text-center font-bold rounded-lg py-2" style={{ background: n.bg, color: n.color }}>{v === undefined ? '—' : `${Math.round(v)}%`}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function descargarCSV(encuesta, datos, area) {
  const filas = [['Orden', 'Dimensión', 'Pregunta', 'Tipo', 'Respuestas', 'Promedio', '% Favorable', '% Desfavorable', 'eNPS', 'Distribución']];
  datos.preguntas.forEach((p) => {
    filas.push([
      p.orden, p.dimension || '', p.texto, p.tipo, p.n, p.promedio ?? '', p.favorable ?? '', p.desfavorable ?? '', p.enps ?? '',
      p.tipo === 'Texto abierto' ? `${(p.comentarios || []).length} comentarios` : Object.entries(p.distribucion || {}).map(([k, v]) => `${k}: ${v}`).join(' | '),
    ]);
  });
  filas.push([]);
  filas.push(['Dimensión', '% Favorable', 'Promedio (1-5)', 'Nivel']);
  datos.dimensiones.forEach((d) => filas.push([d.dimension, d.favorable, d.promedio ?? '', nivel(d.favorable).label]));
  const csv = filas.map((f) => f.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Resultados ${encuesta.title}${area ? ` - ${area}` : ''}.csv`.replace(/[^\p{L}\p{N} _.-]/gu, '');
  a.click();
  URL.revokeObjectURL(a.href);
}

// encuesta: una encuesta. grupo (opcional): varias encuestas para analizarlas juntas.
export default function ResultadosEncuesta({ encuesta, grupo, puedeExportar = true }) {
  const lista = grupo && grupo.length ? grupo : [encuesta];
  const multi = lista.length > 1;
  const ids = lista.map((e) => e.id);
  const clave = ids.join(',');
  const desdeClave = lista.map((e) => e.resultadosDesde || '').join(',');
  encuesta = multi ? { ...lista[0], title: `Análisis conjunto (${lista.map((e) => e.empresaNombre).join(', ')})` } : lista[0];
  const [area, setArea] = useState('');
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [anterior, setAnterior] = useState(null);
  const [verTodas, setVerTodas] = useState(false);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    supabase.rpc('resultados_encuestas', { p_encuestas: ids, p_area: area || null }).then(({ data, error }) => {
      if (!vigente) return;
      if (error) console.error(error);
      setDatos(data || null);
      setCargando(false);
    });
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, area, desdeClave]);

  // Periodo anterior: la encuesta más reciente de la misma empresa y tipo creada antes que esta.
  useEffect(() => {
    let vigente = true;
    setAnterior(null);
    if (multi) return undefined;
    supabase
      .from('encuestas')
      .select('id, titulo, creado_en')
      .eq('empresa_id', encuesta.empresaId)
      .eq('tipo', encuesta.type)
      .lt('creado_en', encuesta.creadoEn)
      .order('creado_en', { ascending: false })
      .limit(1)
      .then(async ({ data }) => {
        const prev = data?.[0];
        if (!prev || !vigente) return;
        const { data: res } = await supabase.rpc('resultados_encuesta', { p_encuesta: prev.id, p_area: null });
        if (vigente && res && !res.insuficiente) setAnterior({ titulo: prev.titulo, ...res });
      });
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, encuesta.empresaId, encuesta.type, encuesta.creadoEn, multi]);

  const preguntasNumericas = useMemo(() => (datos?.preguntas || []).filter((p) => ['Likert 5 puntos', 'Escala 1-10'].includes(p.tipo) && p.n > 0), [datos]);
  const fortalezas = useMemo(() => [...preguntasNumericas].sort((a, b) => b.favorable - a.favorable).slice(0, 5), [preguntasNumericas]);
  const oportunidades = useMemo(() => [...preguntasNumericas].sort((a, b) => a.favorable - b.favorable).slice(0, 5), [preguntasNumericas]);
  const preguntaEnps = useMemo(() => (datos?.preguntas || []).find((p) => p.tipo === 'Escala 1-10' && /recomiend/i.test(p.texto) && p.n > 0), [datos]);
  const otrasPreguntas = useMemo(() => (datos?.preguntas || []).filter((p) => ['Sí/No', 'Opción múltiple'].includes(p.tipo) && p.n > 0), [datos]);
  const abiertas = useMemo(() => (datos?.preguntas || []).filter((p) => p.tipo === 'Texto abierto' && (p.comentarios || []).length > 0), [datos]);
  const anteriorPorDimension = useMemo(() => Object.fromEntries((anterior?.dimensiones || []).map((d) => [d.dimension, d.favorable])), [anterior]);
  const areasConResultados = (datos?.areas || []).filter((a) => a.n >= (datos?.minimo || 5) && !AREAS_EXCLUIDAS.includes(a.area));
  const areasSinMinimo = (datos?.areas || []).filter((a) => a.n < (datos?.minimo || 5) && !AREAS_EXCLUIDAS.includes(a.area));

  const palabras = useMemo(() => {
    // Se agrupan sin acentos, pero se muestra la forma escrita más común (con acentos).
    const conteo = {};
    const formas = {};
    abiertas.forEach((p) => p.comentarios.forEach((c) => {
      c.toLowerCase().replace(/[^a-záéíóúüñ\s]/g, ' ').split(/\s+/).forEach((original) => {
        const w = quitarAcentos(original);
        if (w.length <= 3 || PALABRAS_VACIAS.has(w)) return;
        conteo[w] = (conteo[w] || 0) + 1;
        formas[w] = formas[w] || {};
        formas[w][original] = (formas[w][original] || 0) + 1;
      });
    }));
    return Object.entries(conteo)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 25)
      .map(([w, n]) => [Object.entries(formas[w]).sort((a, b) => b[1] - a[1])[0][0], n]);
  }, [abiertas]);

  const mapaCalor = useMemo(() => {
    const celdas = datos?.mapa_calor || [];
    const areas = [...new Set(celdas.map((c) => c.area))];
    const dims = (datos?.dimensiones || []).map((d) => d.dimension);
    const valor = Object.fromEntries(celdas.map((c) => [`${c.area}|${c.dimension}`, c.favorable]));
    return { areas, dims, valor };
  }, [datos]);

  const porDimension = useMemo(() => {
    const porPregunta = {};
    preguntasNumericas.forEach((p) => { const d = p.dimension || 'Sin dimensión'; (porPregunta[d] = porPregunta[d] || []).push(p); });
    return porPregunta;
  }, [preguntasNumericas]);

  if (cargando && !datos) return <p className="text-sm" style={{ color: COLORS.subtext }}>Cargando resultados...</p>;
  if (!datos) return <p className="text-sm" style={{ color: COLORS.subtext }}>No se pudieron cargar los resultados.</p>;

  const filtroArea = (
    <div className="flex items-center gap-2 flex-wrap">
      <select value={area} onChange={(e) => setArea(e.target.value)} className="px-3 py-2 rounded-xl text-sm font-semibold focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
        <option value="">{multi ? 'Todas las áreas' : 'Toda la empresa'}</option>
        {areasConResultados.map((a) => <option key={a.area} value={a.area}>{a.area} ({a.n})</option>)}
      </select>
      {cargando && <span className="text-xs" style={{ color: COLORS.subtext }}>Actualizando...</span>}
    </div>
  );

  if (datos.insuficiente) {
    return (
      <div className="flex flex-col gap-4">
        {area && filtroArea}
        <div className="rounded-2xl p-6 text-center" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
          <ShieldCheck size={28} className="mx-auto mb-2" style={{ color: COLORS.primary }} />
          <p className="font-bold">Aún no hay suficientes respuestas para mostrar resultados</p>
          <p className="text-sm mt-1" style={{ color: COLORS.subtext }}>
            Para proteger el anonimato se necesitan al menos {datos.minimo} respuestas{area ? ' en esta área' : ''}. Llevas {datos.n}.
          </p>
        </div>
      </div>
    );
  }

  const indiceNivel = nivel(datos.indice);
  const datosGrafica = datos.dimensiones.map((d) => ({ ...d, color: nivel(d.favorable).color }));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {filtroArea}
        {puedeExportar && <button onClick={() => descargarCSV(encuesta, datos, area)} className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold ghost-hover" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
          <Download size={14} /> Descargar para Excel (CSV)
        </button>}
      </div>

      {/* Indicadores principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi etiqueta="Índice de clima" valor={datos.indice === null ? '—' : `${Math.round(datos.indice * 10) / 10}%`} color={indiceNivel.color}
          nota={<><span className="font-semibold" style={{ color: indiceNivel.color }}>{indiceNivel.label}</span> · respuestas favorables</>}
          extra={anterior && !area && <div className="mt-1"><Delta actual={datos.indice} anterior={anterior.indice} /> <span className="text-[11px]" style={{ color: COLORS.subtext }}>vs. periodo anterior</span></div>} />
        <Kpi etiqueta="Respuestas analizadas" valor={datos.n} nota={area ? `Área: ${area}` : multi ? `${lista.length} encuestas · ${new Set(lista.map((e) => e.empresaId)).size} empresas` : 'Toda la empresa'} />
        {preguntaEnps ? (
          <Kpi etiqueta="eNPS" valor={preguntaEnps.enps > 0 ? `+${preguntaEnps.enps}` : preguntaEnps.enps} color={preguntaEnps.enps >= 30 ? COLORS.success : preguntaEnps.enps >= 0 ? COLORS.warning : COLORS.danger}
            nota="% que recomiendan (9-10) menos % que no (1-6)" />
        ) : (
          <Kpi etiqueta="Dimensiones" valor={datos.dimensiones.length} nota="evaluadas" />
        )}
        <Kpi etiqueta="Dimensiones en riesgo" valor={datos.dimensiones.filter((d) => d.favorable < 50).length} color={datos.dimensiones.some((d) => d.favorable < 30) ? COLORS.danger : COLORS.text} nota={`de ${datos.dimensiones.length} con menos de 50% favorable`} />
      </div>

      {/* Dimensiones */}
      {datos.dimensiones.length > 0 && (
        <Tarjeta titulo="Resultados por dimensión" Icon={Gauge} nota="Porcentaje de respuestas favorables (De acuerdo o Totalmente de acuerdo; 8 a 10 en escalas del 1 al 10).">
          <div className="flex flex-wrap gap-3 mb-3 text-xs" style={{ color: COLORS.subtext }}>
            {NIVELES.map((t) => <span key={t.label} className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: t.color }} />{t.label}</span>)}
            {anterior && !area && <span className="ml-auto">Comparado con: {anterior.titulo}</span>}
          </div>
          <div style={{ height: Math.max(220, datosGrafica.length * 34) }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={datosGrafica} layout="vertical" margin={{ top: 0, right: 48, left: 8, bottom: 0 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: COLORS.subtext }} axisLine={false} tickLine={false} unit="%" />
                <YAxis type="category" dataKey="dimension" width={170} tick={{ fontSize: 12, fill: COLORS.text }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => [`${v}%`, 'Favorable']} cursor={{ fill: 'rgba(0,124,199,0.06)' }} />
                <ReferenceLine x={65} stroke={COLORS.success} strokeDasharray="4 4" />
                <Bar dataKey="favorable" radius={[0, 6, 6, 0]} maxBarSize={20}>
                  {datosGrafica.map((d) => <Cell key={d.dimension} fill={d.color} />)}
                  <LabelList dataKey="favorable" position="right" formatter={(v) => `${Math.round(v)}%`} style={{ fontSize: 11, fontWeight: 700, fill: COLORS.text }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {anterior && !area && (
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs">
              {datos.dimensiones.filter((d) => anteriorPorDimension[d.dimension] !== undefined).map((d) => (
                <span key={d.dimension}>{d.dimension}: <Delta actual={d.favorable} anterior={anteriorPorDimension[d.dimension]} /></span>
              ))}
            </div>
          )}
        </Tarjeta>
      )}

      {/* Fortalezas y oportunidades */}
      {preguntasNumericas.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[
            { titulo: 'Top 5 fortalezas', Icon: Award, lista: fortalezas, color: COLORS.success },
            { titulo: 'Top 5 áreas de oportunidad', Icon: AlertTriangle, lista: oportunidades, color: COLORS.danger },
          ].map(({ titulo, Icon, lista, color }) => (
            <Tarjeta key={titulo} titulo={titulo} Icon={Icon}>
              <ol className="flex flex-col gap-3">
                {lista.map((p, i) => (
                  <li key={p.id} className="flex gap-3 items-start">
                    <span className="text-lg font-extrabold w-12 shrink-0 text-right" style={{ color, fontFamily: "'IBM Plex Mono', monospace" }}>{Math.round(p.favorable)}%</span>
                    <span className="text-sm">
                      {p.texto}
                      {p.dimension && <span className="block text-[11px]" style={{ color: COLORS.subtext }}>{p.dimension}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </Tarjeta>
          ))}
        </div>
      )}

      {/* Comparación por empresa */}
      {multi && (datos.empresas || []).length > 0 && (
        <Tarjeta titulo="Comparación por empresa" Icon={Building2} nota={`Índice de clima de cada empresa. Solo se muestran empresas con ${datos.minimo} respuestas o más.`}>
          <div className="flex flex-col gap-3 mb-5">
            {datos.empresas.map((e) => {
              const n = nivel(e.indice);
              return (
                <div key={e.empresa}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-semibold">{e.empresa} <span className="text-xs font-normal" style={{ color: COLORS.subtext }}>· {e.n} respuestas</span></span>
                    {e.indice === null || e.indice === undefined
                      ? <span className="text-xs" style={{ color: COLORS.subtext }}>Sin suficientes respuestas</span>
                      : <span className="font-bold" style={{ color: n.color }}>{Math.round(e.indice * 10) / 10}% · {n.label}</span>}
                  </div>
                  <div className="h-2.5 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}>
                    <div className="h-full rounded-full" style={{ width: `${e.indice || 0}%`, background: n.color }} />
                  </div>
                </div>
              );
            })}
          </div>
          {(datos.mapa_empresas || []).length > 0 && (
            <>
              <p className="text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Dimensión × empresa</p>
              <MapaCalor celdas={datos.mapa_empresas} columna="empresa" dimensiones={datos.dimensiones.map((d) => d.dimension)} />
            </>
          )}
        </Tarjeta>
      )}

      {/* Mapa de calor */}
      {!area && (
        <Tarjeta titulo="Mapa de calor: dimensión × área" Icon={Grid3x3} nota={`Solo se muestran áreas con ${datos.minimo} respuestas o más, para cuidar el anonimato.`}>
          {mapaCalor.areas.length === 0 ? (
            <p className="text-sm" style={{ color: COLORS.subtext }}>
              {datos.areas.every((a) => AREAS_EXCLUIDAS.includes(a.area))
                ? 'Las respuestas actuales no tienen área registrada. Aparecerá cuando lleguen respuestas que incluyan la pregunta de área.'
                : `Todavía ninguna área llega a ${datos.minimo} respuestas.`}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="text-xs border-separate" style={{ borderSpacing: 4 }}>
                <thead>
                  <tr>
                    <th />
                    {mapaCalor.areas.map((a) => <th key={a} className="font-bold px-1 pb-1 text-center align-bottom" style={{ color: COLORS.subtext, minWidth: 72 }}>{a}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {mapaCalor.dims.map((d) => (
                    <tr key={d}>
                      <td className="font-semibold pr-2 whitespace-nowrap">{d}</td>
                      {mapaCalor.areas.map((a) => {
                        const v = mapaCalor.valor[`${a}|${d}`];
                        const n = nivel(v);
                        return <td key={a} className="text-center font-bold rounded-lg py-2" style={{ background: n.bg, color: n.color }}>{v === undefined ? '—' : `${Math.round(v)}%`}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {areasSinMinimo.length > 0 && (
            <p className="text-[11px] mt-3" style={{ color: COLORS.subtext }}>
              Sin suficientes respuestas: {areasSinMinimo.map((a) => a.area).join(', ')}.
            </p>
          )}
        </Tarjeta>
      )}

      {/* Distribución por pregunta */}
      {preguntasNumericas.length > 0 && (
        <Tarjeta
          titulo="Distribución por pregunta"
          Icon={ListChecks}
          nota="Rojo: en desacuerdo · gris: neutral · verde: de acuerdo."
          accion={<button onClick={() => setVerTodas((v) => !v)} className="text-xs font-semibold" style={{ color: COLORS.primary }}>{verTodas ? 'Ver menos' : 'Ver todas'}</button>}
        >
          <div className="flex flex-col gap-5">
            {Object.entries(porDimension).slice(0, verTodas ? undefined : 3).map(([dim, lista]) => (
              <div key={dim}>
                <p className="text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{dim}</p>
                <div className="flex flex-col gap-3">
                  {lista.map((p) => (
                    <div key={p.id}>
                      <div className="flex justify-between gap-3 text-sm mb-1">
                        <span>{p.texto}</span>
                        <span className="shrink-0 text-xs font-bold" style={{ color: nivel(p.favorable).color }}>{Math.round(p.favorable)}%</span>
                      </div>
                      <BarraDivergente p={p} />
                      <p className="text-[11px] mt-0.5" style={{ color: COLORS.subtext }}>
                        Promedio {p.promedio}{p.tipo === 'Escala 1-10' ? '/10' : '/5'} · {p.n} respuestas{p.enps !== null && p.enps !== undefined ? ` · eNPS ${p.enps > 0 ? '+' : ''}${p.enps}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {!verTodas && Object.keys(porDimension).length > 3 && (
              <button onClick={() => setVerTodas(true)} className="text-sm font-bold self-start" style={{ color: COLORS.primary }}>Ver las {Object.keys(porDimension).length - 3} dimensiones restantes</button>
            )}
          </div>
        </Tarjeta>
      )}

      {/* Sí/No y opción múltiple */}
      {otrasPreguntas.length > 0 && (
        <Tarjeta titulo="Otras preguntas" Icon={ListChecks}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {otrasPreguntas.map((p) => {
              const filas = Object.entries(p.distribucion || {}).map(([k, v]) => ({ opcion: k, n: v })).sort((a, b) => b.n - a.n);
              return (
                <div key={p.id}>
                  <p className="text-sm font-semibold mb-2">{p.texto}</p>
                  {filas.map((f) => (
                    <div key={f.opcion} className="mb-1.5">
                      <div className="flex justify-between text-xs mb-0.5"><span>{f.opcion}</span><span style={{ color: COLORS.subtext }}>{f.n} · {Math.round((f.n / p.n) * 100)}%</span></div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}><div className="h-full rounded-full" style={{ width: `${(f.n / p.n) * 100}%`, background: GRADIENT }} /></div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </Tarjeta>
      )}

      {/* Comentarios */}
      {abiertas.length > 0 && (
        <Tarjeta titulo="Comentarios" Icon={MessageSquare} nota="Respuestas abiertas, sin datos de quién las escribió.">
          {palabras.length > 0 && (
            <div className="flex flex-wrap gap-x-3 gap-y-1 mb-4 items-baseline">
              {palabras.map(([w, n]) => {
                const max = palabras[0][1];
                return <span key={w} style={{ fontSize: 12 + (n / max) * 14, color: n / max > 0.5 ? COLORS.primary : COLORS.subtext, fontWeight: n / max > 0.5 ? 700 : 500 }}>{w}</span>;
              })}
            </div>
          )}
          {abiertas.map((p) => (
            <div key={p.id} className="mb-4">
              <p className="text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{p.texto}</p>
              <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
                {p.comentarios.map((c, i) => <p key={i} className="text-sm rounded-xl px-3 py-2" style={{ boxShadow: NEU_INSET }}>"{c}"</p>)}
              </div>
            </div>
          ))}
        </Tarjeta>
      )}
    </div>
  );
}

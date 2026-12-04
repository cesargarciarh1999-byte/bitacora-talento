import { useState, useEffect, useMemo } from 'react';
import { FileText, Target, Award, AlertTriangle, ListChecks, Printer, ShieldCheck, Lightbulb, MessageSquare, GitCompare } from 'lucide-react';
import { supabase } from './supabaseClient';
import { COLORS, NEU_RAISED, NEU_SMALL, NEU_INSET, GRADIENT, GRADIENT_SHADOW } from './tema';
import { nivel } from './ResultadosEncuesta';

// Análisis automático de una encuesta, sin IA: diagnóstico, prioridades, fortalezas,
// brechas entre áreas y plan de acción con el catálogo de acciones recomendadas.

const AREAS_EXCLUIDAS = ['Sin área', 'Sin respuesta', 'Prefiero no decirlo'];
const PALABRAS_VACIAS = new Set('a al algo algun alguna algunas alguno algunos ante antes aqui asi aun bien cada como con contra cual cuando de del desde donde dos el ella ellas ellos en entre era es esa ese eso esta estaba estan estar este esto estos fue ha hay hace hacer han hasta la las le les lo los mas me mi mis mucho muy nada ni no nos o otra otro para pero poco por porque que quien se sea ser si sin sobre son su sus tambien tan te tener tengo tiene tienen todo todos tu un una uno unos y ya yo'.split(' '));

function quitarAcentos(t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function pct(v) { return `${Math.round(v)}%`; }
function lista(items) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}
function fechaEn(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}
function escapar(t) { return String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

export function construirAnalisis({ encuesta, datos, resumen, anterior, catalogo }) {
  const dims = [...(datos.dimensiones || [])].sort((a, b) => a.favorable - b.favorable);
  const preguntas = (datos.preguntas || []).filter((p) => ['Likert 5 puntos', 'Escala 1-10'].includes(p.tipo) && p.n > 0);
  const plantilla = (resumen?.plantilla_por_area || []).reduce((t, a) => t + a.n, 0);
  const participacion = plantilla ? Math.min(100, Math.round((datos.n / plantilla) * 100)) : null;
  const indiceNivel = nivel(datos.indice);
  const enps = (datos.preguntas || []).find((p) => p.tipo === 'Escala 1-10' && /recomiend/i.test(p.texto) && p.n > 0);
  const anteriorPorDim = Object.fromEntries((anterior?.dimensiones || []).map((d) => [d.dimension, d.favorable]));

  const accionesDe = (dimension, tipo) => {
    const propias = catalogo.filter((a) => a.dimension === dimension && a.tipo === tipo);
    return (propias.length ? propias : catalogo.filter((a) => a.dimension === '*' && a.tipo === tipo)).sort((a, b) => a.orden - b.orden);
  };

  // Prioridades: dimensiones por debajo de 65% favorable, de la más baja a la más alta (máximo 3).
  const prioridades = dims.filter((d) => d.favorable < 65).slice(0, 3).map((d) => {
    const n = nivel(d.favorable);
    return {
      ...d,
      nivel: n,
      prioridad: d.favorable < 50 ? 'Alta' : 'Media',
      preguntasBajas: preguntas.filter((p) => p.dimension === d.dimension).sort((a, b) => a.favorable - b.favorable).slice(0, 2),
      acciones: accionesDe(d.dimension, 'mejora'),
      cambio: anteriorPorDim[d.dimension] !== undefined ? d.favorable - anteriorPorDim[d.dimension] : null,
    };
  });

  // Fortalezas: dimensiones desde 65%; si no hay, la mejor evaluada como fortaleza relativa.
  const mejores = [...dims].reverse();
  const fortalezasReales = mejores.filter((d) => d.favorable >= 65).slice(0, 2);
  const fortalezas = (fortalezasReales.length ? fortalezasReales : mejores.slice(0, 1)).map((d) => ({
    ...d,
    nivel: nivel(d.favorable),
    relativa: d.favorable < 65,
    preguntasAltas: preguntas.filter((p) => p.dimension === d.dimension).sort((a, b) => b.favorable - a.favorable).slice(0, 2),
    acciones: accionesDe(d.dimension, 'fortaleza').slice(0, 1),
  }));

  // Brechas entre áreas (diferencia de 15 puntos o más en una dimensión).
  const porDim = {};
  (datos.mapa_calor || []).forEach((c) => { (porDim[c.dimension] = porDim[c.dimension] || []).push(c); });
  const brechas = Object.entries(porDim)
    .map(([dimension, celdas]) => {
      const orden = [...celdas].sort((a, b) => a.favorable - b.favorable);
      return { dimension, baja: orden[0], alta: orden[orden.length - 1], diferencia: orden[orden.length - 1].favorable - orden[0].favorable };
    })
    .filter((b) => b.baja && b.alta && b.baja.area !== b.alta.area && b.diferencia >= 15)
    .sort((a, b) => b.diferencia - a.diferencia)
    .slice(0, 3);

  // Áreas más bajas en promedio
  const porArea = {};
  (datos.mapa_calor || []).forEach((c) => { (porArea[c.area] = porArea[c.area] || []).push(c.favorable); });
  const areasOrdenadas = Object.entries(porArea).map(([area, v]) => ({ area, favorable: v.reduce((a, b) => a + b, 0) / v.length })).sort((a, b) => a.favorable - b.favorable);

  // Comparación entre empresas (análisis conjunto)
  const empresasOrdenadas = (datos.empresas || []).filter((e) => e.indice !== null && e.indice !== undefined).sort((x, y) => x.indice - y.indice);
  const porDimEmp = {};
  (datos.mapa_empresas || []).forEach((c) => { (porDimEmp[c.dimension] = porDimEmp[c.dimension] || []).push(c); });
  const brechasEmpresas = Object.entries(porDimEmp)
    .map(([dimension, celdas]) => {
      const orden = [...celdas].sort((a, b) => a.favorable - b.favorable);
      return { dimension, baja: orden[0], alta: orden[orden.length - 1], diferencia: orden[orden.length - 1].favorable - orden[0].favorable };
    })
    .filter((b) => b.baja && b.alta && b.baja.empresa !== b.alta.empresa && b.diferencia >= 15)
    .sort((a, b) => b.diferencia - a.diferencia)
    .slice(0, 3);

  // Opiniones divididas: muchas respuestas a favor y muchas en contra a la vez.
  const divididas = preguntas.filter((p) => p.favorable >= 40 && p.desfavorable >= 30).slice(0, 3);

  // Comentarios
  const comentarios = (datos.preguntas || []).filter((p) => p.tipo === 'Texto abierto').flatMap((p) => p.comentarios || []);
  const conteo = {}; const formas = {};
  comentarios.forEach((c) => c.toLowerCase().replace(/[^a-záéíóúüñ\s]/g, ' ').split(/\s+/).forEach((o) => {
    const w = quitarAcentos(o);
    if (w.length <= 3 || PALABRAS_VACIAS.has(w)) return;
    conteo[w] = (conteo[w] || 0) + 1;
    formas[w] = formas[w] || {}; formas[w][o] = (formas[w][o] || 0) + 1;
  }));
  const temas = Object.entries(conteo).sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([w, n]) => ({ palabra: Object.entries(formas[w]).sort((a, b) => b[1] - a[1])[0][0], n }));

  // Advertencias de representatividad
  const advertencias = [];
  if (datos.n < 10) advertencias.push(`El análisis se basa en solo ${datos.n} respuestas; tómalo como una referencia inicial.`);
  if (participacion !== null && participacion < 50) advertencias.push(`La participación es de ${participacion}%. Con menos de la mitad de la plantilla, los resultados podrían no representar a toda la empresa.`);
  const preguntasPocas = preguntas.filter((p) => p.n < datos.n * 0.7).length;
  if (preguntasPocas > 3) advertencias.push(`${preguntasPocas} preguntas tienen bastantes respuestas sin contestar (respuestas incompletas).`);

  // Resumen ejecutivo
  const parrafos = [];
  const base = [`Con ${datos.n} respuestas`];
  if (participacion !== null) base.push(` (${participacion}% de participación)`);
  parrafos.push(`${base.join('')}, el índice de clima${encuesta.grupoNombres ? ` del grupo (${lista(encuesta.grupoNombres)})` : encuesta.empresaNombre ? ` de ${encuesta.empresaNombre}` : ''} es de ${Math.round(datos.indice * 10) / 10}% de respuestas favorables, nivel «${indiceNivel.label}».${anterior ? ` Respecto a «${anterior.titulo}» ${datos.indice >= anterior.indice ? 'mejoró' : 'bajó'} ${Math.abs(Math.round(datos.indice - anterior.indice))} puntos.` : ''}`);
  if (dims.length) {
    const top = mejores.slice(0, 2).map((d) => `${d.dimension} (${pct(d.favorable)})`);
    const bajas = dims.slice(0, 2).map((d) => `${d.dimension} (${pct(d.favorable)})`);
    parrafos.push(`Las dimensiones mejor evaluadas son ${lista(top)}. Las que requieren más atención son ${lista(bajas)}.${dims.filter((d) => d.favorable < 30).length ? ` ${dims.filter((d) => d.favorable < 30).length} ${dims.filter((d) => d.favorable < 30).length === 1 ? 'dimensión está' : 'dimensiones están'} en nivel crítico.` : ''}`);
  }
  if (enps) {
    const lectura = enps.enps >= 30 ? 'bueno: hay más promotores que detractores' : enps.enps >= 0 ? 'aceptable, aunque con margen de mejora' : 'preocupante: hay más detractores que promotores';
    parrafos.push(`El eNPS es de ${enps.enps > 0 ? '+' : ''}${enps.enps}, un resultado ${lectura}.`);
  }
  if (empresasOrdenadas.length > 1) {
    const alta = empresasOrdenadas[empresasOrdenadas.length - 1];
    const baja = empresasOrdenadas[0];
    parrafos.push(`Por empresa, ${alta.empresa} tiene el índice más alto (${pct(alta.indice)}) y ${baja.empresa} el más bajo (${pct(baja.indice)}).${brechasEmpresas.length ? ` La mayor diferencia entre empresas está en ${brechasEmpresas[0].dimension}: ${brechasEmpresas[0].alta.empresa} ${pct(brechasEmpresas[0].alta.favorable)} vs. ${brechasEmpresas[0].baja.empresa} ${pct(brechasEmpresas[0].baja.favorable)}.` : ''}`);
  }
  if (brechas.length) {
    const b = brechas[0];
    parrafos.push(`La mayor diferencia entre áreas está en ${b.dimension}: ${b.alta.area} tiene ${pct(b.alta.favorable)} favorable y ${b.baja.area} ${pct(b.baja.favorable)}.`);
  }

  // Plan de acción: comunicar, luego las 2 primeras acciones de cada prioridad, luego volver a medir.
  const plan = [{ accion: 'Compartir los resultados generales con todo el personal y explicar los siguientes pasos.', dimension: 'General', responsable: 'Dirección y RH', plazo_dias: 30, indicador: '% de colaboradores informados' }];
  // Si la misma acción aplica a varias dimensiones, se junta en una sola fila.
  const porAccion = new Map();
  prioridades.forEach((p) => p.acciones.slice(0, 2).forEach((a) => {
    if (porAccion.has(a.accion)) porAccion.get(a.accion).dimension += `, ${p.dimension}`;
    else porAccion.set(a.accion, { ...a, dimension: p.dimension });
  }));
  plan.push(...porAccion.values());
  if (empresasOrdenadas.length > 1 && empresasOrdenadas[0].indice < 65) plan.push({ accion: `Revisar con la dirección de ${empresasOrdenadas[0].empresa} un plan específico, ya que tiene el índice más bajo del grupo.`, dimension: 'General', responsable: 'Dirección y RH', plazo_dias: 30, indicador: 'Plan específico aprobado' });
  if (areasOrdenadas.length) plan.push({ accion: `Realizar grupos focales en ${areasOrdenadas[0].area} para entender las causas de su resultado.`, dimension: 'General', responsable: 'RH', plazo_dias: 45, indicador: 'Grupos focales realizados' });
  plan.push({ accion: 'Medir el avance con una encuesta de pulso corta enfocada en las dimensiones prioritarias.', dimension: 'General', responsable: 'RH', plazo_dias: 90, indicador: 'Variación del índice en las dimensiones prioritarias' });
  plan.sort((a, b) => (a.plazo_dias || 0) - (b.plazo_dias || 0));

  return { participacion, indiceNivel, enps, prioridades, fortalezas, brechas, areasOrdenadas, divididas, comentarios, temas, advertencias, parrafos, plan, empresasOrdenadas, brechasEmpresas };
}

function imprimir(encuesta, datos, a) {
  const filasPlan = a.plan.map((p) => `<tr><td>${escapar(p.accion)}</td><td>${escapar(p.dimension)}</td><td>${escapar(p.responsable)}</td><td>${p.plazo_dias ? `${p.plazo_dias} días (${fechaEn(p.plazo_dias)})` : ''}</td><td>${escapar(p.indicador)}</td></tr>`).join('');
  const filasDims = [...datos.dimensiones].sort((x, y) => y.favorable - x.favorable).map((d) => `<tr><td>${escapar(d.dimension)}</td><td style="text-align:right">${pct(d.favorable)}</td><td>${nivel(d.favorable).label}</td></tr>`).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Análisis - ${escapar(encuesta.title)}</title>
<style>body{font-family:Arial,Helvetica,sans-serif;color:#12232e;margin:32px;font-size:12pt;line-height:1.45}h1{font-size:20pt;margin:0 0 4px}h2{font-size:14pt;margin:22px 0 8px;color:#007cc7}
.sub{color:#5C7A8A;margin:0 0 16px}table{border-collapse:collapse;width:100%;font-size:10.5pt}td,th{border:1px solid #d5e3e8;padding:6px 8px;vertical-align:top}th{background:#eefbfb;text-align:left}
.aviso{background:#FBEFD9;padding:8px 10px;border-radius:6px;font-size:10.5pt}li{margin-bottom:6px}@media print{body{margin:0}}</style></head><body>
<h1>${escapar(encuesta.title)}</h1><p class="sub">${escapar(encuesta.grupoNombres ? `Grupo: ${encuesta.grupoNombres.join(', ')}` : encuesta.empresaNombre || '')} · Análisis automático generado el ${new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
${a.advertencias.map((t) => `<p class="aviso">${escapar(t)}</p>`).join('')}
<h2>Resumen ejecutivo</h2>${a.parrafos.map((p) => `<p>${escapar(p)}</p>`).join('')}
<h2>Resultados por dimensión</h2><table><tr><th>Dimensión</th><th>% favorable</th><th>Nivel</th></tr>${filasDims}</table>
<h2>Prioridades de atención</h2><ol>${a.prioridades.map((p) => `<li><b>${escapar(p.dimension)}</b> — ${pct(p.favorable)} favorable (prioridad ${p.prioridad}).${p.preguntasBajas.length ? ` Reactivos más bajos: ${p.preguntasBajas.map((q) => `«${escapar(q.texto)}» (${pct(q.favorable)})`).join('; ')}.` : ''}</li>`).join('') || '<li>No hay dimensiones por debajo de 65%.</li>'}</ol>
<h2>Fortalezas</h2><ul>${a.fortalezas.map((f) => `<li><b>${escapar(f.dimension)}</b> — ${pct(f.favorable)} favorable${f.relativa ? ' (la mejor evaluada, aunque aún por debajo del nivel de fortaleza)' : ''}.</li>`).join('')}</ul>
${a.empresasOrdenadas.length > 1 ? `<h2>Comparación por empresa</h2><table><tr><th>Empresa</th><th>Índice</th><th>Nivel</th></tr>${[...a.empresasOrdenadas].reverse().map((e) => `<tr><td>${escapar(e.empresa)}</td><td style="text-align:right">${pct(e.indice)}</td><td>${nivel(e.indice).label}</td></tr>`).join('')}</table>` : ''}
${a.brechasEmpresas.length ? `<h2>Diferencias entre empresas</h2><ul>${a.brechasEmpresas.map((b) => `<li><b>${escapar(b.dimension)}</b>: ${escapar(b.alta.empresa)} ${pct(b.alta.favorable)} vs. ${escapar(b.baja.empresa)} ${pct(b.baja.favorable)} (${Math.round(b.diferencia)} puntos).</li>`).join('')}</ul>` : ''}
${a.brechas.length ? `<h2>Diferencias entre áreas</h2><ul>${a.brechas.map((b) => `<li><b>${escapar(b.dimension)}</b>: ${escapar(b.alta.area)} ${pct(b.alta.favorable)} vs. ${escapar(b.baja.area)} ${pct(b.baja.favorable)} (${Math.round(b.diferencia)} puntos).</li>`).join('')}</ul>` : ''}
<h2>Plan de acción sugerido</h2><table><tr><th>Acción</th><th>Dimensión</th><th>Responsable</th><th>Plazo</th><th>Indicador</th></tr>${filasPlan}</table>
<p class="sub" style="margin-top:18px">Resultados de grupos con menos de ${datos.minimo} respuestas no se muestran para proteger el anonimato.</p>
<script>window.onload=function(){window.print()}</script></body></html>`;
  const w = window.open('', '_blank');
  if (!w) { window.alert('Permite las ventanas emergentes para descargar el reporte.'); return; }
  w.document.write(html);
  w.document.close();
}

function Seccion({ titulo, Icon, children, nota }) {
  return (
    <div className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <p className="text-sm font-bold flex items-center gap-2 mb-1">{Icon && <Icon size={16} style={{ color: COLORS.primary }} />}{titulo}</p>
      {nota ? <p className="text-xs mb-3" style={{ color: COLORS.subtext }}>{nota}</p> : <div className="mb-3" />}
      {children}
    </div>
  );
}
function Etiqueta({ texto, color, fondo }) {
  return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase" style={{ background: fondo, color, letterSpacing: '0.05em' }}>{texto}</span>;
}

// encuesta: una encuesta. grupo (opcional): varias encuestas para analizarlas juntas.
export default function AnalisisEncuesta({ encuesta: unica, grupo, puedeExportar = true }) {
  const lista = grupo && grupo.length ? grupo : [unica];
  const multi = lista.length > 1;
  const ids = lista.map((e) => e.id);
  const clave = ids.join(',');
  const desdeClave = lista.map((e) => e.resultadosDesde || '').join(',');
  const encuesta = useMemo(() => (multi
    ? { ...lista[0], title: `Análisis conjunto de clima (${lista.map((e) => e.empresaNombre).join(', ')})`, grupoNombres: [...new Set(lista.map((e) => e.empresaNombre))] }
    : lista[0]),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [clave]);
  const [datos, setDatos] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [anterior, setAnterior] = useState(null);
  const [catalogo, setCatalogo] = useState([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    (async () => {
      const [res, resumenes, cat, prev] = await Promise.all([
        supabase.rpc('resultados_encuestas', { p_encuestas: ids, p_area: null }),
        Promise.all(ids.map((id) => supabase.rpc('resumen_encuesta', { p_encuesta: id }))),
        supabase.from('acciones_recomendadas').select('dimension, tipo, accion, responsable, plazo_dias, indicador, orden').eq('activo', true),
        multi ? Promise.resolve({ data: [] }) : supabase.from('encuestas').select('id, titulo').eq('empresa_id', encuesta.empresaId).eq('tipo', encuesta.type).lt('creado_en', encuesta.creadoEn).order('creado_en', { ascending: false }).limit(1),
      ]);
      // Para varias encuestas, la plantilla es la suma de la plantilla de cada empresa (sin repetir empresas).
      const vistas = new Set();
      const plantillaTotal = [];
      resumenes.forEach((r, i) => {
        if (r.error) console.error(r.error);
        const emp = lista[i].empresaId;
        if (vistas.has(emp)) return;
        vistas.add(emp);
        plantillaTotal.push(...(r.data?.plantilla_por_area || []));
      });
      const sum = { data: { plantilla_por_area: plantillaTotal } };
      let ant = null;
      if (prev.data?.[0]) {
        const r = await supabase.rpc('resultados_encuesta', { p_encuesta: prev.data[0].id, p_area: null });
        if (r.data && !r.data.insuficiente) ant = { titulo: prev.data[0].titulo, ...r.data };
      }
      if (!vigente) return;
      [res, cat].forEach((x) => x.error && console.error(x.error));
      setDatos(res.data || null);
      setResumen(sum.data || null);
      setCatalogo(cat.data || []);
      setAnterior(ant);
      setCargando(false);
    })();
    return () => { vigente = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, desdeClave]);

  const analisis = useMemo(() => (datos && !datos.insuficiente ? construirAnalisis({ encuesta, datos, resumen, anterior, catalogo }) : null), [encuesta, datos, resumen, anterior, catalogo]);

  if (cargando) return <p className="text-sm" style={{ color: COLORS.subtext }}>Preparando el análisis...</p>;
  if (!datos) return <p className="text-sm" style={{ color: COLORS.subtext }}>No se pudo preparar el análisis.</p>;
  if (datos.insuficiente) {
    return (
      <div className="rounded-2xl p-6 text-center" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
        <ShieldCheck size={28} className="mx-auto mb-2" style={{ color: COLORS.primary }} />
        <p className="font-bold">Aún no hay suficientes respuestas para el análisis</p>
        <p className="text-sm mt-1" style={{ color: COLORS.subtext }}>Se necesitan al menos {datos.minimo} respuestas para proteger el anonimato. Llevas {datos.n}.</p>
      </div>
    );
  }
  const a = analisis;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs" style={{ color: COLORS.subtext }}>Análisis automático calculado con las respuestas actuales y el catálogo de acciones de RH.</p>
        {puedeExportar && <button onClick={() => imprimir(encuesta, datos, a)} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-bold text-white nav-hover" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
          <Printer size={14} /> Descargar reporte (PDF)
        </button>}
      </div>

      {a.advertencias.length > 0 && (
        <div className="rounded-xl px-4 py-3 text-sm flex flex-col gap-1" style={{ background: COLORS.warningSoft, color: '#7a5510' }}>
          {a.advertencias.map((t) => <p key={t}>⚠ {t}</p>)}
        </div>
      )}

      <Seccion titulo="Resumen ejecutivo" Icon={FileText}>
        <div className="flex flex-col gap-2 text-sm leading-relaxed">
          {a.parrafos.map((p) => <p key={p}>{p}</p>)}
        </div>
      </Seccion>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3">
          <Seccion titulo="Prioridades de atención" Icon={AlertTriangle} nota="Dimensiones por debajo de 65% favorable, de la más baja a la más alta.">
            {a.prioridades.length === 0 ? (
              <p className="text-sm" style={{ color: COLORS.subtext }}>Ninguna dimensión está por debajo de 65%. El enfoque es mantener y aprovechar las fortalezas.</p>
            ) : (
              <div className="flex flex-col gap-4">
                {a.prioridades.map((p, i) => (
                  <div key={p.dimension} className="rounded-xl p-4" style={{ boxShadow: NEU_INSET }}>
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
                      <p className="font-bold">{i + 1}. {p.dimension}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-extrabold" style={{ color: p.nivel.color, fontFamily: "'IBM Plex Mono', monospace" }}>{pct(p.favorable)}</span>
                        <Etiqueta texto={`Prioridad ${p.prioridad}`} color={p.prioridad === 'Alta' ? COLORS.danger : '#9a6b12'} fondo={p.prioridad === 'Alta' ? COLORS.dangerSoft : COLORS.warningSoft} />
                      </div>
                    </div>
                    {p.cambio !== null && <p className="text-xs mb-2" style={{ color: p.cambio >= 0 ? COLORS.success : COLORS.danger }}>{p.cambio >= 0 ? '▲' : '▼'} {Math.abs(Math.round(p.cambio))} puntos vs. periodo anterior</p>}
                    {p.preguntasBajas.length > 0 && (
                      <div className="mb-3">
                        <p className="text-[11px] font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Reactivos más bajos</p>
                        {p.preguntasBajas.map((q) => <p key={q.id} className="text-sm">• {q.texto} <b style={{ color: nivel(q.favorable).color }}>{pct(q.favorable)}</b></p>)}
                      </div>
                    )}
                    <p className="text-[11px] font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Acciones sugeridas</p>
                    <ul className="flex flex-col gap-1">
                      {p.acciones.map((ac) => <li key={ac.accion} className="text-sm flex gap-2"><Lightbulb size={14} className="shrink-0 mt-0.5" style={{ color: COLORS.primary }} />{ac.accion}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Seccion>
        </div>

        <div className="lg:col-span-2 flex flex-col gap-5">
          <Seccion titulo="Fortalezas para aprovechar" Icon={Award}>
            <div className="flex flex-col gap-4">
              {a.fortalezas.map((f) => (
                <div key={f.dimension}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold">{f.dimension}</p>
                    <span className="text-lg font-extrabold" style={{ color: f.nivel.color, fontFamily: "'IBM Plex Mono', monospace" }}>{pct(f.favorable)}</span>
                  </div>
                  {f.relativa && <p className="text-[11px]" style={{ color: COLORS.subtext }}>Es la mejor evaluada, aunque todavía no llega al nivel de fortaleza (65%).</p>}
                  {f.preguntasAltas.map((q) => <p key={q.id} className="text-xs mt-1" style={{ color: COLORS.subtext }}>• {q.texto} ({pct(q.favorable)})</p>)}
                  {f.acciones.map((ac) => <p key={ac.accion} className="text-sm mt-2 flex gap-2"><Lightbulb size={14} className="shrink-0 mt-0.5" style={{ color: COLORS.success }} />{ac.accion}</p>)}
                </div>
              ))}
            </div>
          </Seccion>

          {a.empresasOrdenadas.length > 1 && (
            <Seccion titulo="Comparación por empresa" Icon={GitCompare}>
              {[...a.empresasOrdenadas].reverse().map((e) => (
                <div key={e.empresa} className="flex justify-between text-sm mb-1.5">
                  <span className="font-semibold">{e.empresa}</span>
                  <span className="font-bold" style={{ color: nivel(e.indice).color }}>{pct(e.indice)} · {nivel(e.indice).label}</span>
                </div>
              ))}
              {a.brechasEmpresas.length > 0 && (
                <div className="mt-3">
                  <p className="text-[11px] font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Mayores diferencias entre empresas</p>
                  {a.brechasEmpresas.map((b) => <p key={b.dimension} className="text-sm mb-1"><b>{b.dimension}:</b> {b.alta.empresa} {pct(b.alta.favorable)} vs. {b.baja.empresa} {pct(b.baja.favorable)}</p>)}
                </div>
              )}
            </Seccion>
          )}

          {(a.brechas.length > 0 || a.divididas.length > 0) && (
            <Seccion titulo="Puntos a investigar" Icon={GitCompare}>
              {a.brechas.length > 0 && (
                <div className="mb-3">
                  <p className="text-[11px] font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Diferencias entre áreas</p>
                  {a.brechas.map((b) => <p key={b.dimension} className="text-sm mb-1"><b>{b.dimension}:</b> {b.alta.area} {pct(b.alta.favorable)} vs. {b.baja.area} {pct(b.baja.favorable)}</p>)}
                </div>
              )}
              {a.divididas.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase mb-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Opiniones divididas</p>
                  {a.divididas.map((q) => <p key={q.id} className="text-sm mb-1">{q.texto} <span style={{ color: COLORS.subtext }}>({pct(q.favorable)} a favor, {pct(q.desfavorable)} en contra)</span></p>)}
                  <p className="text-[11px] mt-1" style={{ color: COLORS.subtext }}>Pueden indicar experiencias muy distintas entre equipos; conviene explorarlas en grupos focales.</p>
                </div>
              )}
            </Seccion>
          )}

          {a.comentarios.length > 0 && (
            <Seccion titulo="Lo que dicen los comentarios" Icon={MessageSquare} nota={`${a.comentarios.length} comentarios abiertos.`}>
              <div className="flex flex-wrap gap-2">
                {a.temas.map((t) => <span key={t.palabra} className="px-3 py-1 rounded-full text-xs font-semibold" style={{ boxShadow: NEU_SMALL }}>{t.palabra} · {t.n}</span>)}
              </div>
            </Seccion>
          )}
        </div>
      </div>

      <Seccion titulo="Plan de acción sugerido" Icon={ListChecks} nota="Propuesta inicial para revisar con Dirección. Las fechas se calculan desde hoy.">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>
                <th className="py-2 pr-3">Acción</th><th className="py-2 pr-3">Dimensión</th><th className="py-2 pr-3">Responsable</th><th className="py-2 pr-3 whitespace-nowrap">Fecha objetivo</th><th className="py-2">Indicador</th>
              </tr>
            </thead>
            <tbody>
              {a.plan.map((p, i) => (
                <tr key={`${i}-${p.accion}`} style={{ borderTop: `1px solid ${COLORS.border}` }}>
                  <td className="py-2.5 pr-3">{p.accion}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap" style={{ color: COLORS.subtext }}>{p.dimension}</td>
                  <td className="py-2.5 pr-3" style={{ color: COLORS.subtext }}>{p.responsable}</td>
                  <td className="py-2.5 pr-3 whitespace-nowrap font-semibold">{p.plazo_dias ? fechaEn(p.plazo_dias) : '—'}</td>
                  <td className="py-2.5" style={{ color: COLORS.subtext }}>{p.indicador}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <div className="rounded-2xl p-5 flex items-start gap-3" style={{ boxShadow: NEU_INSET }}>
        <Target size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.primary }} />
        <p className="text-sm" style={{ color: COLORS.subtext }}>
          Próximamente: botón <b>Redactar con IA</b> para convertir este análisis en un reporte narrativo e interpretar los comentarios con más detalle.
        </p>
      </div>
    </div>
  );
}

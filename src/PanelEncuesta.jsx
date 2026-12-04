import { useState, useEffect, useCallback } from 'react';
import QRCode from 'qrcode';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import {
  ArrowLeft, Copy, Check, Eye, Download, Link2, Lock, Unlock, CalendarDays, Target, Users,
  Clock, Send, BarChart2, Building2, FileText, Share2, Sparkles,
} from 'lucide-react';
import { supabase } from './supabaseClient';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';
import ResultadosEncuesta from './ResultadosEncuesta';
import AnalisisEncuesta from './AnalisisEncuesta';

// Panel de información de una encuesta: ficha, link para compartir, estatus y acciones.

const ESTADO_ESTILO = {
  Borrador: { fondo: 'rgba(92,122,138,0.14)', texto: COLORS.subtext },
  Activa: { fondo: COLORS.successSoft, texto: COLORS.success },
  Vencida: { fondo: COLORS.warningSoft, texto: '#9a6b12' },
  Cerrada: { fondo: COLORS.dangerSoft, texto: COLORS.danger },
};
const MIN_ANONIMATO = 5;

function hoyISO() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
}
function fechaLarga(iso) {
  if (!iso) return '';
  const d = iso.length === 10 ? new Date(`${iso}T12:00:00`) : new Date(iso);
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}
function fechaHora(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}
function diasEntre(desdeISO, hastaISO) {
  return Math.round((new Date(`${hastaISO}T12:00:00`) - new Date(`${desdeISO}T12:00:00`)) / 86400000);
}
export function estadoEfectivo(encuesta) {
  if (encuesta.estado === 'Activa' && encuesta.fechaLimite && encuesta.fechaLimite < hoyISO()) return 'Vencida';
  return encuesta.estado || 'Borrador';
}
export function EstadoBadge({ estado }) {
  const e = ESTADO_ESTILO[estado] || ESTADO_ESTILO.Borrador;
  return <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase" style={{ background: e.fondo, color: e.texto, letterSpacing: '0.05em' }}>{estado}</span>;
}

function Tarjeta({ titulo, Icon, children, accion }) {
  return (
    <div className="rounded-2xl p-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <div className="flex items-center justify-between gap-2 mb-4">
        <p className="text-sm font-bold flex items-center gap-2">{Icon && <Icon size={16} style={{ color: COLORS.primary }} />}{titulo}</p>
        {accion}
      </div>
      {children}
    </div>
  );
}
function Boton({ onClick, children, Icon, disabled, principal, peligro, title }) {
  const estilo = principal
    ? { background: GRADIENT, color: '#fff', boxShadow: GRADIENT_SHADOW }
    : { backgroundColor: COLORS.base, color: peligro ? COLORS.danger : COLORS.text, boxShadow: NEU_SMALL };
  return (
    <button type="button" onClick={onClick} disabled={disabled} title={title} className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold disabled:opacity-40 ${principal ? 'nav-hover' : 'ghost-hover'}`} style={estilo}>
      {Icon && <Icon size={14} strokeWidth={2.4} />}{children}
    </button>
  );
}
function Dato({ etiqueta, valor, nota, color }) {
  return (
    <div className="rounded-xl p-3" style={{ boxShadow: NEU_INSET }}>
      <p className="text-[10px] font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{etiqueta}</p>
      <p className="text-xl font-extrabold mt-0.5" style={{ color: color || COLORS.text, fontFamily: "'IBM Plex Mono', monospace" }}>{valor}</p>
      {nota && <p className="text-[11px] mt-0.5" style={{ color: COLORS.subtext }}>{nota}</p>}
    </div>
  );
}

export default function PanelEncuesta({ encuesta, empresas, canEdit, onVolver, onCambio, onVistaPrevia, onGuardarPlantilla, puedeExportar = true }) {
  const [envio, setEnvio] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [plantilla, setPlantilla] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [qr, setQr] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [fechaLimite, setFechaLimite] = useState(encuesta.fechaLimite || '');
  const [meta, setMeta] = useState(encuesta.metaParticipacion || 70);
  const [empresaDestino, setEmpresaDestino] = useState('');
  const [aviso, setAviso] = useState(null);
  const [pestana, setPestana] = useState('resumen');
  const [desde, setDesde] = useState(encuesta.resultadosDesde ? encuesta.resultadosDesde.slice(0, 10) : '');

  const estado = estadoEfectivo(encuesta);
  const link = envio ? `${window.location.origin}/responder/${envio.token}` : '';

  const cargar = useCallback(async () => {
    setCargando(true);
    const hoy = hoyISO();
    const [envios, res] = await Promise.all([
      supabase.from('envios').select('id, token, fecha_envio, fecha_limite').eq('encuesta_id', encuesta.id).is('colaborador_id', null).order('fecha_envio', { ascending: false }),
      supabase.rpc('resumen_encuesta', { p_encuesta: encuesta.id }),
    ]);
    if (envios.error) console.error(envios.error);
    if (res.error) console.error(res.error);
    // El link oficial es el más reciente que no tenga una fecha límite propia ya vencida.
    const vigente = (envios.data || []).find((e) => !e.fecha_limite || e.fecha_limite >= hoy || encuesta.fechaLimite);
    setEnvio(vigente || null);
    setResumen(res.data || { recibidas: 0, completas: 0, ultima: null, por_dia: [] });
    // Plantilla = colaboradores activos de la empresa (conteo calculado en la base de datos, sin datos personales).
    const totalPlantilla = (res.data?.plantilla_por_area || []).reduce((t, a) => t + a.n, 0);
    setPlantilla(totalPlantilla || null);
    setCargando(false);
  }, [encuesta.id, encuesta.empresaId, encuesta.fechaLimite]);

  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => { setFechaLimite(encuesta.fechaLimite || ''); setMeta(encuesta.metaParticipacion || 70); }, [encuesta.fechaLimite, encuesta.metaParticipacion]);

  useEffect(() => {
    if (!link) { setQr(''); return; }
    QRCode.toDataURL(link, { width: 480, margin: 2, color: { dark: '#12232e', light: '#ffffff' } }).then(setQr).catch(console.error);
  }, [link]);

  function mostrarAviso(texto) { setAviso(texto); setTimeout(() => setAviso(null), 3500); }

  async function actualizarEncuesta(cambios, mensaje) {
    setTrabajando(true);
    const { error } = await supabase.from('encuestas').update(cambios).eq('id', encuesta.id);
    setTrabajando(false);
    if (error) { console.error(error); window.alert('No se pudo guardar el cambio.'); return false; }
    if (mensaje) mostrarAviso(mensaje);
    onCambio();
    return true;
  }

  async function crearLink() {
    const { data, error } = await supabase
      .from('envios')
      .insert({ empresa_id: encuesta.empresaId, encuesta_id: encuesta.id, colaborador_id: null, estado: 'Pendiente', fecha_limite: null })
      .select('id, token, fecha_envio, fecha_limite')
      .single();
    if (error) { console.error(error); window.alert('No se pudo generar el link.'); return null; }
    setEnvio(data);
    return data;
  }

  async function publicar() {
    if (encuesta.questions.length === 0) { window.alert('La encuesta no tiene preguntas.'); return; }
    setTrabajando(true);
    if (!envio) { const nuevo = await crearLink(); if (!nuevo) { setTrabajando(false); return; } }
    setTrabajando(false);
    await actualizarEncuesta({ estado: 'Activa', cerrada_en: null }, 'La encuesta está activa. Ya puedes compartir el link.');
  }
  async function cerrar() {
    if (!window.confirm('¿Cerrar la encuesta? El link dejará de aceptar respuestas. Podrás reabrirla después.')) return;
    await actualizarEncuesta({ estado: 'Cerrada', cerrada_en: new Date().toISOString() }, 'Encuesta cerrada.');
  }
  async function reabrir() {
    const cambios = { estado: 'Activa', cerrada_en: null };
    if (encuesta.fechaLimite && encuesta.fechaLimite < hoyISO()) cambios.fecha_limite = null;
    await actualizarEncuesta(cambios, cambios.fecha_limite === null ? 'Encuesta reabierta. Se quitó la fecha límite vencida; define una nueva si la necesitas.' : 'Encuesta reabierta.');
  }
  async function generarLinkSiFalta() {
    setTrabajando(true);
    await crearLink();
    setTrabajando(false);
  }
  async function guardarFecha() {
    if (fechaLimite && fechaLimite < hoyISO()) { window.alert('La fecha límite no puede ser anterior a hoy.'); return; }
    await actualizarEncuesta({ fecha_limite: fechaLimite || null }, fechaLimite ? `Fecha límite: ${fechaLarga(fechaLimite)}.` : 'Se quitó la fecha límite.');
  }
  async function guardarDesde() {
    const valor = desde ? new Date(`${desde}T00:00:00-06:00`).toISOString() : null;
    await actualizarEncuesta({ resultados_desde: valor }, desde ? `Solo cuentan las respuestas desde el ${fechaLarga(desde)}.` : 'Se cuentan todas las respuestas.');
    cargar();
  }
  async function guardarMeta() {
    const n = Math.max(1, Math.min(100, parseInt(meta, 10) || 70));
    setMeta(n);
    await actualizarEncuesta({ meta_participacion: n }, `Meta de participación: ${n}%.`);
  }
  async function copiar() {
    try { await navigator.clipboard.writeText(link); } catch { window.prompt('Copia el link:', link); return; }
    setCopiado(true); setTimeout(() => setCopiado(false), 2000);
  }
  function compartirWhatsApp() {
    const texto = `Hola, te invitamos a responder la encuesta "${encuesta.title}".${encuesta.anonima ? ' Tus respuestas son anónimas.' : ''}${encuesta.fechaLimite ? ` Tienes hasta el ${fechaLarga(encuesta.fechaLimite)}.` : ''}\n\n${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  }
  function descargarQR() {
    const a = document.createElement('a');
    a.href = qr;
    a.download = `QR ${encuesta.title.replace(/[^\p{L}\p{N} _.-]/gu, '')}.png`;
    a.click();
  }
  async function duplicar() {
    if (!empresaDestino) return;
    const destino = empresas.find((e) => e.id === empresaDestino);
    setTrabajando(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: nueva, error } = await supabase.from('encuestas').insert({
      empresa_id: empresaDestino,
      titulo: `${encuesta.title} - ${destino?.nombre || ''}`.trim(),
      tipo: encuesta.type,
      descripcion: encuesta.description || null,
      anonima: !!encuesta.anonima,
      meta_participacion: encuesta.metaParticipacion || 70,
      creado_por: user?.id ?? null,
    }).select('id').single();
    if (error || !nueva) { console.error(error); setTrabajando(false); window.alert('No se pudo duplicar la encuesta.'); return; }
    const filas = encuesta.questions.map((q, i) => ({
      empresa_id: empresaDestino,
      encuesta_id: nueva.id,
      texto: q.text,
      tipo_respuesta: q.type === 'Likert (5 puntos)' ? 'Likert 5 puntos' : q.type,
      opciones: q.options || null,
      dimension: q.dimension || null,
      orden: i + 1,
    }));
    const { error: errP } = await supabase.from('preguntas').insert(filas);
    setTrabajando(false);
    if (errP) {
      console.error(errP);
      await supabase.from('encuestas').delete().eq('id', nueva.id);
      window.alert('No se pudieron copiar las preguntas.');
      return;
    }
    setEmpresaDestino('');
    mostrarAviso(`Copia creada para ${destino?.nombre} como borrador. La encontrarás en Mis encuestas.`);
    onCambio();
  }

  // ---- Cálculos de estatus ----
  const recibidas = resumen?.recibidas || 0;
  const completas = resumen?.completas || 0;
  const participacion = plantilla ? Math.min(100, Math.round((recibidas / plantilla) * 100)) : null;
  const metaN = encuesta.metaParticipacion || 70;
  const faltanParaMeta = plantilla ? Math.max(0, Math.ceil((metaN / 100) * plantilla) - recibidas) : null;
  const hoy = hoyISO();
  const diasRestantes = encuesta.fechaLimite ? diasEntre(hoy, encuesta.fechaLimite) : null;
  const porDia = (resumen?.por_dia || []).map((d) => ({ dia: fechaLarga(d.dia).replace(/ de /g, ' '), n: d.n }));
  const dimensiones = [...new Set(encuesta.questions.map((q) => q.dimension).filter(Boolean))];
  const empresaNombre = empresas.find((e) => e.id === encuesta.empresaId)?.nombre || encuesta.empresaNombre;
  // Participación por área: plantilla de cada área contra respuestas que eligieron esa área.
  const respuestasArea = Object.fromEntries((resumen?.por_area || []).map((a) => [a.area, a.n]));
  const filasArea = (resumen?.plantilla_por_area || []).map((a) => ({
    area: a.area,
    plantilla: a.n,
    respuestas: respuestasArea[a.area] || 0,
  }));
  const areasConocidas = new Set(filasArea.map((f) => f.area));
  const otrasRespuestasArea = (resumen?.por_area || []).filter((a) => !areasConocidas.has(a.area));
  const sinArea = Math.max(0, recibidas - (resumen?.por_area || []).reduce((t, a) => t + a.n, 0));

  const colorParticipacion = participacion === null ? COLORS.text : participacion >= metaN ? COLORS.success : participacion >= metaN / 2 ? COLORS.warning : COLORS.danger;

  return (
    <div className="q-anim">
      <button onClick={onVolver} className="flex items-center gap-1.5 text-sm font-semibold mb-4" style={{ color: COLORS.subtext }}>
        <ArrowLeft size={14} /> Volver a mis encuestas
      </button>

      {/* Encabezado */}
      <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap"><EstadoBadge estado={estado} /><span className="text-xs font-semibold" style={{ color: COLORS.subtext }}>{empresaNombre} · {encuesta.type}</span></div>
          <h2 className="text-2xl font-extrabold leading-tight">{encuesta.title}</h2>
          {encuesta.description && <p className="text-sm mt-1" style={{ color: COLORS.subtext }}>{encuesta.description}</p>}
        </div>
        <div className="flex gap-2 flex-wrap">
          <Boton onClick={onVistaPrevia} Icon={Eye}>Vista previa</Boton>
          {canEdit && encuesta.estado === 'Borrador' && <Boton onClick={publicar} Icon={Send} principal disabled={trabajando}>Activar y generar link</Boton>}
          {canEdit && encuesta.estado === 'Activa' && <Boton onClick={cerrar} Icon={Lock} peligro disabled={trabajando}>Cerrar encuesta</Boton>}
          {canEdit && encuesta.estado === 'Cerrada' && <Boton onClick={reabrir} Icon={Unlock} disabled={trabajando}>Reabrir</Boton>}
        </div>
      </div>

      {aviso && <div className="rounded-xl px-4 py-3 mb-5 text-sm font-semibold flex items-center gap-2" style={{ background: COLORS.successSoft, color: COLORS.success }}><Check size={16} />{aviso}</div>}

      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {[['resumen', 'Resumen y link'], ['resultados', 'Resultados'], ['analisis', 'Análisis y plan de acción']].map(([id, etiqueta]) => (
          <button key={id} onClick={() => setPestana(id)} className={`px-4 py-2.5 rounded-full text-sm font-semibold ${pestana === id ? 'nav-hover' : 'ghost-hover'}`}
            style={{ background: pestana === id ? GRADIENT : COLORS.base, color: pestana === id ? '#fff' : COLORS.text, boxShadow: pestana === id ? GRADIENT_SHADOW : NEU_SMALL }}>
            {etiqueta}
          </button>
        ))}
      </div>

      {pestana === 'resultados' && <ResultadosEncuesta encuesta={encuesta} puedeExportar={puedeExportar} />}
      {pestana === 'analisis' && <AnalisisEncuesta encuesta={{ ...encuesta, empresaNombre }} puedeExportar={puedeExportar} />}

      {pestana === 'resumen' && (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Columna izquierda: estatus */}
        <div className="lg:col-span-3 flex flex-col gap-5">
          <Tarjeta titulo="Estatus" Icon={BarChart2} accion={<button onClick={cargar} className="text-xs font-semibold" style={{ color: COLORS.primary }}>Actualizar</button>}>
            {cargando ? <p className="text-sm" style={{ color: COLORS.subtext }}>Cargando...</p> : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  <Dato etiqueta="Respuestas" valor={recibidas} nota={recibidas !== completas ? `${completas} completas · ${recibidas - completas} parciales` : 'todas completas'} />
                  <Dato etiqueta="Participación" valor={participacion === null ? '—' : `${participacion}%`} nota={plantilla ? `de ${plantilla} colaboradores` : 'sin plantilla cargada'} color={colorParticipacion} />
                  <Dato etiqueta="Días restantes" valor={diasRestantes === null ? '—' : diasRestantes < 0 ? 'Vencida' : diasRestantes} nota={encuesta.fechaLimite ? `hasta ${fechaLarga(encuesta.fechaLimite)}` : 'sin fecha límite'} color={diasRestantes !== null && diasRestantes <= 2 ? COLORS.danger : undefined} />
                  <Dato etiqueta="Última respuesta" valor={resumen?.ultima ? fechaLarga(resumen.ultima).split(' ').slice(0, 2).join(' ') : '—'} nota={resumen?.ultima ? fechaHora(resumen.ultima) : 'aún no hay'} />
                </div>

                {plantilla > 0 && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs font-semibold mb-1.5" style={{ color: COLORS.subtext }}>
                      <span>Avance hacia la meta ({metaN}%)</span>
                      <span>{faltanParaMeta > 0 ? `Faltan ${faltanParaMeta} respuestas` : '¡Meta alcanzada!'}</span>
                    </div>
                    <div className="relative h-3 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}>
                      <div className="h-full rounded-full transition-all" style={{ width: `${participacion}%`, background: participacion >= metaN ? COLORS.success : GRADIENT }} />
                      <div className="absolute top-0 bottom-0 w-0.5" style={{ left: `${metaN}%`, background: COLORS.text, opacity: 0.5 }} />
                    </div>
                  </div>
                )}

                {resumen?.excluidas > 0 && (
                  <p className="text-xs rounded-xl px-3 py-2 mb-4" style={{ boxShadow: NEU_INSET, color: COLORS.subtext }}>
                    {resumen.excluidas} {resumen.excluidas === 1 ? 'respuesta anterior' : 'respuestas anteriores'} al {fechaLarga(encuesta.resultadosDesde)} no se cuentan (configurado como prueba).
                  </p>
                )}
                {encuesta.anonima && recibidas > 0 && recibidas < MIN_ANONIMATO && (
                  <p className="text-xs rounded-xl px-3 py-2 mb-4" style={{ background: COLORS.warningSoft, color: '#7a5510' }}>
                    Hay menos de {MIN_ANONIMATO} respuestas. Para cuidar el anonimato, los resultados detallados se mostrarán a partir de {MIN_ANONIMATO}.
                  </p>
                )}

                <p className="text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Respuestas por día</p>
                {porDia.length === 0 ? (
                  <p className="text-sm" style={{ color: COLORS.subtext }}>Todavía no hay respuestas.</p>
                ) : (
                  <div style={{ height: 160 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={porDia} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(32,54,71,0.08)" vertical={false} />
                        <XAxis dataKey="dia" tick={{ fontSize: 11, fill: COLORS.subtext }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: COLORS.subtext }} axisLine={false} tickLine={false} />
                        <Tooltip formatter={(v) => [v, 'Respuestas']} cursor={{ fill: 'rgba(0,124,199,0.06)' }} />
                        <Bar dataKey="n" fill={COLORS.primary} radius={[6, 6, 0, 0]} maxBarSize={36} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </>
            )}
          </Tarjeta>

          {resumen?.tiene_area && !cargando && (
            <Tarjeta titulo="Participación por área" Icon={Users}>
              <div className="flex flex-col gap-3">
                {filasArea.map((f) => {
                  const pct = f.plantilla ? Math.min(100, Math.round((f.respuestas / f.plantilla) * 100)) : 0;
                  return (
                    <div key={f.area}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-semibold">{f.area}</span>
                        <span style={{ color: COLORS.subtext }}><b style={{ color: COLORS.text }}>{f.respuestas}</b> de {f.plantilla} · {pct}%</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= metaN ? COLORS.success : GRADIENT }} />
                      </div>
                    </div>
                  );
                })}
              </div>
              {(otrasRespuestasArea.length > 0 || sinArea > 0) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-4 text-xs" style={{ color: COLORS.subtext }}>
                  {otrasRespuestasArea.map((a) => <span key={a.area}>{a.area}: <b>{a.n}</b></span>)}
                  {sinArea > 0 && <span>Sin área (respuestas anteriores a la pregunta): <b>{sinArea}</b></span>}
                </div>
              )}
              <p className="text-[11px] mt-3" style={{ color: COLORS.subtext }}>
                Aquí solo se cuentan respuestas, nunca qué contestó cada quien. Los resultados por área se mostrarán únicamente en áreas con {MIN_ANONIMATO} respuestas o más.
              </p>
            </Tarjeta>
          )}

          <Tarjeta titulo="Ficha de la encuesta" Icon={FileText}>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
              {[
                ['Empresa', empresaNombre],
                ['Tipo', encuesta.type],
                ['Anónima', encuesta.anonima ? 'Sí' : 'No'],
                ['Preguntas', encuesta.questions.length],
                ['Dimensiones', dimensiones.length || '—'],
                ['Creada', fechaLarga(encuesta.creadoEn)],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-[10px] font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{k}</p>
                  <p className="font-semibold">{v}</p>
                </div>
              ))}
            </div>
            {dimensiones.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4">
                {dimensiones.map((d) => <span key={d} className="px-2.5 py-1 rounded-full text-[11px] font-semibold" style={{ boxShadow: NEU_SMALL }}>{d}</span>)}
              </div>
            )}
          </Tarjeta>

          <Tarjeta titulo="Resultados" Icon={BarChart2}>
            <p className="text-sm mb-3" style={{ color: COLORS.subtext }}>Índice de clima, dimensiones con semáforo, fortalezas, oportunidades, mapa de calor por área y comentarios.</p>
            <Boton onClick={() => setPestana('resultados')} Icon={BarChart2} principal>Ver resultados</Boton>
          </Tarjeta>
        </div>

        {/* Columna derecha: link y acciones */}
        <div className="lg:col-span-2 flex flex-col gap-5 order-first lg:order-none">
          <Tarjeta titulo="Link para compartir" Icon={Link2}>
            {cargando ? <p className="text-sm" style={{ color: COLORS.subtext }}>Cargando...</p> : encuesta.estado === 'Borrador' ? (
              <p className="text-sm" style={{ color: COLORS.subtext }}>La encuesta está en borrador. Usa <b>Activar y generar link</b> cuando esté lista para enviarse.</p>
            ) : !envio ? (
              <div>
                <p className="text-sm mb-3" style={{ color: COLORS.subtext }}>Esta encuesta todavía no tiene un link vigente.</p>
                {canEdit && <Boton onClick={generarLinkSiFalta} Icon={Link2} principal disabled={trabajando}>Generar link</Boton>}
              </div>
            ) : (
              <div>
                {encuesta.estado === 'Cerrada' && <p className="text-xs rounded-xl px-3 py-2 mb-3" style={{ background: COLORS.dangerSoft, color: COLORS.danger }}>La encuesta está cerrada: el link no acepta respuestas.</p>}
                {estado === 'Vencida' && <p className="text-xs rounded-xl px-3 py-2 mb-3" style={{ background: COLORS.warningSoft, color: '#7a5510' }}>La fecha límite ya pasó: el link no acepta respuestas. Cambia la fecha para reactivarlo.</p>}
                <div className="flex items-center gap-2 rounded-xl px-3 py-2.5 mb-3" style={{ boxShadow: NEU_INSET }}>
                  <p className="text-xs flex-1 truncate font-mono" title={link}>{link}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <Boton onClick={copiar} Icon={copiado ? Check : Copy} principal>{copiado ? 'Copiado' : 'Copiar link'}</Boton>
                  <Boton onClick={compartirWhatsApp} Icon={Share2}>WhatsApp</Boton>
                </div>
                {qr && (
                  <div className="flex items-center gap-4">
                    <img src={qr} alt="Código QR de la encuesta" className="rounded-xl" style={{ width: 120, height: 120, boxShadow: NEU_SMALL }} />
                    <div>
                      <p className="text-xs mb-2" style={{ color: COLORS.subtext }}>Imprímelo en comedores, vestidores o junto al reloj checador.</p>
                      <Boton onClick={descargarQR} Icon={Download}>Descargar QR</Boton>
                    </div>
                  </div>
                )}
                {!encuesta.anonima && (
                  <p className="text-[11px] mt-4" style={{ color: COLORS.subtext }}>Este link es general: las respuestas no quedan ligadas a una persona.</p>
                )}
              </div>
            )}
          </Tarjeta>

          {canEdit && (
            <Tarjeta titulo="Configuración" Icon={CalendarDays}>
              <label className="block text-xs font-bold uppercase mb-1.5" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Fecha límite</label>
              <div className="flex gap-2 mb-4">
                <input type="date" min={hoy} value={fechaLimite} onChange={(e) => setFechaLimite(e.target.value)} className="flex-1 min-w-0 px-3 py-2 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} />
                <Boton onClick={guardarFecha} disabled={trabajando || fechaLimite === (encuesta.fechaLimite || '')}>Guardar</Boton>
              </div>
              <label className="block text-xs font-bold uppercase mb-1.5 flex items-center gap-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}><Target size={12} /> Meta de participación (%)</label>
              <div className="flex gap-2">
                <input type="number" min={1} max={100} value={meta} onChange={(e) => setMeta(e.target.value)} className="flex-1 min-w-0 px-3 py-2 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} />
                <Boton onClick={guardarMeta} disabled={trabajando || Number(meta) === (encuesta.metaParticipacion || 70)}>Guardar</Boton>
              </div>
              <label className="block text-xs font-bold uppercase mb-1.5 mt-4" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Contar respuestas desde</label>
              <div className="flex gap-2">
                <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className="flex-1 min-w-0 px-3 py-2 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }} />
                <Boton onClick={guardarDesde} disabled={trabajando || desde === (encuesta.resultadosDesde ? encuesta.resultadosDesde.slice(0, 10) : '')}>Guardar</Boton>
              </div>
              <p className="text-[11px] mt-1" style={{ color: COLORS.subtext }}>Sirve para dejar fuera respuestas de prueba sin borrarlas. Déjalo vacío para contar todas.</p>
            </Tarjeta>
          )}

          {canEdit && (
            <Tarjeta titulo="Más acciones" Icon={Sparkles}>
              <label className="block text-xs font-bold uppercase mb-1.5 flex items-center gap-1" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}><Building2 size={12} /> Duplicar a otra empresa</label>
              <div className="flex gap-2 mb-4">
                <select value={empresaDestino} onChange={(e) => setEmpresaDestino(e.target.value)} className="flex-1 min-w-0 px-3 py-2 rounded-xl text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }}>
                  <option value="">Elige la empresa</option>
                  {empresas.filter((e) => e.id !== encuesta.empresaId).map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                </select>
                <Boton onClick={duplicar} Icon={Copy} disabled={!empresaDestino || trabajando}>Duplicar</Boton>
              </div>
              <Boton onClick={onGuardarPlantilla} Icon={FileText}>Guardar como plantilla</Boton>
              <div className="flex items-center gap-2 mt-4 text-[11px]" style={{ color: COLORS.subtext }}>
                <Users size={12} /> La participación se calcula contra los colaboradores activos de {empresaNombre}.
              </div>
              <div className="flex items-center gap-2 mt-1 text-[11px]" style={{ color: COLORS.subtext }}>
                <Clock size={12} /> La fecha límite vale hasta las 11:59 p.m. de ese día (hora del centro).
              </div>
            </Tarjeta>
          )}
        </div>
      </div>
      )}
    </div>
  );
}

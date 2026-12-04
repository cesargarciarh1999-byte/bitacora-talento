import { useState, useEffect, useMemo } from 'react';
import { supabase } from './supabaseClient';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';
import { VistaPreviaEncuesta } from './FormularioEncuesta';
import {
  ArrowLeft, ArrowRight, Plus, Trash2, Copy, ChevronUp, ChevronDown, Eye, FileText, Check, Sparkles,
} from 'lucide-react';

// Asistente de 4 pasos para crear una encuesta o evaluación:
// 1) Empezar en blanco o desde una plantilla, 2) Datos generales, 3) Preguntas, 4) Revisar y guardar.

const TIPOS_ENCUESTA = ['Clima laboral', 'Evaluación de desempeño', 'Otro'];

const TIPOS_PREGUNTA = [
  { valor: 'Likert 5 puntos', etiqueta: 'Escala de acuerdo (1 a 5)', ayuda: 'Totalmente en desacuerdo → Totalmente de acuerdo' },
  { valor: 'Escala 1-10', etiqueta: 'Calificación del 1 al 10', ayuda: 'Útil para evaluar competencias o recomendar (eNPS)' },
  { valor: 'Opción múltiple', etiqueta: 'Opción múltiple', ayuda: 'El colaborador elige una de las opciones que escribas' },
  { valor: 'Sí/No', etiqueta: 'Sí / No', ayuda: 'Respuesta rápida de dos opciones' },
  { valor: 'Texto abierto', etiqueta: 'Respuesta abierta', ayuda: 'Comentarios libres; ideal al final de la encuesta' },
  { valor: 'Área', etiqueta: 'Área del colaborador', ayuda: 'Muestra la lista de áreas de la empresa. Sirve para ver participación y resultados por área.' },
];
const TEXTO_PREGUNTA_AREA = '¿A qué área perteneces?';
const ETIQUETA_TIPO = Object.fromEntries(TIPOS_PREGUNTA.map((t) => [t.valor, t.etiqueta]));

const DIMENSIONES_BASE = [
  'Liderazgo', 'Comunicación', 'Reconocimiento', 'Desarrollo Profesional', 'Trabajo en Equipo',
  'Cultura Organizacional', 'Bienestar Laboral', 'Compromiso Organizacional', 'Recursos de Trabajo',
  'Seguridad y Confianza', 'Equidad y Respeto', 'Claridad Organizacional',
  'Resolución de Problemas', 'Adaptabilidad', 'Productividad', 'Orientación a Resultados',
];
const OTRA_DIMENSION = '__otra__';

const PASOS = ['Cómo empezar', 'Datos generales', 'Preguntas', 'Revisar y guardar'];

function tipoPreguntaPorDefecto(tipoEncuesta) {
  return tipoEncuesta === 'Evaluación de desempeño' ? 'Escala 1-10' : 'Likert 5 puntos';
}
function nuevaPregunta(tipoEncuesta, base = {}) {
  return {
    key: `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    texto: '',
    tipo_respuesta: tipoPreguntaPorDefecto(tipoEncuesta),
    opciones: '',
    dimension: '',
    escribiendoDimension: false,
    ...base,
  };
}
function opcionesComoLista(texto) {
  return texto.split(',').map((o) => o.trim()).filter(Boolean);
}

const etiquetaCampo = 'block text-xs font-bold uppercase mb-1.5';
const estiloEtiqueta = { color: COLORS.subtext, letterSpacing: '0.05em' };
const campo = 'w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none';
const estiloCampo = { backgroundColor: COLORS.base, boxShadow: NEU_INSET };

function BotonPrincipal({ onClick, children, disabled, Icon }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white nav-hover disabled:opacity-40" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
      {children}{Icon && <Icon size={15} strokeWidth={2.4} />}
    </button>
  );
}
function BotonSecundario({ onClick, children, Icon, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold ghost-hover disabled:opacity-30" style={{ backgroundColor: COLORS.base, color: COLORS.text, boxShadow: NEU_SMALL }}>
      {Icon && <Icon size={14} strokeWidth={2.4} />}{children}
    </button>
  );
}
function BotonIcono({ onClick, title, Icon, color, disabled }) {
  return (
    <button type="button" onClick={onClick} title={title} disabled={disabled} className="p-1.5 rounded-lg disabled:opacity-25" style={{ color: color || COLORS.subtext }}>
      <Icon size={15} />
    </button>
  );
}

export default function AsistenteEncuesta({ empresas, empresaInicial, onCancelar, onGuardado, soloClima = false }) {
  const [paso, setPaso] = useState(0);
  const [plantillas, setPlantillas] = useState([]);
  const [cargandoPlantillas, setCargandoPlantillas] = useState(true);
  const [plantillaUsada, setPlantillaUsada] = useState(null);
  const [datos, setDatos] = useState({ titulo: '', tipo: 'Clima laboral', empresaId: empresaInicial || '', anonima: true, descripcion: '' });
  const [preguntas, setPreguntas] = useState([]);
  const [guardarPlantilla, setGuardarPlantilla] = useState(false);
  const [nombrePlantilla, setNombrePlantilla] = useState('');
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [vistaPrevia, setVistaPrevia] = useState(false);

  useEffect(() => {
    supabase
      .from('plantillas')
      .select('id, nombre, tipo, descripcion, anonima, preguntas, creado_en')
      .order('creado_en', { ascending: true })
      .then(({ data, error: err }) => {
        if (err) console.error(err);
        setPlantillas((data || []).filter((p) => !soloClima || p.tipo === 'Clima laboral'));
        setCargandoPlantillas(false);
      });
  }, []);

  const dimensionesDisponibles = useMemo(() => {
    const extra = new Set();
    plantillas.forEach((p) => (p.preguntas || []).forEach((q) => q.dimension && extra.add(q.dimension)));
    preguntas.forEach((q) => q.dimension && extra.add(q.dimension));
    DIMENSIONES_BASE.forEach((d) => extra.delete(d));
    return [...DIMENSIONES_BASE, ...[...extra].sort((a, b) => a.localeCompare(b, 'es'))];
  }, [plantillas, preguntas]);

  const empresaNombre = empresas.find((e) => e.id === datos.empresaId)?.nombre || '';
  const preguntasValidas = preguntas.filter((q) => q.texto.trim());
  const resumenDimensiones = useMemo(() => {
    const conteo = {};
    preguntasValidas.forEach((q) => { const d = q.dimension || 'Sin dimensión'; conteo[d] = (conteo[d] || 0) + 1; });
    return Object.entries(conteo);
  }, [preguntasValidas]);

  // ---- Paso 1: cómo empezar ----
  function empezarEnBlanco() {
    setPlantillaUsada(null);
    setDatos((d) => ({ ...d, titulo: '', descripcion: '' }));
    setPreguntas(datos.tipo === 'Clima laboral'
      ? [nuevaPregunta(datos.tipo, { texto: TEXTO_PREGUNTA_AREA, tipo_respuesta: 'Área' }), nuevaPregunta(datos.tipo)]
      : [nuevaPregunta(datos.tipo)]);
    setPaso(1);
  }
  function empezarConPlantilla(p) {
    setPlantillaUsada(p);
    setDatos((d) => ({ ...d, titulo: p.nombre, tipo: p.tipo, anonima: p.anonima, descripcion: p.descripcion || '' }));
    setPreguntas((p.preguntas || []).map((q) => nuevaPregunta(p.tipo, {
      texto: q.texto || '',
      tipo_respuesta: q.tipo_respuesta || tipoPreguntaPorDefecto(p.tipo),
      opciones: Array.isArray(q.opciones) ? q.opciones.join(', ') : '',
      dimension: q.dimension || '',
    })));
    setPaso(1);
  }
  async function eliminarPlantilla(p, e) {
    e.stopPropagation();
    if (!window.confirm(`¿Eliminar la plantilla "${p.nombre}"? Las encuestas ya creadas con ella no se afectan.`)) return;
    const { error: err } = await supabase.from('plantillas').delete().eq('id', p.id);
    if (err) { console.error(err); window.alert('No se pudo eliminar la plantilla.'); return; }
    setPlantillas((prev) => prev.filter((x) => x.id !== p.id));
  }

  // ---- Paso 3: preguntas ----
  function actualizar(key, cambios) { setPreguntas((prev) => prev.map((q) => (q.key === key ? { ...q, ...cambios } : q))); }
  function agregar() { setPreguntas((prev) => [...prev, nuevaPregunta(datos.tipo)]); }
  function duplicar(key) {
    setPreguntas((prev) => {
      const i = prev.findIndex((q) => q.key === key);
      const copia = nuevaPregunta(datos.tipo, { ...prev[i], key: undefined });
      copia.key = `p-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      return [...prev.slice(0, i + 1), copia, ...prev.slice(i + 1)];
    });
  }
  function eliminar(key) { setPreguntas((prev) => prev.filter((q) => q.key !== key)); }
  function mover(key, dir) {
    setPreguntas((prev) => {
      const i = prev.findIndex((q) => q.key === key);
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const copia = [...prev];
      [copia[i], copia[j]] = [copia[j], copia[i]];
      return copia;
    });
  }
  const incluyeArea = preguntas.some((q) => q.tipo_respuesta === 'Área');
  function alternarArea(activar) {
    if (activar && !incluyeArea) setPreguntas((prev) => [nuevaPregunta(datos.tipo, { texto: TEXTO_PREGUNTA_AREA, tipo_respuesta: 'Área' }), ...prev]);
    if (!activar) setPreguntas((prev) => prev.filter((q) => q.tipo_respuesta !== 'Área'));
  }
  function cambiarDimension(q, valor) {
    if (valor === OTRA_DIMENSION) actualizar(q.key, { escribiendoDimension: true, dimension: '' });
    else actualizar(q.key, { dimension: valor, escribiendoDimension: false });
  }

  // ---- Validación por paso ----
  function validar(pasoActual) {
    if (pasoActual === 1) {
      if (!datos.titulo.trim()) return 'Escribe el nombre de la encuesta.';
      if (!datos.empresaId) return 'Selecciona la empresa.';
    }
    if (pasoActual === 2) {
      if (preguntasValidas.length === 0) return 'Agrega al menos una pregunta.';
      const sinOpciones = preguntasValidas.findIndex((q) => q.tipo_respuesta === 'Opción múltiple' && opcionesComoLista(q.opciones).length < 2);
      if (sinOpciones >= 0) return `La pregunta ${preguntas.indexOf(preguntasValidas[sinOpciones]) + 1} es de opción múltiple y necesita al menos 2 opciones.`;
      if (preguntasValidas.filter((q) => q.tipo_respuesta === 'Área').length > 1) return 'Solo puede haber una pregunta de área.';
    }
    return null;
  }
  function siguiente() {
    const msg = validar(paso);
    setError(msg);
    if (msg) return;
    if (paso === 2 && !nombrePlantilla) setNombrePlantilla(datos.titulo.trim());
    setPaso((p) => p + 1);
  }
  function anterior() { setError(null); setPaso((p) => p - 1); }

  const preguntasParaPrevia = preguntasValidas.map((q) => ({
    id: q.key,
    texto: q.texto.trim(),
    tipo_respuesta: q.tipo_respuesta,
    opciones: q.tipo_respuesta === 'Opción múltiple' ? opcionesComoLista(q.opciones) : null,
  }));

  // ---- Guardar ----
  async function guardar() {
    const msg = validar(1) || validar(2);
    if (msg) { setError(msg); return; }
    if (guardarPlantilla && !nombrePlantilla.trim()) { setError('Escribe el nombre de la plantilla.'); return; }
    setError(null);
    setGuardando(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data: encuesta, error: errEncuesta } = await supabase
      .from('encuestas')
      .insert({
        empresa_id: datos.empresaId,
        titulo: datos.titulo.trim(),
        tipo: datos.tipo,
        descripcion: datos.descripcion.trim() || null,
        anonima: datos.anonima,
        creado_por: user?.id ?? null,
      })
      .select('id')
      .single();
    if (errEncuesta || !encuesta) {
      console.error(errEncuesta);
      setError('No se pudo guardar la encuesta. Intenta de nuevo.');
      setGuardando(false);
      return;
    }
    const filas = preguntasValidas.map((q, i) => ({
      empresa_id: datos.empresaId,
      encuesta_id: encuesta.id,
      texto: q.texto.trim(),
      tipo_respuesta: q.tipo_respuesta,
      opciones: q.tipo_respuesta === 'Opción múltiple' ? opcionesComoLista(q.opciones) : null,
      dimension: q.tipo_respuesta === 'Área' ? null : (q.dimension.trim() || null),
      orden: i + 1,
    }));
    const { error: errPreguntas } = await supabase.from('preguntas').insert(filas);
    if (errPreguntas) {
      console.error(errPreguntas);
      await supabase.from('encuestas').delete().eq('id', encuesta.id);
      setError('No se pudieron guardar las preguntas. Intenta de nuevo.');
      setGuardando(false);
      return;
    }
    if (guardarPlantilla) {
      const { error: errPlantilla } = await supabase.from('plantillas').insert({
        nombre: nombrePlantilla.trim(),
        tipo: datos.tipo,
        descripcion: datos.descripcion.trim() || null,
        anonima: datos.anonima,
        preguntas: filas.map(({ texto, tipo_respuesta, opciones, dimension }) => ({ texto, tipo_respuesta, opciones, dimension })),
        creado_por: user?.id ?? null,
      });
      if (errPlantilla) {
        console.error(errPlantilla);
        window.alert('La encuesta se guardó, pero no se pudo guardar la plantilla.');
      }
    }
    setGuardando(false);
    onGuardado();
  }

  // ---- Interfaz ----
  return (
    <div className="q-anim">
      <button onClick={onCancelar} className="flex items-center gap-1.5 text-sm font-semibold mb-4" style={{ color: COLORS.subtext }}>
        <ArrowLeft size={14} /> Volver a mis encuestas
      </button>

      {/* Indicador de pasos */}
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
        {PASOS.map((nombre, i) => {
          const hecho = i < paso;
          const activo = i === paso;
          return (
            <div key={nombre} className="flex items-center gap-2 shrink-0">
              <span className="flex items-center justify-center rounded-full text-xs font-bold" style={{ width: 26, height: 26, background: activo || hecho ? GRADIENT : COLORS.base, color: activo || hecho ? '#fff' : COLORS.subtext, boxShadow: activo ? GRADIENT_SHADOW : NEU_SMALL }}>
                {hecho ? <Check size={13} strokeWidth={3} /> : i + 1}
              </span>
              <span className="text-sm font-semibold" style={{ color: activo ? COLORS.text : COLORS.subtext }}>{nombre}</span>
              {i < PASOS.length - 1 && <span className="w-6 h-px mx-1" style={{ backgroundColor: 'rgba(32,54,71,0.2)' }} />}
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl p-5 sm:p-6" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
        {/* PASO 1 */}
        {paso === 0 && (
          <div>
            <p className="text-lg font-bold mb-1">¿Cómo quieres empezar?</p>
            <p className="text-sm mb-5" style={{ color: COLORS.subtext }}>Usa una plantilla para no empezar desde cero. Todo lo podrás editar en los siguientes pasos.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button type="button" onClick={empezarEnBlanco} className="text-left rounded-2xl p-5 ghost-hover" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL, border: '2px dashed rgba(0,124,199,0.35)' }}>
                <Plus size={20} style={{ color: COLORS.primary }} />
                <p className="font-bold mt-2">En blanco</p>
                <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>Crea tus propias preguntas desde cero.</p>
              </button>
              {cargandoPlantillas && <p className="text-sm self-center" style={{ color: COLORS.subtext }}>Cargando plantillas...</p>}
              {plantillas.map((p) => {
                const n = (p.preguntas || []).length;
                const dims = new Set((p.preguntas || []).map((q) => q.dimension).filter(Boolean)).size;
                return (
                  <div key={p.id} role="button" tabIndex={0} onClick={() => empezarConPlantilla(p)} onKeyDown={(e) => e.key === 'Enter' && empezarConPlantilla(p)} className="text-left rounded-2xl p-5 cursor-pointer ghost-hover" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
                    <div className="flex items-start justify-between gap-2">
                      <FileText size={20} style={{ color: COLORS.primary }} />
                      <BotonIcono onClick={(e) => eliminarPlantilla(p, e)} title="Eliminar plantilla" Icon={Trash2} />
                    </div>
                    <p className="font-bold mt-2">{p.nombre}</p>
                    <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>
                      {p.tipo} · {n} preguntas{dims ? ` · ${dims} dimensiones` : ''}{p.anonima ? ' · Anónima' : ''}
                    </p>
                    <p className="text-xs font-bold mt-3" style={{ color: COLORS.primary }}>Usar esta plantilla →</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PASO 2 */}
        {paso === 1 && (
          <div>
            <p className="text-lg font-bold mb-1">Datos generales</p>
            <p className="text-sm mb-5" style={{ color: COLORS.subtext }}>
              {plantillaUsada ? <>Basada en la plantilla <b>{plantillaUsada.nombre}</b>. Cambia el nombre para identificar el periodo, por ejemplo "Clima Laboral Q1 2027".</> : 'Lo básico para identificar la encuesta.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div className="sm:col-span-2">
                <label className={etiquetaCampo} style={estiloEtiqueta}>Nombre de la encuesta</label>
                <input type="text" value={datos.titulo} onChange={(e) => setDatos((d) => ({ ...d, titulo: e.target.value }))} placeholder="Ej. Encuesta de Clima Laboral Q1 2027" className={campo} style={estiloCampo} autoFocus />
              </div>
              <div>
                <label className={etiquetaCampo} style={estiloEtiqueta}>Empresa</label>
                <select value={datos.empresaId} onChange={(e) => setDatos((d) => ({ ...d, empresaId: e.target.value }))} className={campo} style={estiloCampo}>
                  <option value="" disabled>Selecciona una empresa</option>
                  {empresas.map((emp) => <option key={emp.id} value={emp.id}>{emp.nombre}</option>)}
                </select>
              </div>
              <div>
                <label className={etiquetaCampo} style={estiloEtiqueta}>Tipo</label>
                <select value={datos.tipo} onChange={(e) => { const tipo = e.target.value; setDatos((d) => ({ ...d, tipo, anonima: tipo === 'Clima laboral' ? true : d.anonima })); }} className={campo} style={estiloCampo}>
                  {TIPOS_ENCUESTA.filter((t) => !soloClima || t === 'Clima laboral').map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <label className="flex items-start gap-3 rounded-xl p-3 mb-4 cursor-pointer" style={{ boxShadow: NEU_INSET }}>
              <input type="checkbox" checked={datos.anonima} onChange={(e) => setDatos((d) => ({ ...d, anonima: e.target.checked }))} className="mt-1" />
              <span>
                <span className="text-sm font-bold block">Respuestas anónimas</span>
                <span className="text-xs" style={{ color: COLORS.subtext }}>No se guarda quién respondió. Recomendado para clima laboral y riesgo psicosocial.</span>
              </span>
            </label>
            <label className="flex items-start gap-3 rounded-xl p-3 mb-4 cursor-pointer" style={{ boxShadow: NEU_INSET }}>
              <input type="checkbox" checked={incluyeArea} onChange={(e) => alternarArea(e.target.checked)} className="mt-1" />
              <span>
                <span className="text-sm font-bold block">Preguntar el área a la que pertenece</span>
                <span className="text-xs" style={{ color: COLORS.subtext }}>Agrega al inicio "¿A qué área perteneces?" con las áreas de la empresa. Permite ver participación y resultados por área (solo grupos de 5 o más).</span>
              </span>
            </label>
            <label className={etiquetaCampo} style={estiloEtiqueta}>Instrucciones para quien responde (opcional)</label>
            <textarea rows={2} value={datos.descripcion} onChange={(e) => setDatos((d) => ({ ...d, descripcion: e.target.value }))} placeholder="Ej. Tus respuestas son anónimas y nos ayudan a mejorar el ambiente de trabajo." className={campo} style={estiloCampo} />
          </div>
        )}

        {/* PASO 3 */}
        {paso === 2 && (
          <div>
            <div className="flex items-end justify-between gap-3 mb-5 flex-wrap">
              <div>
                <p className="text-lg font-bold mb-1">Preguntas</p>
                <p className="text-sm" style={{ color: COLORS.subtext }}>{preguntasValidas.length} {preguntasValidas.length === 1 ? 'pregunta' : 'preguntas'} · asigna una dimensión para agrupar los resultados.</p>
              </div>
              <BotonSecundario onClick={() => setVistaPrevia(true)} Icon={Eye} disabled={preguntasValidas.length === 0}>Vista previa</BotonSecundario>
            </div>
            <div className="flex flex-col gap-3 mb-4">
              {preguntas.map((q, i) => {
                const enLista = !q.dimension || dimensionesDisponibles.includes(q.dimension);
                const ayuda = TIPOS_PREGUNTA.find((t) => t.valor === q.tipo_respuesta)?.ayuda;
                return (
                  <div key={q.key} className="rounded-xl p-3 sm:p-4" style={{ boxShadow: NEU_INSET }}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Pregunta {i + 1}</span>
                      <div className="flex items-center">
                        <BotonIcono onClick={() => mover(q.key, -1)} title="Subir" Icon={ChevronUp} disabled={i === 0} />
                        <BotonIcono onClick={() => mover(q.key, 1)} title="Bajar" Icon={ChevronDown} disabled={i === preguntas.length - 1} />
                        <BotonIcono onClick={() => duplicar(q.key)} title="Duplicar" Icon={Copy} />
                        <BotonIcono onClick={() => eliminar(q.key)} title="Eliminar" Icon={Trash2} color={COLORS.danger} disabled={preguntas.length === 1} />
                      </div>
                    </div>
                    <input type="text" value={q.texto} onChange={(e) => actualizar(q.key, { texto: e.target.value })} placeholder="Escribe la pregunta o afirmación..." className="w-full px-3 py-2.5 rounded-lg text-sm mb-2 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }} />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <select value={q.tipo_respuesta} onChange={(e) => actualizar(q.key, { tipo_respuesta: e.target.value })} className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
                          {TIPOS_PREGUNTA.map((t) => <option key={t.valor} value={t.valor}>{t.etiqueta}</option>)}
                        </select>
                        {ayuda && <p className="text-[11px] mt-1 px-1" style={{ color: COLORS.subtext }}>{ayuda}</p>}
                      </div>
                      <div>
                        {q.tipo_respuesta === 'Área' ? (
                          <p className="text-xs px-1 py-2" style={{ color: COLORS.subtext }}>Las opciones se toman de las áreas de la empresa.</p>
                        ) : q.escribiendoDimension || !enLista ? (
                          <div className="flex gap-1.5">
                            <input type="text" value={q.dimension} onChange={(e) => actualizar(q.key, { dimension: e.target.value })} placeholder="Nombre de la nueva dimensión" className="flex-1 min-w-0 px-3 py-2 rounded-lg text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }} autoFocus={q.escribiendoDimension} />
                            <button type="button" onClick={() => actualizar(q.key, { escribiendoDimension: false, dimension: '' })} className="text-xs font-semibold px-2" style={{ color: COLORS.subtext }}>Lista</button>
                          </div>
                        ) : (
                          <select value={q.dimension} onChange={(e) => cambiarDimension(q, e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL, color: q.dimension ? COLORS.text : COLORS.subtext }}>
                            <option value="">Sin dimensión</option>
                            {dimensionesDisponibles.map((d) => <option key={d} value={d}>{d}</option>)}
                            <option value={OTRA_DIMENSION}>+ Otra dimensión…</option>
                          </select>
                        )}
                      </div>
                    </div>
                    {q.tipo_respuesta === 'Opción múltiple' && (
                      <input type="text" value={q.opciones} onChange={(e) => actualizar(q.key, { opciones: e.target.value })} placeholder="Opciones separadas por coma: Excelente, Bueno, Regular, Malo" className="w-full px-3 py-2 rounded-lg text-sm mt-2 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }} />
                    )}
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={agregar} className="flex items-center gap-1.5 text-sm font-bold" style={{ color: COLORS.primary }}><Plus size={15} /> Agregar pregunta</button>
          </div>
        )}

        {/* PASO 4 */}
        {paso === 3 && (
          <div>
            <p className="text-lg font-bold mb-1">Revisar y guardar</p>
            <p className="text-sm mb-5" style={{ color: COLORS.subtext }}>Revisa que todo esté correcto. Puedes regresar a cualquier paso para corregir.</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {[
                ['Empresa', empresaNombre],
                ['Tipo', datos.tipo],
                ['Preguntas', preguntasValidas.length],
                ['Anónima', datos.anonima ? 'Sí' : 'No'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl p-3" style={{ boxShadow: NEU_INSET }}>
                  <p className="text-[10px] font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{k}</p>
                  <p className="text-sm font-bold mt-0.5">{v}</p>
                </div>
              ))}
            </div>

            <p className="font-bold">{datos.titulo}</p>
            {datos.descripcion && <p className="text-sm mt-1" style={{ color: COLORS.subtext }}>{datos.descripcion}</p>}

            <p className="text-xs font-bold uppercase mt-5 mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Preguntas por dimensión</p>
            <div className="flex flex-wrap gap-2 mb-5">
              {resumenDimensiones.map(([d, n]) => (
                <span key={d} className="px-3 py-1 rounded-full text-xs font-semibold" style={{ boxShadow: NEU_SMALL, color: d === 'Sin dimensión' ? COLORS.subtext : COLORS.text }}>{d} · {n}</span>
              ))}
            </div>

            <div className="rounded-xl p-3 mb-5 max-h-64 overflow-y-auto" style={{ boxShadow: NEU_INSET }}>
              <ol className="flex flex-col gap-2">
                {preguntasValidas.map((q, i) => (
                  <li key={q.key} className="text-sm">
                    <span className="font-bold mr-1.5" style={{ color: COLORS.subtext }}>{i + 1}.</span>{q.texto}
                    <span className="block text-[11px] ml-5" style={{ color: COLORS.subtext }}>{ETIQUETA_TIPO[q.tipo_respuesta]}{q.dimension ? ` · ${q.dimension}` : ''}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-wrap gap-3 mb-5">
              <BotonSecundario onClick={() => setVistaPrevia(true)} Icon={Eye}>Ver como el colaborador</BotonSecundario>
            </div>

            <label className="flex items-start gap-3 rounded-xl p-3 cursor-pointer" style={{ boxShadow: NEU_INSET }}>
              <input type="checkbox" checked={guardarPlantilla} onChange={(e) => setGuardarPlantilla(e.target.checked)} className="mt-1" />
              <span className="flex-1">
                <span className="text-sm font-bold flex items-center gap-1.5"><Sparkles size={14} style={{ color: COLORS.primary }} /> Guardar también como plantilla</span>
                <span className="text-xs block" style={{ color: COLORS.subtext }}>Para reutilizarla en cualquier empresa sin volver a capturar las preguntas.</span>
              </span>
            </label>
            {guardarPlantilla && (
              <input type="text" value={nombrePlantilla} onChange={(e) => setNombrePlantilla(e.target.value)} placeholder="Nombre de la plantilla" className="w-full px-3 py-2 rounded-lg text-sm mt-2 focus:outline-none" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }} />
            )}
          </div>
        )}

        {error && <p className="text-sm font-semibold mt-5" style={{ color: COLORS.danger }}>{error}</p>}

        {paso > 0 && (
          <div className="flex items-center justify-between gap-3 mt-6 pt-5" style={{ borderTop: `1px solid ${COLORS.border}` }}>
            <BotonSecundario onClick={anterior} Icon={ArrowLeft} disabled={guardando}>Anterior</BotonSecundario>
            {paso < 3 && <BotonPrincipal onClick={siguiente} Icon={ArrowRight}>Continuar</BotonPrincipal>}
            {paso === 3 && <BotonPrincipal onClick={guardar} disabled={guardando} Icon={Check}>{guardando ? 'Guardando...' : 'Guardar encuesta'}</BotonPrincipal>}
          </div>
        )}
      </div>

      {vistaPrevia && (
        <VistaPreviaEncuesta
          encuesta={{ titulo: datos.titulo || 'Encuesta sin nombre', descripcion: datos.descripcion, anonima: datos.anonima }}
          preguntas={preguntasParaPrevia}
          empresaId={datos.empresaId}
          onCerrar={() => setVistaPrevia(false)}
        />
      )}
    </div>
  );
}

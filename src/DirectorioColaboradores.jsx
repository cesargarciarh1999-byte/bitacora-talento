import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Search, Users, Building2, Layers, Mail, Phone, X, List, Network, ChevronDown, ChevronUp, ChevronRight, ClipboardList, FolderTree } from 'lucide-react';
import { supabase } from './supabaseClient';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';

// Directorio de colaboradores: personas de las empresas activas en el selector de la barra lateral.
// Dos vistas (lista y estructura empresa → área → departamento), filtros combinables,
// orden por columna y una ficha individual al dar clic en una persona.

export function quitarAcentos(t) { return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
export function nombreBonito(t) {
  // Los nombres vienen en mayúsculas desde el Sheets; se muestran con mayúscula inicial.
  return (t || '').toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, esp, letra) => esp + letra.toUpperCase());
}
export function puestoBonito(t) { return t ? nombreBonito(t).replace(/\.$/, '') : '—'; }
function contar(lista, clave) {
  const conteo = {};
  lista.forEach((c) => { conteo[clave(c)] = (conteo[clave(c)] || 0) + 1; });
  return conteo;
}
const porNombre = (a, b) => a.localeCompare(b, 'es');
const sinDatoAlFinal = (a, b) => (a.startsWith('Sin ') - b.startsWith('Sin ')) || porNombre(a, b);

function Dato({ etiqueta, valor, Icon }) {
  return (
    <div className="rounded-2xl p-4 flex items-center gap-3" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
      <span className="flex items-center justify-center rounded-xl shrink-0" style={{ width: 38, height: 38, background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
        <Icon size={17} color="#fff" />
      </span>
      <div>
        <p className="text-[10px] font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.06em' }}>{etiqueta}</p>
        <p className="text-2xl font-extrabold leading-tight" style={{ fontFamily: "'IBM Plex Mono', monospace" }}>{valor}</p>
      </div>
    </div>
  );
}

function Selector({ id, etiqueta, valor, onChange, opciones, todas }) {
  return (
    <div className="flex flex-col gap-1.5 min-w-0">
      <label htmlFor={id} className="text-[11px] font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{etiqueta}</label>
      <select
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2.5 rounded-xl text-sm focus:outline-none cursor-pointer"
        style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET, color: COLORS.text }}
      >
        <option value="">{todas}</option>
        {opciones.map(([v, n, texto]) => <option key={v} value={v}>{texto || v} ({n})</option>)}
      </select>
    </div>
  );
}

export function Avatar({ c, size = 30 }) {
  return (
    <span className="flex items-center justify-center rounded-full font-bold shrink-0" style={{ width: size, height: size, fontSize: size * 0.37, background: 'rgba(0,124,199,0.12)', color: COLORS.primary }}>
      {c.initials}
    </span>
  );
}

const ESTADO_ENVIO = {
  Completada: { fondo: COLORS.successSoft, texto: '#1E6E4C' },
  Pendiente: { fondo: COLORS.warningSoft, texto: '#8A6212' },
  Vencida: { fondo: COLORS.dangerSoft, texto: '#A3263A' },
};

// Ficha individual: panel lateral con los datos de la persona y lo que se le ha enviado.
export function FichaColaborador({ c, empresa, onCerrar, onFiltrar }) {
  const [envios, setEnvios] = useState(null);
  const [telefono, setTelefono] = useState('');
  const cerrarRef = useRef(null);

  useEffect(() => {
    cerrarRef.current?.focus();
    const alTeclear = (e) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [onCerrar]);

  useEffect(() => {
    let vigente = true;
    setEnvios(null);
    setTelefono('');
    // Solo envíos con nombre: las encuestas anónimas (clima) no tienen colaborador y nunca aparecen aquí.
    supabase
      .from('envios')
      .select('id, estado, tipo_evaluacion, fecha_envio, fecha_limite, encuestas(titulo, tipo)')
      .eq('colaborador_id', c.id)
      .order('fecha_envio', { ascending: false })
      .then(({ data, error }) => {
        if (!vigente) return;
        if (error) { console.error(error); setEnvios([]); return; }
        setEnvios(data || []);
      });
    supabase.from('colaboradores').select('telefono').eq('id', c.id).maybeSingle()
      .then(({ data }) => { if (vigente && data?.telefono) setTelefono(data.telefono); });
    return () => { vigente = false; };
  }, [c.id]);

  const fecha = (f) => (f ? new Date(f).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const filas = [
    { etiqueta: 'Empresa', valor: empresa, filtro: () => onFiltrar({ empresa: c.empresaId }) },
    { etiqueta: 'Área', valor: c.area, filtro: () => onFiltrar({ empresa: c.empresaId, area: c.area }) },
    { etiqueta: 'Departamento', valor: c.departamento, filtro: () => onFiltrar({ empresa: c.empresaId, area: c.area, departamento: c.departamento }) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-labelledby="ficha-titulo">
      <button type="button" aria-label="Cerrar ficha" onClick={onCerrar} className="absolute inset-0 cursor-default" style={{ background: 'rgba(18,35,46,0.35)' }} />
      <div className="q-anim relative h-full w-full overflow-y-auto" style={{ maxWidth: 440, backgroundColor: COLORS.base, boxShadow: '-12px 0 32px rgba(18,35,46,0.25)' }}>
        <div className="p-6 pb-5" style={{ background: 'linear-gradient(160deg, #12232e 0%, #203647 100%)', color: '#fff' }}>
          <div className="flex justify-end">
            <button ref={cerrarRef} type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-xl p-2" style={{ background: 'rgba(255,255,255,0.1)' }}><X size={16} /></button>
          </div>
          <div className="flex items-center gap-4 mt-1">
            <span className="flex items-center justify-center rounded-2xl text-xl font-extrabold shrink-0" style={{ width: 64, height: 64, background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>{c.initials}</span>
            <div className="min-w-0">
              <h2 id="ficha-titulo" className="text-xl font-extrabold leading-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{nombreBonito(c.name)}</h2>
              <p className="text-sm mt-0.5" style={{ color: '#C9DCE6' }}>{puestoBonito(c.puesto)}</p>
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-5">
          <div className="rounded-2xl p-4 flex flex-col gap-3" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
            {filas.map((f) => (
              <div key={f.etiqueta} className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>{f.etiqueta}</span>
                <button type="button" onClick={f.filtro} title={`Ver a todos en ${f.valor}`} className="text-sm font-semibold text-right hover:underline" style={{ color: f.valor.startsWith('Sin ') ? COLORS.warning : COLORS.text }}>{f.valor}</button>
              </div>
            ))}
            <div style={{ borderTop: `1px solid ${COLORS.border}` }} />
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Correo</span>
              {c.email
                ? <a href={`mailto:${c.email}`} className="text-sm font-semibold inline-flex items-center gap-1 hover:underline break-all text-right" style={{ color: COLORS.primary }}><Mail size={13} className="shrink-0" />{c.email}</a>
                : <span className="text-sm" style={{ color: COLORS.subtext }}>Sin correo</span>}
            </div>
            {telefono && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Teléfono</span>
                <a href={`tel:${telefono}`} className="text-sm font-semibold inline-flex items-center gap-1 hover:underline" style={{ color: COLORS.primary }}><Phone size={13} />{telefono}</a>
              </div>
            )}
          </div>

          <div>
            <p className="text-sm font-bold flex items-center gap-2 mb-3"><ClipboardList size={16} style={{ color: COLORS.primary }} />Evaluaciones y encuestas enviadas</p>
            {envios === null ? (
              <p className="text-sm" style={{ color: COLORS.subtext }}>Cargando...</p>
            ) : envios.length === 0 ? (
              <p className="text-sm rounded-2xl p-4" style={{ color: COLORS.subtext, boxShadow: NEU_INSET }}>Todavía no se le ha enviado ninguna evaluación.</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {envios.map((e) => {
                  const est = ESTADO_ENVIO[e.estado] || ESTADO_ENVIO.Pendiente;
                  return (
                    <div key={e.id} className="rounded-2xl p-4" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold leading-snug">{e.encuestas?.titulo || 'Encuesta'}</p>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase shrink-0" style={{ background: est.fondo, color: est.texto, letterSpacing: '0.05em' }}>{e.estado}</span>
                      </div>
                      <p className="text-xs mt-1" style={{ color: COLORS.subtext }}>
                        {[e.encuestas?.tipo, e.tipo_evaluacion].filter(Boolean).join(' · ')}
                        {' · '}Enviada {fecha(e.fecha_envio)}{e.fecha_limite ? ` · Límite ${fecha(e.fecha_limite)}` : ''}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-xs mt-3" style={{ color: COLORS.subtext }}>Las encuestas de clima laboral son anónimas, por eso no aparecen en la ficha.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// Vista por estructura: empresa → área → departamento, cada nivel se abre y se cierra.
function VistaEstructura({ lista, nombreEmpresa, onAbrir, abiertoTodo }) {
  const arbol = useMemo(() => {
    const emp = {};
    lista.forEach((c) => {
      const e = (emp[c.empresaId] ||= {});
      const a = (e[c.area] ||= {});
      (a[c.departamento] ||= []).push(c);
    });
    return Object.entries(emp)
      .map(([id, areas]) => ({
        id,
        nombre: nombreEmpresa[id] || '—',
        total: Object.values(areas).reduce((s, d) => s + Object.values(d).reduce((t, p) => t + p.length, 0), 0),
        areas: Object.entries(areas).sort((x, y) => sinDatoAlFinal(x[0], y[0])).map(([area, deps]) => ({
          area,
          total: Object.values(deps).reduce((t, p) => t + p.length, 0),
          deps: Object.entries(deps).sort((x, y) => sinDatoAlFinal(x[0], y[0])),
        })),
      }))
      .sort((x, y) => porNombre(x.nombre, y.nombre));
  }, [lista, nombreEmpresa]);

  const [abiertos, setAbiertos] = useState({});
  const estaAbierto = (k, porDefecto) => (k in abiertos ? abiertos[k] : porDefecto);
  const alternar = (k, porDefecto) => setAbiertos((p) => ({ ...p, [k]: !estaAbierto(k, porDefecto) }));
  useEffect(() => { setAbiertos({}); }, [abiertoTodo]);

  // Se llama como función (no como componente) para que el botón no se vuelva a montar y conserve el foco.
  const encabezado = ({ k, porDefecto, nivel, texto, total, Icon }) => {
    const abierto = estaAbierto(k, porDefecto);
    return (
      <button
        type="button"
        onClick={() => alternar(k, porDefecto)}
        aria-expanded={abierto}
        className="w-full flex items-center gap-2 text-left row-hover rounded-xl"
        style={{ padding: nivel === 0 ? '14px 16px' : '10px 12px', paddingLeft: 16 + nivel * 22 }}
      >
        <ChevronRight size={15} style={{ color: COLORS.subtext, transform: abierto ? 'rotate(90deg)' : 'none', transition: 'transform 200ms ease' }} />
        {Icon && <Icon size={15} style={{ color: COLORS.primary }} />}
        <span className={nivel === 0 ? 'text-base font-extrabold' : 'text-sm font-bold'} style={{ color: texto.startsWith('Sin ') ? COLORS.warning : COLORS.text }}>{texto}</span>
        <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(0,124,199,0.1)', color: COLORS.primary }}>{total}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {arbol.map((e) => (
        <div key={e.id} className="rounded-2xl overflow-hidden" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
          {encabezado({ k: e.id, porDefecto: abiertoTodo || arbol.length === 1, nivel: 0, texto: e.nombre, total: e.total, Icon: Building2 })}
          {estaAbierto(e.id, abiertoTodo || arbol.length === 1) && (
            <div className="pb-2">
              {e.areas.map((a) => {
                const ka = `${e.id}|${a.area}`;
                return (
                  <div key={ka}>
                    {encabezado({ k: ka, porDefecto: abiertoTodo, nivel: 1, texto: a.area, total: a.total, Icon: Layers })}
                    {estaAbierto(ka, abiertoTodo) && a.deps.map(([dep, personas]) => {
                      const kd = `${ka}|${dep}`;
                      return (
                        <div key={kd}>
                          {encabezado({ k: kd, porDefecto: abiertoTodo, nivel: 2, texto: dep, total: personas.length, Icon: FolderTree })}
                          {estaAbierto(kd, abiertoTodo) && (
                            <ul className="grid gap-2 pb-3 pr-4" style={{ paddingLeft: 16 + 3 * 22, gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
                              {[...personas].sort((x, y) => porNombre(x.name, y.name)).map((c) => (
                                <li key={c.id}>
                                  <button type="button" onClick={() => onAbrir(c)} className="w-full flex items-center gap-2.5 rounded-xl p-2.5 text-left card-hover" style={{ backgroundColor: COLORS.base, boxShadow: NEU_SMALL }}>
                                    <Avatar c={c} />
                                    <span className="min-w-0">
                                      <span className="block text-sm font-semibold truncate">{nombreBonito(c.name)}</span>
                                      <span className="block text-xs truncate" style={{ color: COLORS.subtext }}>{puestoBonito(c.puesto)}</span>
                                    </span>
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

const COLUMNAS = [
  { id: 'name', titulo: 'Nombre' },
  { id: 'puesto', titulo: 'Puesto' },
  { id: 'area', titulo: 'Área' },
  { id: 'departamento', titulo: 'Departamento' },
  { id: 'empresa', titulo: 'Empresa' },
];

export default function DirectorioColaboradores({ colaboradores, empresas, cargando }) {
  const [busqueda, setBusqueda] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [area, setArea] = useState('');
  const [departamento, setDepartamento] = useState('');
  const [vista, setVista] = useState('lista');
  const [orden, setOrden] = useState({ col: 'name', asc: true });
  const [seleccionado, setSeleccionado] = useState(null);
  const cerrarFicha = useCallback(() => setSeleccionado(null), []);

  const nombreEmpresa = useMemo(() => Object.fromEntries(empresas.map((e) => [e.id, e.nombre])), [empresas]);
  const activos = useMemo(() => colaboradores.filter((c) => c.activo), [colaboradores]);

  // Cada filtro ofrece solo lo que existe dentro de los filtros anteriores (empresa → área → departamento).
  const deEmpresa = useMemo(() => activos.filter((c) => !empresa || c.empresaId === empresa), [activos, empresa]);
  const deArea = useMemo(() => deEmpresa.filter((c) => !area || c.area === area), [deEmpresa, area]);

  const opcionesEmpresa = useMemo(() => Object.entries(contar(activos, (c) => c.empresaId))
    .map(([id, n]) => [id, n, nombreEmpresa[id] || '—']).sort((a, b) => porNombre(a[2], b[2])), [activos, nombreEmpresa]);
  const opcionesArea = useMemo(() => Object.entries(contar(deEmpresa, (c) => c.area)).sort((a, b) => sinDatoAlFinal(a[0], b[0])), [deEmpresa]);
  const opcionesDepto = useMemo(() => Object.entries(contar(deArea, (c) => c.departamento)).sort((a, b) => sinDatoAlFinal(a[0], b[0])), [deArea]);

  // Si una opción elegida deja de existir (por ejemplo al cambiar las empresas de la barra lateral), se limpia.
  useEffect(() => { if (empresa && !opcionesEmpresa.some(([v]) => v === empresa)) setEmpresa(''); }, [opcionesEmpresa, empresa]);
  useEffect(() => { if (area && !opcionesArea.some(([v]) => v === area)) setArea(''); }, [opcionesArea, area]);
  useEffect(() => { if (departamento && !opcionesDepto.some(([v]) => v === departamento)) setDepartamento(''); }, [opcionesDepto, departamento]);

  const filtrados = useMemo(() => {
    const q = quitarAcentos(busqueda.trim());
    const valor = (c, col) => (col === 'empresa' ? nombreEmpresa[c.empresaId] || '' : c[col] || '');
    return deArea
      .filter((c) => !departamento || c.departamento === departamento)
      .filter((c) => !q || [c.name, c.puesto, c.email, c.area, c.departamento].some((v) => quitarAcentos(v).includes(q)))
      .sort((a, b) => {
        const va = valor(a, orden.col); const vb = valor(b, orden.col);
        // Los vacíos y "Sin …" siempre al final, sin importar la dirección.
        const vacioA = !va || va.startsWith('Sin '); const vacioB = !vb || vb.startsWith('Sin ');
        if (vacioA !== vacioB) return vacioA - vacioB;
        return (orden.asc ? 1 : -1) * porNombre(va, vb) || porNombre(a.name, b.name);
      });
  }, [deArea, departamento, busqueda, orden, nombreEmpresa]);

  const hayFiltros = Boolean(busqueda || empresa || area || departamento);
  const limpiar = () => { setBusqueda(''); setEmpresa(''); setArea(''); setDepartamento(''); };
  const aplicarDesdeFicha = ({ empresa: e = '', area: a = '', departamento: d = '' }) => {
    setBusqueda(''); setEmpresa(e); setArea(a); setDepartamento(d); setSeleccionado(null);
  };
  const ordenarPor = (col) => setOrden((o) => ({ col, asc: o.col === col ? !o.asc : true }));

  const empresasConGente = opcionesEmpresa.length;
  const totalAreas = new Set(activos.filter((c) => c.area !== 'Sin área').map((c) => c.area)).size;
  const descripcion = [
    empresa && nombreEmpresa[empresa], area, departamento, busqueda && `"${busqueda}"`,
  ].filter(Boolean).join(' · ');

  return (
    <div className="q-anim">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <Dato etiqueta="Colaboradores activos" valor={activos.length} Icon={Users} />
        <Dato etiqueta="Empresas" valor={empresasConGente} Icon={Building2} />
        <Dato etiqueta="Áreas" valor={totalAreas} Icon={Layers} />
      </div>

      <div className="rounded-2xl p-4 mb-5 flex flex-col gap-4" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: COLORS.subtext }} />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, puesto, área o correo"
            aria-label="Buscar colaborador"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm focus:outline-none"
            style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Selector id="filtro-empresa" etiqueta="Empresa" valor={empresa} onChange={(v) => { setEmpresa(v); setArea(''); setDepartamento(''); }} opciones={opcionesEmpresa} todas="Todas las empresas" />
          <Selector id="filtro-area" etiqueta="Área" valor={area} onChange={(v) => { setArea(v); setDepartamento(''); }} opciones={opcionesArea} todas="Todas las áreas" />
          <Selector id="filtro-depto" etiqueta="Departamento" valor={departamento} onChange={setDepartamento} opciones={opcionesDepto} todas="Todos los departamentos" />
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div className="flex items-center gap-3 flex-wrap">
          <p className="text-sm font-bold">
            {filtrados.length} {filtrados.length === 1 ? 'colaborador' : 'colaboradores'}
            {descripcion && <span className="font-semibold" style={{ color: COLORS.subtext }}> · {descripcion}</span>}
          </p>
          {hayFiltros && (
            <button type="button" onClick={limpiar} className="flex items-center gap-1 text-xs font-bold" style={{ color: COLORS.primary }}>
              <X size={12} /> Quitar filtros
            </button>
          )}
        </div>
        <div className="flex gap-1 p-1 rounded-xl" role="group" aria-label="Vista" style={{ boxShadow: NEU_INSET }}>
          {[['lista', 'Lista', List], ['estructura', 'Estructura', Network]].map(([id, texto, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setVista(id)}
              aria-pressed={vista === id}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold"
              style={{ background: vista === id ? GRADIENT : 'transparent', color: vista === id ? '#fff' : COLORS.subtext, boxShadow: vista === id ? GRADIENT_SHADOW : 'none' }}
            >
              <Icon size={13} /> {texto}
            </button>
          ))}
        </div>
      </div>

      {cargando ? (
        <p className="text-sm p-5 rounded-2xl" style={{ color: COLORS.subtext, boxShadow: NEU_RAISED }}>Cargando colaboradores...</p>
      ) : filtrados.length === 0 ? (
        <p className="text-sm p-5 rounded-2xl" style={{ color: COLORS.subtext, boxShadow: NEU_RAISED }}>
          {activos.length === 0 ? 'No hay colaboradores en las empresas seleccionadas.' : 'Ningún colaborador coincide con los filtros.'}
        </p>
      ) : vista === 'estructura' ? (
        <VistaEstructura lista={filtrados} nombreEmpresa={nombreEmpresa} onAbrir={setSeleccionado} abiertoTodo={hayFiltros} />
      ) : (
        <div className="rounded-2xl overflow-hidden" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em', background: 'rgba(32,54,71,0.04)' }}>
                  {COLUMNAS.map((col, i) => {
                    const activa = orden.col === col.id;
                    const Flecha = activa && !orden.asc ? ChevronUp : ChevronDown;
                    return (
                      <th key={col.id} className={`py-3 pr-3 ${i === 0 ? 'pl-5' : ''}`} aria-sort={activa ? (orden.asc ? 'ascending' : 'descending') : 'none'}>
                        <button type="button" onClick={() => ordenarPor(col.id)} className="inline-flex items-center gap-1 uppercase font-bold" style={{ color: activa ? COLORS.primary : COLORS.subtext, letterSpacing: '0.05em' }}>
                          {col.titulo}<Flecha size={12} style={{ opacity: activa ? 1 : 0.35 }} />
                        </button>
                      </th>
                    );
                  })}
                  <th className="py-3 pr-5">Correo</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id} onClick={() => setSeleccionado(c)} className="row-hover cursor-pointer" style={{ borderTop: `1px solid ${COLORS.border}` }}>
                    <td className="py-2.5 pl-5 pr-3">
                      <button type="button" onClick={(e) => { e.stopPropagation(); setSeleccionado(c); }} className="flex items-center gap-2.5 text-left">
                        <Avatar c={c} />
                        <span className="font-semibold hover:underline">{nombreBonito(c.name)}</span>
                      </button>
                    </td>
                    <td className="py-2.5 pr-3" style={{ color: COLORS.subtext }}>{puestoBonito(c.puesto)}</td>
                    <td className="py-2.5 pr-3" style={{ color: c.area === 'Sin área' ? COLORS.warning : COLORS.text }}>{c.area}</td>
                    <td className="py-2.5 pr-3" style={{ color: c.departamento === 'Sin departamento' ? COLORS.warning : COLORS.subtext }}>{c.departamento}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{nombreEmpresa[c.empresaId] || '—'}</td>
                    <td className="py-2.5 pr-5">
                      {c.email ? (
                        <a href={`mailto:${c.email}`} onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 hover:underline" style={{ color: COLORS.primary }}><Mail size={12} />{c.email}</a>
                      ) : <span style={{ color: COLORS.subtext }}>—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {seleccionado && (
        <FichaColaborador
          c={seleccionado}
          empresa={nombreEmpresa[seleccionado.empresaId] || '—'}
          onCerrar={cerrarFicha}
          onFiltrar={aplicarDesdeFicha}
        />
      )}
    </div>
  );
}

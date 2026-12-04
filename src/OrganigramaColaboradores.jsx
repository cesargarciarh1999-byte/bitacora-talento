import { useState, useMemo, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { Search, X, Building2, Layers, Users, ChevronRight, CornerLeftUp } from 'lucide-react';
import { COLORS, GRADIENT_DARK, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';
import { FichaColaborador, Avatar, nombreBonito, puestoBonito, quitarAcentos } from './DirectorioColaboradores';

// Organigrama interactivo de colaboradores: organización → empresas → áreas → personas.
// Cada nivel se despliega al tocar el nodo de arriba, unido con una línea y con animación.

// Color institucional de cada empresa. Las que no estén aquí toman uno de reserva.
const COLOR_EMPRESA = {
  SHIP: '#b30b00',
  SEZA: '#243A85',
  GSG: '#00365F',
  AC: '#9651ca',
  CONSTRUCIVIL: '#2c2c2c',
  MAQUILA: '#FCBF00',
};
const ACENTOS = ['#007cc7', '#2F9E6E', '#D1495B', '#2BA7B8', '#E07B39', '#5C7A8A'];
const claveEmpresa = (nombre) => (nombre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();

// Para texto sobre fondo claro: los colores muy claros (como el amarillo de Maquila) se oscurecen para que se lean.
function textoLegible(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const luz = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (luz < 0.6) return hex;
  const mezcla = (c) => Math.round(c * 0.55).toString(16).padStart(2, '0');
  return `#${mezcla(r)}${mezcla(g)}${mezcla(b)}`;
}
const porNombre = (a, b) => a.localeCompare(b, 'es');
const sinAreaAlFinal = (a, b) => (a.startsWith('Sin ') - b.startsWith('Sin ')) || porNombre(a, b);

function agrupar(lista, clave) {
  const grupos = new Map();
  lista.forEach((c) => {
    const k = clave(c);
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(c);
  });
  return grupos;
}

// Pila de iniciales para dar idea de quién hay dentro de un nodo.
function Pila({ personas, color, max = 4 }) {
  const visibles = personas.slice(0, max);
  const resto = personas.length - visibles.length;
  return (
    <span className="flex items-center" aria-hidden="true">
      {visibles.map((p, i) => (
        <span
          key={p.id}
          className="flex items-center justify-center rounded-full font-bold"
          style={{ width: 27, height: 27, fontSize: 9.5, letterSpacing: '-0.02em', marginLeft: i ? -8 : 0, background: '#fff', color: textoLegible(color), border: `1.5px solid ${color}55`, boxShadow: '0 1px 3px rgba(18,35,46,0.12)' }}
        >
          {p.initials}
        </span>
      ))}
      {resto > 0 && (
        <span className="text-[10px] font-bold ml-1.5" style={{ color: COLORS.subtext }}>+{resto}</span>
      )}
    </span>
  );
}

// Línea vertical que baja del nodo elegido hasta el siguiente nivel.
function Conector({ x, color }) {
  if (x == null) return null;
  return (
    <div className="relative h-7" aria-hidden="true">
      <span className="org-linea absolute top-0 w-0.5 h-full rounded-full" style={{ left: x - 1, background: color }} />
      <span className="org-punto absolute bottom-0 w-2 h-2 rounded-full" style={{ left: x - 4, background: color }} />
    </div>
  );
}

// Tarjeta de un nodo (empresa o área).
function Nodo({ id, titulo, subtitulo, personas, color, activo, atenuado, onClick, Icon, refNodo, indice }) {
  return (
    <button
      ref={refNodo}
      type="button"
      onClick={onClick}
      aria-expanded={activo}
      className="org-nodo group relative text-left rounded-2xl p-4 w-full"
      style={{
        backgroundColor: activo ? '#fff' : 'rgba(255,255,255,0.55)',
        boxShadow: activo ? `0 0 0 2px ${color}, 0 14px 28px ${color}33` : NEU_SMALL,
        opacity: atenuado ? 0.55 : 1,
        animationDelay: `${Math.min(indice, 14) * 35}ms`,
      }}
      data-id={id}
    >
      <span className="absolute left-0 top-4 bottom-4 w-1 rounded-r-full" style={{ background: color, opacity: activo ? 1 : 0.55 }} />
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: textoLegible(color) }}>
            <Icon size={12} /> {subtitulo}
          </span>
          <span className="block font-bold text-sm mt-1 leading-tight truncate" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }} title={titulo}>
            {titulo}
          </span>
        </span>
        <span className="text-xl font-extrabold leading-none shrink-0" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>
          {personas.length}
        </span>
      </span>
      <span className="flex items-center justify-between mt-3">
        <Pila personas={personas} color={color} />
        <ChevronRight size={16} className="transition-transform duration-300" style={{ color: textoLegible(color), transform: activo ? 'rotate(90deg)' : 'none' }} />
      </span>
    </button>
  );
}

// Tarjeta de persona.
function Persona({ c, color, onAbrir, indice, contexto }) {
  return (
    <button
      type="button"
      onClick={() => onAbrir(c)}
      className="org-nodo flex items-center gap-3 rounded-2xl p-3 text-left w-full transition-transform hover:-translate-y-0.5"
      style={{ backgroundColor: '#fff', boxShadow: NEU_SMALL, animationDelay: `${Math.min(indice, 24) * 22}ms` }}
    >
      <span className="flex items-center justify-center rounded-full font-bold shrink-0" style={{ width: 38, height: 38, fontSize: 13, background: `${color}22`, color: textoLegible(color) }}>
        {c.initials}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold truncate" style={{ color: COLORS.text }} title={nombreBonito(c.name)}>{nombreBonito(c.name)}</span>
        <span className="block text-xs truncate" style={{ color: COLORS.subtext }} title={puestoBonito(c.puesto)}>{puestoBonito(c.puesto)}</span>
        {contexto && <span className="block text-[11px] truncate mt-0.5 font-medium" style={{ color: textoLegible(color) }}>{contexto}</span>}
      </span>
    </button>
  );
}

// Panel de un nivel del organigrama, con su encabezado.
function Nivel({ titulo, color, children, accion }) {
  return (
    <div className="org-nivel rounded-3xl p-4 sm:p-5" style={{ backgroundColor: 'rgba(255,255,255,0.35)', boxShadow: NEU_INSET, borderTop: `3px solid ${color}` }}>
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.subtext }}>{titulo}</p>
        {accion}
      </div>
      {children}
    </div>
  );
}

export default function OrganigramaColaboradores({ colaboradores, empresas, cargando }) {
  const [busqueda, setBusqueda] = useState('');
  const [empresaSel, setEmpresaSel] = useState(null);
  const [areaSel, setAreaSel] = useState(null);
  const [seleccionado, setSeleccionado] = useState(null);
  const cerrarFicha = useCallback(() => setSeleccionado(null), []);

  const lienzoRef = useRef(null);
  const nodosEmpresa = useRef({});
  const nodosArea = useRef({});
  const [xEmpresa, setXEmpresa] = useState(null);
  const [xArea, setXArea] = useState(null);

  const nombreEmpresa = useMemo(() => Object.fromEntries(empresas.map((e) => [e.id, e.nombre])), [empresas]);
  const activos = useMemo(() => colaboradores.filter((c) => c.activo), [colaboradores]);

  const colorEmpresa = useMemo(() => {
    let reserva = 0;
    return Object.fromEntries([...empresas].sort((a, b) => porNombre(a.nombre, b.nombre))
      .map((e) => [e.id, COLOR_EMPRESA[claveEmpresa(e.nombre)] || ACENTOS[reserva++ % ACENTOS.length]]));
  }, [empresas]);

  // Nivel 1: empresas con gente activa.
  const listaEmpresas = useMemo(() => {
    const grupos = agrupar(activos, (c) => c.empresaId);
    return [...grupos.entries()]
      .map(([id, personas]) => ({ id, nombre: nombreEmpresa[id] || '—', personas, areas: new Set(personas.map((p) => p.area)).size }))
      .sort((a, b) => b.personas.length - a.personas.length || porNombre(a.nombre, b.nombre));
  }, [activos, nombreEmpresa]);

  // Si solo hay una empresa activa en el selector, se abre sola.
  useEffect(() => {
    if (listaEmpresas.length === 1) setEmpresaSel(listaEmpresas[0].id);
    else if (empresaSel && !listaEmpresas.some((e) => e.id === empresaSel)) { setEmpresaSel(null); setAreaSel(null); }
  }, [listaEmpresas, empresaSel]);

  // Nivel 2: áreas de la empresa elegida.
  const listaAreas = useMemo(() => {
    if (!empresaSel) return [];
    const gente = activos.filter((c) => c.empresaId === empresaSel);
    return [...agrupar(gente, (c) => c.area).entries()]
      .map(([nombre, personas]) => ({ nombre, personas }))
      .sort((a, b) => sinAreaAlFinal(a.nombre, b.nombre));
  }, [activos, empresaSel]);

  // Nivel 3: personas del área elegida.
  const listaPersonas = useMemo(() => {
    if (!empresaSel || !areaSel) return [];
    return activos
      .filter((c) => c.empresaId === empresaSel && c.area === areaSel)
      .sort((a, b) => porNombre(a.name, b.name));
  }, [activos, empresaSel, areaSel]);

  // Búsqueda en todo el organigrama.
  const resultados = useMemo(() => {
    const q = quitarAcentos(busqueda.trim());
    if (!q) return null;
    return activos
      .filter((c) => [c.name, c.puesto, c.email, c.area].some((v) => quitarAcentos(v).includes(q)))
      .sort((a, b) => porNombre(a.name, b.name));
  }, [activos, busqueda]);

  // Posición horizontal de los conectores: centro del nodo elegido dentro del lienzo.
  const medir = useCallback(() => {
    const lienzo = lienzoRef.current?.getBoundingClientRect();
    if (!lienzo) return;
    const centro = (el) => (el ? el.getBoundingClientRect().left + el.offsetWidth / 2 - lienzo.left : null);
    setXEmpresa(empresaSel ? centro(nodosEmpresa.current[empresaSel]) : null);
    setXArea(areaSel ? centro(nodosArea.current[areaSel]) : null);
  }, [empresaSel, areaSel]);
  useLayoutEffect(() => { medir(); }, [medir, listaEmpresas, listaAreas]);
  useEffect(() => {
    window.addEventListener('resize', medir);
    return () => window.removeEventListener('resize', medir);
  }, [medir]);

  // Al abrir un nivel, se desliza la vista hasta él.
  const nivelAreasRef = useRef(null);
  const nivelPersonasRef = useRef(null);
  const llevarA = (ref) => setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60);

  const elegirEmpresa = (id) => {
    setAreaSel(null);
    setEmpresaSel((actual) => (actual === id ? null : id));
    if (empresaSel !== id) llevarA(nivelAreasRef);
  };
  const elegirArea = (nombre) => {
    setAreaSel((actual) => (actual === nombre ? null : nombre));
    if (areaSel !== nombre) llevarA(nivelPersonasRef);
  };
  // Desde la ficha o desde un resultado: ir al lugar de la persona en el organigrama.
  const irA = useCallback(({ empresa, area }) => {
    setBusqueda('');
    setSeleccionado(null);
    if (empresa) setEmpresaSel(empresa);
    setAreaSel(area || null);
    llevarA(area ? nivelPersonasRef : nivelAreasRef);
  }, []);

  const color = empresaSel ? colorEmpresa[empresaSel] : COLORS.primary;
  const totalAreas = useMemo(() => new Set(activos.map((c) => `${c.empresaId}::${c.area}`)).size, [activos]);
  const empresaActual = listaEmpresas.find((e) => e.id === empresaSel);

  if (cargando) {
    return <p className="text-sm py-16 text-center" style={{ color: COLORS.subtext }}>Cargando colaboradores…</p>;
  }

  return (
    <div className="flex flex-col gap-5">
      <style>{`
        @keyframes org-aparece { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: none; } }
        @keyframes org-baja { from { transform: scaleY(0); } to { transform: scaleY(1); } }
        @keyframes org-pulso { 0% { transform: scale(0); } 70% { transform: scale(1.4); } 100% { transform: scale(1); } }
        .org-nodo { animation: org-aparece 0.38s cubic-bezier(.2,.8,.2,1) both; transition: box-shadow .25s, background-color .25s, opacity .25s, transform .2s; }
        .org-nodo:hover { transform: translateY(-2px); }
        .org-nivel { animation: org-aparece 0.42s cubic-bezier(.2,.8,.2,1) both; }
        .org-linea { transform-origin: top; animation: org-baja 0.28s ease-out both; }
        .org-punto { animation: org-pulso 0.35s 0.22s ease-out both; }
        @media (prefers-reduced-motion: reduce) { .org-nodo, .org-nivel, .org-linea, .org-punto { animation: none; } }
      `}</style>

      {/* Buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <label className="relative flex-1">
          <span className="sr-only">Buscar colaborador</span>
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: COLORS.subtext }} />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar a alguien en el organigrama: nombre, puesto, área o correo"
            className="w-full pl-11 pr-10 py-3 rounded-2xl text-sm focus:outline-none"
            style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET, color: COLORS.text }}
          />
          {busqueda && (
            <button type="button" onClick={() => setBusqueda('')} aria-label="Limpiar búsqueda" className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full" style={{ color: COLORS.subtext }}>
              <X size={15} />
            </button>
          )}
        </label>
      </div>

      {resultados ? (
        <Nivel
          titulo={`${resultados.length} ${resultados.length === 1 ? 'persona encontrada' : 'personas encontradas'}`}
          color={COLORS.primary}
        >
          {resultados.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: COLORS.subtext }}>Nadie coincide con “{busqueda}”.</p>
          ) : (
            <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
              {resultados.map((c, i) => (
                <Persona
                  key={c.id}
                  c={c}
                  indice={i}
                  color={colorEmpresa[c.empresaId]}
                  contexto={`${nombreEmpresa[c.empresaId] || ''} › ${c.area}`}
                  onAbrir={setSeleccionado}
                />
              ))}
            </div>
          )}
        </Nivel>
      ) : activos.length === 0 ? (
        <p className="text-sm py-16 text-center" style={{ color: COLORS.subtext }}>No hay colaboradores en las empresas seleccionadas.</p>
      ) : (
        <div ref={lienzoRef} className="relative flex flex-col">
          {/* Raíz */}
          <div className="flex justify-center">
            <div className="org-nodo rounded-3xl px-7 py-4 text-center" style={{ background: GRADIENT_DARK, boxShadow: NEU_RAISED, minWidth: 260 }}>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: COLORS.primaryLight }}>Organización</p>
              <p className="text-white font-extrabold text-2xl mt-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{activos.length} personas</p>
              <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.6)' }}>
                {listaEmpresas.length} {listaEmpresas.length === 1 ? 'empresa' : 'empresas'} · {totalAreas} áreas
              </p>
            </div>
          </div>
          <div className="flex justify-center" aria-hidden="true"><span className="org-linea w-0.5 h-7 rounded-full" style={{ background: 'rgba(32,54,71,0.25)' }} /></div>

          {/* Nivel 1: empresas */}
          <Nivel
            titulo="Empresas · toca una para ver sus áreas"
            color={COLORS.dark}
          >
            <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>
              {listaEmpresas.map((e, i) => (
                <Nodo
                  key={e.id}
                  id={e.id}
                  indice={i}
                  refNodo={(el) => { nodosEmpresa.current[e.id] = el; }}
                  titulo={e.nombre}
                  subtitulo={`${e.areas} ${e.areas === 1 ? 'área' : 'áreas'}`}
                  personas={e.personas}
                  color={colorEmpresa[e.id]}
                  Icon={Building2}
                  activo={empresaSel === e.id}
                  atenuado={empresaSel && empresaSel !== e.id}
                  onClick={() => elegirEmpresa(e.id)}
                />
              ))}
            </div>
          </Nivel>

          {/* Nivel 2: áreas */}
          {empresaActual && (
            <div key={`areas-${empresaSel}`} ref={nivelAreasRef}>
              <Conector x={xEmpresa} color={color} />
              <Nivel
                titulo={`${empresaActual.nombre} · ${listaAreas.length} ${listaAreas.length === 1 ? 'área' : 'áreas'}`}
                color={color}
                accion={(
                  <button type="button" onClick={() => { setEmpresaSel(null); setAreaSel(null); }} className="flex items-center gap-1 text-xs font-semibold" style={{ color: COLORS.subtext }}>
                    <CornerLeftUp size={13} /> Cerrar
                  </button>
                )}
              >
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))' }}>
                  {listaAreas.map((a, i) => (
                    <Nodo
                      key={a.nombre}
                      id={a.nombre}
                      indice={i}
                      refNodo={(el) => { nodosArea.current[a.nombre] = el; }}
                      titulo={a.nombre}
                      subtitulo={`${Math.round((a.personas.length / empresaActual.personas.length) * 100)}% de ${empresaActual.nombre}`}
                      personas={a.personas}
                      color={a.nombre.startsWith('Sin ') ? COLORS.warning : color}
                      Icon={Layers}
                      activo={areaSel === a.nombre}
                      atenuado={areaSel && areaSel !== a.nombre}
                      onClick={() => elegirArea(a.nombre)}
                    />
                  ))}
                </div>
              </Nivel>
            </div>
          )}

          {/* Nivel 3: personas */}
          {empresaActual && areaSel && listaPersonas.length > 0 && (
            <div key={`personas-${empresaSel}-${areaSel}`} ref={nivelPersonasRef}>
              <Conector x={xArea} color={color} />
              <Nivel
                titulo={`${areaSel} · ${listaPersonas.length} ${listaPersonas.length === 1 ? 'persona' : 'personas'}`}
                color={color}
                accion={(
                  <button type="button" onClick={() => setAreaSel(null)} className="flex items-center gap-1 text-xs font-semibold" style={{ color: COLORS.subtext }}>
                    <CornerLeftUp size={13} /> Cerrar
                  </button>
                )}
              >
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))' }}>
                  {listaPersonas.map((c, i) => (
                    <Persona key={c.id} c={c} indice={i} color={color} onAbrir={setSeleccionado} />
                  ))}
                </div>
              </Nivel>
            </div>
          )}

          {!empresaSel && (
            <p className="flex items-center justify-center gap-2 text-xs mt-4" style={{ color: COLORS.subtext }}>
              <Users size={13} /> Toca una empresa para desplegar sus áreas y después un área para ver a su gente.
            </p>
          )}
        </div>
      )}

      {seleccionado && (
        <FichaColaborador
          c={seleccionado}
          empresa={nombreEmpresa[seleccionado.empresaId] || '—'}
          onCerrar={cerrarFicha}
          onFiltrar={irA}
        />
      )}
    </div>
  );
}

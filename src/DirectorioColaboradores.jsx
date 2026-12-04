import { useState, useMemo, useEffect } from 'react';
import { Search, Users, Building2, Layers, Mail, X } from 'lucide-react';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_RAISED, NEU_SMALL, NEU_INSET } from './tema';

// Directorio de colaboradores: muestra a las personas de las empresas activas en el selector
// de la barra lateral, con filtro por área y búsqueda por nombre, puesto o correo.

function quitarAcentos(t) { return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function nombreBonito(t) {
  // Los nombres vienen en mayúsculas desde el Sheets; se muestran con mayúscula inicial.
  return (t || '').toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, esp, letra) => esp + letra.toUpperCase());
}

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

export default function DirectorioColaboradores({ colaboradores, empresas, cargando }) {
  const [busqueda, setBusqueda] = useState('');
  const [area, setArea] = useState('');

  const nombreEmpresa = useMemo(() => Object.fromEntries(empresas.map((e) => [e.id, e.nombre])), [empresas]);
  const activos = useMemo(() => colaboradores.filter((c) => c.activo), [colaboradores]);

  // Áreas de las empresas activas, con cuántas personas tiene cada una (mismo nombre en varias empresas se junta).
  const areas = useMemo(() => {
    const conteo = {};
    activos.forEach((c) => { conteo[c.area] = (conteo[c.area] || 0) + 1; });
    return Object.entries(conteo).sort((a, b) => (a[0] === 'Sin área') - (b[0] === 'Sin área') || b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
  }, [activos]);

  // Si el área elegida ya no existe al cambiar de empresas, se regresa a "Todas".
  useEffect(() => { if (area && !areas.some(([a]) => a === area)) setArea(''); }, [areas, area]);

  const filtrados = useMemo(() => {
    const q = quitarAcentos(busqueda.trim());
    return activos
      .filter((c) => !area || c.area === area)
      .filter((c) => !q || [c.name, c.puesto, c.email, c.area].some((v) => quitarAcentos(v).includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [activos, area, busqueda]);

  const empresasConGente = new Set(activos.map((c) => c.empresaId)).size;
  const porEmpresa = useMemo(() => {
    const conteo = {};
    filtrados.forEach((c) => { conteo[c.empresaId] = (conteo[c.empresaId] || 0) + 1; });
    return Object.entries(conteo).map(([id, n]) => ({ nombre: nombreEmpresa[id] || '—', n })).sort((a, b) => b.n - a.n);
  }, [filtrados, nombreEmpresa]);

  return (
    <div className="q-anim">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <Dato etiqueta="Colaboradores activos" valor={activos.length} Icon={Users} />
        <Dato etiqueta="Empresas" valor={empresasConGente} Icon={Building2} />
        <Dato etiqueta="Áreas" valor={areas.filter(([a]) => a !== 'Sin área').length} Icon={Layers} />
      </div>

      <div className="rounded-2xl p-4 mb-5" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
        <div className="relative mb-4">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: COLORS.subtext }} />
          <input
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, puesto o correo"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl text-sm focus:outline-none"
            style={{ backgroundColor: COLORS.base, boxShadow: NEU_INSET }}
          />
        </div>
        <p className="text-xs font-bold uppercase mb-2" style={{ color: COLORS.subtext, letterSpacing: '0.05em' }}>Área</p>
        <div className="flex flex-wrap gap-2">
          {[['', activos.length], ...areas].map(([a, n]) => {
            const activa = area === a;
            return (
              <button
                key={a || 'todas'}
                type="button"
                onClick={() => setArea(a)}
                aria-pressed={activa}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${activa ? 'nav-hover' : 'chip-hover'}`}
                style={{
                  background: activa ? GRADIENT : COLORS.base,
                  color: activa ? '#fff' : a === 'Sin área' ? COLORS.warning : COLORS.text,
                  boxShadow: activa ? GRADIENT_SHADOW : NEU_SMALL,
                  transition: 'background 200ms ease, color 200ms ease, box-shadow 200ms ease',
                }}
              >
                {a || 'Todas'} <span style={{ opacity: 0.7 }}>· {n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <p className="text-sm font-bold">
          {filtrados.length} {filtrados.length === 1 ? 'colaborador' : 'colaboradores'}
          {area ? ` en ${area}` : ''}{busqueda ? ` que coinciden con "${busqueda}"` : ''}
        </p>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs" style={{ color: COLORS.subtext }}>
          {porEmpresa.map((e) => <span key={e.nombre}><b style={{ color: COLORS.text }}>{e.nombre}</b> {e.n}</span>)}
        </div>
        {(area || busqueda) && (
          <button type="button" onClick={() => { setArea(''); setBusqueda(''); }} className="flex items-center gap-1 text-xs font-bold" style={{ color: COLORS.primary }}>
            <X size={12} /> Quitar filtros
          </button>
        )}
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ backgroundColor: COLORS.base, boxShadow: NEU_RAISED }}>
        {cargando ? (
          <p className="text-sm p-5" style={{ color: COLORS.subtext }}>Cargando colaboradores...</p>
        ) : filtrados.length === 0 ? (
          <p className="text-sm p-5" style={{ color: COLORS.subtext }}>
            {activos.length === 0 ? 'No hay colaboradores en las empresas seleccionadas.' : 'Ningún colaborador coincide con los filtros.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase" style={{ color: COLORS.subtext, letterSpacing: '0.05em', background: 'rgba(32,54,71,0.04)' }}>
                  <th className="py-3 pl-5 pr-3">Nombre</th>
                  <th className="py-3 pr-3">Puesto</th>
                  <th className="py-3 pr-3">Área</th>
                  <th className="py-3 pr-3">Empresa</th>
                  <th className="py-3 pr-5">Correo</th>
                </tr>
              </thead>
              <tbody>
                {filtrados.map((c) => (
                  <tr key={c.id} style={{ borderTop: `1px solid ${COLORS.border}` }}>
                    <td className="py-2.5 pl-5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex items-center justify-center rounded-full text-[11px] font-bold shrink-0" style={{ width: 30, height: 30, background: 'rgba(0,124,199,0.12)', color: COLORS.primary }}>{c.initials}</span>
                        <span className="font-semibold">{nombreBonito(c.name)}</span>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3" style={{ color: COLORS.subtext }}>{c.puesto ? nombreBonito(c.puesto).replace(/\.$/, '') : '—'}</td>
                    <td className="py-2.5 pr-3">
                      <button type="button" onClick={() => setArea(c.area)} className="text-left hover:underline" style={{ color: c.area === 'Sin área' ? COLORS.warning : COLORS.text }}>{c.area}</button>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{nombreEmpresa[c.empresaId] || '—'}</td>
                    <td className="py-2.5 pr-5">
                      {c.email ? (
                        <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:underline" style={{ color: COLORS.primary }}><Mail size={12} />{c.email}</a>
                      ) : <span style={{ color: COLORS.subtext }}>—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

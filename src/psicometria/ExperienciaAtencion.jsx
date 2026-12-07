import { useState, useEffect, useRef, useCallback } from 'react';
import { AlertTriangle, Truck, Package, MapPin, Radio, Timer, Target, Zap } from 'lucide-react';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_SMALL, NEU_INSET } from '../tema';

// Minijuego "Torre de control": detectar alertas rojas entre distractores, en 3 rondas con tiempo.
// Mide precisión (aciertos sin errores) y rapidez. Es una demo: no se guarda nada.

const RONDAS = [
  { segundos: 20, celdas: 30, objetivos: 6 },
  { segundos: 18, celdas: 36, objetivos: 7 },
  { segundos: 16, celdas: 42, objetivos: 8 },
];
const DISTRACTORES = [
  { Icon: AlertTriangle, color: '#D9A441' }, // alerta amarilla: parecida, pero no es
  { Icon: Truck, color: '#D1495B' },          // rojo, pero no es alerta
  { Icon: Package, color: '#5C7A8A' },
  { Icon: MapPin, color: '#007cc7' },
  { Icon: Radio, color: '#5C7A8A' },
];

function crearTablero({ celdas, objetivos }) {
  const tablero = Array.from({ length: celdas }, (_, i) => {
    const d = DISTRACTORES[Math.floor(Math.random() * DISTRACTORES.length)];
    return { id: i, objetivo: false, ...d, tocada: false };
  });
  const posiciones = new Set();
  while (posiciones.size < objetivos) posiciones.add(Math.floor(Math.random() * celdas));
  posiciones.forEach((p) => { tablero[p] = { id: p, objetivo: true, Icon: AlertTriangle, color: '#D1495B', tocada: false }; });
  return tablero;
}

export function calcularPuntaje({ aciertos, errores, total, msPromedio }) {
  const precision = total ? Math.max(0, (aciertos - errores * 0.5) / total) : 0;
  const rapidez = msPromedio ? Math.max(0, Math.min(1, (2600 - msPromedio) / 2000)) : 0;
  return { precision: Math.round(precision * 100), rapidez: Math.round(rapidez * 100), total: Math.round((precision * 0.65 + rapidez * 0.35) * 100) };
}

export default function ExperienciaAtencion({ onTerminar }) {
  const [fase, setFase] = useState('instrucciones'); // instrucciones | jugando | pausa
  const [ronda, setRonda] = useState(0);
  const [tablero, setTablero] = useState([]);
  const [restante, setRestante] = useState(0);
  const [marcador, setMarcador] = useState({ aciertos: 0, errores: 0, total: 0, tiempos: [] });
  const [destello, setDestello] = useState(null);
  const ultimoToque = useRef(0);

  const iniciarRonda = useCallback((n) => {
    setRonda(n);
    setTablero(crearTablero(RONDAS[n]));
    setRestante(RONDAS[n].segundos);
    ultimoToque.current = performance.now();
    setFase('jugando');
  }, []);

  const terminarRonda = useCallback(() => {
    setMarcador((m) => ({ ...m, total: m.total + RONDAS[ronda].objetivos }));
    if (ronda + 1 < RONDAS.length) setFase('pausa');
    else setFase('fin');
  }, [ronda]);

  useEffect(() => {
    if (fase !== 'jugando') return undefined;
    if (restante <= 0) { terminarRonda(); return undefined; }
    const t = setTimeout(() => setRestante((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [fase, restante, terminarRonda]);

  // Si encontró todas las alertas antes de tiempo, la ronda termina sola.
  useEffect(() => {
    if (fase === 'jugando' && tablero.length && tablero.filter((c) => c.objetivo).every((c) => c.tocada)) {
      const t = setTimeout(terminarRonda, 350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [tablero, fase, terminarRonda]);

  useEffect(() => {
    if (fase !== 'fin') return;
    const msPromedio = marcador.tiempos.length ? marcador.tiempos.reduce((a, b) => a + b, 0) / marcador.tiempos.length : 0;
    onTerminar(calcularPuntaje({ ...marcador, msPromedio }));
  }, [fase]); // eslint-disable-line react-hooks/exhaustive-deps

  const tocar = (celda) => {
    if (fase !== 'jugando' || celda.tocada) return;
    const ahora = performance.now();
    const espera = ahora - ultimoToque.current; // se calcula antes de mover la referencia
    setTablero((t) => t.map((c) => (c.id === celda.id ? { ...c, tocada: true } : c)));
    if (celda.objetivo) {
      setMarcador((m) => ({ ...m, aciertos: m.aciertos + 1, tiempos: [...m.tiempos, espera] }));
      setDestello({ id: celda.id, ok: true });
    } else {
      setMarcador((m) => ({ ...m, errores: m.errores + 1 }));
      setDestello({ id: celda.id, ok: false });
    }
    ultimoToque.current = ahora;
    setTimeout(() => setDestello(null), 250);
  };

  if (fase === 'instrucciones' || fase === 'pausa') {
    const siguiente = fase === 'pausa' ? ronda + 1 : 0;
    return (
      <div className="flex flex-col items-center text-center gap-5 py-6 q-anim">
        <span className="flex items-center justify-center rounded-3xl w-16 h-16" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}><Target size={30} color="#fff" /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.primary }}>{fase === 'pausa' ? `Ronda ${ronda + 1} completada` : 'Torre de control'}</p>
          <h3 className="text-2xl font-bold mt-1" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>
            {fase === 'pausa' ? `Prepárate para la ronda ${siguiente + 1}` : 'Detecta las alertas críticas'}
          </h3>
        </div>
        <p className="text-sm max-w-md" style={{ color: COLORS.subtext }}>
          Eres monitorista en la torre de control. En el tablero aparecen unidades, paquetes y alertas.
          Toca <strong style={{ color: '#D1495B' }}>solo las alertas rojas</strong>, lo más rápido que puedas. Las alertas amarillas y las unidades rojas no cuentan.
        </p>
        <div className="flex items-center gap-6">
          <span className="flex flex-col items-center gap-1 text-xs font-semibold" style={{ color: COLORS.success }}><AlertTriangle size={30} color="#D1495B" /> Tócala</span>
          <span className="flex flex-col items-center gap-1 text-xs font-semibold" style={{ color: COLORS.subtext }}><AlertTriangle size={30} color="#D9A441" /> Ignórala</span>
          <span className="flex flex-col items-center gap-1 text-xs font-semibold" style={{ color: COLORS.subtext }}><Truck size={30} color="#D1495B" /> Ignórala</span>
        </div>
        <p className="text-xs" style={{ color: COLORS.subtext }}>{RONDAS.length} rondas · cada una con menos tiempo y más elementos</p>
        <button type="button" onClick={() => iniciarRonda(siguiente)} className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
          <Zap size={16} /> {fase === 'pausa' ? 'Siguiente ronda' : 'Empezar'}
        </button>
      </div>
    );
  }

  if (fase === 'fin') return <p className="text-sm py-10 text-center" style={{ color: COLORS.subtext }}>Calculando tu resultado…</p>;

  const cfg = RONDAS[ronda];
  const columnas = cfg.celdas <= 30 ? 6 : 7;
  const encontrados = tablero.filter((c) => c.objetivo && c.tocada).length;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="text-sm font-bold" style={{ color: COLORS.text }}>Ronda {ronda + 1} de {RONDAS.length}</span>
        <span className="text-sm font-semibold" style={{ color: COLORS.success }}>{encontrados} / {cfg.objetivos} alertas</span>
        <span className="flex items-center gap-1.5 text-sm font-bold tabular-nums" style={{ color: restante <= 5 ? COLORS.danger : COLORS.text }}><Timer size={15} /> {restante}s</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ boxShadow: NEU_INSET }}>
        <div className="h-full rounded-full" style={{ width: `${(restante / cfg.segundos) * 100}%`, background: restante <= 5 ? COLORS.danger : GRADIENT, transition: 'width 1s linear' }} />
      </div>
      <div className="grid gap-2 mx-auto w-full" style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))`, maxWidth: columnas * 64 }}>
        {tablero.map((c) => {
          const flash = destello?.id === c.id;
          return (
            <button
              key={`${ronda}-${c.id}`}
              type="button"
              onClick={() => tocar(c)}
              aria-label={c.objetivo ? 'Alerta roja' : 'Elemento'}
              className="aspect-square rounded-xl flex items-center justify-center transition-transform active:scale-90"
              style={{
                backgroundColor: flash ? (destello.ok ? 'rgba(47,158,110,0.18)' : 'rgba(209,73,91,0.18)') : COLORS.base,
                boxShadow: c.tocada ? NEU_INSET : NEU_SMALL,
                opacity: c.tocada && c.objetivo ? 0.35 : 1,
              }}
            >
              <c.Icon size={22} color={c.color} />
            </button>
          );
        })}
      </div>
    </div>
  );
}


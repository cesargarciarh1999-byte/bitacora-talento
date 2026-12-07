import { useState } from 'react';
import { Clock, Coffee, Truck, PhoneCall, AlertOctagon, Users, ChevronRight, Sun, Moon } from 'lucide-react';
import { COLORS, GRADIENT, GRADIENT_SHADOW, NEU_SMALL } from '../tema';

// "Un día como monitorista": prueba de juicio situacional en forma de turno.
// Cada decisión suma puntos a cuatro competencias. Es una demo: no se guarda nada.

export const COMPETENCIAS_TURNO = ['Juicio y prioridades', 'Seguridad', 'Comunicación', 'Trabajo en equipo'];

const ESCENAS = [
  {
    hora: '07:55', titulo: 'Inicio de turno', Icon: Sun,
    texto: 'Llegas a la torre de control. Tu compañero del turno de noche está por irse y tiene prisa.',
    opciones: [
      { texto: 'Le pido 5 minutos para que me entregue las unidades con incidencias pendientes.', puntos: [3, 2, 3, 2] },
      { texto: 'Lo dejo ir y reviso yo el registro de la noche en el sistema.', puntos: [2, 1, 1, 1] },
      { texto: 'Empiezo directo a monitorear; si algo pasó, ya me enteraré.', puntos: [0, 0, 0, 0] },
    ],
  },
  {
    hora: '09:20', titulo: 'Unidad detenida', Icon: Truck,
    texto: 'La unidad 214 lleva 25 minutos detenida en una zona sin entrega programada. El chofer no contesta la radio.',
    opciones: [
      { texto: 'Sigo el protocolo: segundo intento de contacto, aviso al supervisor y registro la incidencia.', puntos: [3, 3, 2, 2] },
      { texto: 'Espero 15 minutos más; seguro paró a comer.', puntos: [0, 0, 1, 0] },
      { texto: 'Llamo directo a la policía para que revise la unidad.', puntos: [1, 2, 0, 0] },
    ],
  },
  {
    hora: '11:40', titulo: 'Cliente molesto', Icon: PhoneCall,
    texto: 'Un cliente llama muy molesto: su entrega va retrasada dos horas y amenaza con cancelar el contrato.',
    opciones: [
      { texto: 'Escucho, reconozco el retraso, le doy la ubicación real y una hora estimada, y escalo a su ejecutivo.', puntos: [3, 1, 3, 2] },
      { texto: 'Le explico que el retraso no es culpa mía y le paso el número del área comercial.', puntos: [0, 0, 0, 0] },
      { texto: 'Le prometo que llega en 20 minutos para calmarlo.', puntos: [1, 0, 1, 0] },
    ],
  },
  {
    hora: '13:15', titulo: 'Dos alertas a la vez', Icon: AlertOctagon,
    texto: 'Al mismo tiempo suena una alerta de botón de pánico en la unidad 118 y otra de exceso de velocidad en la 301.',
    opciones: [
      { texto: 'Atiendo primero el botón de pánico y le pido a un compañero que dé seguimiento a la de velocidad.', puntos: [3, 3, 2, 3] },
      { texto: 'Atiendo la de velocidad porque es más rápida de resolver y luego la de pánico.', puntos: [0, 0, 1, 0] },
      { texto: 'Atiendo el botón de pánico y la de velocidad la dejo para después.', puntos: [2, 2, 1, 0] },
    ],
  },
  {
    hora: '15:30', titulo: 'Un compañero saturado', Icon: Users,
    texto: 'Tu compañera tiene tres incidencias abiertas y se nota estresada. Tú vas al corriente.',
    opciones: [
      { texto: 'Le ofrezco tomar una de sus incidencias y le aviso al supervisor para redistribuir carga.', puntos: [2, 1, 3, 3] },
      { texto: 'Me concentro en lo mío; cada quien su trabajo.', puntos: [1, 0, 0, 0] },
      { texto: 'Le digo que se calme y que pida ayuda si la necesita.', puntos: [1, 0, 1, 1] },
    ],
  },
  {
    hora: '17:00', titulo: 'Entrega de turno', Icon: Moon,
    texto: 'Termina tu turno. Quedan dos incidencias abiertas.',
    opciones: [
      { texto: 'Las documento con estatus y siguientes pasos, y se las explico en persona al siguiente turno.', puntos: [3, 2, 3, 3] },
      { texto: 'Las dejo anotadas en el sistema; ahí las verán.', puntos: [2, 1, 1, 1] },
      { texto: 'Me voy; mañana las retomo yo.', puntos: [0, 0, 0, 0] },
    ],
  },
];
const MAXIMO = ESCENAS.reduce((acc, e) => acc.map((v, i) => v + Math.max(...e.opciones.map((o) => o.puntos[i]))), [0, 0, 0, 0]);

// Las opciones se revuelven al empezar, para que el orden no delate la mejor respuesta.
const revolver = (lista) => lista.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

export default function ExperienciaDiaPuesto({ onTerminar }) {
  const [escenas] = useState(() => ESCENAS.map((e) => ({ ...e, opciones: revolver(e.opciones) })));
  const [paso, setPaso] = useState(-1);
  const [elegida, setElegida] = useState(null);
  const [suma, setSuma] = useState([0, 0, 0, 0]);

  const confirmar = () => {
    const op = escenas[paso].opciones[elegida];
    const nueva = suma.map((v, i) => v + op.puntos[i]);
    setSuma(nueva);
    setElegida(null);
    if (paso + 1 < ESCENAS.length) setPaso(paso + 1);
    else onTerminar(Object.fromEntries(COMPETENCIAS_TURNO.map((c, i) => [c, Math.round((nueva[i] / MAXIMO[i]) * 100)])));
  };

  if (paso === -1) {
    return (
      <div className="flex flex-col items-center text-center gap-5 py-6 q-anim">
        <span className="flex items-center justify-center rounded-3xl w-16 h-16" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}><Coffee size={30} color="#fff" /></span>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.primary }}>Un día en el puesto</p>
          <h3 className="text-2xl font-bold mt-1" style={{ color: COLORS.text, fontFamily: "'Space Grotesk', sans-serif" }}>Tu turno como monitorista</h3>
        </div>
        <p className="text-sm max-w-md" style={{ color: COLORS.subtext }}>
          Vivirás un turno completo en la torre de control, de 8:00 a 17:00. En cada momento elige lo que <strong>realmente harías</strong>. No hay respuestas perfectas: queremos conocer tu forma de trabajar.
        </p>
        <p className="text-xs" style={{ color: COLORS.subtext }}>{ESCENAS.length} situaciones · unos 5 minutos</p>
        <button type="button" onClick={() => setPaso(0)} className="flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold text-white" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}>
          Empezar mi turno <ChevronRight size={16} />
        </button>
      </div>
    );
  }

  const escena = escenas[paso];
  return (
    <div className="flex flex-col gap-5">
      {/* Línea del tiempo del turno */}
      <div className="flex items-center gap-1" aria-label={`Situación ${paso + 1} de ${ESCENAS.length}`}>
        {ESCENAS.map((e, i) => (
          <div key={e.hora} className="flex-1 flex flex-col items-center gap-1">
            <div className="h-1.5 w-full rounded-full transition-all duration-500" style={{ background: i <= paso ? GRADIENT : 'rgba(18,35,46,0.1)' }} />
            <span className="text-[10px] font-semibold tabular-nums" style={{ color: i === paso ? COLORS.primary : COLORS.subtext }}>{e.hora}</span>
          </div>
        ))}
      </div>

      <div key={paso} className="flex flex-col gap-4 q-anim">
        <div className="flex items-start gap-4">
          <span className="flex items-center justify-center rounded-2xl w-12 h-12 shrink-0" style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW }}><escena.Icon size={22} color="#fff" /></span>
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold" style={{ color: COLORS.primary }}><Clock size={12} /> {escena.hora} · {escena.titulo}</p>
            <p className="text-base mt-1 leading-relaxed" style={{ color: COLORS.text }}>{escena.texto}</p>
          </div>
        </div>
        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: COLORS.subtext }}>¿Qué haces?</p>
        <div className="flex flex-col gap-2.5" role="radiogroup">
          {escena.opciones.map((o, i) => (
            <button
              key={o.texto}
              type="button"
              role="radio"
              aria-checked={elegida === i}
              onClick={() => setElegida(i)}
              className="text-left text-sm rounded-2xl px-4 py-3.5 transition-all"
              style={elegida === i
                ? { backgroundColor: '#fff', color: COLORS.text, boxShadow: `0 0 0 2px ${COLORS.primary}, 0 10px 20px rgba(0,124,199,0.15)` }
                : { backgroundColor: COLORS.base, color: COLORS.text, boxShadow: NEU_SMALL }}
            >
              {o.texto}
            </button>
          ))}
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={confirmar}
            disabled={elegida === null}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold text-white transition-opacity"
            style={{ background: GRADIENT, boxShadow: GRADIENT_SHADOW, opacity: elegida === null ? 0.45 : 1 }}
          >
            {paso + 1 < ESCENAS.length ? 'Continuar' : 'Terminar turno'} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

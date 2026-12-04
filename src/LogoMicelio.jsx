// Logo de Micelio: seis nodos (las empresas) conectados a un centro común (la persona).
// tenue = solo líneas finas, para usarlo grande de fondo.
export default function LogoMicelio({ size = 40, color = '#fff', centro = '#4da8da', tenue = false, className = '', style }) {
  const grosor = tenue ? 1.2 : 6;
  const nodo = tenue ? 3 : 9;
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true" className={className} style={style}>
      <g stroke={color} strokeWidth={grosor} strokeLinecap="round">
        <path d="M60 60 Q52 40 60 20" />
        <path d="M60 60 Q80 42 95 40" />
        <path d="M60 60 Q82 70 95 80" />
        <path d="M60 60 Q68 82 60 100" />
        <path d="M60 60 Q40 78 25 80" />
        <path d="M60 60 Q38 50 25 40" />
        {tenue && (
          <>
            <path d="M60 20 Q82 22 95 40" />
            <path d="M95 80 Q82 100 60 100" />
            <path d="M25 80 Q22 58 25 40" />
          </>
        )}
      </g>
      <g fill={color}>
        <circle cx="60" cy="20" r={nodo} />
        <circle cx="95" cy="40" r={nodo} />
        <circle cx="95" cy="80" r={nodo} />
        <circle cx="60" cy="100" r={nodo} />
        <circle cx="25" cy="80" r={nodo} />
        <circle cx="25" cy="40" r={nodo} />
      </g>
      <circle cx="60" cy="60" r={tenue ? 4 : 13} fill={tenue ? color : centro} />
    </svg>
  );
}

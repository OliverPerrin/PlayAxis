import React from "react";

// Painted line markings, drawn as if photographed from above. Each kind is an
// original drawing of a playing surface; they share one stroke and one viewBox
// so they can sit on any court-coloured block.
const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 3,
  vectorEffect: "non-scaling-stroke",
};

function Numeral({ x, y, children, size = 26 }) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor="middle"
      dominantBaseline="central"
      fill="currentColor"
    >
      {children}
    </text>
  );
}

function Basketball() {
  return (
    <g transform="rotate(-9 300 120)">
      <path {...line} d="M372-120V360" />
      <rect {...line} x="232" y="72" width="140" height="96" />
      <circle {...line} cx="232" cy="120" r="48" />
      <path {...line} d="M372-38H330A160 160 0 0 0 330 278H372" />
      <path {...line} d="M350 92A28 28 0 0 0 350 148" />
      <path {...line} d="M361 98V142" />
      <circle {...line} cx="350" cy="120" r="8" />
    </g>
  );
}

function Tennis() {
  return (
    <g transform="rotate(-12 290 120)">
      <rect {...line} x="120" y="24" width="420" height="192" />
      <path {...line} d="M120 48H540M120 192H540" />
      <path {...line} d="M205 48V192M415 48V192M205 120H415" />
      <path {...line} d="M120 120H132" />
      <path {...line} strokeWidth="5" d="M310 8V232" />
    </g>
  );
}

function Track() {
  const radii = [110, 150, 190, 230, 270, 310, 350];
  return (
    <g>
      {radii.map((r) => (
        <circle {...line} key={r} cx="430" cy="290" r={r} />
      ))}
      {[130, 170, 210, 250, 290].map((r, i) => (
        <Numeral key={r} x={430 - Math.sqrt(r * r - 72 * 72)} y={218} size={24}>
          {i + 1}
        </Numeral>
      ))}
    </g>
  );
}

function FourSquare() {
  return (
    <g transform="rotate(9 290 120)">
      <rect {...line} x="206" y="36" width="168" height="168" />
      <path {...line} d="M290 36V204M206 120H374" />
      <Numeral x={248} y={80} size={40}>
        4
      </Numeral>
      <Numeral x={332} y={80} size={40}>
        1
      </Numeral>
      <Numeral x={332} y={164} size={40}>
        2
      </Numeral>
      <Numeral x={248} y={164} size={40}>
        3
      </Numeral>
      <circle {...line} cx="470" cy="20" r="66" />
    </g>
  );
}

function Board() {
  const size = 23;
  const squares = [];
  for (let row = 0; row < 8; row += 1)
    for (let col = 0; col < 8; col += 1)
      if ((row + col) % 2 === 1)
        squares.push(
          <rect
            key={`${row}:${col}`}
            x={204 + col * size}
            y={28 + row * size}
            width={size}
            height={size}
            fill="currentColor"
            fillOpacity=".2"
          />,
        );
  return (
    <g transform="rotate(-10 296 120)">
      {squares}
      <rect {...line} x="204" y="28" width={size * 8} height={size * 8} />
    </g>
  );
}

function CentreCircle() {
  return (
    <g>
      <path {...line} d="M300-200V440" />
      <circle {...line} cx="300" cy="120" r="74" />
      <circle cx="300" cy="120" r="5" fill="currentColor" />
    </g>
  );
}

const KINDS = {
  play: Basketball,
  follow: Tennis,
  train: Track,
  connect: FourSquare,
  gaming: Board,
  neutral: CentreCircle,
};

export default function CourtLines({ kind = "neutral", className = "" }) {
  const Lines = KINDS[kind] || CentreCircle;
  return (
    <svg
      className={`court-lines ${className}`}
      viewBox="0 0 400 240"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <Lines />
    </svg>
  );
}

const door = (x, y, w) => (
  <g transform={`translate(${x} ${y}) scale(${w / 400})`}>
    <rect width="400" height="400" fill="#232a31" />
    <rect y="320" width="400" height="80" fill="#151a1f" />
    <rect x="108" y="50" width="184" height="276" rx="14" fill={TEAL_DEEP} />
    <path
      d="M120 320V130a80 80 0 0 1 160 0v190z"
      fill={TEAL}
      stroke={TEAL_DEEP}
      strokeWidth="5"
    />
    <circle
      cx="200"
      cy="126"
      r="34"
      fill="#3e5c5c"
      stroke={TEAL_DEEP}
      strokeWidth="5"
    />
    <path d="M200 92v68M166 126h68" stroke={TEAL_DEEP} strokeWidth="4" />
    <circle
      cx="252"
      cy="226"
      r="10"
      fill="#f2cb44"
      stroke="#b79d3e"
      strokeWidth="3"
    />
    <path
      d="M332 88q0-22 18-22"
      fill="none"
      stroke="#b79d3e"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <path
      d="M326 134q0-44 24-44q24 0 24 44l8 14h-64z"
      fill="#f2cb44"
      stroke="#b79d3e"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    <circle cx="350" cy="154" r="7" fill="#b79d3e" />
    <rect x="104" y="330" width="192" height="44" rx="10" fill={CORAL} />
  </g>
);
const choice = (x, y, w, h) => (
  <g>
    <rect x={x} y={y + 3} width={w} height={h} rx="16" fill="#12171c" />
    <rect
      x={x + 0.5}
      y={y + 0.5}
      width={w - 1}
      height={h - 1}
      rx="16"
      fill={WELL}
      stroke={BTN_LINE}
    />
  </g>
);
const behind = (dim) => (
  <g>
    {patch(12, 12, 366, 124, "#4f75a7", "#669ce3", "#2b3a4b")}
    <rect x="28" y="31" width="84" height="10" rx="5" fill={DIM} />
    <rect x="28" y="54" width="120" height="16" rx="8" fill={INK} />
    {pill(152, 28, 100, BTN, EDGE, BTN_LINE)}
    {pill(260, 28, 102, GOLD, GOLD_EDGE, GOLD)}
    <rect x="57.500" y="144" width="275" height="275" rx="20" fill={WELL} />
    <path
      d="M57.500 362h275v37a20 20 0 0 1-20 20h-235a20 20 0 0 1-20-20z"
      fill="#262d33"
    />
    {fuzz(195, 300, 62, BLUE)}
    {round(67.5, 154, BTN, EDGE, BTN_LINE)}
    {round(278.5, 154, BTN, EDGE, BTN_LINE)}
    {round(67.5, 365, BTN, EDGE, BTN_LINE)}
    {Array.from({ length: 7 }, (_, i) => (
      <circle key={i} cx={38 + i * 52.3} cy="447" r="11" fill={BTN_LINE} />
    ))}
    {Array.from({ length: 4 }, (_, i) => (
      <rect
        key={i}
        x={12 + i * 93.5}
        y="638"
        width="85.500"
        height="85.500"
        rx="14"
        fill={WELL}
        stroke={BTN_LINE}
      />
    ))}
    <rect
      x="-2"
      y="-2"
      width="394"
      height="848"
      rx="26"
      fill="#0f172a"
      opacity={dim}
    />
  </g>
);

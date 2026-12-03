const PAGE = "#101418",
  PANEL = "#1f272e",
  WELL = "#1c2329",
  INK = "#eceff1",
  DIM = "#9aa5af",
  GOLD = "#e0b13a",
  GOLD_EDGE = "#9d7c29",
  BTN = "#31373d",
  BTN_LINE = "#3b4247",
  EDGE = "#232a31";
const BLUE = "#72aeff",
  BERRY = "#ea2066",
  BERRY_DEEP = "#b11e57",
  BERRY_EDGE = "#95234e",
  BERRY_TINT = "#3f2637",
  PINK = "#f37ea6",
  TEAL = "#45cfc0",
  TEAL_DEEP = "#37a099",
  EYE = "#0d1524",
  CORAL = "#ff7b70";
const UNDO = "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  DICE =
    "M6 3.5h12a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5zM8.4 8.4h.01M15.6 8.4h.01M12 12h.01M8.4 15.6h.01M15.6 15.6h.01",
  RESTART = "M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9M19.5 4.5V9H15";
const CAMERA =
    "M4.5 7.5H8l1.5-2.5h5L16 7.5h3.5a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2zM8.4 13a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0",
  ALBUM =
    "M7 7.5h12a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 19V9A1.5 1.5 0 0 1 7 7.5zM3.5 16V5.5A1.5 1.5 0 0 1 5 4h11M13 14h.01";
const HOME =
    "M4 11 12 4.5 20 11M6.5 9.5V19a1 1 0 0 0 1 1h3v-5h3v5h3a1 1 0 0 0 1-1V9.5",
  OLD_HOUSE =
    "M3.5 11.5 12 4l8.5 7.5M15.5 7.1V4.5h2.5v4.8M6 10v9.5h12V10M10.2 19.5v-5h3.6v5",
  SOUND =
    "M4.5 9.5h3l4.5-4v13l-4.5-4h-3zM15.5 9.25a4 4 0 0 1 0 5.5M18 6.5a7.75 7.75 0 0 1 0 11",
  HELP =
    "M3.5 12a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M9.6 9.6a2.5 2.5 0 0 1 4.85.85c0 1.65-2.45 2.2-2.45 3.55M12 16.75h.01",
  MORE = "M12 5.5h.01M12 12h.01M12 18.5h.01";
const DOLLHOUSE = "M2.5 11 12 3.5l9.5 7.5M5 9.5V20.5h14V9.5M5 15h14M12 15v5.5";
const ic = (d, x, y, s, c, w) => (
  <path
    d={d}
    transform={`translate(${x} ${y}) scale(${s / 24})`}
    fill="none"
    stroke={c}
    strokeWidth={w || 2}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
);
const round = (x, y, c, e, line) => (
  <g>
    <circle cx={x + 22} cy={y + 24.5} r="22" fill={e} />
    <circle
      cx={x + 22}
      cy={y + 22}
      r="21.5"
      fill={c}
      stroke={line}
      strokeWidth="1"
    />
  </g>
);
const pill = (x, y, w, c, e, line) => (
  <g>
    <rect x={x} y={y + 2.5} width={w} height="44" rx="22" fill={e} />
    <rect
      x={x + 0.5}
      y={y + 0.5}
      width={w - 1}
      height="43"
      rx="21.5"
      fill={c}
      stroke={line}
      strokeWidth="1"
    />
  </g>
);
const bumps = (cx, cy, r, b, c, from, n) =>
  Array.from({ length: n }, (_, i) => (
    <circle
      key={i}
      cx={cx + r * Math.cos(((from + i * 18) * Math.PI) / 180)}
      cy={cy + r * Math.sin(((from + i * 18) * Math.PI) / 180)}
      r={b}
      fill={c}
    />
  ));
const fuzz = (cx, cy, r, c) => (
  <g>
    {bumps(cx, cy, r * 0.985, r * 0.17, c, 0, 20)}
    <circle cx={cx} cy={cy} r={r} fill={c} />
    <ellipse
      cx={cx - r * 0.22}
      cy={cy - r * 0.06}
      rx={r * 0.13}
      ry={r * 0.17}
      fill={EYE}
    />
    <ellipse
      cx={cx + r * 0.22}
      cy={cy - r * 0.06}
      rx={r * 0.13}
      ry={r * 0.17}
      fill={EYE}
    />
    <circle cx={cx - r * 0.18} cy={cy - r * 0.13} r={r * 0.044} fill="#fff" />
    <circle cx={cx + r * 0.26} cy={cy - r * 0.13} r={r * 0.044} fill="#fff" />
  </g>
);
const patch = (x, y, w, h, thread, felt, tint) => (
  <g>
    {Array.from({ length: Math.round((w - 30) / 15.4) }, (_, i) => (
      <circle
        key={i}
        cx={x + 22 + i * 15.4}
        cy={y + h - 1}
        r="7.5"
        fill={felt}
      />
    ))}
    <rect x={x} y={y} width={w} height={h} rx="16" fill={PANEL} />
    {Array.from({ length: 4 }, (_, i) => (
      <path
        key={i}
        d={`M${x + 6 + (i * (w - 12)) / 4} ${y + h}a${(w - 12) / 8} 24 0 0 1 ${(w - 12) / 4} 0z`}
        fill={tint}
        opacity=".55"
      />
    ))}
    <rect
      x={x + 4.5}
      y={y + 4.5}
      width={w - 9}
      height={h - 9}
      rx="12"
      fill="none"
      stroke={thread}
      strokeWidth="1.2"
      strokeDasharray="4 3"
    />
  </g>
);
const fillets = (x, y, w, r, c) => (
  <path
    d={`M${x} ${y}h${r}a${r} ${r} 0 0 0-${r} ${r}zM${x + w} ${y}v${r}a${r} ${r} 0 0 0-${r}-${r}zM${x + w} ${y + w}h-${r}a${r} ${r} 0 0 0 ${r}-${r}zM${x} ${y + w}v-${r}a${r} ${r} 0 0 0 ${r} ${r}z`}
    fill={c}
  />
);
const bar = (house, mark) => (
  <g>
    <path d="M0 784.5h390" stroke="#262b30" />
    {round(8, 792.5, BTN, EDGE, BTN_LINE)}
    {ic(HOME, 20, 804.5, 20, INK)}
    {mark}
    {round(house ? 194 : 242, 792.5, BTN, EDGE, BTN_LINE)}
    {ic(SOUND, house ? 206 : 254, 804.5, 20, INK)}
    {house ? round(242, 792.5, BTN, EDGE, BTN_LINE) : null}
    {house ? ic(OLD_HOUSE, 254, 804.5, 20, INK) : null}
    {round(290, 792.5, BTN, EDGE, BTN_LINE)}
    {ic(HELP, 302, 804.5, 20, INK)}
    {round(338, 792.5, BTN, EDGE, BTN_LINE)}
    {ic(MORE, 350, 804.5, 20, INK, 3.4)}
  </g>
);

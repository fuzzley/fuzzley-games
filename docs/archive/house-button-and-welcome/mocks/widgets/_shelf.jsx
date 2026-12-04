const WALLS =
    "M3.5 5h17v14h-17zM3.5 9.7h17M3.5 14.3h17M9 5v4.7M15 9.7v4.6M9 14.3V19",
  RUG =
    "M4.5 8.5h15v8h-15zM8 12.5h8M4.5 8.5 2.8 7M4.5 12.5h-2M4.5 16.5 2.8 18M19.5 8.5 21.2 7M19.5 12.5h2M19.5 16.5l1.7 1.5",
  WIN = "M5 4.5h14v15H5zM12 4.5v15M5 12h14",
  HANG = "M4.5 7.5h15V19h-15zM12 3.5 8.5 7.5M12 3.5l3.5 4M12 13.2h.01",
  SOFA =
    "M5.5 11V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v3M3 12a2 2 0 0 1 4 0v2.5h10V12a2 2 0 0 1 4 0v6H3zM6 18v2M18 18v2",
  LAMP = "M8.5 4h7l2.5 7H6zM12 11v9M8.5 20h7",
  ABOVE = "M12 2.5V8M6 15a6 6 0 0 1 12 0zM12 18h.01";
const tabs = () => (
  <g>
    <rect
      x="221.7"
      y="428"
      width="51.3"
      height="51"
      rx="12"
      fill={PANEL}
      stroke={GOLD}
    />
    {ic(WALLS, 27.2, 434, 22, DIM)}
    {ic(RUG, 79.5, 434, 22, DIM)}
    {ic(WIN, 131.8, 434, 22, DIM)}
    {ic(HANG, 184.1, 434, 22, DIM)}
    {ic(SOFA, 236.4, 434, 22, GOLD)}
    {ic(LAMP, 288.7, 434, 22, DIM)}
    {ic(ABOVE, 341, 434, 22, DIM)}
  </g>
);
const swatches = () => (
  <g>
    {["#72aeff", "#ff7b70", "#f2cb44", "#6fd36a", "#b388ff", "#f582b8"].map(
      (c, i) => (
        <circle key={c} cx={90 + i * 52.3} cy="564" r="13" fill={c} />
      ),
    )}
    {["#45cfc0", "#ff9a4a", "#c5e455", "#c08f6a", "#a9b6c6", "#f1f4fa"].map(
      (c, i) => (
        <circle key={c} cx={90 + i * 52.3} cy="608" r="13" fill={c} />
      ),
    )}
    <circle
      cx="90"
      cy="608"
      r="18"
      fill="none"
      stroke={INK}
      strokeWidth="2.5"
    />
    <path
      d="M85 608l3.5 3.5 6.5-7"
      fill="none"
      stroke={EYE}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
);
const things = () => (
  <g>
    <path
      d="M47 668l15 15M62 668l-15 15"
      stroke={DIM}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <rect x="128" y="664" width="40" height="24" rx="8" fill={TEAL} />
    <rect x="124" y="674" width="12" height="18" rx="5" fill={TEAL} />
    <rect x="160" y="674" width="12" height="18" rx="5" fill={TEAL} />
    <rect x="222" y="672" width="40" height="16" rx="4" fill="#f3e6c8" />
    <rect x="240" y="668" width="22" height="14" rx="4" fill="#b388ff" />
    <path
      d="M222 662v30M262 668v24"
      stroke="#a8704a"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <rect
      x="322"
      y="660"
      width="26"
      height="32"
      rx="2"
      fill="none"
      stroke="#a8704a"
      strokeWidth="4"
    />
    <rect x="326" y="676" width="18" height="10" fill={CORAL} />
  </g>
);
const tiles = () => (
  <g>
    {Array.from({ length: 4 }, (_, i) => (
      <g key={i}>
        <rect
          x={12 + i * 93.5}
          y="640"
          width="85.5"
          height="85.5"
          rx="14"
          fill={EDGE}
        />
        <rect
          x={12.5 + i * 93.5}
          y="638"
          width="84.5"
          height="84.5"
          rx="14"
          fill={WELL}
          stroke={i === 1 ? GOLD : BTN_LINE}
          strokeWidth={i === 1 ? 2 : 1}
        />
      </g>
    ))}
    <path
      d="M134 744l-5 5 5 5M256 744l5 5-5 5"
      fill="none"
      stroke={DIM}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="168" cy="749" r="4.5" fill={GOLD} />
    <circle cx="195" cy="749" r="3.5" fill={BTN_LINE} />
    <circle cx="222" cy="749" r="3.5" fill={BTN_LINE} />
  </g>
);

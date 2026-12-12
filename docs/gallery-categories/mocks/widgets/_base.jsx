const WHITE = "#fff",
  BLUE = "#3a6fd8",
  CORAL = "#e8603f",
  PINK = "#e0559a",
  TEAL = "#2aa6a0",
  GOLD = "#e9b23a";
const NIGHT = "#151c2b",
  EYE = "#14171b",
  CARD_LINE = "#c9c2dc";
const FUR =
  "M24.2 17.15Q25.93 17.34 27.44 19.45M23.92 19.31Q25.5 19.93 26.36 22.34M23.49 20.54Q25 21.43 25.51 23.99M22.81 21.77Q24.12 22.88 24.17 25.45M21.39 23.38Q22.45 24.9 21.88 27.54M20.44 24.09Q21.14 25.54 20.15 27.82M18.91 24.86Q19.38 26.67 17.94 28.95M16.67 25.37Q16.59 26.85 14.68 28.26M14.67 25.29Q14.16 27.16 11.72 28.48M13.32 24.95Q12.56 26.55 10.05 27.29M12.2 24.46Q11.35 25.66 8.99 25.83M10.49 23.28Q9.36 24.24 7.01 23.81M9.55 22.26Q8.19 23.08 5.86 22.29M8.71 20.95Q7.12 21.55 4.87 20.34M7.99 18.96Q6.12 19.17 4.06 17.4M7.8 17.18Q6.03 16.98 4.5 14.84M7.98 15.5Q6.28 14.93 5.21 12.52M8.49 13.9Q7.12 13.09 6.7 10.65M9.67 11.99Q8.29 10.6 8.37 7.82M10.77 10.89Q9.77 9.37 10.42 6.79M11.74 10.19Q11.1 8.75 12.16 6.54M13.27 9.47Q12.85 7.67 14.35 5.44M15.4 9.02Q15.43 6.42 17.7 3.93M17.2 9.09Q17.76 6.73 20.43 4.93M18.96 9.55Q19.93 7.61 22.75 6.65M19.67 9.87Q20.57 8.49 23.07 8.16M21.78 11.38Q23.11 10.33 25.62 10.78M22.9 12.77Q24.39 12.05 26.72 13.04M23.31 13.49Q24.97 12.86 27.3 14.07M24.07 15.76Q25.67 15.68 27.37 17.47";
const fz = (cx, cy, r, c, ex, ey) => (
  <g
    transform={`translate(${cx - (16 * r) / 10.4} ${cy - (17.2 * r) / 10.4}) scale(${r / 10.4})`}
  >
    <path
      d={FUR}
      fill="none"
      stroke={c}
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="16" cy="17.2" r="10.4" fill={c} />
    <ellipse
      cx={13.4 + (ex || 0)}
      cy={17 + (ey || 0)}
      rx="2.3"
      ry="3"
      fill={EYE}
    />
    <ellipse
      cx={20.6 + (ex || 0)}
      cy={17 + (ey || 0)}
      rx="2.3"
      ry="3"
      fill={EYE}
    />
    <circle cx={14.2 + (ex || 0)} cy={15.8 + (ey || 0)} r="0.85" fill={WHITE} />
    <circle cx={21.4 + (ex || 0)} cy={15.8 + (ey || 0)} r="0.85" fill={WHITE} />
  </g>
);
const spark = (x, y, s, c) => (
  <path
    d={`M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z`}
    fill={c}
  />
);
const mOrig = (cx, cy, r) => (
  <g>
    {fz(cx - r * 1.3, cy - r * 0.12, r * 0.6, PINK)}
    {fz(cx + r * 1.3, cy - r * 0.12, r * 0.6, TEAL)}
    {fz(cx, cy, r, H_VIO)}
    {spark(cx + r * 0.95, cy - r * 1.4, r * 0.4, GOLD)}
  </g>
);
const mSol = (cx, cy, r) => (
  <g>
    <g transform={`rotate(-12 ${cx} ${cy})`}>
      <rect
        x={cx - r * 0.85}
        y={cy - r * 1.75}
        width={r * 0.95}
        height={r * 1.35}
        rx={r * 0.14}
        fill={WHITE}
        stroke={CARD_LINE}
        strokeWidth={r * 0.07}
      />
      <circle
        cx={cx - r * 0.38}
        cy={cy - r * 1.38}
        r={r * 0.17}
        fill="#d6334a"
      />
    </g>
    <g transform={`rotate(14 ${cx} ${cy})`}>
      <rect
        x={cx - r * 0.1}
        y={cy - r * 1.75}
        width={r * 0.95}
        height={r * 1.35}
        rx={r * 0.14}
        fill={WHITE}
        stroke={CARD_LINE}
        strokeWidth={r * 0.07}
      />
      <circle
        cx={cx + r * 0.38}
        cy={cy - r * 1.38}
        r={r * 0.17}
        fill="#2b2240"
      />
    </g>
    {fz(cx, cy, r, H_GRN)}
  </g>
);
const mPuz = (cx, cy, r) => (
  <g>
    <rect
      x={cx + r * 0.75}
      y={cy - r * 1.6}
      width={r * 0.42}
      height={r * 0.42}
      rx={r * 0.08}
      fill={GOLD}
    />
    <rect
      x={cx + r * 1.22}
      y={cy - r * 1.6}
      width={r * 0.42}
      height={r * 0.42}
      rx={r * 0.08}
      fill="#8fb0ee"
    />
    <rect
      x={cx + r * 1.22}
      y={cy - r * 1.13}
      width={r * 0.42}
      height={r * 0.42}
      rx={r * 0.08}
      fill="#8fb0ee"
    />
    {fz(cx, cy, r, H_BLU, 1.3, -2.1)}
  </g>
);
const mArc = (cx, cy, r) => (
  <g>
    <path
      d={`M${cx - r * 1.95} ${cy - r * 0.35}h${r * 0.6}M${cx - r * 2.15} ${cy + r * 0.1}h${r * 0.8}M${cx - r * 1.9} ${cy + r * 0.55}h${r * 0.55}`}
      stroke={H_COR}
      strokeWidth={r * 0.14}
      strokeLinecap="round"
    />
    {spark(cx + r * 1.25, cy - r * 1.15, r * 0.45, GOLD)}
    {fz(cx, cy, r, H_COR, 0.9, 0)}
  </g>
);
const bar = () => (
  <g>
    {fz(28, 27, 9.5, ACC)}
    <rect
      x="16"
      y="58"
      width="304"
      height="44"
      rx="22"
      fill={FIELD}
      stroke={LINE}
    />
    <circle cx="40" cy="79" r="6" fill="none" stroke={DIM} strokeWidth="2" />
    <path
      d="M44.5 83.5l4.5 4.5"
      stroke={DIM}
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="352" cy="80" r="21.5" fill={FIELD} stroke={LINE} />
    <circle cx="352" cy="80" r="9" fill="none" stroke={DIM} strokeWidth="1.5" />
    <path d="M352 71a9 9 0 0 1 0 18z" fill={TEAL} />
    <circle cx="358" cy="87" r="4" fill={ACC} />
    <path d="M0 114.5h390" stroke={LINE} />
  </g>
);
const play = (x, y) => (
  <g>
    <rect x={x} y={y} width="66" height="26" rx="13" fill={ACC} />
    <path d={`M${x + 15} ${y + 8.5}l7 4.5-7 4.5z`} fill={ON_ACC} />
  </g>
);
const art = (x, y, k, bg, inner) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect width="164" height="92" rx="10" fill={bg} />
    {inner}
  </g>
);
const thSol = (x, y, k, n) =>
  art(
    x,
    y,
    k,
    "#2c7a52",
    <g>
      <rect
        x="9"
        y="9"
        width="17"
        height="24"
        rx="2.5"
        fill="#3565c4"
        stroke={WHITE}
      />
      {Array.from({ length: 4 }, (_, i) => (
        <rect
          key={i}
          x={76 + i * 20.5}
          y="9"
          width="17"
          height="24"
          rx="2.5"
          fill="none"
          stroke="#7fb89b"
        />
      ))}
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <rect
            x={9 + (i * 146) / n}
            y={42 + (i % 3) * 3}
            width={146 / n - 3.5}
            height="26"
            rx="2.5"
            fill={WHITE}
          />
          <circle
            cx={9 + (i * 146) / n + (146 / n - 3.5) / 2}
            cy={55 + (i % 3) * 3}
            r="3.2"
            fill={i % 2 ? "#1b1f24" : "#d6334a"}
          />
        </g>
      ))}
    </g>,
  );
const HUES = [PINK, GOLD, TEAL, BLUE, "#9a6bf0", CORAL];
const thFlux = (x, y, k) =>
  art(
    x,
    y,
    k,
    NIGHT,
    <g>
      {Array.from({ length: 35 }, (_, i) => (
        <circle
          key={i}
          cx={46 + (i % 7) * 12}
          cy={22 + Math.floor(i / 7) * 12}
          r="4.6"
          fill={HUES.at((i * 5 + Math.floor(i / 7) * 2) % 6)}
        />
      ))}
    </g>,
  );
const thLoom = (x, y, k) =>
  art(
    x,
    y,
    k,
    "#1b2636",
    <g>
      <rect x="34" y="8" width="96" height="76" rx="6" fill="#46b9b4" />
      <path d="M34 62h96v16a6 6 0 0 1-6 6H40a6 6 0 0 1-6-6z" fill="#f0d59a" />
      {fz(82, 56, 16, "#ff7b70")}
      <ellipse cx="82" cy="40" rx="19" ry="4.5" fill="#f6d36b" />
      <path d="M71.5 40a10.5 9 0 0 1 21 0z" fill="#f6d36b" />
      <rect x="71.5" y="36.5" width="21" height="3" fill={PINK} />
    </g>,
  );
const BRICKS = [CORAL, "#f0913a", BLUE];
const thBfp = (x, y, k) =>
  art(
    x,
    y,
    k,
    NIGHT,
    <g>
      {Array.from({ length: 18 }, (_, i) => (
        <rect
          key={i}
          x={47 + (i % 6) * 12}
          y={12 + Math.floor(i / 6) * 9}
          width="10"
          height="7"
          rx="1.5"
          fill={BRICKS.at(Math.floor(i / 6))}
        />
      ))}
      <path d="M82 76L103 44" stroke="#9fb0c8" strokeDasharray="2 3" />
      {fz(82, 78, 5.5, TEAL)}
    </g>,
  );
const thRick = (x, y, k) =>
  art(
    x,
    y,
    k,
    NIGHT,
    <g>
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={38 + (i % 4) * 24 + Math.floor(i / 4) * 10}
          y={14 + Math.floor(i / 4) * 22}
          width="14"
          height="9"
          rx="2"
          fill={i % 3 ? "#f0913a" : CORAL}
        />
      ))}
      <path
        d="M82 78L52 52L98 30L122 46"
        fill="none"
        stroke="#9fb0c8"
        strokeDasharray="2 3"
      />
      {fz(82, 78, 5.5, GOLD)}
    </g>,
  );
const thMine = (x, y, k) =>
  art(
    x,
    y,
    k,
    "#16191e",
    <g>
      {Array.from({ length: 54 }, (_, i) => (
        <rect
          key={i}
          x={46 + (i % 9) * 8}
          y={22 + Math.floor(i / 9) * 8}
          width="7"
          height="7"
          rx="1"
          fill={(i * 7 + 3) % 5 < 2 ? "#2a2f37" : "#e3b93c"}
        />
      ))}
    </g>,
  );
const thSudo = (x, y, k) =>
  art(
    x,
    y,
    k,
    NIGHT,
    <g>
      <rect
        x="50"
        y="14"
        width="64"
        height="64"
        rx="3"
        fill="#1e2a40"
        stroke="#8fa3c4"
      />
      <rect x="71.8" y="35.8" width="20.4" height="20.4" fill={BLUE} />
      <path d="M71.3 14v64M92.7 14v64M50 35.3h64M50 56.7h64" stroke="#8fa3c4" />
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={57 + (i % 3) * 21.3 + ((i * 4) % 3) * 3}
          cy={21 + Math.floor(i / 3) * 21.3 + ((i * 2) % 3) * 3}
          r="1.8"
          fill="#dfe8fb"
        />
      ))}
    </g>,
  );
const thRev = (x, y, k) =>
  art(
    x,
    y,
    k,
    "#bcbac6",
    <g>
      <rect x="50" y="14" width="64" height="64" fill="#a9a7b4" />
      <circle cx="74" cy="38" r="6" fill={WHITE} />
      <circle cx="90" cy="38" r="6" fill="#62606c" />
      <circle cx="74" cy="54" r="6" fill="#62606c" />
      <circle cx="90" cy="54" r="6" fill={WHITE} />
    </g>,
  );
const thAst = (x, y, k) =>
  art(
    x,
    y,
    k,
    "#161b22",
    <g>
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={18 + ((i * 47) % 130)}
          cy={14 + ((i * 29) % 66)}
          r={4 + (i % 3) * 2.5}
          fill="#a9a59c"
        />
      ))}
      <path d="M82 40l5 12h-10z" fill="#f0913a" />
    </g>,
  );
const thBb = (x, y, k) =>
  art(
    x,
    y,
    k,
    NIGHT,
    <g>
      {Array.from({ length: 4 }, (_, i) => (
        <rect
          key={i}
          x={82 - (i + 1) * 9}
          y={18 + i * 8}
          width={(i + 1) * 18}
          height="6"
          rx="1.5"
          fill={i % 2 ? "#f0913a" : PINK}
        />
      ))}
      <rect x="68" y="76" width="28" height="4" rx="2" fill="#4cc3ff" />
      <circle cx="88" cy="62" r="2.5" fill={WHITE} />
    </g>,
  );
const thSnake = (x, y, k) =>
  art(
    x,
    y,
    k,
    "#15191c",
    <g>
      <rect x="44" y="10" width="76" height="72" fill="#1d2226" />
      <path
        d="M62 54V34h30v14h12"
        fill="none"
        stroke="#e3b93c"
        strokeWidth="5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="104" cy="30" r="2.5" fill={CORAL} />
    </g>,
  );
const TXT = "var(--cds-text-primary)",
  SUB = "var(--cds-text-secondary)";

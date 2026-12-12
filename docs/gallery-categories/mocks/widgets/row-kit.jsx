/* @palette */
/* @base */
export default () => (
  <svg
    viewBox="0 0 420 462"
    role="img"
    aria-label="Each row’s fuzzball and color"
    fontSize="12"
  >
    <text
      data-claude-text-id="title"
      x="15"
      y="22"
      fontSize="15"
      fontWeight="700"
      fill={TXT}
    >
      Each row’s fuzzball and color
    </text>
    <text data-claude-text-id="sub" x="15" y="40" fontSize="12" fill={SUB}>
      The same fuzzball in 4 colors, each with one small prop.
    </text>
    <g data-claude-anchor="kit-originals">
      {Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={30 + i * 12.6} cy="60" r="7" fill={T_ORIG} />
      ))}
      <rect x="12" y="58" width="194" height="184" rx="16" fill={T_ORIG} />
      {mOrig(109, 122, 30)}
      <text
        data-claude-text-id="k-orig"
        x="109"
        y="186"
        fontSize="15"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        Fuzzley Originals
      </text>
      <text x="109" y="206" textAnchor="middle" fill={DIM}>
        <tspan data-claude-text-id="k-orig-1" x="109">
          Purple. A huddle of 3, and
        </tspan>
        <tspan data-claude-text-id="k-orig-2" x="109" dy="16">
          fuzzy trim on its shelf.
        </tspan>
      </text>
    </g>
    <g data-claude-anchor="kit-solitaire">
      <rect x="214" y="58" width="194" height="184" rx="16" fill={T_SOL} />
      {mSol(311, 126, 30)}
      <text
        data-claude-text-id="k-sol"
        x="311"
        y="186"
        fontSize="15"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        Solitaire
      </text>
      <text x="311" y="206" textAnchor="middle" fill={DIM}>
        <tspan data-claude-text-id="k-sol-1" x="311">
          Felt green. Two cards
        </tspan>
        <tspan data-claude-text-id="k-sol-2" x="311" dy="16">
          tucked behind it.
        </tspan>
      </text>
    </g>
    <g data-claude-anchor="kit-puzzles">
      <rect x="12" y="254" width="194" height="184" rx="16" fill={T_PUZ} />
      {mPuz(103, 322, 30)}
      <text
        data-claude-text-id="k-puz"
        x="109"
        y="382"
        fontSize="15"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        Puzzles
      </text>
      <text x="109" y="402" textAnchor="middle" fill={DIM}>
        <tspan data-claude-text-id="k-puz-1" x="109">
          Blue. Looks up at
        </tspan>
        <tspan data-claude-text-id="k-puz-2" x="109" dy="16">
          a few blocks.
        </tspan>
      </text>
    </g>
    <g data-claude-anchor="kit-arcade">
      <rect x="214" y="254" width="194" height="184" rx="16" fill={T_ARC} />
      {mArc(318, 322, 30)}
      <text
        data-claude-text-id="k-arc"
        x="311"
        y="382"
        fontSize="15"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        Arcade
      </text>
      <text x="311" y="402" textAnchor="middle" fill={DIM}>
        <tspan data-claude-text-id="k-arc-1" x="311">
          Coral. Speed lines
        </tspan>
        <tspan data-claude-text-id="k-arc-2" x="311" dy="16">
          and a spark.
        </tspan>
      </text>
    </g>
  </svg>
);

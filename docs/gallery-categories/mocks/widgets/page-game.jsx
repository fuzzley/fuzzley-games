/* @palette */
/* @base */
export default () => (
  <svg
    viewBox="0 0 420 640"
    role="img"
    aria-label="Game page with tag chips"
    fontSize="13"
  >
    <text
      data-claude-text-id="title"
      x="15"
      y="22"
      fontSize="15"
      fontWeight="700"
      fill={TXT}
    >
      Game page with its tags
    </text>
    <text data-claude-text-id="sub" x="15" y="40" fontSize="12" fill={SUB}>
      The link back goes to all games. Each chip opens that tag’s page.
    </text>
    <defs>
      <clipPath id="g-screen">
        <rect width="390" height="566" rx="26" />
      </clipPath>
    </defs>
    <rect
      x="11"
      y="46"
      width="398"
      height="574"
      rx="30"
      fill={PAGE}
      stroke={FRAME}
      strokeWidth="2"
    />
    <g transform="translate(15 50)">
      <g clipPath="url(#g-screen)">
        {bar()}
        <text
          data-claude-text-id="wordmark"
          x="51"
          y="33"
          fontSize="18"
          fontWeight="700"
          fill={INK}
        >
          fuzzley games
        </text>
        <text
          data-claude-text-id="search"
          x="57"
          y="85"
          fontSize="15"
          fill={DIM}
        >
          Search games
        </text>
        <path
          d="M22 131.5l-5 5 5 5"
          fill="none"
          stroke={ACC}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          data-claude-text-id="back"
          x="30"
          y="141.5"
          fontSize="14"
          fontWeight="700"
          fill={ACC}
        >
          All games
        </text>
        <text
          data-claude-text-id="name"
          x="16"
          y="184"
          fontSize="28"
          fontWeight="800"
          fill={INK}
        >
          Fuzz Flux
        </text>
        <text x="16" y="212" fontSize="15" fill={INK}>
          <tspan data-claude-text-id="blurb-1" x="16">
            Line up 3 fuzzballs of a kind to meet each
          </tspan>
          <tspan data-claude-text-id="blurb-2" x="16" dy="21">
            goal before your moves run out.
          </tspan>
        </text>
        <text
          data-claude-text-id="meta"
          x="16"
          y="259"
          fontSize="14"
          fill={DIM}
        >
          Solo · 3 min
        </text>
        <g data-claude-anchor="tag-chips">
          <rect
            x="16.5"
            y="274.5"
            width="107"
            height="33"
            rx="16.5"
            fill={T_ORIG}
          />
          {fz(34, 291, 6.5, H_VIO)}
          <text
            data-claude-text-id="tag-orig"
            x="48"
            y="296"
            fontSize="14"
            fontWeight="600"
            fill={INK}
          >
            Originals
          </text>
          <rect
            x="132.5"
            y="274.5"
            width="92"
            height="33"
            rx="16.5"
            fill={T_PUZ}
          />
          {fz(150, 291, 6.5, H_BLU)}
          <text
            data-claude-text-id="tag-puz"
            x="164"
            y="296"
            fontSize="14"
            fontWeight="600"
            fill={INK}
          >
            Puzzle
          </text>
          <rect
            x="233.5"
            y="274.5"
            width="82"
            height="33"
            rx="16.5"
            fill={FIELD}
            stroke={LINE}
          />
          <text
            data-claude-text-id="tag-m3"
            x="274"
            y="296"
            fontSize="14"
            fontWeight="600"
            textAnchor="middle"
            fill={INK}
          >
            Match-3
          </text>
        </g>
        <rect x="16" y="326" width="358" height="44" rx="22" fill={ACC} />
        <path d="M141 341l9 7-9 7z" fill={ON_ACC} />
        <text
          data-claude-text-id="cta"
          x="158"
          y="353.5"
          fontSize="15"
          fontWeight="700"
          fill={ON_ACC}
        >
          Play Fuzz Flux
        </text>
        {thFlux(16, 388, 2.183)}
      </g>
    </g>
  </svg>
);

/* @palette */
/* @base */
export default () => (
  <svg
    viewBox="0 0 420 1114"
    role="img"
    aria-label="Solitaire page with families"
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
      Solitaire page, grouped by family
    </text>
    <text data-claude-text-id="sub" x="15" y="40" fontSize="12" fill={SUB}>
      The row’s color and fuzzball carry over. Chips jump to a family.
    </text>
    <defs>
      <clipPath id="p-screen">
        <rect width="390" height="1040" rx="26" />
      </clipPath>
    </defs>
    <rect
      x="11"
      y="46"
      width="398"
      height="1048"
      rx="30"
      fill={PAGE}
      stroke={FRAME}
      strokeWidth="2"
    />
    <g transform="translate(15 50)">
      <g clipPath="url(#p-screen)">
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

        <g data-claude-anchor="page-head">
          {mSol(340, 159, 17)}
          <rect x="8" y="166" width="374" height="92" rx="20" fill={T_SOL} />
          <text
            data-claude-text-id="h-page"
            x="24"
            y="204"
            fontSize="24"
            fontWeight="800"
            fill={INK}
          >
            Solitaire
          </text>
          <text
            data-claude-text-id="c-page"
            x="150"
            y="204"
            fontSize="14"
            fill={DIM}
          >
            41 games
          </text>
          <text
            data-claude-text-id="d-page"
            x="24"
            y="232"
            fontSize="14"
            fill={DIM}
          >
            Card games for one player.
          </text>
        </g>

        <g data-claude-anchor="family-chips">
          <rect x="16" y="274" width="52" height="36" rx="18" fill={INK} />
          <text
            data-claude-text-id="chip-all"
            x="42"
            y="297"
            fontSize="14"
            fontWeight="700"
            textAnchor="middle"
            fill={WHITE}
          >
            All
          </text>
          <rect
            x="76.5"
            y="274.5"
            width="91"
            height="35"
            rx="17.5"
            fill={WHITE}
            stroke={LINE}
          />
          <text
            data-claude-text-id="chip-klon"
            x="122"
            y="297"
            fontSize="14"
            fontWeight="600"
            textAnchor="middle"
            fill={INK}
          >
            Klondike
          </text>
          <rect
            x="176.5"
            y="274.5"
            width="75"
            height="35"
            rx="17.5"
            fill={WHITE}
            stroke={LINE}
          />
          <text
            data-claude-text-id="chip-spid"
            x="214"
            y="297"
            fontSize="14"
            fontWeight="600"
            textAnchor="middle"
            fill={INK}
          >
            Spider
          </text>
          <rect
            x="260.5"
            y="274.5"
            width="89"
            height="35"
            rx="17.5"
            fill={WHITE}
            stroke={LINE}
          />
          <text
            data-claude-text-id="chip-free"
            x="305"
            y="297"
            fontSize="14"
            fontWeight="600"
            textAnchor="middle"
            fill={INK}
          >
            FreeCell
          </text>
          <rect
            x="358.5"
            y="274.5"
            width="124"
            height="35"
            rx="17.5"
            fill={WHITE}
            stroke={LINE}
          />
          <text
            data-claude-text-id="chip-forty"
            x="374"
            y="297"
            fontSize="14"
            fontWeight="600"
            fill={INK}
          >
            Forty Thieves
          </text>
        </g>

        <rect x="16" y="330" width="4" height="18" rx="2" fill={H_GRN} />
        <text
          data-claude-text-id="h-klon"
          x="28"
          y="345"
          fontSize="17"
          fontWeight="800"
          fill={INK}
        >
          Klondike
        </text>
        <text
          data-claude-text-id="c-klon"
          x="112"
          y="345"
          fontSize="14"
          fill={DIM}
        >
          5 games
        </text>
        {thSol(16, 360, 1.055, 7)}
        <text
          data-claude-text-id="n-klon"
          x="16"
          y="478"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Klondike
        </text>
        <text data-claude-text-id="m-klon" x="16" y="498" fill={DIM}>
          Solo · 5 min
        </text>
        {play(16, 509)}
        <text
          data-claude-text-id="p-klon"
          x="43"
          y="526.6"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(201, 360, 1.055, 9)}
        <text
          data-claude-text-id="n-dbl"
          x="201"
          y="478"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Double Klondike
        </text>
        <text data-claude-text-id="m-dbl" x="201" y="498" fill={DIM}>
          Solo · 15 min
        </text>
        {play(201, 509)}
        <text
          data-claude-text-id="p-dbl"
          x="228"
          y="526.6"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(16, 556, 1.055, 7)}
        <text
          data-claude-text-id="n-east"
          x="16"
          y="674"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Easthaven
        </text>
        <text data-claude-text-id="m-east" x="16" y="694" fill={DIM}>
          Solo · 8 min
        </text>
        {play(16, 705)}
        <text
          data-claude-text-id="p-east"
          x="43"
          y="722.6"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(201, 556, 1.055, 7)}
        <text
          data-claude-text-id="n-yuk"
          x="201"
          y="674"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Yukon
        </text>
        <text data-claude-text-id="m-yuk" x="201" y="694" fill={DIM}>
          Solo · 8 min
        </text>
        {play(201, 705)}
        <text
          data-claude-text-id="p-yuk"
          x="228"
          y="722.6"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(16, 752, 1.055, 4)}
        <text
          data-claude-text-id="n-canf"
          x="16"
          y="870"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Canfield
        </text>
        <text data-claude-text-id="m-canf" x="16" y="890" fill={DIM}>
          Solo · 6 min
        </text>
        {play(16, 901)}
        <text
          data-claude-text-id="p-canf"
          x="43"
          y="918.6"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        <rect x="16" y="962" width="4" height="18" rx="2" fill={H_GRN} />
        <text
          data-claude-text-id="h-spid"
          x="28"
          y="977"
          fontSize="17"
          fontWeight="800"
          fill={INK}
        >
          Spider
        </text>
        <text
          data-claude-text-id="c-spid"
          x="92"
          y="977"
          fontSize="14"
          fill={DIM}
        >
          5 games
        </text>
        {thSol(16, 992, 1.055, 10)}
        {thSol(201, 992, 1.055, 7)}
      </g>
    </g>
  </svg>
);

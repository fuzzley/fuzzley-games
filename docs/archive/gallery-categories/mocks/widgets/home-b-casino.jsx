/* @palette-casino */
/* @base */
export default () => (
  <svg
    viewBox="0 0 420 1426"
    role="img"
    aria-label="Home option B in the Casino night palette"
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
      B in Casino night
    </text>
    <text data-claude-text-id="sub" x="15" y="40" fontSize="12" fill={SUB}>
      A dark palette: the shelves tint less, and the fuzzballs carry the color.
    </text>
    <defs>
      <clipPath id="n-screen">
        <rect width="390" height="1352" rx="26" />
      </clipPath>
      <clipPath id="n-orig">
        <rect x="8" y="152" width="374" height="296" rx="20" />
      </clipPath>
      <clipPath id="n-sol">
        <rect x="8" y="488" width="374" height="256" rx="20" />
      </clipPath>
      <clipPath id="n-puz">
        <rect x="8" y="784" width="374" height="256" rx="20" />
      </clipPath>
      <clipPath id="n-arc">
        <rect x="8" y="1080" width="374" height="256" rx="20" />
      </clipPath>
    </defs>
    <rect
      x="11"
      y="46"
      width="398"
      height="1360"
      rx="30"
      fill={PAGE}
      stroke={FRAME}
      strokeWidth="2"
    />
    <g transform="translate(15 50)">
      <g clipPath="url(#n-screen)">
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

        <g data-claude-anchor="shelf-originals">
          {fz(318, 144, 15, PINK)}
          {fz(348, 147, 12, TEAL)}
          {Array.from({ length: 27 }, (_, i) => (
            <circle key={i} cx={28 + i * 12.85} cy="154" r="7" fill={T_ORIG} />
          ))}
          <rect x="8" y="152" width="374" height="296" rx="20" fill={T_ORIG} />
          <g clipPath="url(#n-orig)">
            <text
              data-claude-text-id="h-orig"
              x="24"
              y="188"
              fontSize="21"
              fontWeight="800"
              fill={INK}
            >
              Fuzzley Originals
            </text>
            <text
              data-claude-text-id="c-orig"
              x="232"
              y="188"
              fontSize="14"
              fill={DIM}
            >
              4 games
            </text>
            <text
              data-claude-text-id="all-orig"
              x="366"
              y="188"
              fontSize="14"
              fontWeight="700"
              textAnchor="end"
              fill={ACC}
            >
              See all 4
            </text>
            <text
              data-claude-text-id="d-orig"
              x="24"
              y="210"
              fontSize="14"
              fill={DIM}
            >
              Fuzzball games you’ll only find here.
            </text>
            {thFlux(24, 226, 1.3)}
            <text
              data-claude-text-id="n-flux"
              x="24"
              y="369.6"
              fontSize="17"
              fontWeight="700"
              fill={INK}
            >
              Fuzz Flux
            </text>
            <text data-claude-text-id="m-flux" x="24" y="390.6" fill={DIM}>
              Solo · 3 min
            </text>
            {play(24, 401.6)}
            <text
              data-claude-text-id="p-flux"
              x="51"
              y="419.1"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thLoom(249, 226, 1.3)}
            <text
              data-claude-text-id="n-loom"
              x="249"
              y="369.6"
              fontSize="17"
              fontWeight="700"
              fill={INK}
            >
              Liana’s House of Loom
            </text>
            <text data-claude-text-id="m-loom" x="249" y="390.6" fill={DIM}>
              Solo · 10 min
            </text>
            {play(249, 401.6)}
            <text
              data-claude-text-id="p-loom"
              x="276"
              y="419.1"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
          </g>
        </g>

        <g data-claude-anchor="shelf-solitaire">
          {mSol(346, 481, 15)}
          <rect x="8" y="488" width="374" height="256" rx="20" fill={T_SOL} />
          <g clipPath="url(#n-sol)">
            <text
              data-claude-text-id="h-sol"
              x="24"
              y="522"
              fontSize="19"
              fontWeight="800"
              fill={INK}
            >
              Solitaire
            </text>
            <text
              data-claude-text-id="c-sol"
              x="122"
              y="522"
              fontSize="14"
              fill={DIM}
            >
              41 games
            </text>
            <text
              data-claude-text-id="all-sol"
              x="366"
              y="522"
              fontSize="14"
              fontWeight="700"
              textAnchor="end"
              fill={ACC}
            >
              See all 41
            </text>
            <text
              data-claude-text-id="d-sol"
              x="24"
              y="544"
              fontSize="14"
              fill={DIM}
            >
              Card games for one player.
            </text>
            {thSol(24, 558, 1, 7)}
            <text
              data-claude-text-id="n-klon"
              x="24"
              y="671"
              fontSize="15"
              fontWeight="700"
              fill={INK}
            >
              Klondike
            </text>
            <text data-claude-text-id="m-klon" x="24" y="691" fill={DIM}>
              Solo · 5 min
            </text>
            {play(24, 702)}
            <text
              data-claude-text-id="p-klon"
              x="51"
              y="719.5"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thSol(200, 558, 1, 10)}
            <text
              data-claude-text-id="n-spid"
              x="200"
              y="671"
              fontSize="15"
              fontWeight="700"
              fill={INK}
            >
              Spider
            </text>
            <text data-claude-text-id="m-spid" x="200" y="691" fill={DIM}>
              Solo · 15 min
            </text>
            {play(200, 702)}
            <text
              data-claude-text-id="p-spid"
              x="227"
              y="719.5"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thSol(376, 558, 1, 8)}
          </g>
        </g>

        <g data-claude-anchor="shelf-puzzles">
          {mPuz(338, 777, 15)}
          <rect x="8" y="784" width="374" height="256" rx="20" fill={T_PUZ} />
          <g clipPath="url(#n-puz)">
            <text
              data-claude-text-id="h-puz"
              x="24"
              y="818"
              fontSize="19"
              fontWeight="800"
              fill={INK}
            >
              Puzzles
            </text>
            <text
              data-claude-text-id="c-puz"
              x="110"
              y="818"
              fontSize="14"
              fill={DIM}
            >
              4 games
            </text>
            <text
              data-claude-text-id="all-puz"
              x="366"
              y="818"
              fontSize="14"
              fontWeight="700"
              textAnchor="end"
              fill={ACC}
            >
              See all 4
            </text>
            <text
              data-claude-text-id="d-puz"
              x="24"
              y="840"
              fontSize="14"
              fill={DIM}
            >
              Puzzles and board games.
            </text>
            {thMine(24, 854, 1)}
            <text
              data-claude-text-id="n-mine"
              x="24"
              y="967"
              fontSize="15"
              fontWeight="700"
              fill={INK}
            >
              Minesweeper
            </text>
            <text data-claude-text-id="m-mine" x="24" y="987" fill={DIM}>
              Solo · 5 min
            </text>
            {play(24, 998)}
            <text
              data-claude-text-id="p-mine"
              x="51"
              y="1015.5"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thSudo(200, 854, 1)}
            <text
              data-claude-text-id="n-sudo"
              x="200"
              y="967"
              fontSize="15"
              fontWeight="700"
              fill={INK}
            >
              Sudoku
            </text>
            <text data-claude-text-id="m-sudo" x="200" y="987" fill={DIM}>
              Solo · 10 min
            </text>
            {play(200, 998)}
            <text
              data-claude-text-id="p-sudo"
              x="227"
              y="1015.5"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thRev(376, 854, 1)}
          </g>
        </g>

        <g data-claude-anchor="shelf-arcade">
          {mArc(346, 1073, 15)}
          <rect x="8" y="1080" width="374" height="256" rx="20" fill={T_ARC} />
          <g clipPath="url(#n-arc)">
            <text
              data-claude-text-id="h-arc"
              x="24"
              y="1114"
              fontSize="19"
              fontWeight="800"
              fill={INK}
            >
              Arcade
            </text>
            <text
              data-claude-text-id="c-arc"
              x="102"
              y="1114"
              fontSize="14"
              fill={DIM}
            >
              5 games
            </text>
            <text
              data-claude-text-id="all-arc"
              x="366"
              y="1114"
              fontSize="14"
              fontWeight="700"
              textAnchor="end"
              fill={ACC}
            >
              See all 5
            </text>
            <text
              data-claude-text-id="d-arc"
              x="24"
              y="1136"
              fontSize="14"
              fill={DIM}
            >
              Action games you play in real time.
            </text>
            {thAst(24, 1150, 1)}
            <text
              data-claude-text-id="n-ast"
              x="24"
              y="1263"
              fontSize="15"
              fontWeight="700"
              fill={INK}
            >
              Asteroid Breaker
            </text>
            <text data-claude-text-id="m-ast" x="24" y="1283" fill={DIM}>
              Solo · 10 min
            </text>
            {play(24, 1294)}
            <text
              data-claude-text-id="p-ast"
              x="51"
              y="1311.5"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thBb(200, 1150, 1)}
            <text
              data-claude-text-id="n-bb"
              x="200"
              y="1263"
              fontSize="15"
              fontWeight="700"
              fill={INK}
            >
              Brick Breaker
            </text>
            <text data-claude-text-id="m-bb" x="200" y="1283" fill={DIM}>
              Solo · 10 min
            </text>
            {play(200, 1294)}
            <text
              data-claude-text-id="p-bb"
              x="227"
              y="1311.5"
              fontWeight="700"
              fill={WHITE}
            >
              Play
            </text>
            {thSnake(376, 1150, 1)}
          </g>
        </g>
      </g>
    </g>
  </svg>
);

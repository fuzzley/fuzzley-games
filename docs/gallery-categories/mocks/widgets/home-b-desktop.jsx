/* @palette */
/* @base */
export default () => (
  <svg
    viewBox="0 0 760 916"
    role="img"
    aria-label="Home option Home page on a desktop"
    fontSize="16"
  >
    <text
      data-claude-text-id="title"
      x="15"
      y="22"
      fontSize="15"
      fontWeight="700"
      fill={TXT}
    >
      Home page on a desktop
    </text>
    <text data-claude-text-id="sub" x="15" y="40" fontSize="12" fill={SUB}>
      Originals shows all 4 at a larger size. The header gains a fourth link.
    </text>
    <rect
      x="12"
      y="48"
      width="736"
      height="848"
      rx="10"
      fill={PAGE}
      stroke={FRAME}
      strokeWidth="1.5"
    />
    <g transform="translate(12 50) scale(0.575)">
      {fz(53, 36, 12, ACC)}
      <text
        data-claude-text-id="wordmark"
        x="75"
        y="43"
        fontSize="21"
        fontWeight="700"
        fill={INK}
      >
        fuzzley games
      </text>
      <text
        data-claude-text-id="nav-orig"
        x="272"
        y="42"
        fontSize="15"
        fontWeight="600"
        fill={INK}
      >
        Originals
      </text>
      <text
        data-claude-text-id="nav-sol"
        x="366"
        y="42"
        fontSize="15"
        fontWeight="600"
        fill={INK}
      >
        Solitaire
      </text>
      <text
        data-claude-text-id="nav-puz"
        x="458"
        y="42"
        fontSize="15"
        fontWeight="600"
        fill={INK}
      >
        Puzzles
      </text>
      <text
        data-claude-text-id="nav-arc"
        x="540"
        y="42"
        fontSize="15"
        fontWeight="600"
        fill={INK}
      >
        Arcade
      </text>
      <rect
        x="760"
        y="14"
        width="366"
        height="44"
        rx="22"
        fill={WHITE}
        stroke={LINE}
      />
      <text
        data-claude-text-id="search"
        x="801"
        y="42"
        fontSize="15"
        fill={DIM}
      >
        Search games
      </text>
      <rect
        x="1137"
        y="14"
        width="103"
        height="44"
        rx="22"
        fill={WHITE}
        stroke={LINE}
      />
      <text
        data-claude-text-id="theme"
        x="1180"
        y="42"
        fontSize="15"
        fontWeight="600"
        fill={INK}
      >
        Theme
      </text>
      <path d="M0 72.5h1280" stroke={LINE} />

      <g data-claude-anchor="shelf-originals">
        {fz(1150, 110, 24, PINK)}
        {fz(1198, 115, 19, TEAL)}
        {Array.from({ length: 74 }, (_, i) => (
          <circle key={i} cx={52 + i * 16.1} cy="124" r="10" fill={T_ORIG} />
        ))}
        <rect x="24" y="120" width="1232" height="344" rx="24" fill={T_ORIG} />
        <text
          data-claude-text-id="h-orig"
          x="48"
          y="166"
          fontSize="26"
          fontWeight="800"
          fill={INK}
        >
          Fuzzley Originals
        </text>
        <text
          data-claude-text-id="c-orig"
          x="290"
          y="166"
          fontSize="15"
          fill={DIM}
        >
          4 games
        </text>
        <text
          data-claude-text-id="all-orig"
          x="1232"
          y="166"
          fontSize="15"
          fontWeight="700"
          textAnchor="end"
          fill={ACC}
        >
          See all 4
        </text>
        <text
          data-claude-text-id="d-orig"
          x="48"
          y="192"
          fontSize="16"
          fill={DIM}
        >
          Fuzzball games you’ll only find here.
        </text>
        {thFlux(48, 214, 1.713)}
        <text
          data-claude-text-id="n-flux"
          x="48"
          y="400"
          fontSize="18"
          fontWeight="700"
          fill={INK}
        >
          Fuzz Flux
        </text>
        {play(48, 412)}
        <text
          data-claude-text-id="p-flux"
          x="75"
          y="429.1"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thLoom(349, 214, 1.713)}
        <text
          data-claude-text-id="n-loom"
          x="349"
          y="400"
          fontSize="18"
          fontWeight="700"
          fill={INK}
        >
          Liana’s House of Loom
        </text>
        {play(349, 412)}
        <text
          data-claude-text-id="p-loom"
          x="376"
          y="429.1"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thBfp(650, 214, 1.713)}
        <text
          data-claude-text-id="n-bfp"
          x="650"
          y="400"
          fontSize="18"
          fontWeight="700"
          fill={INK}
        >
          Brick Fuzz Pop
        </text>
        {play(650, 412)}
        <text
          data-claude-text-id="p-bfp"
          x="677"
          y="429.1"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thRick(951, 214, 1.713)}
        <text
          data-claude-text-id="n-rick"
          x="951"
          y="400"
          fontSize="18"
          fontWeight="700"
          fill={INK}
        >
          Rickaashay
        </text>
        {play(951, 412)}
        <text
          data-claude-text-id="p-rick"
          x="978"
          y="429.1"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
      </g>

      <g data-claude-anchor="shelf-solitaire">
        {mSol(1190, 498, 24)}
        <rect x="24" y="508" width="1232" height="279" rx="24" fill={T_SOL} />
        <text
          data-claude-text-id="h-sol"
          x="48"
          y="552"
          fontSize="22"
          fontWeight="800"
          fill={INK}
        >
          Solitaire
        </text>
        <text
          data-claude-text-id="c-sol"
          x="162"
          y="552"
          fontSize="15"
          fill={DIM}
        >
          41 games
        </text>
        <text
          data-claude-text-id="all-sol"
          x="1232"
          y="552"
          fontSize="15"
          fontWeight="700"
          textAnchor="end"
          fill={ACC}
        >
          See all 41
        </text>
        <text
          data-claude-text-id="d-sol"
          x="48"
          y="578"
          fontSize="16"
          fill={DIM}
        >
          Card games for one player.
        </text>
        {thSol(48, 598, 1.122, 7)}
        <text
          data-claude-text-id="n-klon"
          x="48"
          y="725"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Klondike
        </text>
        {play(48, 737)}
        <text
          data-claude-text-id="p-klon"
          x="75"
          y="754.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(248, 598, 1.122, 10)}
        <text
          data-claude-text-id="n-spid"
          x="248"
          y="725"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Spider
        </text>
        {play(248, 737)}
        <text
          data-claude-text-id="p-spid"
          x="275"
          y="754.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(448, 598, 1.122, 8)}
        <text
          data-claude-text-id="n-free"
          x="448"
          y="725"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          FreeCell
        </text>
        {play(448, 737)}
        <text
          data-claude-text-id="p-free"
          x="475"
          y="754.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(648, 598, 1.122, 6)}
        <text
          data-claude-text-id="n-pyr"
          x="648"
          y="725"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Pyramid
        </text>
        {play(648, 737)}
        <text
          data-claude-text-id="p-pyr"
          x="675"
          y="754.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(848, 598, 1.122, 9)}
        <text
          data-claude-text-id="n-tri"
          x="848"
          y="725"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          TriPeaks
        </text>
        {play(848, 737)}
        <text
          data-claude-text-id="p-tri"
          x="875"
          y="754.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSol(1048, 598, 1.122, 7)}
        <text
          data-claude-text-id="n-golf"
          x="1048"
          y="725"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Golf
        </text>
        {play(1048, 737)}
        <text
          data-claude-text-id="p-golf"
          x="1075"
          y="754.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
      </g>

      <g data-claude-anchor="shelf-puzzles">
        {mPuz(1180, 821, 24)}
        <rect x="24" y="831" width="1232" height="279" rx="24" fill={T_PUZ} />
        <text
          data-claude-text-id="h-puz"
          x="48"
          y="875"
          fontSize="22"
          fontWeight="800"
          fill={INK}
        >
          Puzzles
        </text>
        <text
          data-claude-text-id="c-puz"
          x="148"
          y="875"
          fontSize="15"
          fill={DIM}
        >
          4 games
        </text>
        <text
          data-claude-text-id="all-puz"
          x="1232"
          y="875"
          fontSize="15"
          fontWeight="700"
          textAnchor="end"
          fill={ACC}
        >
          See all 4
        </text>
        <text
          data-claude-text-id="d-puz"
          x="48"
          y="901"
          fontSize="16"
          fill={DIM}
        >
          Puzzles and board games.
        </text>
        {thMine(48, 921, 1.122)}
        <text
          data-claude-text-id="n-mine"
          x="48"
          y="1048"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Minesweeper
        </text>
        {play(48, 1060)}
        <text
          data-claude-text-id="p-mine"
          x="75"
          y="1077.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSudo(248, 921, 1.122)}
        <text
          data-claude-text-id="n-sudo"
          x="248"
          y="1048"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Sudoku
        </text>
        {play(248, 1060)}
        <text
          data-claude-text-id="p-sudo"
          x="275"
          y="1077.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thRev(448, 921, 1.122)}
        <text
          data-claude-text-id="n-rev"
          x="448"
          y="1048"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Reversi
        </text>
        <text
          data-claude-text-id="soon-rev"
          x="448"
          y="1066"
          fontSize="13"
          fill={DIM}
        >
          Coming soon
        </text>
        {thFlux(648, 921, 1.122)}
        <text
          data-claude-text-id="n-flux2"
          x="648"
          y="1048"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Fuzz Flux
        </text>
        {play(648, 1060)}
        <text
          data-claude-text-id="p-flux2"
          x="675"
          y="1077.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
      </g>

      <g data-claude-anchor="shelf-arcade">
        {mArc(1190, 1144, 24)}
        <rect x="24" y="1154" width="1232" height="279" rx="24" fill={T_ARC} />
        <text
          data-claude-text-id="h-arc"
          x="48"
          y="1198"
          fontSize="22"
          fontWeight="800"
          fill={INK}
        >
          Arcade
        </text>
        <text
          data-claude-text-id="c-arc"
          x="140"
          y="1198"
          fontSize="15"
          fill={DIM}
        >
          5 games
        </text>
        <text
          data-claude-text-id="all-arc"
          x="1232"
          y="1198"
          fontSize="15"
          fontWeight="700"
          textAnchor="end"
          fill={ACC}
        >
          See all 5
        </text>
        <text
          data-claude-text-id="d-arc"
          x="48"
          y="1224"
          fontSize="16"
          fill={DIM}
        >
          Action games you play in real time.
        </text>
        {thAst(48, 1244, 1.122)}
        <text
          data-claude-text-id="n-ast"
          x="48"
          y="1371"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Asteroid Breaker
        </text>
        {play(48, 1383)}
        <text
          data-claude-text-id="p-ast"
          x="75"
          y="1400.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thBb(248, 1244, 1.122)}
        <text
          data-claude-text-id="n-bb"
          x="248"
          y="1371"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Brick Breaker
        </text>
        {play(248, 1383)}
        <text
          data-claude-text-id="p-bb"
          x="275"
          y="1400.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thSnake(448, 1244, 1.122)}
        <text
          data-claude-text-id="n-snake"
          x="448"
          y="1371"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Snake
        </text>
        {play(448, 1383)}
        <text
          data-claude-text-id="p-snake"
          x="475"
          y="1400.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thBfp(648, 1244, 1.122)}
        <text
          data-claude-text-id="n-bfp2"
          x="648"
          y="1371"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Brick Fuzz Pop
        </text>
        {play(648, 1383)}
        <text
          data-claude-text-id="p-bfp2"
          x="675"
          y="1400.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
        {thRick(848, 1244, 1.122)}
        <text
          data-claude-text-id="n-rick2"
          x="848"
          y="1371"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Rickaashay
        </text>
        {play(848, 1383)}
        <text
          data-claude-text-id="p-rick2"
          x="875"
          y="1400.7"
          fontSize="13"
          fontWeight="700"
          fill={WHITE}
        >
          Play
        </text>
      </g>
    </g>
  </svg>
);

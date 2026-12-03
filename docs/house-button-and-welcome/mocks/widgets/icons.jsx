/* @base */
/* @icons */
export default () => (
  <svg
    viewBox="0 0 420 646"
    role="img"
    aria-label="Four candidates for the House icon"
    fontSize="12"
  >
    <text
      data-claude-text-id="title"
      x="15"
      y="22"
      fontSize="15"
      fontWeight="700"
      fill="var(--cds-text-primary)"
    >
      Four candidates for the House icon
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      Each large, then on a plain button and on a berry one.
    </text>
    <rect x="11" y="50" width="398" height="586" rx="20" fill={PAGE} />
    <g data-claude-anchor="today">
      <text
        data-claude-text-id="today"
        x="27"
        y="78"
        fontWeight="600"
        fill={DIM}
      >
        Today, in one bar
      </text>
      {round(27, 88, BTN, EDGE, BTN_LINE)}
      {ic(HOME, 39, 100, 20, INK)}
      {round(79, 88, BTN, EDGE, BTN_LINE)}
      {ic(OLD_HOUSE, 91, 100, 20, INK)}
      <text
        data-claude-text-id="today-home"
        x="137"
        y="106"
        fontSize="13"
        fill={INK}
      >
        Home, the site's
      </text>
      <text
        data-claude-text-id="today-house"
        x="137"
        y="124"
        fontSize="13"
        fill={INK}
      >
        House, the game's: Home with a chimney
      </text>
      <path d="M27 150h366" stroke={BTN_LINE} />
    </g>
    <g data-claude-anchor="icon-1">
      <rect x="27" y="166" width="88" height="88" rx="16" fill={PANEL} />
      {ic(DOLLHOUSE, 39, 178, 64, INK)}
      {round(127, 188, BTN, EDGE, BTN_LINE)}
      {ic(DOLLHOUSE, 138, 199, 22, INK)}
      {round(179, 188, BERRY, BERRY_EDGE, BERRY)}
      {ic(DOLLHOUSE, 190, 199, 22, "#fff")}
      <text
        data-claude-text-id="n1"
        x="237"
        y="196"
        fontSize="14"
        fontWeight="700"
        fill={INK}
      >
        1. Dollhouse
      </text>
      <text data-claude-text-id="n1a" x="237" y="216" fill={DIM}>
        The cutaway: a roof over
      </text>
      <text data-claude-text-id="n1b" x="237" y="232" fill={DIM}>
        rooms. It says: pick a room.
      </text>
    </g>
    <g data-claude-anchor="icon-2">
      <rect x="27" y="282" width="88" height="88" rx="16" fill={PANEL} />
      {iSewn(39, 294, 64, INK, PANEL)}
      {round(127, 304, BTN, EDGE, BTN_LINE)}
      {iSewn(138, 315, 22, INK, BTN)}
      {round(179, 304, BERRY, BERRY_EDGE, BERRY)}
      {iSewn(190, 315, 22, "#fff", BERRY)}
      <text
        data-claude-text-id="n2"
        x="237"
        y="312"
        fontSize="14"
        fontWeight="700"
        fill={INK}
      >
        2. Sewn house
      </text>
      <text data-claude-text-id="n2a" x="237" y="332" fill={DIM}>
        A felt patch of a house,
      </text>
      <text data-claude-text-id="n2b" x="237" y="348" fill={DIM}>
        stitched like every panel.
      </text>
    </g>
    <g data-claude-anchor="icon-3">
      <rect x="27" y="398" width="88" height="88" rx="16" fill={PANEL} />
      {iBow(39, 410, 64, INK, TEAL)}
      {round(127, 420, BTN, EDGE, BTN_LINE)}
      {iBow(138, 431, 22, INK, TEAL)}
      {round(179, 420, BERRY, BERRY_EDGE, BERRY)}
      {iBow(190, 431, 22, "#fff", TEAL)}
      <text
        data-claude-text-id="n3"
        x="237"
        y="428"
        fontSize="14"
        fontWeight="700"
        fill={INK}
      >
        3. Bow house
      </text>
      <text data-claude-text-id="n3a" x="237" y="448" fill={DIM}>
        Liana's teal bow on the
      </text>
      <text data-claude-text-id="n3b" x="237" y="464" fill={DIM}>
        roof. Her house, at a glance.
      </text>
    </g>
    <g data-claude-anchor="icon-4">
      <rect x="27" y="514" width="88" height="88" rx="16" fill={PANEL} />
      {iFuzz(39, 526, 64, INK, PANEL)}
      {round(127, 536, BTN, EDGE, BTN_LINE)}
      {iFuzz(138, 547, 22, INK, BTN)}
      {round(179, 536, BERRY, BERRY_EDGE, BERRY)}
      {iFuzz(190, 547, 22, "#fff", BERRY)}
      <text
        data-claude-text-id="n4"
        x="237"
        y="544"
        fontSize="14"
        fontWeight="700"
        fill={INK}
      >
        4. Fuzzball at home
      </text>
      <text data-claude-text-id="n4a" x="237" y="564" fill={DIM}>
        A fuzzball under a roof.
      </text>
      <text data-claude-text-id="n4b" x="237" y="580" fill={DIM}>
        Fuzzley's own, not rooms.
      </text>
    </g>
  </svg>
);

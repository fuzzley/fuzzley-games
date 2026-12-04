/* @base */
/* @room */
export default () => (
  <svg
    viewBox="0 0 420 486"
    role="img"
    aria-label="House in the top panel"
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
      C. In the top panel
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      Beside Dress up and Picture. On a phone all 3 lose their words.
    </text>
    <rect
      x="11"
      y="46"
      width="398"
      height="852"
      rx="28"
      fill={PAGE}
      stroke="#3b4247"
      strokeWidth="2"
    />
    <g transform="translate(15 50)">
      {patch(12, 12, 366, 124, "#4f75a7", "#669ce3", "#2b3a4b")}
      <text
        data-claude-text-id="place"
        x="28"
        y="41"
        fontWeight="600"
        fill={DIM}
      >
        The house
      </text>
      <text
        data-claude-text-id="name"
        x="28"
        y="68"
        fontSize="18"
        fontWeight="700"
        fill={INK}
      >
        Parlor
      </text>
      <text data-claude-text-id="line" x="28" y="96" fill={DIM}>
        Where a guest waits to be dressed.
      </text>
      <g data-claude-anchor="house-button">
        {round(214, 28, BERRY, BERRY_EDGE, BERRY)}
        {ic(DOLLHOUSE, 225, 39, 22, "#fff")}
        <circle
          cx="236"
          cy="51"
          r="30"
          fill="none"
          stroke={GOLD}
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
      </g>
      {round(266, 28, BTN, EDGE, BTN_LINE)}
      {bumps(288, 50, 7.4, 2.8, INK, 0, 20)}
      <circle cx="288" cy="50" r="7.5" fill={INK} />
      {round(318, 28, GOLD, GOLD_EDGE, GOLD)}
      {ic(CAMERA, 330, 40, 20, "#1a1300")}
      <g data-claude-anchor="stage">
        {room(57.5, 144, 275)}
        {fuzz(195, 358.5, 36, BLUE)}
        {fillets(57.5, 144, 275, 20, PAGE)}
        {round(67.5, 154, BTN, EDGE, BTN_LINE)}
        {ic(UNDO, 79.5, 166, 20, DIM)}
        {round(278.5, 154, BTN, EDGE, BTN_LINE)}
        {ic(DICE, 290.5, 166, 20, INK)}
        {round(67.5, 365, BTN, EDGE, BTN_LINE)}
        {ic(RESTART, 79.5, 377, 20, INK)}
      </g>
    </g>
  </svg>
);

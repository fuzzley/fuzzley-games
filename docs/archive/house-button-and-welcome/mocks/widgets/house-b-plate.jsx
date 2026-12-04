/* @base */
/* @room */
export default () => (
  <svg
    viewBox="0 0 420 486"
    role="img"
    aria-label="House as a door plate over the stage"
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
      B. A door plate over the stage
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      Says House. Hangs from the panel's hem, over the Above spot.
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
      {pill(123.3, 28, 120, BTN, EDGE, BTN_LINE)}
      {bumps(151, 50, 6.4, 2.4, INK, 0, 20)}
      <circle cx="151" cy="50" r="6.5" fill={INK} />
      <text
        data-claude-text-id="dress-up"
        x="166"
        y="55"
        fontSize="14"
        fontWeight="700"
        fill={INK}
      >
        Dress up
      </text>
      {pill(251.2, 28, 110.8, GOLD, GOLD_EDGE, GOLD)}
      {ic(CAMERA, 269, 40, 20, "#1a1300")}
      <text
        data-claude-text-id="picture"
        x="296"
        y="55"
        fontSize="14"
        fontWeight="700"
        fill="#1a1300"
      >
        Picture
      </text>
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
      <g data-claude-anchor="house-plate">
        <path
          d="M143 142.5h104v24a14 14 0 0 1-14 14h-76a14 14 0 0 1-14-14z"
          fill={BERRY_EDGE}
        />
        <path
          d="M143 138h104v26a14 14 0 0 1-14 14h-76a14 14 0 0 1-14-14z"
          fill={BERRY}
        />
        <path
          d="M147.500 140v23.500a10 10 0 0 0 10 10h75a10 10 0 0 0 10-10V140"
          fill="none"
          stroke="#ffc9dc"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        {ic(DOLLHOUSE, 157, 146, 21, "#fff")}
        <text
          data-claude-text-id="house-word"
          x="184"
          y="163"
          fontSize="14"
          fontWeight="700"
          fill="#fff"
        >
          House
        </text>
        <rect
          x="135"
          y="131"
          width="120"
          height="56"
          rx="18"
          fill="none"
          stroke={GOLD}
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
      </g>
    </g>
  </svg>
);

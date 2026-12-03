/* @base */
/* @room */
/* @shelf */
export default () => (
  <svg
    viewBox="0 0 420 906"
    role="img"
    aria-label="House on the fourth corner of the stage"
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
      A. The fourth corner of the stage
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      Round, in Liana's berry. Nothing else moves.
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
      <g data-claude-anchor="house-button">
        <circle
          cx="300.5"
          cy="388"
          r="30"
          fill="none"
          stroke={GOLD}
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
        {round(278.5, 365, BERRY, BERRY_EDGE, BERRY)}
        {ic(DOLLHOUSE, 289.5, 376, 22, "#fff")}
      </g>
      {tabs()}
      <text
        data-claude-text-id="tab-walls"
        x="38.2"
        y="470"
        fontSize="10.5"
        textAnchor="middle"
        fill={DIM}
      >
        Walls
      </text>
      <text
        data-claude-text-id="tab-rug"
        x="90.5"
        y="470"
        fontSize="10.5"
        textAnchor="middle"
        fill={DIM}
      >
        Rug
      </text>
      <text
        data-claude-text-id="tab-window"
        x="142.8"
        y="470"
        fontSize="10.5"
        textAnchor="middle"
        fill={DIM}
      >
        Window
      </text>
      <text
        data-claude-text-id="tab-wall"
        x="195.1"
        y="470"
        fontSize="10.5"
        textAnchor="middle"
        fill={DIM}
      >
        Wall
      </text>
      <text
        data-claude-text-id="tab-furniture"
        x="247.4"
        y="470"
        fontSize="10.5"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        Furniture
      </text>
      <text
        data-claude-text-id="tab-corner"
        x="299.7"
        y="470"
        fontSize="10.5"
        textAnchor="middle"
        fill={DIM}
      >
        Corner
      </text>
      <text
        data-claude-text-id="tab-above"
        x="352"
        y="470"
        fontSize="10.5"
        textAnchor="middle"
        fill={DIM}
      >
        Above
      </text>
      <text
        data-claude-text-id="thing"
        x="12"
        y="513"
        fontSize="15"
        fontWeight="700"
        fill={INK}
      >
        Sofa
      </text>
      <text data-claude-text-id="style" x="48" y="513" fontSize="15" fill={DIM}>
        Cozy
      </text>
      <text
        data-claude-text-id="dye"
        x="12"
        y="590"
        fontWeight="700"
        fill={INK}
      >
        Teal
      </text>
      {swatches()}
      {tiles()}
      {things()}
      <text
        data-claude-text-id="tile-nothing"
        x="54.7"
        y="710"
        fontSize="13"
        textAnchor="middle"
        fill={INK}
      >
        Nothing
      </text>
      <text
        data-claude-text-id="tile-sofa"
        x="148.2"
        y="710"
        fontSize="13"
        fontWeight="700"
        textAnchor="middle"
        fill={INK}
      >
        Sofa
      </text>
      <text
        data-claude-text-id="tile-bed"
        x="241.7"
        y="710"
        fontSize="13"
        textAnchor="middle"
        fill={INK}
      >
        Bed
      </text>
      <text
        data-claude-text-id="tile-loom"
        x="335.2"
        y="710"
        fontSize="13"
        textAnchor="middle"
        fill={INK}
      >
        Loom
      </text>
      {bar(
        false,
        <g>
          <circle cx="72" cy="814.5" r="11" fill={BERRY} />
          <path
            d="M61.5 812a10.5 10.5 0 0 1 21 0q-5-4-10.5-1q-5.500-3-10.500 1z"
            fill={BERRY_DEEP}
          />
          <circle cx="76" cy="803" r="3" fill={TEAL} />
        </g>,
      )}
    </g>
  </svg>
);

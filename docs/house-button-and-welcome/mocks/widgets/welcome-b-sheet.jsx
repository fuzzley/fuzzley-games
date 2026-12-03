/* @base */
/* @liana */
/* @room */
/* @door */
export default () => (
  <svg
    viewBox="0 0 420 906"
    role="img"
    aria-label="Liana asks where to start, on a sheet under the fuzzball"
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
      2. A sheet that leaves the fuzzball in view
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      Rises from the bottom, as a visitor's arrival does.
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
      {behind(0.45)}
      <g data-claude-anchor="sheet">
        {patch(12, 462, 366, 366, BERRY_EDGE, "#d01f5d", BERRY_TINT)}
        {liana(76, 470, 118, false)}
        <text
          data-claude-text-id="who"
          x="148"
          y="488"
          fontWeight="600"
          fill={DIM}
        >
          Liana
        </text>
        <text
          data-claude-text-id="hello-a"
          x="148"
          y="510"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Hi, I'm Liana.
        </text>
        <text
          data-claude-text-id="hello-b"
          x="148"
          y="532"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Welcome to my house!
        </text>
        <text data-claude-text-id="ask" x="30" y="572" fontSize="14" fill={DIM}>
          What would you like to do first?
        </text>
      </g>
      <g data-claude-anchor="choice-door">
        {choice(28, 584, 334, 82)}
        {door(40, 595, 60)}
        {fillets(40, 595, 60, 8, WELL)}
        <text
          data-claude-text-id="door-title"
          x="114"
          y="620"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Grant wishes
        </text>
        <text data-claude-text-id="door-a" x="114" y="641" fill={DIM}>
          Visitors come to the door with 3 wishes.
        </text>
      </g>
      <g data-claude-anchor="choice-play">
        {choice(28, 678, 334, 82)}
        {room(40, 689, 60)}
        {fuzz(70, 736, 8, BLUE)}
        {fillets(40, 689, 60, 8, WELL)}
        <text
          data-claude-text-id="play-title"
          x="114"
          y="714"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Just play
        </text>
        <text data-claude-text-id="play-a" x="114" y="735" fill={DIM}>
          Dress up and decorate. Anything goes.
        </text>
      </g>
      <g data-claude-anchor="hint">
        <circle cx="84" cy="790" r="12" fill={BERRY} />
        {ic(DOLLHOUSE, 77, 783, 14, "#fff")}
        <text data-claude-text-id="hint" x="104" y="794" fill={DIM}>
          Tap House any time to change rooms.
        </text>
      </g>
    </g>
  </svg>
);

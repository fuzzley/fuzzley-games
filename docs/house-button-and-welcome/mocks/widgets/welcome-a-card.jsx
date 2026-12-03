/* @base */
/* @liana */
/* @room */
/* @door */
export default () => (
  <svg
    viewBox="0 0 420 906"
    role="img"
    aria-label="Liana asks where to start, on a card with two pictures"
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
      1. A card with two pictures to tap
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      In the middle, sewn in Liana's berry like the house card.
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
      {behind(0.85)}
      <g data-claude-anchor="card">
        {patch(20, 206, 350, 446, BERRY_EDGE, "#d01f5d", BERRY_TINT)}
        {liana(195, 204, 150, false)}
        <text
          data-claude-text-id="who"
          x="195"
          y="300"
          textAnchor="middle"
          fontWeight="600"
          fill={DIM}
        >
          Liana
        </text>
        <text
          data-claude-text-id="hello"
          x="195"
          y="324"
          textAnchor="middle"
          fontSize="16"
          fontWeight="700"
          fill={INK}
        >
          Hi, I'm Liana. Welcome to my house!
        </text>
        <text
          data-claude-text-id="ask"
          x="195"
          y="348"
          textAnchor="middle"
          fontSize="14"
          fill={DIM}
        >
          What would you like to do first?
        </text>
      </g>
      <g data-claude-anchor="choice-door">
        {choice(36, 366, 151, 206)}
        {door(52, 380, 119)}
        {fillets(52, 380, 119, 10, WELL)}
        <text
          data-claude-text-id="door-title"
          x="111.500"
          y="522"
          textAnchor="middle"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Grant wishes
        </text>
        <text
          data-claude-text-id="door-a"
          x="111.500"
          y="541"
          textAnchor="middle"
          fontSize="11.500"
          fill={DIM}
        >
          Visitors come to the door
        </text>
        <text
          data-claude-text-id="door-b"
          x="111.500"
          y="556"
          textAnchor="middle"
          fontSize="11.500"
          fill={DIM}
        >
          with 3 wishes each.
        </text>
      </g>
      <g data-claude-anchor="choice-play">
        {choice(203, 366, 151, 206)}
        {room(219, 380, 119)}
        {fuzz(278.5, 473, 16, BLUE)}
        {fillets(219, 380, 119, 10, WELL)}
        <text
          data-claude-text-id="play-title"
          x="278.500"
          y="522"
          textAnchor="middle"
          fontSize="15"
          fontWeight="700"
          fill={INK}
        >
          Just play
        </text>
        <text
          data-claude-text-id="play-a"
          x="278.500"
          y="541"
          textAnchor="middle"
          fontSize="11.500"
          fill={DIM}
        >
          Dress up and decorate.
        </text>
        <text
          data-claude-text-id="play-b"
          x="278.500"
          y="556"
          textAnchor="middle"
          fontSize="11.500"
          fill={DIM}
        >
          Anything goes.
        </text>
      </g>
      <g data-claude-anchor="hint">
        <circle cx="84" cy="606" r="12" fill={BERRY} />
        {ic(DOLLHOUSE, 77, 599, 14, "#fff")}
        <text data-claude-text-id="hint" x="104" y="610" fill={DIM}>
          Tap House any time to change rooms.
        </text>
      </g>
    </g>
  </svg>
);

/* @base */
/* @liana */
const tile = (cx, t, c) =>
  t > 0 ? (
    <g
      transform={`translate(${cx} 362) scale(${t}) translate(${-cx} -362)`}
      opacity={t < 1 ? 0.55 : 1}
    >
      <rect
        x={cx - 76}
        y="296"
        width="152"
        height="136"
        rx="16"
        fill="#12171c"
      />
      <rect
        x={cx - 76}
        y="292"
        width="152"
        height="136"
        rx="16"
        fill={WELL}
        stroke={BTN_LINE}
      />
      <rect x={cx - 60} y="306" width="120" height="76" rx="10" fill={c} />
      <rect x={cx - 44} y="396" width="88" height="12" rx="6" fill={INK} />
    </g>
  ) : null;
const mini = (x, y, lift, fade, hop, words, t1, t2, glad) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="190" height="236" rx="14" fill="#0b1120" />
    <g transform="translate(7 0) scale(.5)">
      <g opacity={fade}>
        {patch(1, 140 + lift, 350, 306, BERRY_EDGE, "#d01f5d", BERRY_TINT)}
      </g>
      {hop === null ? null : liana(176, 140 + lift - hop, 150, glad)}
      {words ? (
        <g>
          <rect x="66" y="236" width="220" height="14" rx="7" fill={INK} />
          <rect x="96" y="262" width="160" height="10" rx="5" fill={DIM} />
        </g>
      ) : null}
      {tile(92, t1, TEAL)}
      {tile(260, t2, BLUE)}
    </g>
  </g>
);
export default () => (
  <svg
    viewBox="0 0 420 660"
    role="img"
    aria-label="How Liana and her welcome move, in four moments"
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
      How the welcome moves, in four moments
    </text>
    <text
      data-claude-text-id="sub"
      x="15"
      y="40"
      fontSize="12"
      fill="var(--cds-text-secondary)"
    >
      Under a second from the page dimming to both choices in place.
    </text>
    <g data-claude-anchor="moment-1">
      {mini(15, 52, 22, 0.4, null, false, 0, 0, false)}
      <path
        d="M110 218v-22M103 203l7-8 7 8"
        fill="none"
        stroke={GOLD}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        data-claude-text-id="m1-when"
        x="15"
        y="306"
        fontWeight="700"
        fill="var(--cds-text-primary)"
      >
        0.0 s
      </text>
      <text
        data-claude-text-id="m1-what"
        x="15"
        y="323"
        fill="var(--cds-text-secondary)"
      >
        The page dims. The card rises.
      </text>
    </g>
    <g data-claude-anchor="moment-2">
      {mini(215, 52, 0, 1, 34, false, 0, 0, false)}
      <path
        d="M268 132q-8 8-4 20M352 132q8 8 4 20"
        fill="none"
        stroke={GOLD}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <text
        data-claude-text-id="m2-when"
        x="215"
        y="306"
        fontWeight="700"
        fill="var(--cds-text-primary)"
      >
        0.2 s
      </text>
      <text
        data-claude-text-id="m2-what"
        x="215"
        y="323"
        fill="var(--cds-text-secondary)"
      >
        Liana hops up over the edge.
      </text>
    </g>
    <g data-claude-anchor="moment-3">
      {mini(15, 344, 0, 1, 0, true, 1, 0.7, false)}
      <text
        data-claude-text-id="m3-when"
        x="15"
        y="598"
        fontWeight="700"
        fill="var(--cds-text-primary)"
      >
        0.6 s
      </text>
      <text
        data-claude-text-id="m3-what"
        x="15"
        y="615"
        fill="var(--cds-text-secondary)"
      >
        Her words, then each choice.
      </text>
    </g>
    <g data-claude-anchor="moment-4">
      {mini(215, 344, 0, 1, 8, true, 1, 1, true)}
      <circle
        cx="268"
        cy="517"
        r="17"
        fill="none"
        stroke={GOLD}
        strokeWidth="2.500"
      />
      <circle cx="268" cy="517" r="6" fill={GOLD} />
      <text
        data-claude-text-id="m4-when"
        x="215"
        y="598"
        fontWeight="700"
        fill="var(--cds-text-primary)"
      >
        A tap
      </text>
      <text
        data-claude-text-id="m4-what"
        x="215"
        y="615"
        fill="var(--cds-text-secondary)"
      >
        She beams. The card closes.
      </text>
    </g>
    <text
      data-claude-text-id="less"
      x="15"
      y="646"
      fill="var(--cds-text-secondary)"
    >
      With Less motion on, nothing hops or pops. The card fades in.
    </text>
  </svg>
);

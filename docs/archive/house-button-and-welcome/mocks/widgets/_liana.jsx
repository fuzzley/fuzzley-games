const bow = (x, y, s, a) => (
  <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
    <path
      d="M0 -2C-10 -20 -20 -15.2 -20 -2C-20 11.2 -10 16 0 -2ZM0 -2C10 -20 20 -15.2 20 -2C20 11.2 10 16 0 -2Z"
      fill={TEAL}
    />
    <rect x="-4" y="-9.4" width="8" height="14.9" rx="2.8" fill={TEAL_DEEP} />
  </g>
);
const liana = (cx, cy, s, glad) => (
  <g transform={`translate(${cx} ${cy}) scale(${s / 256})`}>
    {bumps(0, 0, 98.5, 17, BERRY, 0, 20)}
    <circle r="100" fill={BERRY} />
    {bumps(0, 0, 98.5, 18, BERRY_DEEP, -162, 9)}
    <path
      d="M-97.8-20.8A100 100 0 0 1 97.8-20.8Q86-10 58-40Q42-26 20-50Q0-27-20-50Q-42-26-58-40Q-86-10-97.8-20.8Z"
      fill={BERRY_DEEP}
    />
    <ellipse cx="-58" cy="34" rx="13.5" ry="9" fill={PINK} />
    <ellipse cx="58" cy="34" rx="13.5" ry="9" fill={PINK} />
    {glad ? (
      <path
        d="M-42 12q16-22 32 0M10 12q16-22 32 0"
        fill="none"
        stroke={EYE}
        strokeWidth="7"
        strokeLinecap="round"
      />
    ) : (
      <g>
        <ellipse cx="-26.4" cy="6" rx="15.6" ry="20.4" fill={EYE} />
        <ellipse cx="26.4" cy="6" rx="15.6" ry="20.4" fill={EYE} />
        <circle cx="-21.8" cy="-2.4" r="5.3" fill="#fff" />
        <circle cx="31" cy="-2.4" r="5.3" fill="#fff" />
        <path
          d="M-33.8-9.6l-4.4-6.8M-38.4-3.5l-7.1-4M-40.4 4.7l-8.2-.5M33.8-9.6l4.4-6.8M38.4-3.5l7.1-4M40.4 4.7l8.2-.5"
          fill="none"
          stroke={EYE}
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    )}
    <path
      d="M-93.1-18.3l-9.1 1.7M-110.5-16.2l3.8 8.5M-108.1 16.7l-8.4 3.9M-124.4 23l5.6 7.4M-115.2 54.8l-7.7 5.3M-130.3 63.6l6.7 6.4M-117.3 94.1l-7.2 5.9M-131.6 104l7.1 6M93.1-18.3l9.2 1.7M110.5-16.2l-3.8 8.5M108.1 16.7l8.4 3.9M124.4 23l-5.6 7.4M115.2 54.8l7.7 5.3M130.3 63.6l-6.7 6.4M117.3 94.1l7.2 5.9M131.6 104l-7.1 6"
      fill="none"
      stroke={BERRY_DEEP}
      strokeWidth="17"
      strokeLinecap="round"
    />
    <path
      d="M-101.7-1.3l-8.9 2.8M-118.7 3l4.9 8M-112.5 35.5l-8 4.7M-128.2 43.2l6.3 6.9M-116.7 74.3l-7.4 5.7M-131.3 83.8l7 6.2M101.7-1.3l8.9 2.8M118.7 3l-4.9 8M112.5 35.5l8 4.7M128.2 43.2l-6.3 6.9M116.7 74.3l7.4 5.7M131.3 83.8l-7 6.2"
      fill="none"
      stroke={PINK}
      strokeWidth="17"
      strokeLinecap="round"
    />
    <path
      d="M-124.5 111.5l7.4 15.3M-124.5 111.5v17M-124.5 111.5l-7.5 15.3M124.5 111.5l7.5 15.3M124.5 111.5v17M124.5 111.5l-7.4 15.3"
      fill="none"
      stroke={BERRY}
      strokeWidth="10.9"
      strokeLinecap="round"
    />
    {bow(-124.5, 111.5, 1, 0)}
    {bow(124.5, 111.5, 1, 0)}
    {bow(40, -104, 1.65, 16)}
  </g>
);

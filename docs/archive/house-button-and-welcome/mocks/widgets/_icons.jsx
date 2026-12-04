const at = (x, y, s) => `translate(${x} ${y}) scale(${s / 24})`;
const iSewn = (x, y, s, c, hole) => (
  <g transform={at(x, y, s)}>
    <path d="M12 2.600 22 11.600h-2.600v9.200H4.600v-9.200H2z" fill={c} />
    <path
      d="M12 6.600 7.100 11v7.300h9.800V11z"
      fill="none"
      stroke={hole}
      strokeWidth="1.300"
      strokeDasharray="1.900 1.500"
    />
  </g>
);
const iBow = (x, y, s, c, b) => (
  <g transform={at(x, y, s)}>
    <path
      d="M12 7.500 3.500 14.500M12 7.500l8.500 7M6 13v7.500h12V13M10.300 20.500v-4h3.400v4"
      fill="none"
      stroke={c}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 5.200C9.300 1.400 5.800 2.500 5.800 5.200S9.300 9 12 5.200zM12 5.200c2.700-3.800 6.200-2.700 6.200 0S14.700 9 12 5.200z"
      fill={b}
    />
    <circle cx="12" cy="5.200" r="1.500" fill={c} />
  </g>
);
const iFuzz = (x, y, s, c, hole) => (
  <g transform={at(x, y, s)}>
    <path
      d="M3 11 12 3.500l9 7.500"
      fill="none"
      stroke={c}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {bumps(12, 15.5, 4.9, 1.5, c, 0, 20)}
    <circle cx="12" cy="15.500" r="5" fill={c} />
    <circle cx="10.300" cy="15" r="1" fill={hole} />
    <circle cx="13.700" cy="15" r="1" fill={hole} />
  </g>
);

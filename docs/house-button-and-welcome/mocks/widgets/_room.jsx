const room = (x, y, w) => (
  <g transform={`translate(${x} ${y}) scale(${w / 400})`}>
    <rect width="400" height="292" fill="#286670" />
    {Array.from({ length: 10 }, (_, i) => (
      <rect key={i} x={10 + i * 40} width="20" height="280" fill="#397a81" />
    ))}
    <rect y="275" width="400" height="17" fill="#397a81" />
    <rect y="290" width="400" height="110" fill="#725d55" />
    <path
      d="M0 312h400M0 334h400M0 356h400M0 378h400M130 290v22M330 290v22M50 312v22M240 312v22M160 334v22M360 334v22M80 356v22M280 356v22"
      stroke="#544948"
      strokeWidth="2"
    />
    <rect x="50" y="54" width="84" height="92" rx="5" fill="#f3e6c8" />
    <rect x="57" y="61" width="70" height="78" rx="2" fill="#3b3f80" />
    <path d="M92 61v78M57 100h70" stroke="#f3e6c8" strokeWidth="5" />
    <path
      d="M40 46h104v10H40zM44 56h36q-2 60-34 96zM140 56h-36q2 60 34 96z"
      fill={CORAL}
    />
    <path d="M200 0v62" stroke="#b79d3e" strokeWidth="4" />
    <path d="M162 96a38 34 0 0 1 76 0z" fill="#f2cb44" />
    <circle cx="200" cy="102" r="8" fill="#fff6c9" />
    <rect x="252" y="58" width="84" height="98" rx="8" fill="#f2cb44" />
    <rect x="262" y="68" width="64" height="78" rx="3" fill="#f4ecc6" />
    {fuzz(294, 104, 24, "#b388ff")}
    <ellipse cx="200" cy="356" rx="130" ry="36" fill={CORAL} />
    <ellipse cx="200" cy="356" rx="100" ry="26" fill="#fbe3d3" />
    <ellipse cx="200" cy="356" rx="70" ry="17" fill="#c0625e" />
    <rect x="14" y="250" width="116" height="92" rx="20" fill={TEAL} />
    <rect x="4" y="290" width="34" height="66" rx="15" fill={TEAL} />
    <rect x="106" y="290" width="34" height="66" rx="15" fill={TEAL} />
    <rect x="36" y="298" width="72" height="30" rx="10" fill="#9be4db" />
    <path d="M348 268v102" stroke="#a9b6c6" strokeWidth="7" />
    <rect x="326" y="366" width="44" height="12" rx="6" fill="#a9b6c6" />
    <path d="M330 200h36l14 72h-64z" fill="#f2cb44" />
  </g>
);

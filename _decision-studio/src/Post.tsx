// The three tiny ex libris prints share one set of inks and a circular horizon.
export function Vignette({ n }: { n: number }) {
  return (
    <svg
      className="vignette"
      viewBox="0 0 150 100"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={"edge" + n}>
          <circle cx="75" cy="51" r="44" />
        </clipPath>
      </defs>
      <circle cx="75" cy="51" r="44" fill="var(--sky)" />
      <g clipPath={`url(#edge${n})`}>
        <circle
          fill="var(--sun)"
          r={n === 1 ? 29 : 15}
          cx={[94, 75, 57][n]}
          cy={n === 1 ? 46 : 39}
        />
        <path
          d="M4 52Q20 49 35 40T65 51L82 60Q96 48 110 48T154 38V100H0"
          fill="var(--hill)"
          opacity=".33"
        />
        <path
          d="M0 66Q26 57 58 63T108 57T152 61V99H0"
          fill="var(--hill)"
          opacity=".66"
        />
        <path fill="var(--hill)" d="M0 69H150V100H0Z" />
        <path
          d="M30 74H62M43 83H58M62 89H82M87 77H112M90 81H99M63 71H71M49 78H52M78 86H94"
          stroke="var(--paper)"
          opacity=".87"
        />
        {n === 0 ? (
          <g fill="var(--wood)">
            <path d="M18 64L39 63 53 59 62 61 75 62 95 75H26Z" />
            <path
              d="M57 65L60 30H73L78 67Z"
              fill="#fff8dd"
              stroke="var(--wood)"
              strokeWidth="1.2"
            />
            <path
              d="M57 55L76 47V54L57 63ZM59 41L74 35V41L58 48Z"
              fill="var(--paint)"
            />
            <path d="M58 22L66 15 75 22ZM55 31H78V34H55Z" />
            <path
              d="M60 22H73V31H60Z"
              stroke="var(--wood)"
              strokeWidth="2"
              fill="#ffe094"
            />
            <path
              d="M66 22V31M66 15V12M56 31V27H77V31"
              fill="none"
              stroke="var(--wood)"
            />
            <path d="M64 66V61q3-4 6 0V66" />
            <path d="M35 56l7-16 7 16H46l5 5H33l5-5ZM43 59l9-11 5 11Z" />
          </g>
        ) : n === 1 ? (
          <g fill="var(--wood)">
            <rect x="73.5" y="18" width="3" height="59" rx="1.5" />
            <path d="M58 79L64 73 72 71H78L86 73 92 79Z" />
            <circle cx="75" cy="16" r="4" />
            <g className="beam">
              <path
                d="M46 29Q48 25 75 26T104 29"
                stroke="var(--wood)"
                strokeWidth="3"
                fill="none"
              />
              {[46, 104].map((x) => (
                <g key={x} transform={`translate(${x},29)`}>
                  <path
                    d="M-14 25L0 0 14 25"
                    fill="none"
                    strokeWidth="1.4"
                    stroke="var(--wood)"
                  />
                  <path
                    d="M-16 24Q0 47 16 24Z"
                    fill="var(--paint)"
                    stroke="var(--wood)"
                  />
                  <circle r="2.5" />
                </g>
              ))}
            </g>
            <circle cx="75" cy="26" r="5" />
            <circle cx="75" cy="26" r="2.5" fill="#fff0a7" />
          </g>
        ) : (
          <g className="tacking">
            <path d="M77 22V69" stroke="var(--wood)" strokeWidth="2" />
            <path d="M75 26Q71 49 49 62L75 60Z" fill="#fffbe9" />
            <path d="M80 34L99 62 80 61Z" fill="var(--paint)" />
            <path d="M48 65Q71 69 102 65L92 74H57Z" fill="var(--wood)" />
            <path d="M78 20L94 23 78 28Z" fill="var(--paint)" />
          </g>
        )}
      </g>
      <g fill="none" stroke="var(--wood)" strokeWidth="1.45">
        <path d="M91 18Q95 16 97 20Q98 16 103 15M108 26Q111 25 113 28Q114 25 117 25" />
        <path
          opacity=".52"
          d="M22 36H48M34 32H53M18 39H25M110 42H135M116 38H128"
        />
      </g>
    </svg>
  );
}

export function Sealed() {
  return (
    <div className="airmail" aria-hidden="true">
      <i className="flap" />
      <i className="notelet" />
      <i className="pocket" />
      <b>✦</b>
    </div>
  );
}
export function Postmark() {
  return (
    <svg
      className="postmark"
      viewBox="0 0 151 78"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
    >
      <circle cx="107" cy="39" r="34.5" strokeWidth="1.7" />
      <circle cx="107" cy="39" r="30" strokeDasharray="2 2" />
      <circle cx="107" cy="39" r="21.5" />
      <path
        d="M107 23L111 35 124 39 111 43 107 55 103 43 90 39 103 35Z"
        strokeWidth="1.3"
      />
      <path
        fill="currentColor"
        d="M107 23V39H111ZM124 39H107V43ZM107 55V39H103ZM90 39H107V35Z"
      />
      {[26, 33, 40, 47, 54].map((y) => (
        <path
          key={y}
          d={`M2 ${y}c20 -12 28 11 47 1S77 ${y + 8} 90 ${y}`}
          strokeWidth="1.25"
        />
      ))}
    </svg>
  );
}

// A library book and loose comparison sheets, drawn at their final scale.
export function Notebook() {
  return (
    <svg
      viewBox="0 0 190 104"
      aria-hidden="true"
      className="desk-book"
      fill="none"
      strokeLinejoin="round"
    >
      <ellipse cx="94" cy="85" rx="69" ry="9" fill="#46301d" opacity=".12" />
      <path
        d="M5 57h16m-10 5h16m120-34h28m-11 4h19"
        stroke="#cb9b56"
        opacity=".62"
      />
      <g transform="rotate(-11 76 44)">
        <rect x="38" y="12" width="89" height="76" rx="5" fill="#183b37" />
        <rect x="39" y="75" width="87" height="11" rx="4" fill="#d2a25d" />
        <rect x="41" y="76" width="82" height="8" rx="3" fill="#f4e2b7" />
        <path d="M45 79H123M45 82H123" stroke="#cca458" opacity=".6" />
        <rect
          x="38"
          y="10"
          width="89"
          height="68"
          rx="4"
          fill="#376959"
          stroke="#205046"
        />
        <path d="M49 11V78M52 11V78" stroke="#22493f" />
        <rect x="58" y="16" width="64" height="56" rx="2" stroke="#d6b374" />
        <circle cx="90" cy="44" r="15" stroke="#d8b97d" />
        <circle cx="90" cy="44" r="18" stroke="#d8b97d" strokeDasharray="1 3" />
        <path
          fill="#f1cf8c"
          d="M90 30L93 41 104 44 93 47 90 58 87 47 76 44 87 41Z"
        />
        <path d="M66 78V95L72 89 78 95V78" fill="#c16a45" />
      </g>
      <g className="flyleaf">
        <g transform="rotate(12 128 60)">
          <path d="M105 20h46v63H105Z" fill="#f1c98b" stroke="#b88343" />
          <path d="M100 24h45v63H100Z" fill="#fffced" stroke="#ceaa70" />
          <path
            d="M107 35h20M107 43h31m-31 6h30m-30 6h24"
            stroke="#669089"
            strokeWidth="1.5"
          />
          <path
            d="M117 69Q133 56 123 68T137 65"
            stroke="#83552e"
            strokeWidth="1.6"
          />
          <path
            d="M131 25v10q4 5 5 0V19q-5-8-9 0v5"
            stroke="#d4a75c"
            strokeWidth="2.6"
          />
        </g>
      </g>
      <g transform="translate(168 36) rotate(28)">
        <rect width="7" height="57" rx="3.5" fill="#b57834" />
        <rect x="1.2" width="4.7" height="56" rx="3" fill="#e2b161" />
        <path d="M0 53L3.5 65 7 53Z" fill="#f0d8a1" />
        <path d="M2 61L3.5 65 5 61Z" fill="#285044" />
        <path d="M0 8H7" stroke="#9c5b2f" strokeWidth="2" />
      </g>
    </svg>
  );
}

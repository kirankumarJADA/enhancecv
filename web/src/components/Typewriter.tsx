import './Typewriter.css';

export default function Typewriter() {
  return (
    <svg
      className="typewriter"
      aria-hidden="true"
      viewBox="0 0 540 475"
      fill="#192343"
      stroke="#192343"
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="273" cy="448" rx="213" ry="10" stroke="none" opacity=".14" />
      <g transform="rotate(4 270 235)">
        <path d="M65 184H39v-46H8v-12h44v46h25" fill="#ffb845" />
        <rect x="80" y="195" width="380" height="250" rx="22" />
        <g className="carriage">
          <rect x="49" y="181" width="442" height="41" rx="9" />
          <path fill="white" d="M117 202V28Q117 17 127 17H398L423 42V202Z" />
          <path d="M398 17V43H423" fill="#d5dfff" />
          <text
            x="146"
            y="66"
            stroke="none"
            fontFamily="Georgia,serif"
            fontWeight="bold"
            fontSize="31"
          >
            Alex Morgan
          </text>
          <text
            x="148"
            y="86"
            stroke="none"
            fontSize="12"
            letterSpacing="2"
            fontWeight="800"
          >
            PRODUCT DESIGNER
          </text>
          <path d="M148 102H390" strokeWidth="2" />
          <path d="M149 120h64M149 172h64" strokeWidth="7" stroke="#254de4" />
          <path d="M149 135h223M149 147h153" stroke="#9ca7be" strokeWidth="5" />
          <path className="typed-line" d="M149 187h205" strokeWidth="5" />
          <path
            d="M365 59l9 9 19-22"
            fill="none"
            stroke="#254de4"
            strokeWidth="5"
          />
          <path d="M78 200h384" stroke="#e6e9ef" strokeWidth="7" />
          {[35, 477].map((x) => (
            <rect
              key={x}
              x={x}
              y="184"
              width="28"
              height="35"
              rx="7"
              fill="#ffb845"
            />
          ))}
        </g>
        <path
          d="M90 216H450Q468 216 471 235L493 396V417Q493 435 473 435H67Q47 435 47 417V396L69 235Q72 216 90 216Z"
          fill="#1935a7"
        />
        <path
          d="M90 216H450Q468 216 471 235L493 396Q493 411 475 411H65Q47 411 47 396L69 235Q72 216 90 216Z"
          fill="#365dff"
        />
        <path d="M186 217Q270 322 354 217Z" />
        {Array.from({ length: 15 }, (_, i) => (
          <path
            key={i}
            d="M270 233v26"
            transform={'rotate(' + (i - 7) * 10 + ' 270 204)'}
            stroke="#f7f5ed"
            strokeWidth="2"
          />
        ))}
        <path d="M255 208h30l-6 17h-18Z" fill="#ffb845" />
        <text
          x="96"
          y="253"
          fill="white"
          stroke="none"
          fontSize="20"
          fontFamily="Georgia,serif"
          fontStyle="italic"
        >
          Curevo
        </text>
        <path d="M388 244h48" strokeWidth="8" />
        <circle cx="419" cy="244" r="9" fill="#ffb845" />
        <path d="M108 277H432L455 394H85Z" />
        {[10, 9, 10].map((n, row) =>
          Array.from({ length: n }, (_, i) => (
            <g
              key={row + '-' + i}
              transform={
                'translate(' +
                (270 + (i - (n - 1) / 2) * 33) +
                ' ' +
                (293 + row * 30) +
                ')'
              }
            >
              <rect
                className="type-key"
                style={{
                  animationDelay: ((i * 7 + row * 11) % 31) * -0.2 + 's',
                }}
                x="-14"
                y="-12"
                width="28"
                height="24"
                rx="9"
                fill={row === 2 && (i === 0 || i === 9) ? '#ffb845' : '#faf8ef'}
                strokeWidth="1"
              />
            </g>
          )),
        )}
        <rect x="169" y="373" width="202" height="17" rx="6" fill="#faf8ef" />
      </g>
      <path
        d="M478 42Q480 81 514 84Q480 87 478 126Q475 87 442 84Q475 81 478 42Z"
        fill="#ffbc41"
      />
      <path
        d="M50 72l22 12M81 40l9 23M43 111l26-2"
        stroke="#254de4"
        strokeWidth="6"
      />
    </svg>
  );
}

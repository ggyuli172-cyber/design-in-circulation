import { useLocation } from 'react-router-dom';

/**
 * 위에서 내려다본 "작업 중인 책상" 배경 (코드로 그린 SVG 일러스트)
 * - 배경색(#171615)은 거의 그대로, 그 위에 어둡고 채도 낮은 소품을 흩어 놓았습니다.
 * - 가운데는 비워 두고 가장자리에 물건이 몰려 있어 콘텐츠를 가리지 않습니다.
 * - HOME에서는 선명하게, 다른 페이지에서는 옅게 보입니다.
 */

const R = (seed: number) => {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
};

function Sheet({ x, y, w, h, r, tone = '#38332d', lines = 14, ring }: { x: number; y: number; w: number; h: number; r: number; tone?: string; lines?: number; ring?: [number, number] }) {
  const rnd = R(x * 7 + y);
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} filter="url(#desk-shadow)">
      <rect width={w} height={h} fill={tone} />
      <rect width={w} height={h} fill="url(#desk-paper)" opacity=".5" />
      {Array.from({ length: lines }, (_, i) => (
        <rect key={i} x={w * 0.1} y={h * 0.12 + i * (h * 0.76) / lines} width={w * (0.5 + rnd() * 0.32)} height={2.2} fill="#0d0c0b" opacity=".28" />
      ))}
      {ring && <circle cx={ring[0]} cy={ring[1]} r="44" fill="none" stroke="#3a2416" strokeWidth="5" opacity=".45" strokeDasharray="210 40" />}
    </g>
  );
}

function Pencil({ x, y, r, len = 330, color = '#5b3020' }: { x: number; y: number; r: number; len?: number; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} filter="url(#desk-shadow)">
      <rect width={len} height="14" fill={color} />
      <rect width={len} height="4" y="5" fill="#000" opacity=".18" />
      <polygon points={`${len},0 ${len + 34},7 ${len},14`} fill="#6b5a44" />
      <polygon points={`${len + 22},4.6 ${len + 34},7 ${len + 22},9.4`} fill="#1a1918" />
      <rect x="-22" width="22" height="14" fill="#55524c" />
      <rect x="-40" width="18" height="14" rx="3" fill="#5c3b3a" />
    </g>
  );
}

function Sticky({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} filter="url(#desk-shadow)">
      <rect width="120" height="120" fill={fill} />
      <rect width="120" height="24" fill="#000" opacity=".08" />
      <path d="M16 50 q 18 -10 32 0 t 32 0 t 26 0 M16 72 q 14 -8 28 0 t 30 2 M16 94 q 20 -8 40 0" fill="none" stroke="#111" strokeWidth="2.4" opacity=".4" strokeLinecap="round" />
    </g>
  );
}

function Clip({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) rotate(${r})`}
      d="M10 0 h44 a10 10 0 0 1 0 20 h-40 a6 6 0 0 1 0 -12 h34"
      fill="none"
      stroke="#5d5a55"
      strokeWidth="2.6"
      strokeLinecap="round"
      filter="url(#desk-shadow-sm)"
    />
  );
}

export function DeskBackground() {
  const { pathname } = useLocation();
  const rnd = R(42);
  const crumbs = Array.from({ length: 46 }, () => [rnd(), rnd(), rnd()]);
  const grain = Array.from({ length: 34 }, (_, i) => i);

  return (
    <div className={`desk ${pathname === '/' ? 'desk--home' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id="desk-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="-10" dy="14" stdDeviation="9" floodColor="#000" floodOpacity=".55" />
          </filter>
          <filter id="desk-shadow-sm" x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="-3" dy="4" stdDeviation="2" floodColor="#000" floodOpacity=".6" />
          </filter>
          <filter id="desk-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <radialGradient id="desk-lamp" cx="86%" cy="10%" r="62%">
            <stop offset="0" stopColor="#ffb873" stopOpacity=".2" />
            <stop offset=".45" stopColor="#ff9a55" stopOpacity=".06" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="desk-vignette" cx="50%" cy="50%" r="75%">
            <stop offset=".55" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".6" />
          </radialGradient>
          <linearGradient id="desk-paper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".12" />
            <stop offset="1" stopColor="#000" stopOpacity=".2" />
          </linearGradient>
          <radialGradient id="desk-cd" cx="50%" cy="50%" r="50%">
            <stop offset=".2" stopColor="#24252a" />
            <stop offset=".22" stopColor="#5a5c63" />
            <stop offset=".6" stopColor="#3a3c43" />
            <stop offset=".85" stopColor="#4d4448" />
            <stop offset="1" stopColor="#2c2d31" />
          </radialGradient>
        </defs>

        {/* 책상 상판 — 거의 같은 차콜, 아주 옅은 나뭇결 */}
        <rect width="1600" height="1000" fill="#171615" />
        {grain.map((i) => (
          <path
            key={i}
            d={`M-20 ${i * 30 + 6} C 400 ${i * 30 - 8}, 800 ${i * 30 + 14}, 1620 ${i * 30 + 2}`}
            fill="none"
            stroke={i % 3 ? '#1d1b19' : '#131211'}
            strokeWidth={i % 4 ? 1.2 : 3}
            opacity=".9"
          />
        ))}
        <line x1="0" y1="512" x2="1600" y2="518" stroke="#0e0d0c" strokeWidth="3" />

        {/* 키보드 — 위쪽 가장자리에서 일부만 */}
        <g transform="translate(250 -70) rotate(-6)" filter="url(#desk-shadow)">
          <rect width="560" height="190" rx="12" fill="#1f1d1b" />
          {Array.from({ length: 5 }, (_, r) =>
            Array.from({ length: 16 }, (_, c) => (
              <rect
                key={`${r}-${c}`}
                x={14 + c * 33.5}
                y={14 + r * 34}
                width="29"
                height="29"
                rx="4"
                fill={(r * 7 + c * 3) % 11 === 0 ? '#4e2a1b' : (r + c) % 5 === 0 ? '#3d3933' : '#292724'}
              />
            )),
          )}
        </g>

        {/* 왼쪽 위 — 흩어진 종이 더미 */}
        <Sheet x={-60} y={150} w={300} h={400} r={-14} tone="#2e2a25" />
        <Sheet x={-10} y={210} w={290} h={390} r={7} tone="#35302a" />
        <Sheet x={40} y={260} w={260} h={350} r={-4} tone="#3b352e" ring={[180, 260]} />
        <Clip x={150} y={250} r={-30} />

        {/* 스티커 메모 */}
        <Sticky x={880} y={-30} r={9} fill="#4d4426" />
        <Sticky x={980} y={10} r={-6} fill="#4b2a1c" />

        {/* 오른쪽 위 — 머그컵과 커피 자국 (조명 아래) */}
        <circle cx="1240" cy="250" r="46" fill="none" stroke="#3a2416" strokeWidth="5" opacity=".5" strokeDasharray="180 60" />
        <g transform="translate(1390 150)" filter="url(#desk-shadow)">
          <rect x="44" y="-16" width="52" height="32" rx="16" fill="none" stroke="#3a3632" strokeWidth="14" />
          <circle r="64" fill="#2c2926" />
          <circle r="64" fill="none" stroke="#4a453f" strokeWidth="6" />
          <circle r="50" fill="#100b08" />
          <ellipse cx="-14" cy="-16" rx="20" ry="9" fill="#fff" opacity=".07" transform="rotate(-35)" />
        </g>

        {/* 오른쪽 — 헤드폰 */}
        <g transform="translate(1560 470) rotate(18)" filter="url(#desk-shadow)">
          <path d="M-130 0 A 130 130 0 0 1 130 0" fill="none" stroke="#1d1b19" strokeWidth="22" strokeLinecap="round" />
          <ellipse cx="-130" cy="30" rx="44" ry="58" fill="#1a1817" />
          <ellipse cx="130" cy="30" rx="44" ry="58" fill="#1a1817" />
          <ellipse cx="-130" cy="30" rx="30" ry="42" fill="#242220" />
        </g>

        {/* 오른쪽 아래 — 노트, 카세트, CD */}
        <Sheet x={1250} y={620} w={330} h={430} r={12} tone="#332e28" lines={18} />
        <g transform="translate(1280 680) rotate(-8)" filter="url(#desk-shadow)">
          <rect width="210" height="134" rx="8" fill="#26241f" />
          <rect x="16" y="16" width="178" height="62" rx="4" fill="#3a352e" />
          <rect x="40" y="38" width="130" height="26" rx="13" fill="#141311" />
          <circle cx="62" cy="51" r="10" fill="#2c2a26" />
          <circle cx="148" cy="51" r="10" fill="#2c2a26" />
          <rect x="40" y="96" width="130" height="22" rx="3" fill="#1c1a18" />
        </g>
        <g transform="translate(1110 880)" filter="url(#desk-shadow)">
          <circle r="86" fill="url(#desk-cd)" />
          <circle r="18" fill="#171615" />
          <path d="M-60 -40 A 72 72 0 0 1 10 -72" fill="none" stroke="#7d6b8a" strokeWidth="6" opacity=".25" />
        </g>

        {/* 아래쪽 가운데 — 자, 연필, 구겨진 종이 */}
        <g transform="translate(520 900) rotate(-4)" filter="url(#desk-shadow)">
          <rect width="460" height="50" fill="#34312b" />
          {Array.from({ length: 46 }, (_, i) => (
            <rect key={i} x={10 + i * 9.8} y="0" width="1.4" height={i % 5 === 0 ? 18 : 10} fill="#111" opacity=".55" />
          ))}
        </g>
        <Pencil x={620} y={845} r={-12} />
        <Pencil x={880} y={960} r={-3} len={260} color="#22323f" />
        <g transform="translate(330 870)" filter="url(#desk-shadow)">
          <polygon points="-48,-10 -30,-44 6,-52 40,-34 52,-2 36,34 -4,50 -40,34" fill="#3a352e" />
          <path d="M-30 -44 L-4 -6 L40 -34 M-4 -6 L-40 34 M-4 -6 L36 34 M-4 -6 L52 -2" stroke="#1d1b18" strokeWidth="2" opacity=".6" fill="none" />
        </g>

        {/* 왼쪽 아래 — 펜, 테이프 조각, 종이 클립 */}
        <g transform="translate(60 760) rotate(28)" filter="url(#desk-shadow-sm)">
          <rect width="230" height="11" rx="5" fill="#121110" />
          <rect x="160" width="40" height="11" fill="#4f4c47" />
        </g>
        <rect x="190" y="660" width="110" height="30" fill="#c9bfa8" opacity=".09" transform="rotate(-18 245 675)" />
        <Clip x={110} y={900} r={12} />
        <Clip x={1180} y={420} r={64} />

        {/* 지우개 가루 */}
        {crumbs.map(([a, b, c], i) => (
          <circle key={i} cx={420 + a * 360} cy={760 + b * 110} r={1 + c * 2.2} fill="#4d4840" opacity=".5" />
        ))}

        {/* 화분 그림자 — 가장자리 */}
        <g filter="url(#desk-blur)" opacity=".7">
          <path d="M1600 1000 C 1480 900, 1420 820, 1380 700 C 1460 780, 1540 830, 1600 860 Z" fill="#050505" />
          <path d="M1600 760 C 1520 700, 1500 640, 1470 560 C 1530 620, 1580 650, 1600 660 Z" fill="#050505" />
          <path d="M0 0 C 120 60, 180 140, 220 240 C 140 170, 60 120, 0 110 Z" fill="#050505" />
        </g>

        {/* 조명 + 비네팅 */}
        <rect width="1600" height="1000" fill="url(#desk-lamp)" />
        <rect width="1600" height="1000" fill="url(#desk-vignette)" />
      </svg>
    </div>
  );
}

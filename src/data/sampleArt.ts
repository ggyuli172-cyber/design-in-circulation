// ─────────────────────────────────────────────
//  샘플 이미지 생성기 (DEMO 모드 전용)
//  외부 이미지/생성형 API 없이, 코드로 직접 그린 SVG 그래픽입니다.
//  실제 작품을 등록하면 이 파일은 사용되지 않습니다.
// ─────────────────────────────────────────────

const toUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Helvetica Neue', Arial, sans-serif";

/** 인쇄물 같은 거친 질감 */
const grainDefs = (id = 'g', freq = 0.85) =>
  `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="table" tableValues="0 .5"/></feComponentTransfer></filter>`;
const grainRect = (w: number, h: number, id = 'g', op = 0.35) =>
  `<rect width="${w}" height="${h}" filter="url(#${id})" opacity="${op}" style="mix-blend-mode:multiply"/>`;

const sampleTag = (x: number, y: number, fill: string) =>
  `<text x="${x}" y="${y}" font-family="${SANS}" font-size="13" letter-spacing="3" fill="${fill}" opacity=".75">SAMPLE · 임시 이미지</text>`;

// 시드 기반 난수 (매번 같은 그림이 나오도록)
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* ───────── 앨범 커버 아트 (600×600 내부 그래픽) ───────── */

type CoverFn = () => string;

const covers: Record<string, CoverFn> = {
  // 01 — 타이포그래피 중심 에디토리얼
  'night-market-type': () => `
    <rect width="600" height="600" fill="#EDE3CF"/>
    <g stroke="#1b1a18" stroke-width="1" opacity=".18">${Array.from({ length: 11 }, (_, i) => `<line x1="${i * 60}" y1="0" x2="${i * 60}" y2="600"/>`).join('')}</g>
    <circle cx="410" cy="250" r="150" fill="#E45C28"/>
    <text x="22" y="380" font-family="${SERIF}" font-size="380" font-weight="700" fill="#1b1a18" letter-spacing="-28">Nm</text>
    <rect x="0" y="470" width="600" height="2" fill="#1b1a18"/>
    <text x="30" y="515" font-family="${SERIF}" font-style="italic" font-size="44" fill="#1b1a18">Night Market Type</text>
    <text x="30" y="560" font-family="${SANS}" font-size="13" letter-spacing="4" fill="#1b1a18">VOL. 01 — TYPE SPECIMEN / EDITORIAL</text>
    <text x="440" y="60" font-family="${SANS}" font-size="12" letter-spacing="3" fill="#1b1a18">夜市 · 22:00</text>`,

  // 02 — 물결 패턴 브랜딩
  'tidal-index': () => {
    const lines = Array.from({ length: 26 }, (_, i) => {
      const y = 40 + i * 22;
      const a = 18 + (i % 5) * 4;
      return `<path d="M-20 ${y} C 120 ${y - a}, 220 ${y + a}, 320 ${y} S 520 ${y - a}, 640 ${y}" fill="none" stroke="#2F4E8C" stroke-width="${i % 3 === 0 ? 7 : 3}"/>`;
    }).join('');
    return `
    <rect width="600" height="600" fill="#D9DDE2"/>
    ${lines}
    <rect x="34" y="34" width="300" height="140" fill="#D9DDE2"/>
    <text x="48" y="104" font-family="${SERIF}" font-style="italic" font-size="66" fill="#172B52">Tidal</text>
    <text x="48" y="160" font-family="${SERIF}" font-size="52" fill="#172B52">Index</text>
    <circle cx="520" cy="520" r="44" fill="#F0E6D6" stroke="#172B52" stroke-width="2"/>
    <text x="520" y="525" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" fill="#172B52">TI—02</text>`;
  },

  // 03 — 유기적 형태 일러스트 / 패키지
  'moss-and-mineral': () => `
    <rect width="600" height="600" fill="#2D3727"/>
    <path d="M90 470 C 40 360, 130 250, 240 280 C 350 310, 300 120, 430 130 C 560 140, 590 330, 500 420 C 420 500, 210 560, 90 470 Z" fill="#7C9A55"/>
    <path d="M140 200 C 120 120, 220 70, 270 120 C 320 170, 260 240, 200 240 C 160 240, 150 225, 140 200 Z" fill="#D8A24A"/>
    <circle cx="430" cy="300" r="56" fill="#E9DFC8"/>
    <circle cx="300" cy="430" r="22" fill="#D8A24A"/>
    <path d="M60 80 Q 300 20 540 90" stroke="#E9DFC8" stroke-width="2" fill="none" stroke-dasharray="4 8"/>
    <text x="40" y="560" font-family="${SERIF}" font-size="48" fill="#E9DFC8">Moss <tspan font-style="italic">&amp;</tspan> Mineral</text>
    <text x="560" y="60" text-anchor="end" font-family="${SANS}" font-size="12" letter-spacing="3" fill="#E9DFC8">PACKAGING SERIES</text>`,

  // 04 — 하프톤 포스터
  'halftone-hours': () => {
    const r = rng(7);
    let dots = '';
    for (let y = 0; y < 24; y++) {
      for (let x = 0; x < 24; x++) {
        const cx = x * 25 + 12;
        const cy = y * 25 + 12;
        const d = Math.hypot(cx - 380, cy - 260) / 360;
        const rad = Math.max(0, 11 * (1 - d) + (r() - 0.5) * 1.2);
        if (rad > 0.6) dots += `<circle cx="${cx}" cy="${cy}" r="${rad.toFixed(1)}"/>`;
      }
    }
    return `
    <rect width="600" height="600" fill="#E8B735"/>
    <g fill="#1d1b18">${dots}</g>
    <circle cx="380" cy="260" r="120" fill="none" stroke="#E8B735" stroke-width="6"/>
    <line x1="380" y1="260" x2="380" y2="170" stroke="#E8B735" stroke-width="8"/>
    <line x1="380" y1="260" x2="440" y2="290" stroke="#E8B735" stroke-width="8"/>
    <rect x="0" y="440" width="600" height="160" fill="#E8B735"/>
    <text x="30" y="520" font-family="${SERIF}" font-size="76" fill="#1d1b18" letter-spacing="-2">Half-Tone</text>
    <text x="30" y="574" font-family="${SERIF}" font-style="italic" font-size="44" fill="#1d1b18">Hours</text>
    <text x="570" y="574" text-anchor="end" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#1d1b18">POSTER ×12</text>`;
  },

  // 05 — 접힌 종이 / UI
  'unfold-fold': () => `
    <rect width="600" height="600" fill="#B7A6DA"/>
    <polygon points="0,0 300,0 0,300" fill="#9C88C9"/>
    <polygon points="600,600 300,600 600,300" fill="#8771BC"/>
    <polygon points="300,0 600,0 600,300 300,300" fill="#CEC2E8"/>
    <polygon points="300,300 600,300 300,600" fill="#E9E3F4"/>
    <g fill="#2B2340">
      <rect x="352" y="60" width="200" height="16"/><rect x="352" y="92" width="140" height="10"/><rect x="352" y="112" width="160" height="10"/>
      <rect x="352" y="160" width="60" height="60"/><rect x="424" y="160" width="60" height="60" opacity=".5"/><rect x="496" y="160" width="60" height="60" opacity=".25"/>
    </g>
    <text x="40" y="420" font-family="${SERIF}" font-style="italic" font-size="84" fill="#2B2340">Unfold</text>
    <text x="40" y="500" font-family="${SERIF}" font-size="84" fill="#2B2340">/ Fold</text>
    <text x="40" y="560" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#2B2340">INTERFACE STUDY — MOBILE</text>`,

  // 06 — 동심원 모션
  'static-bloom': () => {
    const rings = Array.from({ length: 16 }, (_, i) =>
      `<circle cx="${300 + i * 6}" cy="${280 - i * 3}" r="${20 + i * 22}" fill="none" stroke="#D2452F" stroke-width="${i % 2 ? 2 : 6}" opacity="${1 - i * 0.045}"/>`,
    ).join('');
    return `
    <rect width="600" height="600" fill="#151413"/>
    ${rings}
    <circle cx="300" cy="280" r="40" fill="#D2452F"/>
    <text x="34" y="70" font-family="${SERIF}" font-size="56" fill="#F0E6D6">Static</text>
    <text x="34" y="126" font-family="${SERIF}" font-style="italic" font-size="56" fill="#F0E6D6">Bloom</text>
    <text x="566" y="570" text-anchor="end" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#F0E6D6">MOTION / 00:48</text>`;
  },
};

export const SAMPLE_COVER_IDS = Object.keys(covers);

const coverInner = (id: string) => (covers[id] || covers['night-market-type'])();

/** 정사각형 앨범 커버 */
export function sampleCover(id: string, size = 800): string {
  return toUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 600 600"><defs>${grainDefs()}</defs>${coverInner(id)}${grainRect(600, 600)}</svg>`);
}

/** 상세 페이지·갤러리용 샘플 이미지 — 가로형/세로형 다양한 비율 */
export type SampleVariant = 'poster' | 'spread' | 'detail' | 'sketch' | 'grid' | 'wide';

export function sampleImage(id: string, variant: SampleVariant, w: number, h: number, bg = '#2a2724'): string {
  const inner = coverInner(id);
  const nested = (x: number, y: number, s: number, extra = '') =>
    `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 600 600" ${extra}>${inner}</svg>`;
  let body = '';
  const m = Math.min(w, h);
  if (variant === 'poster') {
    const ph = h * 0.78;
    const pw = ph * 0.707;
    const x = (w - pw) / 2;
    const y = (h - ph) / 2;
    body = `<rect width="${w}" height="${h}" fill="${bg}"/>
      <rect x="${x + 14}" y="${y + 18}" width="${pw}" height="${ph}" fill="#000" opacity=".35"/>
      <rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="#EFE6D6"/>
      <svg x="${x}" y="${y}" width="${pw}" height="${pw}" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">${inner}</svg>
      <rect x="${x + 20}" y="${y + pw + 24}" width="${pw * 0.6}" height="8" fill="#1b1a18"/>
      <rect x="${x + 20}" y="${y + pw + 42}" width="${pw * 0.4}" height="6" fill="#1b1a18" opacity=".5"/>
      <rect x="${x + 20}" y="${y + pw + 56}" width="${pw * 0.45}" height="6" fill="#1b1a18" opacity=".5"/>`;
  } else if (variant === 'spread') {
    const sw = w * 0.84;
    const sh = sw / 2 / 0.72;
    const x = (w - sw) / 2;
    const y = (h - sh) / 2;
    body = `<rect width="${w}" height="${h}" fill="${bg}"/>
      <rect x="${x + 10}" y="${y + 16}" width="${sw}" height="${sh}" fill="#000" opacity=".35"/>
      <rect x="${x}" y="${y}" width="${sw}" height="${sh}" fill="#F1E9DA"/>
      <svg x="${x + sw / 2}" y="${y}" width="${sw / 2}" height="${sh}" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">${inner}</svg>
      ${Array.from({ length: 14 }, (_, i) => `<rect x="${x + sw * 0.06}" y="${y + sh * 0.2 + i * sh * 0.045}" width="${sw * (i % 4 === 3 ? 0.22 : 0.36)}" height="${Math.max(2, sh * 0.012)}" fill="#1b1a18" opacity=".55"/>`).join('')}
      <text x="${x + sw * 0.06}" y="${y + sh * 0.14}" font-family="${SERIF}" font-style="italic" font-size="${sh * 0.07}" fill="#1b1a18">Chapter</text>
      <line x1="${x + sw / 2}" y1="${y}" x2="${x + sw / 2}" y2="${y + sh}" stroke="#000" opacity=".25" stroke-width="3"/>`;
  } else if (variant === 'detail') {
    body = `<svg width="${w}" height="${h}" viewBox="120 120 300 ${(300 * h) / w}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
  } else if (variant === 'sketch') {
    const grid = Array.from({ length: Math.ceil(w / 40) }, (_, i) => `<line x1="${i * 40}" y1="0" x2="${i * 40}" y2="${h}"/>`).join('') +
      Array.from({ length: Math.ceil(h / 40) }, (_, i) => `<line x1="0" y1="${i * 40}" x2="${w}" y2="${i * 40}"/>`).join('');
    const s = m * 0.32;
    body = `<rect width="${w}" height="${h}" fill="#ECE4D4"/>
      <g stroke="#7d93b0" stroke-width="1" opacity=".35">${grid}</g>
      ${[0, 1, 2].map((i) => `<g opacity="${0.35 + i * 0.3}"><rect x="${w * 0.08 + i * (s + w * 0.04)}" y="${h * 0.22}" width="${s}" height="${s}" fill="none" stroke="#1b1a18" stroke-width="2" stroke-dasharray="${i === 2 ? '0' : '6 5'}"/>${nested(w * 0.08 + i * (s + w * 0.04) + 8, h * 0.22 + 8, s - 16, `opacity="${i * 0.5}"`)}</g>`).join('')}
      <text x="${w * 0.08}" y="${h * 0.16}" font-family="${SERIF}" font-style="italic" font-size="${m * 0.06}" fill="#1b1a18">draft 01 → 03</text>
      <path d="M${w * 0.1} ${h * 0.82} q ${w * 0.2} -${h * 0.08} ${w * 0.4} 0 t ${w * 0.4} 0" fill="none" stroke="#E45C28" stroke-width="3"/>`;
  } else if (variant === 'grid') {
    const cols = 3;
    const pad = m * 0.05;
    const cell = (w - pad * (cols + 1)) / cols;
    const rows = Math.max(1, Math.floor((h - pad) / (cell + pad)));
    let cells = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = pad + c * (cell + pad);
      const y = pad + r * (cell + pad) + (h - rows * (cell + pad) - pad) / 2;
      cells += `<svg x="${x}" y="${y}" width="${cell}" height="${cell}" viewBox="${(c * 90) % 300} ${(r * 120) % 300} 300 300">${inner}</svg>`;
    }
    body = `<rect width="${w}" height="${h}" fill="${bg}"/>${cells}`;
  } else {
    // wide — 커버 그래픽을 가로로 확장한 키 비주얼
    body = `<rect width="${w}" height="${h}" fill="${bg}"/>
      <svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;
  }
  return toUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${grainDefs()}</defs>${body}${grainRect(w, h, 'g', 0.28)}${sampleTag(24, h - 22, '#F0E6D6')}</svg>`);
}

/* ───────── ARCHIVE용 소품 그래픽 ───────── */

const archivePalettes = [
  ['#E45C28', '#EDE3CF', '#1b1a18'],
  ['#2F4E8C', '#D9DDE2', '#172B52'],
  ['#7C9A55', '#2D3727', '#E9DFC8'],
  ['#E8B735', '#1d1b18', '#F0E6D6'],
  ['#9C88C9', '#E9E3F4', '#2B2340'],
  ['#D2452F', '#151413', '#F0E6D6'],
  ['#C98B6B', '#F2E8DA', '#3b2a22'],
  ['#4E8C86', '#E6EEEA', '#1E3533'],
];

export function sampleArchiveArt(seed: number, kind: string, title: string, w: number, h: number): string {
  const r = rng(seed * 97 + 13);
  const [a, bg, ink] = archivePalettes[seed % archivePalettes.length];
  let body = `<rect width="${w}" height="${h}" fill="${bg}"/>`;
  const m = Math.min(w, h);
  switch (kind) {
    case 'CHARACTER': {
      const cx = w / 2;
      const cy = h * 0.52;
      const s = m * 0.32;
      body += `<ellipse cx="${cx}" cy="${cy + s * 1.05}" rx="${s * 0.9}" ry="${s * 0.12}" fill="${ink}" opacity=".15"/>
        <path d="M${cx - s} ${cy + s} C ${cx - s * 1.1} ${cy - s * 0.6}, ${cx - s * 0.5} ${cy - s * 1.2}, ${cx} ${cy - s * 1.1} C ${cx + s * 0.6} ${cy - s * 1.2}, ${cx + s * 1.1} ${cy - s * 0.5}, ${cx + s} ${cy + s} Z" fill="${a}"/>
        <circle cx="${cx - s * 0.32}" cy="${cy - s * 0.2}" r="${s * 0.16}" fill="${bg}"/><circle cx="${cx + s * 0.32}" cy="${cy - s * 0.2}" r="${s * 0.16}" fill="${bg}"/>
        <circle cx="${cx - s * 0.28}" cy="${cy - s * 0.17}" r="${s * 0.07}" fill="${ink}"/><circle cx="${cx + s * 0.36}" cy="${cy - s * 0.17}" r="${s * 0.07}" fill="${ink}"/>
        <path d="M${cx - s * 0.15} ${cy + s * 0.2} q ${s * 0.15} ${s * 0.14} ${s * 0.3} 0" stroke="${ink}" stroke-width="${s * 0.05}" fill="none" stroke-linecap="round"/>`;
      break;
    }
    case 'TYPOGRAPHY':
    case 'EDITORIAL': {
      const letter = ['A', 'a', 'R', 'g', 'Q', '&amp;', 'Ê', '가', '한'][Math.floor(r() * 9)];
      body += `<text x="${w * 0.08}" y="${h * 0.78}" font-family="${SERIF}" font-style="${r() > 0.5 ? 'italic' : 'normal'}" font-size="${m * 0.95}" fill="${ink}">${letter}</text>
        <rect x="${w * 0.55}" y="${h * 0.1}" width="${w * 0.35}" height="${h * 0.35}" fill="${a}"/>`;
      break;
    }
    case 'ILLUSTRATION': {
      for (let i = 0; i < 7; i++) {
        const x = r() * w;
        const y = r() * h;
        const rr = m * (0.1 + r() * 0.25);
        body += `<circle cx="${x}" cy="${y}" r="${rr}" fill="${i % 2 ? a : ink}" opacity="${0.5 + r() * 0.5}"/>`;
      }
      body += `<path d="M0 ${h * 0.75} Q ${w * 0.3} ${h * 0.55} ${w * 0.6} ${h * 0.72} T ${w} ${h * 0.65} V ${h} H 0 Z" fill="${ink}"/>`;
      break;
    }
    case 'MOTION': {
      for (let i = 0; i < 9; i++) body += `<rect x="${w * 0.1 + i * w * 0.09}" y="${h * 0.2 + Math.sin(i) * h * 0.1}" width="${w * 0.05}" height="${h * 0.5}" fill="${i % 3 ? ink : a}" opacity="${0.3 + i * 0.08}"/>`;
      break;
    }
    case 'UI/UX': {
      const pw = Math.min(w * 0.42, h * 0.42);
      const ph = pw * 2;
      const x = (w - pw) / 2;
      const y = (h - ph) / 2;
      body += `<rect x="${x}" y="${y}" width="${pw}" height="${ph}" fill="${ink}"/><rect x="${x + pw * 0.06}" y="${y + pw * 0.1}" width="${pw * 0.88}" height="${ph - pw * 0.2}" fill="${bg}"/>
        <rect x="${x + pw * 0.14}" y="${y + pw * 0.24}" width="${pw * 0.72}" height="${pw * 0.72}" fill="${a}"/>
        ${[0, 1, 2].map((i) => `<rect x="${x + pw * 0.14}" y="${y + pw * (1.1 + i * 0.16)}" width="${pw * (0.72 - i * 0.18)}" height="${pw * 0.07}" fill="${ink}" opacity=".7"/>`).join('')}`;
      break;
    }
    case 'BRANDING': {
      body += `<circle cx="${w / 2}" cy="${h * 0.42}" r="${m * 0.22}" fill="${a}"/><circle cx="${w / 2}" cy="${h * 0.42}" r="${m * 0.08}" fill="${bg}"/>
        <text x="${w / 2}" y="${h * 0.82}" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="${m * 0.08}" letter-spacing="${m * 0.02}" fill="${ink}">${title.toUpperCase().slice(0, 12)}</text>`;
      break;
    }
    default: {
      // GRAPHIC / EXPERIMENTAL
      for (let i = 0; i < 18; i++) {
        const x = r() * w;
        const y = r() * h;
        body += `<rect x="${x}" y="${y}" width="${m * (0.05 + r() * 0.3)}" height="${m * (0.02 + r() * 0.08)}" fill="${i % 3 ? ink : a}" transform="rotate(${(r() - 0.5) * 60} ${x} ${y})"/>`;
      }
    }
  }
  return toUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${grainDefs()}</defs>${body}${grainRect(w, h, 'g', 0.3)}</svg>`);
}

/** 프로필 자리 표시용 일러스트 */
export function samplePortrait(): string {
  const w = 600;
  const h = 750;
  return toUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${grainDefs()}</defs>
    <rect width="${w}" height="${h}" fill="#2a2623"/>
    <circle cx="300" cy="330" r="230" fill="#E45C28" opacity=".9"/>
    <path d="M150 750 C 150 560, 220 500, 300 500 C 380 500, 450 560, 450 750 Z" fill="#171615"/>
    <ellipse cx="300" cy="360" rx="98" ry="122" fill="#171615"/>
    <path d="M196 330 C 196 220, 260 190, 310 192 C 380 195, 410 250, 404 330 C 380 270, 330 250, 280 262 C 240 272, 210 300, 196 330 Z" fill="#0f0e0d"/>
    <circle cx="300" cy="330" r="230" fill="none" stroke="#F0E6D6" stroke-width="1.5" stroke-dasharray="3 7"/>
    <text x="30" y="60" font-family="${SANS}" font-size="14" letter-spacing="4" fill="#F0E6D6" opacity=".8">PORTRAIT — 프로필 이미지 자리</text>
    ${grainRect(w, h, 'g', 0.35)}</svg>`);
}

/**
 * 시트에 저장된 샘플 이미지 표기("sample:…")를 실제 그래픽으로 바꿉니다.
 *  sample:cover:<id>
 *  sample:image:<id>:<variant>:<w>:<h>:<bgHex>
 *  sample:archive:<seed>:<kind>:<w>:<h>:<encodedTitle>
 *  sample:portrait
 */
export function resolveSampleSrc(spec: string): string | undefined {
  const p = spec.split(':');
  try {
    if (p[1] === 'cover') return sampleCover(p[2]);
    if (p[1] === 'image') return sampleImage(p[2], p[3] as SampleVariant, Number(p[4]), Number(p[5]), p[6] ? `#${p[6]}` : undefined);
    if (p[1] === 'archive') return sampleArchiveArt(Number(p[2]), decodeURIComponent(p[3]), decodeURIComponent(p.slice(6).join(':')), Number(p[4]), Number(p[5]));
    if (p[1] === 'portrait') return samplePortrait();
  } catch {
    /* 잘못된 표기 */
  }
  return undefined;
}

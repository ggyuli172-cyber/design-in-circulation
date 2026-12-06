// ─────────────────────────────────────────────
//  사이트 동작 설정 — 값은 .env 파일에서 바꿉니다.
// ─────────────────────────────────────────────

const env = import.meta.env;

export const DATA_MODE: 'DEMO' | 'LIVE' =
  String(env.VITE_DATA_MODE || 'DEMO').toUpperCase() === 'LIVE' ? 'LIVE' : 'DEMO';

export const API_URL: string = (env.VITE_API_URL || '').trim();

export const ROUTER_MODE: 'hash' | 'browser' =
  String(env.VITE_ROUTER || 'hash').toLowerCase() === 'browser' ? 'browser' : 'hash';

export const REFRESH_MS = Math.max(1, Number(env.VITE_REFRESH_MINUTES || 5)) * 60_000;

/** ARCHIVE 필터에 표시할 기본 카테고리 순서.
 *  실제 데이터에 없는 카테고리는 자동으로 숨겨지고, 여기 없는 새 카테고리는 뒤에 자동으로 추가됩니다. */
export const ARCHIVE_CATEGORIES = [
  'BRANDING',
  'EDITORIAL',
  'GRAPHIC',
  'ILLUSTRATION',
  'CHARACTER',
  'UI/UX',
  'MOTION',
  'EXPERIMENTAL',
];

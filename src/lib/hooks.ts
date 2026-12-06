import { useEffect, useState } from 'react';

/** 페이지별 <title>과 description 메타데이터 */
export function usePageMeta(title: string, description?: string) {
  useEffect(() => {
    document.title = title;
    if (description) {
      let tag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
      if (!tag) {
        tag = document.createElement('meta');
        tag.name = 'description';
        document.head.appendChild(tag);
      }
      tag.content = description;
      document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.setAttribute('content', title);
      document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.setAttribute('content', description);
    }
  }, [title, description]);
}

const rmQuery = '(prefers-reduced-motion: reduce)';
export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.(rmQuery).matches;
}
export function useReducedMotion() {
  const [rm, setRm] = useState(prefersReducedMotion);
  useEffect(() => {
    const mq = window.matchMedia(rmQuery);
    const on = () => setRm(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return rm;
}

export function useMediaQuery(q: string) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

/** sessionStorage 안전 래퍼 (차단된 환경에서도 오류 없이) */
export const session = {
  get(key: string): string | null {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
};

/** "#E45C28" → "228, 92, 40" */
export function hexToRgb(hex: string) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

/** 배경 위 텍스트 대비용: 밝은 색이면 true */
export function isLight(hex: string) {
  const [r, g, b] = hexToRgb(hex).split(',').map(Number);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

export const pad2 = (n: number) => String(n).padStart(2, '0');

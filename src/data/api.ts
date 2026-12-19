// ─────────────────────────────────────────────
//  LIVE 모드 데이터 불러오기 + 정규화
//  Apps Script 응답이 조금 달라도 화면이 깨지지 않도록 모든 값을 검사합니다.
// ─────────────────────────────────────────────
import { API_URL } from '../config/site';
import { resolveSampleSrc } from './sampleArt';
import type { DisplayLocation, ImageAsset, LabeledItem, Profile, Project, ProjectLink, SiteData } from './types';

type Raw = Record<string, unknown>;

const str = (v: unknown): string | undefined => {
  if (v === null || v === undefined) return undefined;
  const s = String(v).trim();
  return s ? s : undefined;
};

const list = (v: unknown): string[] => {
  if (Array.isArray(v)) return v.map((x) => String(x).trim()).filter(Boolean);
  const s = str(v);
  return s ? s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean) : [];
};

// "sample:…" 표기는 사이트에 내장된 샘플 그래픽으로 변환
const resolveSrc = (s?: string) => (s && s.startsWith('sample:') ? resolveSampleSrc(s) : s);

const image = (v: unknown, alt?: string): ImageAsset | undefined => {
  if (!v) return undefined;
  if (typeof v === 'string') {
    const src = resolveSrc(str(v));
    return src ? { src, alt } : undefined;
  }
  const o = v as Raw;
  const src = resolveSrc(str(o.src) || str(o.url));
  if (!src) return undefined;
  return {
    src,
    fallback: str(o.fallback),
    alt: str(o.alt) || alt,
    width: Number(o.width) || undefined,
    height: Number(o.height) || undefined,
  };
};

const images = (v: unknown, alt: string): ImageAsset[] =>
  (Array.isArray(v) ? v : list(v)).map((x, i) => image(x, `${alt} ${i + 1}`)).filter(Boolean) as ImageAsset[];

/** 시트가 날짜를 Date 값으로 바꿔 보내도 YYYY-MM-DD 로 맞춥니다 */
const isoDate = (v: unknown): string | undefined => {
  const s = str(v);
  if (!s) return undefined;
  if (/^\d{4}[-.]\d{1,2}[-.]\d{1,2}/.test(s)) return s.replace(/\./g, '-');
  const d = new Date(s);
  if (isNaN(d.getTime())) return s;
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

const links = (v: unknown): ProjectLink[] => {
  if (Array.isArray(v)) {
    return v
      .map((x) => {
        if (typeof x === 'string') return { label: labelFromUrl(x), url: x };
        const o = x as Raw;
        const url = str(o.url);
        return url ? { label: str(o.label) || labelFromUrl(url), url } : null;
      })
      .filter((x): x is ProjectLink => !!x && /^https?:\/\//i.test(x.url));
  }
  // "라벨 | https://…" 또는 "https://…" 줄 단위 텍스트도 허용
  return list(v)
    .map((line) => {
      const [a, b] = line.split('|').map((s) => s.trim());
      const url = b || a;
      return { label: b ? a : labelFromUrl(url), url };
    })
    .filter((x) => /^https?:\/\//i.test(x.url));
};

function labelFromUrl(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    const known: Record<string, string> = {
      'instagram.com': 'Instagram',
      'behance.net': 'Behance',
      'youtube.com': 'YouTube',
      'youtu.be': 'YouTube',
      'vimeo.com': 'Vimeo',
      'notion.site': 'Notion',
      'linkedin.com': 'LinkedIn',
      'dribbble.com': 'Dribbble',
    };
    return known[host] || host;
  } catch {
    return url;
  }
}

const items = (v: unknown): LabeledItem[] => {
  if (Array.isArray(v)) {
    return v
      .map((x) => (typeof x === 'string' ? parseItem(x) : { title: str((x as Raw).title) || '', detail: str((x as Raw).detail), period: str((x as Raw).period) }))
      .filter((x) => x.title);
  }
  return list(String(v ?? '').replace(/,/g, '\u0000')).map((x) => parseItem(x.replace(/\u0000/g, ',')));
};

// "2024 — 제목 — 설명" 형식
function parseItem(line: string): LabeledItem {
  const parts = line.split(/\s*[—|]\s*/).filter(Boolean);
  if (parts.length >= 2 && /\d{4}/.test(parts[0])) return { period: parts[0], title: parts[1], detail: parts[2] };
  return { title: parts[0] || line, detail: parts[1] };
}

const HEX = /^#?[0-9a-f]{6}$/i;
const color = (v: unknown) => {
  const s = str(v);
  if (s && HEX.test(s)) return s.startsWith('#') ? s : `#${s}`;
  return '#E45C28';
};

export function normalizeProject(o: Raw, index: number): Project | null {
  const id = str(o.id);
  const title = str(o.title);
  if (!id || !title) return null;
  const disp = String(o.display || 'WORK').toUpperCase();
  const display: DisplayLocation = disp === 'ARCHIVE' || disp === 'BOTH' ? disp : 'WORK';
  return {
    id,
    title,
    categories: list(o.categories ?? o.category).map((c) => c.toUpperCase()),
    display,
    order: Number.isFinite(Number(o.order)) && str(o.order) ? Number(o.order) : 1000 + index,
    color: color(o.color),
    year: str(o.year),
    duration: str(o.duration),
    teamType: str(o.teamType),
    role: str(o.role),
    tools: list(o.tools),
    summary: str(o.summary),
    overview: str(o.overview),
    intent: str(o.intent),
    research: str(o.research),
    concept: str(o.concept),
    process: str(o.process),
    outcome: str(o.outcome),
    reflection: str(o.reflection),
    cover: image(o.cover, `${title} 앨범 커버`),
    mainImage: image(o.mainImage, `${title} 메인 이미지`),
    processImages: images(o.processImages, `${title} 디자인 과정 이미지`),
    finalImages: images(o.finalImages, `${title} 결과물 이미지`),
    videoUrl: str(o.videoUrl),
    links: links(o.links),
    isSample: o.isSample === true,
  };
}

export function normalizeProfile(o: Raw | undefined): Profile {
  const p = o || {};
  const name = str(p.name) || 'Portfolio';
  return {
    name,
    nameKo: str(p.nameKo),
    initials: str(p.initials) || name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase(),
    siteTitle: str(p.siteTitle) || 'Design in Circulation',
    tagline: str(p.tagline) || 'Visual Design Portfolio',
    heroIntro: str(p.heroIntro) || '',
    major: str(p.major),
    portrait: image(p.portrait, `${name} 프로필 이미지`),
    bio: str(p.bio),
    values: str(p.values),
    interests: list(p.interests),
    skills: list(p.skills),
    tools: list(p.tools),
    education: items(p.education),
    experience: items(p.experience),
    awards: items(p.awards),
    email: str(p.email),
    resumeUrl: str(p.resumeUrl),
    links: links(p.links),
    location: str(p.location),
    portraitDate: isoDate(p.portraitDate),
  };
}

export function normalizeSiteData(raw: unknown): SiteData {
  const o = (raw || {}) as Raw;
  if (o.ok === false) throw new Error(String(o.error || 'API가 오류를 반환했습니다.'));
  const arr = Array.isArray(o.projects) ? (o.projects as Raw[]) : [];
  const projects = arr.map(normalizeProject).filter((p): p is Project => !!p);
  return { profile: normalizeProfile(o.profile as Raw), projects, updatedAt: str(o.updatedAt) };
}

export async function fetchLiveData(signal?: AbortSignal): Promise<SiteData> {
  if (!API_URL) throw new Error('VITE_API_URL이 설정되지 않았습니다. .env 파일을 확인하세요.');
  const url = new URL(API_URL);
  url.searchParams.set('action', 'site');
  url.searchParams.set('t', String(Date.now())); // 브라우저 캐시 회피
  // 단순 GET 요청 (커스텀 헤더 없음) → Apps Script 리다이렉트/CORS와 호환
  const res = await fetch(url.toString(), { signal, redirect: 'follow' });
  if (!res.ok) throw new Error(`데이터 API 응답 오류 (${res.status})`);
  const text = await res.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('데이터 API가 JSON이 아닌 응답을 보냈습니다. 웹 앱 액세스 권한이 "모든 사용자"인지 확인하세요.');
  }
  return normalizeSiteData(json);
}

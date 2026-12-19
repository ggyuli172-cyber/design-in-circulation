// ─────────────────────────────────────────────
//  데이터 형식 정의
//  화면 컴포넌트는 이 형식만 알고, 데이터가 어디서 왔는지(DEMO/LIVE)는 모릅니다.
// ─────────────────────────────────────────────

export interface ImageAsset {
  src: string;
  /** 이미지가 실패했을 때 시도할 두 번째 주소 (예: Apps Script 이미지 프록시) */
  fallback?: string;
  alt?: string;
  /** 원본 비율을 알고 있다면 넣어 두면 레이아웃이 덜 흔들립니다 (선택) */
  width?: number;
  height?: number;
}

export type DisplayLocation = 'WORK' | 'ARCHIVE' | 'BOTH';

export interface ProjectLink {
  label: string;
  url: string;
}

export interface Project {
  id: string;
  title: string;
  categories: string[];
  display: DisplayLocation;
  order: number;
  color: string; // 대표 컬러 HEX
  year?: string;
  duration?: string;
  teamType?: string; // 개인 작업 / 팀 프로젝트
  role?: string;
  tools: string[];
  summary?: string; // 짧은 설명 (WORK 페이지)
  overview?: string; // 프로젝트 개요 (상세 설명)
  intent?: string; // 기획 의도
  research?: string; // 문제 정의 및 리서치
  concept?: string; // 디자인 콘셉트
  process?: string; // 디자인 발전 과정
  outcome?: string; // 최종 결과물 설명
  reflection?: string; // 작업 후기 및 배운 점
  cover?: ImageAsset; // 정사각형 앨범 커버
  mainImage?: ImageAsset; // 상세 페이지 메인 이미지
  processImages: ImageAsset[];
  finalImages: ImageAsset[];
  videoUrl?: string;
  links: ProjectLink[];
  /** 샘플(임시) 데이터 여부 — 화면에 SAMPLE 표시 */
  isSample?: boolean;
}

export interface LabeledItem {
  title: string;
  detail?: string;
  period?: string;
}

export interface Profile {
  name: string;
  nameKo?: string;
  initials: string;
  siteTitle: string;
  tagline: string;
  heroIntro: string;
  major?: string;
  portrait?: ImageAsset;
  bio?: string;
  values?: string;
  interests: string[];
  skills: string[];
  tools: string[];
  education: LabeledItem[];
  experience: LabeledItem[];
  awards: LabeledItem[];
  email?: string;
  resumeUrl?: string;
  links: ProjectLink[]; // Instagram, Behance 등
  location?: string;
  /** 프로필 사진 촬영일 (ABOUT 사진 캡션) */
  portraitDate?: string;
  isSample?: boolean;
}

export interface SiteData {
  profile: Profile;
  projects: Project[];
  updatedAt?: string;
}

export type DataStatus = 'loading' | 'ready' | 'stale' | 'error';

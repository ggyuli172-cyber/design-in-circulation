// ─────────────────────────────────────────────
//  DEMO 모드 샘플 데이터 — 실제 작업물이 아닌 임시 데이터입니다.
//  LIVE 모드에서는 절대 사용되지 않습니다.
// ─────────────────────────────────────────────
import type { Profile, Project, SiteData } from './types';
import { sampleArchiveArt, sampleCover, sampleImage, samplePortrait } from './sampleArt';

export const sampleProfile: Profile = {
  name: 'Gyuri Kim',
  nameKo: '김규리',
  initials: 'GK',
  siteTitle: 'Design in Circulation',
  tagline: 'Visual Design Portfolio',
  heroIntro:
    'A student portfolio that keeps visual experiments in rotation — branding, editorial, motion and more, filed like records on a personal shelf.',
  major: '시각디자인 전공',
  portrait: { src: samplePortrait(), alt: '프로필 일러스트' },
  bio: '작업은 한 번 만들고 끝나는 게 아니라고 생각합니다. 서랍에 넣어 둔 스케치를 몇 달 뒤에 다시 꺼내 고치다 보면, 그게 또 다음 작업의 시작이 되곤 하거든요. 좋아하는 음반을 닳도록 다시 틀고 친구에게 빌려주듯, 제 작업도 계속 꺼내 보고 돌려 보는 것이었으면 합니다.',
  values: '첫 인상의 강도만큼이나 다시 꺼내보고 싶어지는 밀도를 중요하게 생각합니다.',
  interests: ['Illustration', 'Comics', 'CIP', 'Editorial Design', 'Motion Graphics', 'Archive & Collection'],
  skills: ['Brand Identity', 'Editorial Layout', 'Typography', 'Illustration', 'Motion Graphics', 'UI Design'],
  tools: ['Adobe Illustrator', 'Adobe Photoshop', 'Adobe InDesign', 'After Effects', 'Figma', 'Clip Studio'],
  // 학력·경력·수상은 임의로 만들지 않았습니다. 비어 있으면 화면에서 자동으로 숨겨집니다.
  education: [],
  experience: [],
  awards: [],
  email: 'qkaurrus@gachon.ac.kr',
  resumeUrl: '',
  links: [
    { label: 'Instagram', url: 'https://www.instagram.com/qkrusaur/' },
    { label: 'Behance', url: 'https://www.behance.net/a3237927/projects' },
  ],
  location: 'Seoul, KR',
  portraitDate: '2026-12-19',
  isSample: true,
};

const img = (src: string, alt: string, width: number, height: number) => ({ src, alt, width, height });

interface Seed {
  id: string;
  title: string;
  categories: string[];
  color: string;
  year: string;
  summary: string;
  teamType: string;
  role: string;
  tools: string[];
  duration: string;
}

const seeds: Seed[] = [
  {
    id: 'night-market-type',
    title: 'Night Market Type',
    categories: ['EDITORIAL', 'TYPOGRAPHY'],
    color: '#E45C28',
    year: '2026',
    summary: '야시장 간판의 손글씨에서 출발한 타이프 스페시먼 북. 밤의 소음과 글자의 리듬을 편집으로 옮긴 실험.',
    teamType: '개인 작업',
    role: '기획, 타이포그래피, 편집 디자인',
    tools: ['InDesign', 'Illustrator', 'Glyphs'],
    duration: '8주',
  },
  {
    id: 'tidal-index',
    title: 'Tidal Index',
    categories: ['BRANDING'],
    color: '#2F4E8C',
    year: '2026',
    summary: '조수 간만의 차를 시각 언어로 삼은 해양 연구소 아이덴티티. 물결의 밀도로 정보의 위계를 표현했다.',
    teamType: '팀 프로젝트 (3인)',
    role: '아이덴티티 시스템, 패턴 디자인',
    tools: ['Illustrator', 'Figma'],
    duration: '10주',
  },
  {
    id: 'moss-and-mineral',
    title: 'Moss & Mineral',
    categories: ['PACKAGING', 'ILLUSTRATION'],
    color: '#7C9A55',
    year: '2025',
    summary: '이끼와 광물을 모티프로 한 차(茶) 패키지 시리즈. 손으로 오린 형태를 디지털 일러스트로 옮겼다.',
    teamType: '개인 작업',
    role: '일러스트레이션, 패키지 디자인',
    tools: ['Photoshop', 'Illustrator'],
    duration: '6주',
  },
  {
    id: 'halftone-hours',
    title: 'Half-Tone Hours',
    categories: ['GRAPHIC', 'POSTER'],
    color: '#E8B735',
    year: '2025',
    summary: '하루 열두 시간을 하프톤 점의 밀도로 기록한 포스터 연작. 인쇄 망점이 시간이 되는 그래픽 실험.',
    teamType: '개인 작업',
    role: '그래픽 디자인, 리소 인쇄',
    tools: ['Illustrator', 'Riso Print'],
    duration: '4주',
  },
  {
    id: 'unfold-fold',
    title: 'Unfold / Fold',
    categories: ['UI/UX'],
    color: '#9C88C9',
    year: '2025',
    summary: '접고 펼치는 종이의 동작을 내비게이션으로 옮긴 모바일 독서 앱 인터페이스 연구.',
    teamType: '팀 프로젝트 (2인)',
    role: 'UX 리서치, UI 디자인, 프로토타이핑',
    tools: ['Figma', 'ProtoPie'],
    duration: '12주',
  },
  {
    id: 'static-bloom',
    title: 'Static Bloom',
    categories: ['MOTION'],
    color: '#D2452F',
    year: '2024',
    summary: '라디오 잡음이 꽃처럼 피어나는 48초 모션 그래픽. 소리 파형을 동심원 리듬으로 번역했다.',
    teamType: '개인 작업',
    role: '모션 디자인, 사운드 편집',
    tools: ['After Effects', 'Illustrator'],
    duration: '5주',
  },
];

const P = '';

const workProjects: Project[] = seeds.map((s, i) => {
  const alt = (what: string) => `${s.title} — ${what}`;
  const bg = i % 2 ? '#24221f' : '#2b2724';
  return {
    ...s,
    display: i === 3 ? 'BOTH' : 'WORK',
    order: i + 1,
    cover: { src: sampleCover(s.id), alt: alt('앨범 커버') },
    mainImage: img(sampleImage(s.id, 'wide', 1600, 900, bg), alt('메인 이미지'), 1600, 900),
    overview: `${P}${s.summary} 이 영역에는 프로젝트의 배경, 대상, 결과물의 형태를 3~5문장으로 소개합니다.`,
    intent: `${P}이 프로젝트를 시작하게 된 질문과 목표를 적는 자리입니다. 무엇을 전달하고 싶었는지, 누구를 위한 작업인지 서술합니다.`,
    research: i % 3 === 2 ? undefined : `${P}문제 정의와 리서치 과정 — 관찰, 인터뷰, 레퍼런스 수집 등에서 발견한 인사이트를 정리합니다.`,
    concept: `${P}핵심 디자인 콘셉트. 형태, 컬러, 타이포그래피 선택의 이유를 한 문장의 키워드와 함께 설명합니다.`,
    process: `${P}스케치에서 최종안까지의 발전 과정. 버린 안과 그 이유를 함께 보여주면 생각의 흐름이 드러납니다.`,
    outcome: i === 4 ? undefined : `${P}최종 결과물의 구성과 적용 매체를 설명합니다.`,
    reflection: i % 2 ? `${P}작업을 마치며 배운 점과 다음에 시도해 보고 싶은 것을 적습니다.` : undefined,
    processImages:
      i === 1
        ? []
        : [
            img(sampleImage(s.id, 'sketch', 1400, 900), alt('디자인 과정 스케치'), 1400, 900),
            img(sampleImage(s.id, 'detail', 900, 1200), alt('디테일 크롭'), 900, 1200),
          ],
    finalImages: [
      img(sampleImage(s.id, 'poster', 1000, 1400, bg), alt('최종 결과물 — 포스터 적용'), 1000, 1400),
      img(sampleImage(s.id, 'spread', 1600, 1000, bg), alt('최종 결과물 — 펼침면'), 1600, 1000),
      img(sampleImage(s.id, 'grid', 1200, 1200, bg), alt('최종 결과물 — 그리드'), 1200, 1200),
    ],
    videoUrl: s.id === 'static-bloom' ? 'https://vimeo.com/' : undefined,
    links: s.id === 'tidal-index' ? [{ label: 'Behance 전체 보기 (예시 링크)', url: 'https://www.behance.net/' }] : [],
    isSample: true,
  };
});

// ARCHIVE 전용 소품 — 상세 내용 없이 이미지 중심
const archiveSeeds: [string, string, string, number, number][] = [
  ['Little Lamp', 'CHARACTER', '2026', 900, 1100],
  ['Gothic Specimen', 'EDITORIAL', '2026', 900, 1200],
  ['Afternoon Fruit', 'ILLUSTRATION', '2025', 1200, 900],
  ['Signal Loop', 'MOTION', '2025', 1200, 800],
  ['Studio Coin', 'BRANDING', '2025', 1000, 1000],
  ['Noise Collage', 'EXPERIMENTAL', '2025', 900, 1250],
  ['Bus Stop App', 'UI/UX', '2024', 1000, 1000],
  ['Paper Ghost', 'CHARACTER', '2024', 1000, 1000],
  ['Weekend Poster', 'GRAPHIC', '2024', 900, 1280],
  ['Han-geul Study', 'EDITORIAL', '2024', 1200, 900],
  ['Garden Map', 'ILLUSTRATION', '2024', 900, 1150],
  ['Tape Glitch', 'EXPERIMENTAL', '2023', 1200, 850],
];

const archiveProjects: Project[] = archiveSeeds.map(([title, cat, year, w, h], i) => {
  const src = sampleArchiveArt(i + 1, cat, title, w, h);
  return {
    id: `archive-${String(i + 1).padStart(2, '0')}`,
    title,
    categories: [cat],
    display: 'ARCHIVE',
    order: 100 + i,
    color: '#E45C28',
    year,
    tools: [],
    summary: '',
    cover: { src, alt: `${title}`, width: w, height: h },
    mainImage: { src, alt: `${title}`, width: w, height: h },
    processImages: [],
    finalImages: [],
    links: [],
    isSample: true,
  };
});

export const sampleSiteData: SiteData = {
  profile: sampleProfile,
  projects: [...workProjects, ...archiveProjects],
  updatedAt: 'DEMO',
};

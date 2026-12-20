import { useEffect, useId, useState, type CSSProperties } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useSiteData } from '../data/DataProvider';

export const NAV_ITEMS = [
  { to: '/', label: 'HOME', end: true },
  { to: '/project', label: 'PROJECT' },
  { to: '/about', label: 'ABOUT' },
  { to: '/archive', label: 'ARCHIVE' },
  { to: '/contact', label: 'CONTACT' },
];

export function Nav() {
  const { data } = useSiteData();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  const p = data?.profile;

  return (
    <header className={`nav ${open ? 'is-open' : ''}`}>
      <Link to="/" className="nav__logo" aria-label="홈으로">
        <span className="nav__mark">
          {p?.initials ?? 'GK'}
          <sup>°</sup>
        </span>
        <span className="nav__sub">{p?.tagline ?? 'Visual Design Portfolio'}</span>
      </Link>
      <button className="nav__toggle" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen((o) => !o)}>
        <span className="sr-only">메뉴</span>
        <span aria-hidden="true">{open ? 'CLOSE' : 'MENU'}</span>
      </button>
      <nav id="site-menu" className="nav__menu" aria-label="주 메뉴">
        {NAV_ITEMS.map((n, i) => (
          <NavLink key={n.to} to={n.to} end={n.end} className="nav__link" style={{ ['--i' as string]: i } as CSSProperties}>
            {n.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export function Vinyl({ color, className = '', spinning = false, img }: { color: string; className?: string; spinning?: boolean; img?: string }) {
  // img가 있으면 가운데 라벨에 작품 이미지를 원형으로 넣습니다 (ARCHIVE 레코드 부채)
  const clipId = 'vc' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const grooves = Array.from({ length: 22 }, (_, i) => 96 - i * 2.6);
  return (
    <svg className={`vinyl ${spinning ? 'is-spinning' : ''} ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="vinyl-sheen" cx="35%" cy="30%" r="80%">
          <stop offset="0" stopColor="#4a4642" />
          <stop offset=".55" stopColor="#1d1b1a" />
          <stop offset="1" stopColor="#0e0d0c" />
        </radialGradient>
        <linearGradient id="vinyl-glint" x1="0" y1="0" x2="1" y2="1">
          <stop offset=".3" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".13" />
          <stop offset=".7" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="99" fill="url(#vinyl-sheen)" />
      {grooves.map((r) => (
        <circle key={r} cx="100" cy="100" r={r} fill="none" stroke={r % 2 ? '#000' : '#fff'} strokeOpacity={r % 2 ? 0.5 : 0.05} strokeWidth=".5" />
      ))}
      <circle cx="100" cy="100" r="99" fill="url(#vinyl-glint)" />
      <circle cx="100" cy="100" r="98.6" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth=".8" />
      <g className="vinyl__label">
        <circle cx="100" cy="100" r="33" style={{ fill: color, transition: 'fill .6s ease' }} />
        {img && (
          <clipPath id={clipId}>
            <circle cx="100" cy="100" r="33" />
          </clipPath>
        )}
        {img && <image href={img} x="67" y="67" width="66" height="66" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clipId})`} />}
        <circle cx="100" cy="100" r="26" fill="none" stroke="#000" strokeOpacity=".2" />
        <path id="lbl" d="M100 76 a24 24 0 1 1 -0.1 0" fill="none" />
        {!img && <text fontSize="5.4" letterSpacing="1.6" fill="#171615" fillOpacity=".75" fontFamily="Baucher Gothic, Arial Narrow, sans-serif">
          <textPath href="#lbl">DESIGN IN CIRCULATION · SIDE A · 33⅓ RPM ·</textPath>
        </text>}
      </g>
      <circle cx="100" cy="100" r="2.8" fill="#171615" />
    </svg>
  );
}

function StatusBanner() {
  const { mode, status, error, lastFetched, refresh } = useSiteData();
  if (mode === 'DEMO') {
    return (
      <div className="demo-chip" role="note">
        DEMO · 샘플 데이터
      </div>
    );
  }
  if (status === 'stale') {
    const t = lastFetched ? new Date(lastFetched).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' }) : '이전';
    return (
      <div className="stale-banner" role="status">
        최신 작품 정보를 불러오지 못해 {t} 기준 정보를 보여주고 있습니다.
        <button onClick={refresh}>다시 시도</button>
        {error && <span className="sr-only">{error}</span>}
      </div>
    );
  }
  return null;
}

export function DataGate({ children }: { children: React.ReactNode }) {
  const { status, data, error, refresh } = useSiteData();
  if (status === 'loading' && !data) {
    return (
      <div className="gate" aria-busy="true">
        <Vinyl color="#E45C28" spinning className="gate__vinyl" />
        <p className="eyebrow">LOADING THE COLLECTION</p>
      </div>
    );
  }
  if (status === 'error' && !data) {
    return (
      <div className="gate" role="alert">
        <Vinyl color="#423E39" className="gate__vinyl" />
        <p className="eyebrow">THE NEEDLE SKIPPED</p>
        <h1 className="display gate__title">
          작품 정보를 <em>불러오지 못했습니다</em>
        </h1>
        <p className="muted gate__msg">{error}</p>
        <button className="btn" onClick={refresh}>
          다시 시도 ↻
        </button>
      </div>
    );
  }
  return <>{children}</>;
}

/** HOME을 제외한 모든 페이지의 공통 틀 */
export function SiteLayout() {
  const loc = useLocation();
  return (
    <>
      <a href="#main" className="skip-link" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        본문으로 건너뛰기
      </a>
      <Nav />
      <main id="main" tabIndex={-1} key={loc.pathname} className="page-enter">
        <DataGate>
          <Outlet />
        </DataGate>
      </main>
      <StatusBanner />
    </>
  );
}

export function HomeLayout() {
  return (
    <>
      <Outlet />
      <StatusBanner />
    </>
  );
}

/** 샘플 표시는 화면에 내보내지 않습니다 (데이터의 sample 열은 '샘플 작품 모두 숨기기'에만 사용) */
export function SampleBadge(_props: { show?: boolean }) {
  return null;
}

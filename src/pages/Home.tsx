import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useSiteData } from '../data/DataProvider';
import { useZoomTo } from '../components/TransitionLayer';
import { SmartImage } from '../components/SmartImage';
import { Vinyl } from '../components/Chrome';
import { pad2, usePageMeta, useReducedMotion } from '../lib/hooks';

interface ObjProps {
  kind: 'work' | 'about' | 'archive' | 'contact';
  to: string;
  label: string;
  color: string;
  radius?: string;
  vars: { depth: number; dur: number; rot: number; fx: number; fy: number; delay: number; amp: number };
  children: ReactNode;
}

function MenuObject({ kind, to, label, color, radius, vars, children }: ObjProps) {
  const zoomTo = useZoomTo();
  const ref = useRef<HTMLButtonElement>(null);
  const style = {
    '--depth': vars.depth,
    '--dur': `${vars.dur}s`,
    '--rot': `${vars.rot}deg`,
    '--fx': `${vars.fx}px`,
    '--fy': `${vars.fy}px`,
    '--delay': `${vars.delay}ms`,
    '--amp': `${vars.amp}px`,
  } as CSSProperties;
  return (
    <div className={`hobj hobj--${kind}`} style={style}>
      <div className="hobj__parallax">
        <div className="hobj__float">
          <button
            ref={ref}
            className="hobj__body"
            aria-label={`${label} 페이지로 이동`}
            onClick={() => zoomTo(ref.current?.querySelector('.hobj__shape') ?? ref.current, to, { color, radius })}
          >
            {children}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { data, works, archive } = useSiteData();
  const rm = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const profile = data?.profile;
  usePageMeta(`${profile?.siteTitle ?? 'Design in Circulation'} — ${profile?.name ?? ''}`, profile?.heroIntro);

  const first = works[0];

  const onMove = (e: React.PointerEvent) => {
    if (rm || e.pointerType !== 'mouse' || !root.current) return;
    const { innerWidth: w, innerHeight: h } = window;
    root.current.style.setProperty('--mx', ((e.clientX / w) * 2 - 1).toFixed(3));
    root.current.style.setProperty('--my', ((e.clientY / h) * 2 - 1).toFixed(3));
  };

  const name = (profile?.name ?? 'Gyuri Kim').toUpperCase();
  const tagline = (profile?.tagline ?? 'Visual Design Portfolio').toUpperCase();
  const titleWords = (profile?.siteTitle ?? 'Design in Circulation').split(' ');
  const [head, ...rest] = titleWords;

  return (
    <div className="home" ref={root} onPointerMove={onMove} onPointerLeave={() => { root.current?.style.setProperty('--mx', '0'); root.current?.style.setProperty('--my', '0'); }}>
      <div className="home__glow" aria-hidden="true" />

      <div className="home__stage">
        <div className="home__center">
          <svg className="home__orbit" viewBox="0 0 600 260" aria-hidden="true">
            <ellipse cx="300" cy="130" rx="292" ry="112" fill="none" stroke="var(--accent)" strokeWidth="1.3" transform="rotate(-9 300 130)" pathLength={1} className="home__orbit-line" />
            {!rm && (
              <g transform="rotate(-9 300 130)">
                <circle r="4" fill="var(--accent)">
                  <animateMotion dur="14s" repeatCount="indefinite" path="M8 130 a292 112 0 1 0 584 0 a292 112 0 1 0 -584 0" />
                </circle>
              </g>
            )}
          </svg>
          <h1 className="home__title display">
            <span className="line">
              <span className="w" style={{ ['--d' as string]: '80ms' }}>{head}</span>
            </span>
            <span className="line">
              <em className="w" style={{ ['--d' as string]: '260ms' }}>{rest.join(' ')}</em>
            </span>
          </h1>
          <p className="home__byline">
            <span>{name}</span>
            <span>{tagline}</span>
          </p>
        </div>

        <MenuObject kind="work" to="/work" label="WORK" color={first?.color ?? '#E45C28'} vars={{ depth: 14, dur: 6.4, rot: -6, fx: -120, fy: -60, delay: 650, amp: 8 }}>
          <span className="hobj__shape sleeve">
            <span className="sleeve__disc"><Vinyl color={first?.color ?? '#E45C28'} /></span>
            <span className="sleeve__cover">
              {first?.cover ? <SmartImage image={first.cover} alt="" eager label={first.title} color={first.color} /> : <span className="sleeve__blank" />}
            </span>
          </span>
          <span className="hobj__caption">
            <span className="hobj__label">WORK</span>
            <span className="hobj__meta">{pad2(works.length)} RECORDS</span>
          </span>
        </MenuObject>

        <MenuObject kind="about" to="/about" label="ABOUT" color="#E9DFCC" vars={{ depth: -10, dur: 7.8, rot: 5, fx: 140, fy: -70, delay: 780, amp: 6 }}>
          <span className="hobj__shape paper">
            <span className="paper__tape" aria-hidden="true" />
            <span className="paper__no">No. 02 — LINER NOTES</span>
            <span className="paper__title">About</span>
            <span className="paper__lines" aria-hidden="true"><i /><i /><i /><i /></span>
            <span className="paper__foot">{profile?.name ?? 'Gyuri Kim'}</span>
          </span>
        </MenuObject>

        <MenuObject kind="archive" to="/archive" label="ARCHIVE" color="#121110" radius="50%" vars={{ depth: 18, dur: 8.6, rot: -3, fx: -140, fy: 80, delay: 900, amp: 9 }}>
          <span className="hobj__shape record">
            <Vinyl color="var(--accent)" />
          </span>
          <span className="hobj__caption">
            <span className="hobj__label">ARCHIVE</span>
            <span className="hobj__meta">{pad2(archive.length)} PIECES</span>
          </span>
        </MenuObject>

        <MenuObject kind="contact" to="/contact" label="CONTACT" color="#E45C28" vars={{ depth: -14, dur: 7.1, rot: 7, fx: 130, fy: 90, delay: 1020, amp: 7 }}>
          <span className="hobj__shape ticket">
            <span className="ticket__stub">
              <span>ADMIT</span>
              <span>ONE</span>
            </span>
            <span className="ticket__main">
              <span className="ticket__small">SIDE B · CREDITS</span>
              <span className="ticket__title">Contact</span>
              <span className="ticket__small">{profile?.location ?? 'SEOUL'} — {new Date().getFullYear()}</span>
            </span>
          </span>
        </MenuObject>
      </div>

      <p className="home__hint" aria-hidden="true">
        SELECT A MENU TO EXPLORE
      </p>
    </div>
  );
}

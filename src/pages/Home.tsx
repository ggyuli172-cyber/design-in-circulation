import { useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Project } from '../data/types';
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

function RollTicket({ keep = false, serial, location }: { keep?: boolean; serial: number; location?: string }) {
  return (
    <span className="rt">
      <span className="rt__frame">
        <span className="rt__no">{serial}</span>
        <span className={`rt__title ${keep ? 'rt__title--keep' : ''}`}>{keep ? 'Keep this ticket' : 'Contact'}</span>
        <span className="rt__fine">
          {keep ? 'SIDE B · CREDITS' : `${(location ?? 'Seoul').toUpperCase()} — ${new Date().getFullYear()}`}
        </span>
      </span>
    </span>
  );
}

export default function Home() {
  const { data, works, archive } = useSiteData();
  const rm = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const profile = data?.profile;
  usePageMeta(`${profile?.siteTitle ?? 'Design in Circulation'} — ${profile?.name ?? ''}`, profile?.heroIntro);

  // 실제 작품이 있으면 그중에서, 없으면 샘플 중에서 무작위로 한 장 (WORK 앨범 / ABOUT 신문 사진)
  const pick = (list: Project[]) => {
    const withCover = list.filter((p) => p.cover?.src);
    const real = withCover.filter((p) => !p.isSample);
    const pool = real.length ? real : withCover;
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : undefined;
  };
  const first = useMemo(() => pick(works) ?? works[0], [works]);
  const paperPhoto = useMemo(() => pick(works), [works]);
  // ARCHIVE 레코드 부채: 아카이브 이미지를 섞어서 LP 라벨에 사용
  const archiveCovers = useMemo(() => {
    const withCover = archive.filter((p) => p.cover?.src);
    const real = withCover.filter((p) => !p.isSample);
    const list = (real.length ? real : withCover).slice();
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }, [archive]);

  const onMove = (e: React.PointerEvent) => {
    if (rm || e.pointerType !== 'mouse' || !root.current) return;
    const { innerWidth: w, innerHeight: h } = window;
    root.current.style.setProperty('--mx', ((e.clientX / w) * 2 - 1).toFixed(3));
    root.current.style.setProperty('--my', ((e.clientY / h) * 2 - 1).toFixed(3));
  };

  const titleWords = (profile?.siteTitle ?? 'Design in Circulation').split(' ');
  const [head, ...rest] = titleWords;
  // 랜섬 노트 타이틀: 첫 단어 / 나머지 두 줄, 글자마다 다른 서체·색 조각
  const titleLines = [head, rest.join(' ')].filter(Boolean);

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
          <h1 className="home__title display rn-title" aria-label={titleWords.join(' ')}>
            {titleLines.map((line, li) => (
              <span className="line" aria-hidden="true" key={li}>
                {[...line].map((ch, k) => {
                  const i = li * 17 + k;
                  if (ch === ' ') return <span className="rn-gap" key={k} />;
                  return (
                    <span
                      key={k}
                      className={`rn rn--${(i * 5 + li) % 7}`}
                      style={{
                        '--r': `${((i * 53) % 11) - 5}deg`,
                        '--y': `${((i * 29) % 9) - 4}px`,
                        '--d': `${80 + i * 55}ms`,
                        '--w': `${2.4 + ((i * 37) % 5) * 0.5}s`,
                      } as CSSProperties}
                    >
                      {ch}
                    </span>
                  );
                })}
              </span>
            ))}
          </h1>
          <p className="home__byline">
            <span className="home__name">{profile?.name ?? 'Gyuri Kim'}</span>
          </p>
        </div>

        <MenuObject kind="work" to="/project" label="PROJECT" color={first?.color ?? '#E45C28'} vars={{ depth: 14, dur: 6.4, rot: -6, fx: -120, fy: -60, delay: 650, amp: 8 }}>
          <span className="hobj__shape sleeve">
            <span className="sleeve__disc"><Vinyl color={first?.color ?? '#E45C28'} /></span>
            <span className="sleeve__cover">
              {first?.cover ? <SmartImage image={first.cover} alt="" eager label="" color={first.color} /> : <span className="sleeve__blank" />}
            </span>
          </span>
          <span className="hobj__caption">
            <span className="hobj__label">PROJECT</span>
            <span className="hobj__meta">{pad2(works.length)} RECORDS</span>
          </span>
        </MenuObject>

        <MenuObject kind="about" to="/about" label="ABOUT" color="#E9DFCC" vars={{ depth: -10, dur: 7.8, rot: 5, fx: 140, fy: -70, delay: 780, amp: 6 }}>
          <span className="hobj__shape paper">
            <span className="paper__tape" aria-hidden="true" />
            <span className="paper__no">No. 02 — PERSONAL DETAILS</span>
            <span className="paper__title">About</span>
            <span className="paper__date">
              <span>~{new Date().getFullYear()}</span>
            </span>
            <span className="paper__story">
              <span className="paper__photo">
                {profile?.portrait ? (
                  <SmartImage image={profile.portrait} alt="" eager label="" color="#E45C28" style={{ objectPosition: '50% 30%' }} />
                ) : paperPhoto?.cover ? (
                  <SmartImage image={paperPhoto.cover} alt="" eager label="" color={paperPhoto.color} />
                ) : (
                  <span className="sleeve__blank" />
                )}
              </span>
              <span className="paper__text" aria-hidden="true">
                {Array(5)
                  .fill(profile?.heroIntro || 'A visual designer working across editorial, identity and image, collecting ideas the way records are collected.')
                  .join(' ')}
              </span>
            </span>
            <span className="paper__foot">{profile?.name ?? 'Gyuri Kim'}</span>
          </span>
        </MenuObject>

        <MenuObject kind="archive" to="/archive" label="ARCHIVE" color="#121110" radius="50%" vars={{ depth: 18, dur: 8.6, rot: -3, fx: -140, fy: 80, delay: 900, amp: 9 }}>
          <span className="hobj__shape record rfan">
            {[4, 3, 2, 1].map((k) => (
              <span key={k} className="rfan__d" style={{ '--i': k } as CSSProperties} aria-hidden="true">
                <Vinyl color="var(--accent)" img={archiveCovers.length ? archiveCovers[k % archiveCovers.length].cover?.src : undefined} />
              </span>
            ))}
            <Vinyl color="var(--accent)" img={archiveCovers[0]?.cover?.src} />
          </span>
          <span className="hobj__caption">
            <span className="hobj__label">ARCHIVE</span>
            <span className="hobj__meta">{pad2(archive.length)} PIECES</span>
          </span>
        </MenuObject>

        <MenuObject kind="contact" to="/contact" label="CONTACT" color="#E45C28" vars={{ depth: -14, dur: 7.1, rot: 7, fx: 130, fy: 90, delay: 1020, amp: 7 }}>
          {/* 롤 티켓: 평소에는 잘린 한 장, 마우스를 올리면 뒤에서 티켓이 줄줄이 풀려 나옴 */}
          <span className="hobj__shape tix">
            {[5, 4, 3, 2, 1].map((k) => (
              <span
                key={k}
                className="tix__t tix__t--roll"
                aria-hidden="true"
                style={{
                  '--k': k,
                  '--zx': `${(k % 2 ? -34 : -10) - k * 7}%`,
                  '--zr': `${k % 2 ? -13 : 9}deg`,
                } as CSSProperties}
              >
                <RollTicket keep={k % 2 === 1} serial={650081 + k} />
              </span>
            ))}
            <span className="tix__t tix__t--main">
              <RollTicket serial={650081} location={profile?.location} />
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

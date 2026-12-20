import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../data/DataProvider';
import type { Project } from '../data/types';
import { SmartImage } from '../components/SmartImage';
import { SampleBadge, Vinyl } from '../components/Chrome';
import { useZoomTo } from '../components/TransitionLayer';
import { pad2, session, usePageMeta } from '../lib/hooks';

const SEL_KEY = 'dic:work:selected';
const SHELF_KEY = 'dic:work:shelf';
const SCROLL_KEY = 'dic:work:scrollY';

export default function Work() {
  const { works, data } = useSiteData();
  const zoomTo = useZoomTo();
  const profile = data?.profile;

  const initialIndex = () => {
    const id = session.get(SEL_KEY);
    const i = works.findIndex((w) => w.id === id);
    return i >= 0 ? i : 0;
  };
  const [index, setIndex] = useState(initialIndex);
  const [dir, setDir] = useState<1 | -1>(1);
  const [layers, setLayers] = useState<{ p: Project; key: number }[]>([]);
  const shelfRef = useRef<HTMLDivElement>(null);
  const coverRef = useRef<HTMLButtonElement>(null);
  const layerKey = useRef(0);

  // 데이터가 갱신되어 작품 수가 바뀌어도 인덱스가 범위를 벗어나지 않도록
  const safeIndex = Math.min(index, Math.max(0, works.length - 1));
  const current = works[safeIndex];

  usePageMeta(
    current ? `Project — ${current.title} | ${profile?.siteTitle ?? 'Design in Circulation'}` : `Project | ${profile?.siteTitle ?? ''}`,
    current?.summary,
  );

  // 커버 레이어: 이전 커버가 빠지고 새 커버가 들어오는 교차 전환
  useEffect(() => {
    if (!current) return;
    session.set(SEL_KEY, current.id);
    layerKey.current += 1;
    const key = layerKey.current;
    setLayers((ls) => [...ls.filter((l) => l.p.id !== current.id).slice(-1), { p: current, key }]);
    const t = setTimeout(() => setLayers((ls) => ls.filter((l) => l.key === key)), 650);
    return () => clearTimeout(t);
  }, [current]);

  // 이전/다음 작품 이미지 미리 불러오기
  useEffect(() => {
    if (!works.length) return;
    [works[(safeIndex + 1) % works.length], works[(safeIndex - 1 + works.length) % works.length]].forEach((p) => {
      if (p?.cover?.src && !p.cover.src.startsWith('data:')) {
        const im = new Image();
        im.src = p.cover.src;
      }
    });
  }, [safeIndex, works]);

  // 상세 페이지에서 돌아왔을 때 선반·페이지 스크롤 위치 복원
  useLayoutEffect(() => {
    const s = Number(session.get(SHELF_KEY));
    if (shelfRef.current && s) shelfRef.current.scrollLeft = s;
    const y = Number(session.get(SCROLL_KEY));
    if (y) window.scrollTo(0, y);
    // 상세 페이지에서 이전/다음으로 이동했다면 그 작품이 선반에 보이도록
    requestAnimationFrame(() => keepInView(index));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const keepInView = useCallback((i: number) => {
    const shelf = shelfRef.current;
    const el = shelf?.querySelector<HTMLElement>(`[data-index="${i}"]`);
    if (!shelf || !el) return;
    const pad = 48;
    const left = el.offsetLeft; // .shelf가 position:relative 이므로 선반 기준 좌표
    const right = left + el.offsetWidth;
    if (left - pad < shelf.scrollLeft) shelf.scrollTo({ left: left - pad, behavior: 'smooth' });
    else if (right + pad > shelf.scrollLeft + shelf.clientWidth) shelf.scrollTo({ left: right + pad - shelf.clientWidth, behavior: 'smooth' });
  }, []);

  const select = useCallback(
    (i: number) => {
      if (!works.length) return;
      const n = (i + works.length) % works.length;
      setDir(n >= safeIndex ? 1 : -1);
      setIndex(n);
      requestAnimationFrame(() => keepInView(n));
    },
    [works.length, safeIndex, keepInView],
  );

  // 키보드 ← →
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, select, [role="dialog"]') || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        select(safeIndex + 1);
        focusAlbum(safeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        select(safeIndex - 1);
        focusAlbum(safeIndex - 1);
      }
    };
    const focusAlbum = (i: number) => {
      // 선반 안에 포커스가 있을 때만 포커스도 함께 이동 (로빙 탭인덱스)
      if (!shelfRef.current?.contains(document.activeElement)) return;
      const n = (i + works.length) % works.length;
      requestAnimationFrame(() => shelfRef.current?.querySelector<HTMLElement>(`[data-index="${n}"]`)?.focus({ preventScroll: true }));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [select, safeIndex, works.length]);

  // 마우스 드래그로 선반 스크롤 (클릭과 구분)
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !shelfRef.current) return;
    drag.current = { down: true, x: e.clientX, left: shelfRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d.down || !shelfRef.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6 && !d.moved) {
      d.moved = true;
      shelfRef.current.classList.add('is-dragging');
      shelfRef.current.setPointerCapture(e.pointerId);
    }
    if (d.moved) shelfRef.current.scrollLeft = d.left - dx;
  };
  const endDrag = (e: React.PointerEvent) => {
    const d = drag.current;
    d.down = false;
    if (shelfRef.current) {
      shelfRef.current.classList.remove('is-dragging');
      if (shelfRef.current.hasPointerCapture(e.pointerId)) shelfRef.current.releasePointerCapture(e.pointerId);
    }
  };
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.stopPropagation();
      e.preventDefault();
      drag.current.moved = false;
    }
  };

  // 대표 이미지 영역 터치 스와이프 → 이전/다음 작품
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onTouchStart = (e: React.TouchEvent) => {
    swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    swiped.current = false;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!swipe.current) return;
    const dx = e.changedTouches[0].clientX - swipe.current.x;
    const dy = e.changedTouches[0].clientY - swipe.current.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped.current = true;
      select(safeIndex + (dx < 0 ? 1 : -1));
    }
    swipe.current = null;
  };

  const openProject = (p: Project) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    session.set(SHELF_KEY, String(shelfRef.current?.scrollLeft ?? 0));
    session.set(SCROLL_KEY, String(window.scrollY));
    zoomTo(coverRef.current, `/project/${encodeURIComponent(p.id)}`, { image: p.cover?.src, color: p.color });
  };

  if (!current) {
    return (
      <div className="empty-state">
        <Vinyl color="#423E39" className="empty-state__vinyl" />
        <p className="eyebrow">THE SHELF IS EMPTY</p>
        <h1 className="display">아직 공개된 작품이 없습니다.</h1>
        <p className="muted">Google Form으로 작품을 등록하면 이곳에 앨범처럼 진열됩니다.</p>
      </div>
    );
  }

  const workStyle = { '--glow': current.color } as CSSProperties;
  const titleParts = (profile?.siteTitle ?? 'Design in Circulation').split(' ');

  return (
    <div className="work" style={workStyle}>
      <div className="work__glow" aria-hidden="true" />

      <section className="work-hero" aria-label="선택된 작품">
        {/* 왼쪽 — 타이틀 & 소개 */}
        <div className="work-hero__intro">
          <p className="eyebrow">{(profile?.major ? 'Visual Design Student' : profile?.tagline ?? '').toUpperCase()}</p>
          <h1 className="work-hero__title display">
            {titleParts[0]}
            <br />
            <span className="title-in">{titleParts[1]}</span> <span className="orbit-word">
              {titleParts.slice(2).join(' ')}
              <svg className="orbit-word__ring" viewBox="0 0 300 120" aria-hidden="true" preserveAspectRatio="none">
                <ellipse cx="150" cy="60" rx="146" ry="50" transform="rotate(-8 150 60)" fill="none" stroke="var(--accent)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
              </svg>
            </span>
          </h1>
          {profile?.heroIntro && <p className="work-hero__lede">{profile.heroIntro}</p>}
          <Link to="/about" className="arrow-link" aria-label="디자이너 소개 보기">
            <span className="arrow-link__line" aria-hidden="true" />
            <span className="arrow-link__text">ABOUT THE DESIGNER</span>
          </Link>
        </div>

        {/* 중앙 — 커버 & LP */}
        <div className="work-hero__stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          <div className="record-stack" style={{ ['--dir' as string]: dir }}>
            <div className="record-stack__vinyl" key={`v-${current.id}`}>
              <Vinyl color={current.color} />
            </div>
            <button ref={coverRef} className="record-stack__sleeve" onClick={() => openProject(current)} aria-label={`${current.title} 상세 보기`}>
              {layers.map((l) => (
                <span key={l.key} className={`sleeve-layer ${l.p.id === current.id ? 'is-in' : 'is-out'}`}>
                  <SmartImage image={l.p.cover} eager label={l.p.title} color={l.p.color} alt={l.p.cover?.alt ?? `${l.p.title} 앨범 커버`} />
                </span>
              ))}
              <span className="sleeve-edge" aria-hidden="true" />
              <span className="sleeve-tape" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 오른쪽 — 작품 정보 */}
        <div className="work-hero__info" aria-live="polite">
          <div className="info-top">
            <span className="mono info-count">
              <b>{pad2(safeIndex + 1)}</b> / {pad2(works.length)}
            </span>
            <span className="info-arrows">
              <button className="icon-btn" onClick={() => select(safeIndex - 1)} aria-label="이전 작품">
                ←
              </button>
              <button className="icon-btn" onClick={() => select(safeIndex + 1)} aria-label="다음 작품">
                →
              </button>
            </span>
          </div>
          <div className="info-body" key={current.id}>
            <h2 className="info-title display">
              <em>{current.title}</em>
              <SampleBadge show={current.isSample} />
            </h2>
            <ul className="tags" aria-label="카테고리">
              {current.categories.map((c) => (
                <li key={c}>{c}</li>
              ))}
              {current.year && <li className="tags__year">{current.year}</li>}
            </ul>
            {current.summary && <p className="info-summary">{current.summary}</p>}
            <button className="btn btn--solid" onClick={() => openProject(current)}>
              VIEW PROJECT <span aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </section>

      {/* 하단 — 앨범 선반 */}
      <section className="shelf-wrap" aria-label="앨범 컬렉션">
        <button className="shelf-arrow shelf-arrow--prev" onClick={() => select(safeIndex - 1)} aria-label="이전 작품">
          ‹
        </button>
        <div
          className="shelf"
          ref={shelfRef}
          role="listbox"
          aria-label="작품 목록 — 좌우 방향키로 이동"
          aria-orientation="horizontal"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClickCapture={onClickCapture}
          onScroll={() => session.set(SHELF_KEY, String(shelfRef.current?.scrollLeft ?? 0))}
        >
          {works.map((p, i) => (
            <button
              key={p.id}
              data-index={i}
              role="option"
              aria-selected={i === safeIndex}
              tabIndex={i === safeIndex ? 0 : -1}
              className={`album ${i === safeIndex ? 'is-selected' : ''}`}
              style={{ ['--tilt' as string]: `${((i * 37) % 5) - 2}deg` } as CSSProperties}
              onClick={() => select(i)}
              aria-label={`${pad2(i + 1)}. ${p.title}${p.year ? `, ${p.year}` : ''}`}
            >
              <span className="album__art">
                <SmartImage image={p.cover} label={p.title} color={p.color} alt={p.cover?.alt ?? `${p.title} 앨범 커버`} eager={i < 6} />
              </span>
              <span className="album__reflect" aria-hidden="true">
                <SmartImage image={p.cover} alt="" label="" color={p.color} eager={i < 6} />
              </span>
              <span className="album__no mono" aria-hidden="true">
                {pad2(i + 1)}
              </span>
            </button>
          ))}
        </div>
        <button className="shelf-arrow shelf-arrow--next" onClick={() => select(safeIndex + 1)} aria-label="다음 작품">
          ›
        </button>
        <div className="shelf-plank" aria-hidden="true" />
        <p className="shelf-hint mono" aria-hidden="true">
          ← DRAG · SWIPE · ARROW KEYS →
        </p>
      </section>
    </div>
  );
}

import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSiteData } from '../data/DataProvider';
import type { ImageAsset, Project } from '../data/types';
import { SmartImage } from '../components/SmartImage';
import { Lightbox } from '../components/Lightbox';
import { SampleBadge, Vinyl } from '../components/Chrome';
import { pad2, session, usePageMeta } from '../lib/hooks';

/** 퍼가기 코드(<iframe src="…">)를 붙여 넣었으면 src만 꺼냅니다 */
function cleanUrl(raw: string): string {
  const t = raw.trim();
  const m = t.match(/src=["']([^"']+)["']/i);
  return (m ? m[1] : t).replace(/&amp;/g, '&');
}

/** YouTube / Vimeo 주소면 임베드 주소로 변환, 아니면 null */
function toEmbed(raw?: string): string | null {
  if (!raw) return null;
  try {
    const u = new URL(cleanUrl(raw));
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be' && u.pathname.length > 1) return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      const parts = u.pathname.split('/').filter(Boolean);
      const v = u.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(parts[0]) ? parts[1] : '');
      if (v) return `https://www.youtube-nocookie.com/embed/${v}`;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      // vimeo.com/123456789 · vimeo.com/123456789/abcdef(링크 공유용 비공개 주소)
      // vimeo.com/channels/…/123456789 · player.vimeo.com/video/123456789?h=abcdef
      const parts = u.pathname.split('/').filter(Boolean);
      const i = parts.findIndex((s) => /^\d+$/.test(s));
      if (i >= 0) {
        const id = parts[i];
        const hash = u.searchParams.get('h') || (parts[i + 1] && /^[0-9a-f]{6,}$/i.test(parts[i + 1]) ? parts[i + 1] : '');
        const q = new URLSearchParams({ dnt: '1', title: '0', byline: '0', portrait: '0' });
        if (hash) q.set('h', hash);
        return `https://player.vimeo.com/video/${id}?${q.toString()}`;
      }
    }
  } catch {
    /* 잘못된 주소 */
  }
  return null;
}

/** '영상 링크' 칸에 여러 개를 넣어도(줄바꿈·쉼표로 구분) 각각 처리 */
function splitVideos(v?: string): string[] {
  if (!v) return [];
  if (/<iframe/i.test(v)) return (v.match(/<iframe[\s\S]*?<\/iframe>|<iframe[^>]*>/gi) ?? []).map(cleanUrl);
  return v.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
}

/** 가로로 긴 이미지(슬라이드·보드)는 갤러리에서 한 줄 전체를 쓰도록 표시 */
function markWideImg(img: HTMLImageElement) {
  if (!img.naturalWidth) return;
  img.closest('.figure')?.classList.toggle('is-wide', img.naturalWidth / img.naturalHeight > 1.25);
}
function markWide(e: { target: EventTarget }) {
  if (e.target instanceof HTMLImageElement) markWideImg(e.target);
}

/** 영상 비율(세로 영상 등)에 맞춰 프레임 크기를 정합니다 — Vimeo는 oEmbed로 실제 비율을 가져옴 */
function VideoEmbed({ src, title }: { src: string; title: string }) {
  const [ratio, setRatio] = useState<number | null>(null);
  useEffect(() => {
    const m = src.match(/player\.vimeo\.com\/video\/(\d+)/);
    if (!m) return;
    const h = new URL(src).searchParams.get('h');
    const page = `https://vimeo.com/${m[1]}${h ? `/${h}` : ''}`;
    let alive = true;
    fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(page)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (alive && d?.width && d?.height) setRatio(d.width / d.height);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [src]);
  const portrait = ratio !== null && ratio < 1;
  return (
    <div className={`video${portrait ? ' video--portrait' : ''}`} style={ratio ? ({ aspectRatio: String(ratio) } as CSSProperties) : undefined}>
      <iframe
        src={src}
        title={title}
        loading="lazy"
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
      />
    </div>
  );
}

function Track({ no, en, ko, children }: { no: string; en: string; ko: string; children: ReactNode }) {
  return (
    <section className="track">
      <header className="track__head">
        <span className="track__no mono">{no}</span>
        <h2 className="track__title">
          <em>{en}</em>
          <span>{ko}</span>
        </h2>
      </header>
      <div className="track__body">{children}</div>
    </section>
  );
}

const Text = ({ children }: { children?: string }) => (children ? <p className="prose">{children}</p> : null);

export default function ProjectDetail() {
  const { id = '' } = useParams();
  const { data, works } = useSiteData();
  const [lb, setLb] = useState<number | null>(null);

  const project = data?.projects.find((p) => p.id === id);
  const workIndex = works.findIndex((p) => p.id === id);

  usePageMeta(
    project ? `${project.title} | ${data?.profile.siteTitle ?? 'Design in Circulation'}` : 'Project not found',
    project?.summary,
  );

  // WORK로 돌아갈 때 이 작품이 선택되어 있도록
  if (project && workIndex >= 0) session.set('dic:work:selected', project.id);

  const gallery = useMemo<ImageAsset[]>(() => {
    if (!project) return [];
    return [project.mainImage ?? project.cover, ...project.processImages, ...project.finalImages].filter(Boolean) as ImageAsset[];
  }, [project]);

  // 캐시에서 바로 뜬 이미지도 가로/세로 판단
  useEffect(() => {
    const t = window.setTimeout(() => document.querySelectorAll<HTMLImageElement>('.detail .gallery img').forEach(markWideImg), 60);
    return () => window.clearTimeout(t);
  }, [project?.id]);

  if (!project) {
    return (
      <div className="empty-state">
        <Vinyl color="#423E39" className="empty-state__vinyl" />
        <p className="eyebrow">404 · RECORD NOT FOUND</p>
        <h1 className="display">이 작품을 찾을 수 없습니다.</h1>
        <p className="muted">비공개로 전환되었거나 주소가 바뀌었을 수 있습니다.</p>
        <Link className="btn" to="/project">
          ← BACK TO COLLECTION
        </Link>
      </div>
    );
  }

  const p = project;
  const prev: Project | undefined = workIndex >= 0 && works.length > 1 ? works[(workIndex - 1 + works.length) % works.length] : undefined;
  const next: Project | undefined = workIndex >= 0 && works.length > 1 ? works[(workIndex + 1) % works.length] : undefined;
  const mainIdx = 0;
  const processStart = 1;
  const finalStart = 1 + p.processImages.length;
  // 영상 링크 칸 + 외부 링크 중 YouTube·Vimeo 주소는 화면 안에 영상으로 보여 줍니다
  const videoItems = splitVideos(p.videoUrl).map((url) => ({ url, embed: toEmbed(url) }));
  const linkVideos = p.links.map((l) => ({ ...l, embed: toEmbed(l.url) }));
  const embeds = [...new Set([...videoItems, ...linkVideos].map((v) => v.embed).filter((e): e is string => !!e))];
  const plainVideoLinks = videoItems.filter((v) => !v.embed);
  const plainLinks = linkVideos.filter((l) => !l.embed);
  const catalog = `DIC-${pad2(workIndex >= 0 ? workIndex + 1 : 0)}${p.year ? `·${p.year.slice(-2)}` : ''}`;

  const credits: [string, ReactNode][] = (
    [
      ['Category', p.categories.join(' / ')],
      ['Year', p.year],
      ['Duration', p.duration],
      ['Type', p.teamType],
      ['Role', p.role],
      ['Tools', p.tools.join(', ')],
    ] as [string, string | undefined][]
  ).filter(([, v]) => !!v) as [string, ReactNode][];

  // 트랙 번호는 실제 표시되는 섹션에만 붙도록 계산
  let n = 0;
  const no = () => {
    n += 1;
    return `${n <= 4 ? 'A' : 'B'}${n <= 4 ? n : n - 4}`;
  };

  const sections: ReactNode[] = [];
  if (p.overview) sections.push(<Track key="ov" no={no()} en="Overview" ko="프로젝트 개요"><Text>{p.overview}</Text></Track>);
  if (p.intent) sections.push(<Track key="in" no={no()} en="Intent" ko="기획 의도"><Text>{p.intent}</Text></Track>);
  if (p.research) sections.push(<Track key="re" no={no()} en="Research" ko="문제 정의 및 리서치"><Text>{p.research}</Text></Track>);
  if (p.concept) sections.push(<Track key="co" no={no()} en="Concept" ko="디자인 콘셉트"><Text>{p.concept}</Text></Track>);
  if (p.process || p.processImages.length)
    sections.push(
      <Track key="pr" no={no()} en="Process" ko="디자인 발전 과정">
        <Text>{p.process}</Text>
        {p.processImages.length > 0 && (
          <div className="gallery" onLoadCapture={markWide}>
            {p.processImages.map((im, i) => (
              <button key={im.src + i} className="figure" onClick={() => setLb(processStart + i)} aria-label={`${im.alt ?? '과정 이미지'} 확대`}>
                <SmartImage image={im} label={p.title} color={p.color} />
              </button>
            ))}
          </div>
        )}
      </Track>,
    );
  if (p.outcome || p.finalImages.length)
    sections.push(
      <Track key="fi" no={no()} en="Final" ko="최종 결과물">
        <Text>{p.outcome}</Text>
        {p.finalImages.length > 0 && (
          <div className="gallery" onLoadCapture={markWide}>
            {p.finalImages.map((im, i) => (
              <button key={im.src + i} className="figure" onClick={() => setLb(finalStart + i)} aria-label={`${im.alt ?? '결과물 이미지'} 확대`}>
                <SmartImage image={im} label={p.title} color={p.color} />
              </button>
            ))}
          </div>
        )}
      </Track>,
    );
  if (embeds.length || plainVideoLinks.length || plainLinks.length)
    sections.push(
      <Track key="li" no={no()} en="Watch & Links" ko="영상 및 외부 링크">
        {embeds.map((src, i) => (
          <VideoEmbed key={src} src={src} title={embeds.length > 1 ? `${p.title} 영상 ${i + 1}` : `${p.title} 영상`} />
        ))}
        {(plainVideoLinks.length > 0 || plainLinks.length > 0) && (
          <ul className="link-list">
            {plainVideoLinks.map((v) => (
              <li key={v.url}>
                <a href={v.url} target="_blank" rel="noopener noreferrer">
                  영상 보기 <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
            {plainLinks.map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer">
                  {l.label} <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </Track>,
    );
  if (p.reflection) sections.push(<Track key="rf" no={no()} en="Liner Notes" ko="작업 후기 및 배운 점"><Text>{p.reflection}</Text></Track>);

  return (
    <article className="detail" style={{ '--glow': p.color } as CSSProperties}>
      <div className="work__glow" aria-hidden="true" />
      <div className="detail__top">
        <Link to="/project" className="back-link">
          ← BACK TO COLLECTION
        </Link>
        <span className="mono muted">{catalog}</span>
      </div>

      {/* 게이트폴드 — 앞면 커버와 펼쳐지는 안쪽 면 */}
      <header className="gatefold">
        <div className="gatefold__front">
          <SmartImage image={p.cover} eager label={p.title} color={p.color} />
        </div>
        <div className="gatefold__inner">
          <p className="eyebrow">
            {workIndex >= 0 ? `RECORD ${pad2(workIndex + 1)} OF ${pad2(works.length)}` : 'FROM THE ARCHIVE'}
          </p>
          <h1 className="gatefold__title display">
            <em>{p.title}</em>
          </h1>
          <SampleBadge show={p.isSample} />
          {p.summary && <p className="gatefold__summary">{p.summary}</p>}
          {credits.length > 0 && (
            <dl className="credits">
              {credits.map(([k, v]) => (
                <div key={k} className="credits__row">
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </header>

      {gallery[mainIdx] && (
        <button className="detail__main figure" onClick={() => setLb(mainIdx)} aria-label="메인 이미지 확대">
          <SmartImage image={gallery[mainIdx]} eager label={p.title} color={p.color} />
        </button>
      )}

      <div className="tracks">{sections}</div>

      <nav className="record-nav" aria-label="다른 작품">
        {prev ? (
          <Link to={`/project/${encodeURIComponent(prev.id)}`} className="record-nav__item">
            <span className="record-nav__thumb">
              <SmartImage image={prev.cover} label={prev.title} color={prev.color} alt="" />
            </span>
            <span>
              <span className="mono muted">← PREVIOUS RECORD</span>
              <em className="record-nav__title">{prev.title}</em>
            </span>
          </Link>
        ) : (
          <span />
        )}
        <Link to="/project" className="btn record-nav__back">
          BACK TO COLLECTION
        </Link>
        {next ? (
          <Link to={`/project/${encodeURIComponent(next.id)}`} className="record-nav__item record-nav__item--next">
            <span>
              <span className="mono muted">NEXT RECORD →</span>
              <em className="record-nav__title">{next.title}</em>
            </span>
            <span className="record-nav__thumb">
              <SmartImage image={next.cover} label={next.title} color={next.color} alt="" />
            </span>
          </Link>
        ) : (
          <span />
        )}
      </nav>

      <Lightbox images={gallery} index={lb} onChange={setLb} />
    </article>
  );
}

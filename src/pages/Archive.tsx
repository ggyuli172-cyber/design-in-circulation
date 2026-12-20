import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../data/DataProvider';
import { ARCHIVE_CATEGORIES } from '../config/site';
import type { ImageAsset } from '../data/types';
import { SmartImage } from '../components/SmartImage';
import { Lightbox } from '../components/Lightbox';
import { pad2, usePageMeta } from '../lib/hooks';

export default function Archive() {
  const { archive, data } = useSiteData();
  const [filter, setFilter] = useState('ALL');
  const [lb, setLb] = useState<number | null>(null);
  usePageMeta(`Archive | ${data?.profile.siteTitle ?? ''}`, '일러스트, 캐릭터, 그래픽 실험, 타이포그래피 습작 아카이브');

  // 실제 데이터에 있는 카테고리만 표시 (기본 순서 → 새 카테고리는 뒤에)
  const categories = useMemo(() => {
    const present = new Set(archive.flatMap((p) => p.categories));
    const ordered = ARCHIVE_CATEGORIES.filter((c) => present.has(c));
    const extra = [...present].filter((c) => !ARCHIVE_CATEGORIES.includes(c)).sort();
    return ['ALL', ...ordered, ...extra];
  }, [archive]);

  const shown = filter === 'ALL' ? archive : archive.filter((p) => p.categories.includes(filter));
  const images: ImageAsset[] = shown.map((p) => (p.mainImage ?? p.cover ?? { src: '' }) as ImageAsset);

  return (
    <div className="archive">
      <header className="archive__head">
        <div>
          <p className="eyebrow">B-SIDES, DEMOS & RARITIES</p>
          <h1 className="display archive__title">
            The <em>Archive</em>
          </h1>
        </div>
        <p className="archive__count mono">
          {pad2(shown.length)} / {pad2(archive.length)} PIECES
        </p>
      </header>

      <div className="filters" role="group" aria-label="카테고리 필터">
        {categories.map((c) => (
          <button key={c} className={`filter ${filter === c ? 'is-active' : ''}`} aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {c}
            <sup>{c === 'ALL' ? archive.length : archive.filter((p) => p.categories.includes(c)).length}</sup>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="muted archive__empty">이 카테고리에는 아직 작업물이 없습니다.</p>
      ) : (
        <ul className="masonry" key={filter}>
          {shown.map((p, i) => (
            <li key={p.id} className="masonry__item" style={{ ['--i' as string]: i }}>
              <button className="tile" onClick={() => setLb(i)} aria-label={`${p.title}${p.year ? `, ${p.year}` : ''} 크게 보기`}>
                <SmartImage image={p.mainImage ?? p.cover} label={p.title} color={p.color} alt={p.mainImage?.alt ?? p.cover?.alt ?? p.title} />
                <span className="tile__meta" aria-hidden="true">
                  <em>{p.title}</em>
                  <span className="mono">
                    {p.categories[0]} {p.year && `· ${p.year}`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Lightbox
        images={images}
        index={lb}
        onChange={setLb}
        caption={(i) => {
          const p = shown[i];
          return (
            <span className="lb-caption">
              <em>{p.title}</em>
              <span className="mono">
                {p.categories.join(' / ')} {p.year && `· ${p.year}`}
              </span>
              {p.display === 'BOTH' && (
                <Link to={`/project/${encodeURIComponent(p.id)}`} className="lb-caption__link">
                  VIEW PROJECT ↗
                </Link>
              )}
            </span>
          );
        }}
      />
    </div>
  );
}

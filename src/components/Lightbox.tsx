import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ImageAsset } from '../data/types';
import { SmartImage } from './SmartImage';
import { pad2 } from '../lib/hooks';

interface Props {
  images: ImageAsset[];
  index: number | null;
  onChange: (i: number | null) => void;
  caption?: (i: number) => React.ReactNode;
}

export function Lightbox({ images, index, onChange, caption }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<Element | null>(null);
  const open = index !== null && images[index];

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement;
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onChange(null);
      if (e.key === 'ArrowRight') onChange(((index ?? 0) + 1) % images.length);
      if (e.key === 'ArrowLeft') onChange(((index ?? 0) - 1 + images.length) % images.length);
      if (e.key === 'Tab') {
        // 간단한 포커스 트랩
        const f = document.querySelectorAll<HTMLElement>('.lightbox button, .lightbox a');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      (lastFocus.current as HTMLElement | null)?.focus?.();
    };
  }, [open, index, images.length, onChange]);

  if (!open || index === null) return null;
  const img = images[index];

  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label="이미지 확대 보기" onClick={() => onChange(null)}>
      <div className="lightbox__bar" onClick={(e) => e.stopPropagation()}>
        <span className="mono">
          {pad2(index + 1)} / {pad2(images.length)}
        </span>
        <button ref={closeRef} className="lightbox__close" onClick={() => onChange(null)} aria-label="닫기 (Esc)">
          CLOSE ✕
        </button>
      </div>
      <figure className="lightbox__stage" onClick={(e) => e.stopPropagation()}>
        <SmartImage key={img.src} image={img} eager className="lightbox__img" />
        {(caption || img.alt) && <figcaption>{caption ? caption(index) : img.alt}</figcaption>}
      </figure>
      {images.length > 1 && (
        <>
          <button className="lightbox__nav lightbox__nav--prev" aria-label="이전 이미지" onClick={(e) => { e.stopPropagation(); onChange((index - 1 + images.length) % images.length); }}>
            ←
          </button>
          <button className="lightbox__nav lightbox__nav--next" aria-label="다음 이미지" onClick={(e) => { e.stopPropagation(); onChange((index + 1) % images.length); }}>
            →
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}

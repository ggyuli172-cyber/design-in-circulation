import { useEffect, useState, type CSSProperties } from 'react';
import type { ImageAsset } from '../data/types';

interface Props {
  image?: ImageAsset;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  /** 첫 화면에 보이는 이미지는 eager, 나머지는 lazy */
  eager?: boolean;
  /** 대체 그래픽에 표시할 제목 */
  label?: string;
  color?: string;
  onClick?: () => void;
  draggable?: boolean;
}

/**
 * 1) image.src 시도 → 2) 실패하면 image.fallback(이미지 프록시) 시도
 * → 3) 그래도 실패하면 깨진 아이콘 대신 앨범 모양의 대체 그래픽 표시
 */
export function SmartImage({ image, alt, className, style, eager, label, color = '#E45C28', onClick, draggable = false }: Props) {
  const [stage, setStage] = useState<0 | 1 | 2>(image?.src ? 0 : 2);
  const [proxied, setProxied] = useState<string>();

  useEffect(() => {
    setStage(image?.src ? 0 : 2);
    setProxied(undefined);
  }, [image?.src]);

  // 프록시 주소는 JSON {mime, data(base64)}를 돌려줍니다 → data URL로 변환
  useEffect(() => {
    if (stage !== 1 || !image?.fallback) return;
    let alive = true;
    fetch(image.fallback)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return;
        if (j && j.ok && j.data) setProxied(`data:${j.mime || 'image/jpeg'};base64,${j.data}`);
        else setStage(2);
      })
      .catch(() => alive && setStage(2));
    return () => {
      alive = false;
    };
  }, [stage, image?.fallback]);

  const altText = alt ?? image?.alt ?? label ?? '';

  if (stage === 2 || !image) {
    return (
      <div className={`img-fallback ${className ?? ''}`} style={{ ...style, ['--fb' as string]: color }} role="img" aria-label={altText || '이미지를 불러올 수 없음'} onClick={onClick}>
        <span className="img-fallback__disc" aria-hidden="true" />
        {label && <span className="img-fallback__label">{label}</span>}
      </div>
    );
  }

  const src = stage === 0 ? image.src : proxied;
  if (!src) return <div className={`img-loading ${className ?? ''}`} style={style} aria-busy="true" />;

  return (
    <img
      className={className}
      style={style}
      src={src}
      alt={altText}
      width={image.width}
      height={image.height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={draggable}
      onClick={onClick}
      onError={() => setStage(stage === 0 && image.fallback ? 1 : 2)}
    />
  );
}

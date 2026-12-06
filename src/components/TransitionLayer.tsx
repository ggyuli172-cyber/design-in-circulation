import { createContext, useCallback, useContext, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { prefersReducedMotion } from '../lib/hooks';

interface ZoomOptions {
  color?: string; // 오브젝트 배경색
  image?: string; // 커버 이미지 (VIEW PROJECT)
  radius?: string; // 시작 모서리 (원형 LP 라벨 등)
}

type ZoomFn = (from: Element | null, to: string, opts?: ZoomOptions) => void;

const Ctx = createContext<ZoomFn>(() => {});

/**
 * 클릭한 오브젝트가 화면 전체로 커지며 다음 페이지로 넘어가는 전환.
 * 오버레이는 항상 어두운 배경 위에서 동작하므로 흰 화면 깜빡임이 생기지 않습니다.
 */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const busy = useRef(false);

  const zoomTo = useCallback<ZoomFn>(
    (from, to, opts = {}) => {
      if (busy.current) return;
      if (!from || prefersReducedMotion() || typeof document.body.animate !== 'function') {
        navigate(to);
        return;
      }
      busy.current = true;
      const r = from.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const layer = document.createElement('div');
      layer.className = 'zoom-layer';
      layer.setAttribute('aria-hidden', 'true');
      Object.assign(layer.style, {
        left: '0px',
        top: '0px',
        width: `${vw}px`,
        height: `${vh}px`,
        background: opts.color || '#171615',
      });
      if (opts.image) {
        const img = document.createElement('div');
        img.className = 'zoom-layer__img';
        img.style.backgroundImage = `url("${opts.image.replace(/"/g, '%22')}")`;
        layer.appendChild(img);
      }
      const veil = document.createElement('div');
      veil.className = 'zoom-layer__veil';
      layer.appendChild(veil);
      document.body.appendChild(layer);

      // 시작: 오브젝트 크기 → 끝: 화면 전체 (clip-path로 그려 레이아웃 계산 없이 부드럽게)
      const start = `inset(${r.top}px ${vw - r.right}px ${vh - r.bottom}px ${r.left}px round ${opts.radius || '2px'})`;
      const end = 'inset(0px 0px 0px 0px round 0px)';
      const grow = layer.animate([{ clipPath: start }, { clipPath: end }], {
        duration: 620,
        easing: 'cubic-bezier(.7,0,.2,1)',
        fill: 'forwards',
      });
      veil.animate([{ opacity: 0 }, { opacity: opts.image ? 0.55 : 0 }, { opacity: 1 }], {
        duration: 820,
        easing: 'ease-in',
        fill: 'forwards',
      });

      grow.finished.then(() => {
        setTimeout(() => {
          navigate(to);
          window.scrollTo(0, 0);
          requestAnimationFrame(() =>
            requestAnimationFrame(() => {
              const out = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
              out.finished.then(() => {
                layer.remove();
                busy.current = false;
              });
            }),
          );
        }, 200);
      });
    },
    [navigate],
  );

  return <Ctx.Provider value={zoomTo}>{children}</Ctx.Provider>;
}

export const useZoomTo = () => useContext(Ctx);

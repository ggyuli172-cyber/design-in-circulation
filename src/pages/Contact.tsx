import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteData } from '../data/DataProvider';
import { SampleBadge } from '../components/Chrome';
import { pad2, usePageMeta } from '../lib/hooks';

function Barcode({ seed }: { seed: string }) {
  const bars = Array.from(seed.padEnd(24, 'x')).map((ch, i) => ((ch.charCodeAt(0) * (i + 3)) % 4) + 1);
  let x = 0;
  return (
    <svg className="barcode" viewBox="0 0 140 40" aria-hidden="true">
      {bars.map((w, i) => {
        const r = <rect key={i} x={x} y="0" width={w} height="40" fill="currentColor" />;
        x += w + ((i * 7) % 3) + 1.5;
        return r;
      })}
    </svg>
  );
}

export default function Contact() {
  const { data } = useSiteData();
  const p = data!.profile;
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  usePageMeta(`Contact | ${p.siteTitle}`, `${p.name}에게 연락하기`);

  const copy = async () => {
    if (!p.email) return;
    try {
      await navigator.clipboard.writeText(p.email);
      setCopied('ok');
    } catch {
      // 클립보드 API가 막힌 환경을 위한 대체 방식
      const ta = document.createElement('textarea');
      ta.value = p.email;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      setCopied(ok ? 'ok' : 'fail');
    }
    setTimeout(() => setCopied('idle'), 2200);
  };

  const rows: { label: string; value: string; href: string; external?: boolean }[] = [];
  if (p.email) rows.push({ label: 'Email', value: p.email, href: `mailto:${p.email}` });
  p.links.forEach((l) => {
    let shown = l.url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    if (!shown) shown = l.url;
    const ig = l.url.match(/instagram\.com\/([^/?#]+)/i);
    if (ig) shown = ig[1];
    rows.push({ label: l.label, value: shown, href: l.url, external: true });
  });

  return (
    <div className="contact">
      <div className="backcover">
        <div className="backcover__head">
          <p className="eyebrow">SIDE B — CREDITS & CORRESPONDENCE</p>
          <h1 className="display contact__title">
            Let's keep it <em>in circulation</em>
          </h1>
          <p className="contact__lede">
            협업, 인턴십, 작업 문의는 아래 연락처로 보내 주세요. <SampleBadge show={p.isSample} />
          </p>
        </div>

        {rows.length > 0 ? (
          <ol className="tracklist">
            {rows.map((r, i) => (
              <li key={r.href} className="tracklist__row">
                <span className="mono tracklist__no">{pad2(i + 1)}</span>
                <span className="tracklist__label">{r.label}</span>
                <span className="tracklist__dots" aria-hidden="true" />
                <a className="tracklist__value" href={r.href} {...(r.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
                  {r.value}
                  {r.external && <span aria-hidden="true"> ↗</span>}
                </a>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">아직 등록된 연락처가 없습니다.</p>
        )}

        <div className="contact__actions">
          {p.email && (
            <>
              <a className="btn btn--solid" href={`mailto:${p.email}`}>
                WRITE AN EMAIL <span aria-hidden="true">↗</span>
              </a>
              <button className="btn" onClick={copy}>
                {copied === 'ok' ? 'COPIED ✓' : copied === 'fail' ? '복사 실패 — 직접 선택해 주세요' : 'COPY EMAIL'}
              </button>
            </>
          )}
          {p.resumeUrl && (
            <a className="btn" href={p.resumeUrl} target="_blank" rel="noopener noreferrer" download>
              RESUME (PDF) ↓
            </a>
          )}
          <Link className="btn btn--ghost" to="/">
            ← HOME
          </Link>
        </div>
        <span className="sr-only" aria-live="polite">
          {copied === 'ok' ? '이메일 주소를 복사했습니다.' : ''}
        </span>

        <footer className="backcover__foot">
          <div className="mono">
            <p>℗ © {new Date().getFullYear()} {p.name.toUpperCase()}. ALL WORKS RESERVED.</p>
            <p>BUILT WITH CLAUDE BY ANTHROPIC</p>
          </div>
          <div className="backcover__code">
            <Barcode seed={p.name + p.siteTitle} />
            <span className="mono">DIC-{new Date().getFullYear()}-{p.initials}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

import type { LabeledItem } from '../data/types';
import { useSiteData } from '../data/DataProvider';
import { SmartImage } from '../components/SmartImage';
import { SampleBadge } from '../components/Chrome';
import { usePageMeta } from '../lib/hooks';

function ItemList({ items }: { items: LabeledItem[] }) {
  return (
    <ul className="cv-list">
      {items.map((it, i) => (
        <li key={i}>
          {it.period && <span className="mono cv-list__period">{it.period}</span>}
          <span className="cv-list__title">{it.title}</span>
          {it.detail && <span className="cv-list__detail">{it.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

function Block({ label, ko, children }: { label: string; ko: string; children: React.ReactNode }) {
  return (
    <section className="about-block">
      <h2 className="about-block__label">
        <em>{label}</em>
        <span>{ko}</span>
      </h2>
      <div>{children}</div>
    </section>
  );
}

export default function About() {
  const { data } = useSiteData();
  const p = data!.profile;
  usePageMeta(`About — ${p.name} | ${p.siteTitle}`, p.bio);

  return (
    <div className="about">
      <div className="about__sleeve">
        <figure className="about__portrait">
          <SmartImage image={p.portrait} eager label={p.name} alt={p.portrait?.alt ?? `${p.name} 프로필`} />
          <figcaption className="mono">
            PORTRAIT
            {p.portraitDate ? ` — ${p.portraitDate.slice(0, 10).replace(/-/g, '.')}` : p.location ? ` — ${p.location.toUpperCase()}` : ''}
          </figcaption>
        </figure>

        <div className="about__head">
          <p className="eyebrow">THE ARTIST · INSIDE SLEEVE</p>
          <h1 className="about__name display sr-only">
            {p.name.split(' ').map((w, i) => (i === 0 ? <span key={i}>{w} </span> : <em key={i}>{w} </em>))}
          </h1>
          <p className="about__sub">
            {p.nameKo && <span>{p.nameKo}</span>}
            {p.major && <span>{p.major}</span>}
            <SampleBadge show={p.isSample} />
          </p>
          {p.bio && <p className="about__bio">{p.bio}</p>}
          {p.resumeUrl && (
            <a className="btn btn--solid" href={p.resumeUrl} target="_blank" rel="noopener noreferrer" download>
              DOWNLOAD RESUME (PDF) <span aria-hidden="true">↓</span>
            </a>
          )}
        </div>
      </div>

      <div className="about__notes">
        {p.values && (
          <Block label="Side A — Belief" ko="디자인에 대한 가치관">
            <p className="about__quote">{p.values}</p>
          </Block>
        )}
        {p.interests.length > 0 && (
          <Block label="Listening to" ko="관심 분야">
            <ul className="tags tags--loose">
              {p.interests.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Block>
        )}
        {p.skills.length > 0 && (
          <Block label="Instruments" ko="보유 기술">
            <ul className="plain-cols">
              {p.skills.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Block>
        )}
        {p.tools.length > 0 && (
          <Block label="Studio Equipment" ko="사용 프로그램">
            <ul className="plain-cols">
              {p.tools.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Block>
        )}
        {p.education.length > 0 && (
          <Block label="Education" ko="학력">
            <ItemList items={p.education} />
          </Block>
        )}
        {p.experience.length > 0 && (
          <Block label="Sessions" ko="경험 및 프로젝트 활동">
            <ItemList items={p.experience} />
          </Block>
        )}
        {p.awards.length > 0 && (
          <Block label="Awards" ko="수상 경력">
            <ItemList items={p.awards} />
          </Block>
        )}
      </div>
    </div>
  );
}

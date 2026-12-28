import { profile } from '../content';
import { VersyxMark } from '../components/VersyxMark';
import styles from './Studio.module.css';

export function Studio() {
  return (
    <section id="studio" className={styles.section} aria-labelledby="studio-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.lead}>
          <p className="eyebrow">The studio</p>
          <h2 id="studio-title" className={styles.heading}>
            Direct access to the engineer.
          </h2>

          <dl className={styles.specs}>
            {profile.specs.map((spec) => (
              <div key={spec.label} className={styles.spec}>
                <dt className={`mono ${styles.specLabel}`}>{spec.label}</dt>
                <dd className={styles.specValue}>{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <article className={styles.card}>
          <header className={styles.cardHeader}>
            <div className={styles.identity}>
              <div className={styles.emblem} aria-hidden="true">
                <VersyxMark size={26} />
              </div>
              <div>
                <h3 className={styles.founderName}>{profile.founder.name}</h3>
                <p className={`mono ${styles.founderRole}`}>Founder · {profile.name}</p>
              </div>
            </div>
            <span className={`mono ${styles.since}`}>Est. {profile.established}</span>
          </header>

          <div className={styles.copy}>
            {profile.about.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className={styles.links}>
            {profile.founder.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                className={styles.link}
              >
                <span>{link.label}</span>
                <span aria-hidden="true">↗</span>
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

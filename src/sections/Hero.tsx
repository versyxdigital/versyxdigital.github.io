import { profile } from '../content';
import { HeroCube } from '../hero/HeroCube';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section id="top" className={styles.hero} aria-labelledby="hero-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <p className="eyebrow">{profile.descriptor}</p>
          <h1 id="hero-title" className={styles.headline}>
            We design and build
            <br />
            applications and APIs.
          </h1>
          <p className={styles.lede}>{profile.intro}</p>
          <div className={styles.actions}>
            <a href="#contact" className="btn-primary">
              Start a project
            </a>
            <a href="#products" className="btn-secondary">
              Explore our products
            </a>
          </div>
        </div>

        <div className={styles.visual}>
          <HeroCube />
        </div>
      </div>
    </section>
  );
}

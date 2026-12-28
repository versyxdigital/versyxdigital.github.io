import { useEffect } from 'react';
import { Nav } from './components/Nav';
import { Clients } from './sections/Clients';
import { Contact } from './sections/Contact';
import { Hero } from './sections/Hero';
import { Projects } from './sections/Projects';
import { Services } from './sections/Services';
import { Studio } from './sections/Studio';
import styles from './App.module.css';

const LEGACY_HASH_MAP: Record<string, string> = {
  '#about': 'studio',
  '#projects': 'products',
};

export function App() {
  // Keep legacy deep links (#about, #projects) working cleanly.
  useEffect(() => {
    const mapped = LEGACY_HASH_MAP[window.location.hash];
    if (!mapped) return;
    const target = document.getElementById(mapped);
    if (target) {
      target.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  }, []);

  return (
    <div className={styles.shell}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <Nav />
      <main id="main-content" className={styles.main}>
        <Hero />
        <Clients />
        <Services />
        <Projects />
        <Studio />
        <Contact />
      </main>
    </div>
  );
}

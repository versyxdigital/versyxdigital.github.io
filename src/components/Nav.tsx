import { useEffect, useRef, useState } from 'react';
import { profile } from '../content';
import { VersyxMark } from './VersyxMark';
import styles from './Nav.module.css';

interface NavItem {
  id: 'services' | 'products';
  label: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  { id: 'services', label: 'Services' },
  { id: 'products', label: 'Our products' },
];

export function Nav() {
  const [activeId, setActiveId] = useState<NavItem['id'] | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const firstDrawerLinkRef = useRef<HTMLAnchorElement>(null);
  const lockUntilRef = useRef(0);
  const lockedIdRef = useRef<NavItem['id'] | null>(null);

  useEffect(() => {
    let rafId = 0;

    const computeActive = (): void => {
      rafId = 0;
      const scrollY = window.scrollY;
      setScrolled(scrollY > 12);

      if (Date.now() < lockUntilRef.current && lockedIdRef.current !== null) {
        setActiveId(lockedIdRef.current);
        return;
      }

      const headerH = headerRef.current?.getBoundingClientRect().height ?? 72;
      const readingLine = headerH + Math.min(180, window.innerHeight * 0.28);

      const elements = NAV_ITEMS.map((item) => ({
        id: item.id,
        el: document.getElementById(item.id),
      })).filter((entry): entry is { id: NavItem['id']; el: HTMLElement } => entry.el !== null);

      if (elements.length === 0) {
        setActiveId(null);
        return;
      }

      const firstRect = elements[0]!.el.getBoundingClientRect();
      if (firstRect.top > readingLine) {
        // Still in the hero / client strip above Services.
        setActiveId(null);
        return;
      }

      const lastRect = elements[elements.length - 1]!.el.getBoundingClientRect();
      if (lastRect.bottom < readingLine) {
        // Scrolled completely past the last tracked section into Contact / Footer.
        setActiveId(null);
        return;
      }

      let current: NavItem['id'] | null = null;
      for (const entry of elements) {
        if (entry.el.getBoundingClientRect().top <= readingLine) {
          current = entry.id;
        }
      }
      setActiveId(current);
    };

    const schedule = (): void => {
      if (rafId === 0) rafId = window.requestAnimationFrame(computeActive);
    };

    computeActive();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    firstDrawerLinkRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const handleNavClick = (id: NavItem['id']): void => {
    lockedIdRef.current = id;
    lockUntilRef.current = Date.now() + 700;
    setActiveId(id);
    setMenuOpen(false);
  };

  const handleClearActive = (): void => {
    lockedIdRef.current = null;
    lockUntilRef.current = 0;
    setMenuOpen(false);
  };

  return (
    <>
      <header ref={headerRef} className={`${styles.header} ${scrolled ? styles.headerScrolled : ''}`}>
        <div className={`container ${styles.inner}`}>
          <a
            href="#top"
            className={styles.brand}
            onClick={handleClearActive}
            aria-label={`${profile.name}, back to top`}
          >
            <VersyxMark size={28} />
            <span className={styles.brandName}>{profile.name}</span>
          </a>

          <div className={styles.right}>
            <nav className={styles.nav} aria-label="Primary">
              {NAV_ITEMS.map((item) => {
                const isActive = activeId === item.id;
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`${styles.link} ${isActive ? styles.isActive : ''}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => handleNavClick(item.id)}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>

            <a href="#contact" className={`btn-primary ${styles.cta}`} onClick={handleClearActive}>
              Start a project
            </a>

            <button
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div id="mobile-nav" className={styles.drawer} role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className={`container ${styles.drawerInner}`}>
            <nav className={styles.drawerNav} aria-label="Mobile navigation">
              {NAV_ITEMS.map((item, idx) => {
                const isActive = activeId === item.id;
                return (
                  <a
                    key={item.id}
                    ref={idx === 0 ? firstDrawerLinkRef : undefined}
                    href={`#${item.id}`}
                    className={`${styles.drawerLink} ${isActive ? styles.drawerLinkActive : ''}`}
                    aria-current={isActive ? 'location' : undefined}
                    onClick={() => handleNavClick(item.id)}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
            <a href="#contact" className={`btn-primary ${styles.drawerCta}`} onClick={handleClearActive}>
              Start a project
            </a>
          </div>
        </div>
      )}
    </>
  );
}

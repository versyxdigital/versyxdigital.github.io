import { useRef, useState } from 'react';
import { profile, projects, type Project, type ProjectLink } from '../content';
import { ProductModal } from '../projects/ProductModal';
import styles from './Projects.module.css';

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M8 3.25v9.5M3.25 8h9.5" />
    </svg>
  );
}

function linkLabel(projectName: string, link: ProjectLink): string {
  if (link.kind === 'live') return `Visit ${projectName}`;
  if (link.kind === 'source') return 'View source';
  return link.label;
}

export function Projects() {
  const [inspected, setInspected] = useState<Project | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const openModal = (project: Project, trigger: HTMLElement | null): void => {
    returnFocusRef.current = trigger;
    setInspected(project);
  };

  const closeModal = (): void => {
    setInspected(null);
    window.requestAnimationFrame(() => {
      returnFocusRef.current?.focus({ preventScroll: true });
    });
  };

  return (
    <section id="products" className={styles.section} aria-labelledby="products-title">
      <div className="container">
        <header className={styles.header}>
          <div>
            <p className="eyebrow">Our products</p>
            <h2 id="products-title" className={styles.heading}>
              Built at Versyx.
            </h2>
          </div>
          <p className={styles.intro}>{profile.catalogueNote}</p>
        </header>

        <div className={styles.grid}>
          {projects.map((project) => {
            const lead = project.images?.[0];
            const isExpanded = inspected?.id === project.id;
            return (
              <article key={project.id} className={styles.card}>
                {lead && (
                  <button
                    type="button"
                    className={styles.mediaButton}
                    data-expanded={isExpanded ? 'true' : undefined}
                    onClick={(event) => openModal(project, event.currentTarget)}
                    aria-label={`Inspect ${project.name} screenshots and architecture`}
                  >
                    <div className={styles.frame}>
                      <img
                        className={styles.screenshot}
                        src={lead.src}
                        alt={lead.alt}
                        width={lead.width}
                        height={lead.height}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <span className={styles.inspectBadge} aria-hidden="true">
                      <PlusIcon />
                    </span>
                  </button>
                )}

                <div className={styles.body}>
                  <h3 className={styles.name}>{project.name}</h3>
                  <p className={styles.summary}>{project.tagline}</p>

                  <div className={styles.links}>
                    {project.links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className={styles.link}
                      >
                        {linkLabel(project.name, link)}
                        <span className="visually-hidden"> (opens in a new tab)</span>
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {inspected && <ProductModal key={inspected.id} project={inspected} onClose={closeModal} />}
    </section>
  );
}

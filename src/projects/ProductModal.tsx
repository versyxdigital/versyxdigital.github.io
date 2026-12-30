import { useEffect, useRef, useState } from 'react';
import type { Project, ProjectLink } from '../content';
import { Diagram } from './Diagram';
import styles from './ProductModal.module.css';

const pad2 = (n: number): string => String(n).padStart(2, '0');

function ChevronIcon({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left' ? <path d="M11.25 4.5 6.75 9l4.5 4.5" /> : <path d="M6.75 4.5 11.25 9l-4.5 4.5" />}
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
      <path d="M4.5 4.5 13.5 13.5M13.5 4.5 4.5 13.5" />
    </svg>
  );
}

function formatLinkLabel(projectName: string, link: ProjectLink): string {
  if (link.kind === 'live') return `Visit ${projectName}`;
  if (link.kind === 'source') return 'View source';
  return link.label;
}

export function ProductModal({
  project,
  onClose,
}: {
  project: Project;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const images = project.images ?? [];
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeStageId, setActiveStageId] = useState<string | null>(project.diagram.nodes[0]?.id ?? null);

  const image = images[slideIndex];
  const hasMultiple = images.length > 1;
  const activeStage = project.diagram.nodes.find((node) => node.id === activeStageId) ?? null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      if (dialog.open) dialog.close();
    };
  }, []);

  const step = (delta: number): void => {
    if (images.length <= 1) return;
    setSlideIndex((prev) => (prev + delta + images.length) % images.length);
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={`modal-title-${project.id}`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onKeyDown={(event) => {
        if (!hasMultiple) return;
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          step(1);
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          step(-1);
        }
      }}
    >
      <div className={styles.panel}>
        <header className={styles.header}>
          <div className={styles.headerTop}>
            <div className={styles.headerCopy}>
              <p className={`mono ${styles.kind}`}>{project.kind}</p>
              <h3 id={`modal-title-${project.id}`} className={styles.title}>
                {project.name}
              </h3>
              <p className={styles.tagline}>{project.tagline}</p>
            </div>

            <button
              ref={closeButtonRef}
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label={`Close ${project.name} overview`}
            >
              <CloseIcon />
            </button>
          </div>

          <div className={styles.headerActions}>
            {project.links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                className={link.kind === 'live' ? `btn-primary ${styles.actionBtn}` : `btn-secondary ${styles.actionBtn}`}
              >
                {formatLinkLabel(project.name, link)}
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        </header>

        <div className={styles.body}>
          {image && (
            <div className={styles.gallery}>
              <div className={styles.stageRow}>
                {hasMultiple && (
                  <button
                    type="button"
                    className={`${styles.navBtn} ${styles.navPrev}`}
                    onClick={() => step(-1)}
                    aria-label="Previous screenshot"
                  >
                    <ChevronIcon dir="left" />
                  </button>
                )}

                <figure className={styles.figure}>
                  <img
                    key={image.src}
                    className={styles.image}
                    src={image.src}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    decoding="async"
                  />
                </figure>

                {hasMultiple && (
                  <button
                    type="button"
                    className={`${styles.navBtn} ${styles.navNext}`}
                    onClick={() => step(1)}
                    aria-label="Next screenshot"
                  >
                    <ChevronIcon dir="right" />
                  </button>
                )}
              </div>

              <div className={styles.galleryMeta}>
                <div className={styles.captionWrap}>
                  <span className={`mono ${styles.counter}`} aria-live="polite">
                    {pad2(slideIndex + 1)} / {pad2(images.length)}
                  </span>
                  {image.caption && <p className={styles.caption}>{image.caption}</p>}
                </div>

                {hasMultiple && (
                  <div className={styles.dots} role="group" aria-label="Choose a screenshot">
                    {images.map((item, idx) => (
                      <button
                        key={item.src}
                        type="button"
                        className={styles.dot}
                        aria-pressed={idx === slideIndex}
                        aria-label={`Screenshot ${idx + 1} of ${images.length}`}
                        onClick={() => setSlideIndex(idx)}
                      >
                        <span className={styles.dotBar} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <dl className={styles.facts} aria-label={`${project.name} technical specifications`}>
            {project.facts.map((fact) => (
              <div key={fact.label} className={styles.fact}>
                <dt className={`mono ${styles.factLabel}`}>{fact.label}</dt>
                <dd className={styles.factValue}>{fact.value}</dd>
              </div>
            ))}
          </dl>

          <div className={styles.detailsGrid}>
            {project.details.map((section) => (
              <div key={section.id} className={styles.detailCard}>
                <h4 className={styles.detailTitle}>{section.title}</h4>
                <p className={styles.detailBody}>{section.body}</p>
              </div>
            ))}
          </div>

          <section className={styles.architecture} aria-label={`${project.name} architecture`}>
            <div className={styles.archHeader}>
              <div>
                <p className={`mono ${styles.archLabel}`}>Architecture</p>
                <p className={styles.archCaption}>{project.diagram.caption}</p>
              </div>
              <p className={`mono ${styles.archHint}`}>
                <span className={styles.archHintDesktop}>Select a stage to inspect</span>
                <span className={styles.archHintMobile}>Scroll diagram · tap a stage</span>
              </p>
            </div>

            <div className={styles.diagramScroll}>
              <div className={styles.diagramCanvas}>
                <Diagram
                  diagram={project.diagram}
                  tone={project.tone}
                  id={`modal-diagram-${project.id}`}
                  activeStage={activeStageId}
                  onStage={setActiveStageId}
                />
              </div>
            </div>

            {activeStage && (
              <div className={styles.stageNote} aria-live="polite">
                <p className={styles.stageName}>
                  {activeStage.label}
                  {activeStage.sub && <span className={`mono ${styles.stageSub}`}>{activeStage.sub}</span>}
                </p>
                <p className={styles.stageDetail}>{activeStage.detail}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
}

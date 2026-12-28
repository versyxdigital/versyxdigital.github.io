import { useEffect, useRef, useState } from 'react';
import type { Project, ProjectLink } from '../content';
import { useAnchor } from '../schematic/registry';
import { useSystem } from '../state/store';
import styles from './Inspector.module.css';

const pad2 = (n: number): string => String(n).padStart(2, '0');

function GlobeIcon() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="7" />
      <path d="M2.4 9h13.2" />
      <path d="M9 2c1.9 2 3 4.4 3 7s-1.1 5-3 7c-1.9-2-3-4.4-3-7s1.1-5 3-7Z" />
    </svg>
  );
}

function CodeIcon() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.2 5.4 2.8 9l3.4 3.6" />
      <path d="M11.8 5.4 15.2 9l-3.4 3.6" />
      <path d="m10.2 4.2-2.4 9.6" />
    </svg>
  );
}

function ChevronIcon({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left' ? <path d="M11.25 4.5 6.75 9l4.5 4.5" /> : <path d="M6.75 4.5 11.25 9l-4.5 4.5" />}
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6.5 3H3v3.5" />
      <path d="M11.5 3H15v3.5" />
      <path d="M15 11.5V15h-3.5" />
      <path d="M3 11.5V15h3.5" />
    </svg>
  );
}

function LinkIcon({ kind }: { kind: ProjectLink['kind'] }) {
  return kind === 'live' ? <GlobeIcon /> : <CodeIcon />;
}

/**
 * Large, centred interactive screenshot gallery with flanking navigation arrows,
 * zero-padded slide metadata, progress bars, and a full-resolution lightbox.
 */
function Gallery({ project }: { project: Project }) {
  const images = project.images ?? [];
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const image = images[index];
  const hasMultiple = images.length > 1;

  const step = (by: number): void => {
    if (images.length <= 1) return;
    setIndex((i) => (i + by + images.length) % images.length);
  };

  const openLightbox = (trigger?: HTMLElement | null): void => {
    returnFocusRef.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setZoomed(true);
  };

  const closeLightbox = (): void => {
    setZoomed(false);
    requestAnimationFrame(() => {
      returnFocusRef.current?.focus({ preventScroll: true });
    });
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !zoomed) return;
    if (!dialog.open) dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
      if (dialog.open) dialog.close();
    };
  }, [zoomed]);

  if (!image) return null;

  return (
    <>
      <div
        className={styles.gallery}
        onKeyDown={(event) => {
          if (zoomed || !hasMultiple) return;
          if (event.key === 'ArrowRight') {
            event.preventDefault();
            step(1);
          } else if (event.key === 'ArrowLeft') {
            event.preventDefault();
            step(-1);
          }
        }}
      >
        <div className={styles.stageRow}>
          {hasMultiple && (
            <button
              type="button"
              className={`${styles.navArrow} ${styles.navPrev}`}
              onClick={() => step(-1)}
              aria-label="Previous screenshot"
            >
              <ChevronIcon dir="left" />
            </button>
          )}

          <figure className={styles.stageFigure}>
            <a
              className={styles.stageLink}
              href={image.src}
              onClick={(event) => {
                event.preventDefault();
                openLightbox(event.currentTarget);
              }}
            >
              <img
                key={image.src}
                className={styles.stageImage}
                src={image.src}
                alt={image.alt}
                width={image.width}
                height={image.height}
                decoding="async"
              />
              <span className="visually-hidden"> (open larger view)</span>
            </a>
          </figure>

          {hasMultiple && (
            <button
              type="button"
              className={`${styles.navArrow} ${styles.navNext}`}
              onClick={() => step(1)}
              aria-label="Next screenshot"
            >
              <ChevronIcon dir="right" />
            </button>
          )}
        </div>

        <div className={styles.galleryMeta}>
          <div className={styles.captionGroup}>
            <span className={`mono ${styles.counter}`} aria-live="polite">
              {pad2(index + 1)} <span aria-hidden="true">/</span> {pad2(images.length)}
            </span>
            {image.caption && <p className={styles.caption}>{image.caption}</p>}
          </div>

          <div className={styles.galleryControls}>
            {hasMultiple && (
              <div className={styles.indicators} role="group" aria-label="Choose a screenshot">
                {images.map((item, i) => (
                  <button
                    key={item.src}
                    type="button"
                    className={styles.indicator}
                    aria-pressed={index === i}
                    aria-label={`Screenshot ${i + 1} of ${images.length}${item.caption ? `: ${item.caption}` : ''}`}
                    onClick={() => setIndex(i)}
                  >
                    <span className={styles.indicatorBar} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              className={styles.expandButton}
              onClick={(event) => openLightbox(event.currentTarget)}
              aria-label={`Expand ${project.name} screenshot`}
              title="Expand screenshot"
            >
              <ExpandIcon />
            </button>
          </div>
        </div>
      </div>

      {zoomed && (
        <dialog
          ref={dialogRef}
          className={styles.lightbox}
          aria-label={`${project.name} screenshot viewer`}
          onClose={closeLightbox}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeLightbox();
          }}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === 'ArrowRight') step(1);
            if (event.key === 'ArrowLeft') step(-1);
          }}
        >
          <figure className={styles.lightboxFigure}>
            <div className={styles.lightboxFrame}>
              <img key={image.src} src={image.src} alt={image.alt} width={image.width} height={image.height} />
            </div>
            <figcaption className={styles.lightboxBar}>
              <div className={styles.lightboxCaptionGroup}>
                <span className={`mono ${styles.counter}`}>
                  {pad2(index + 1)} / {pad2(images.length)}
                </span>
                {image.caption && <span>{image.caption}</span>}
              </div>
              <span className={styles.lightboxControls}>
                {hasMultiple && (
                  <>
                    <button type="button" className={styles.lightboxIconBtn} onClick={() => step(-1)} aria-label="Previous screenshot">
                      <ChevronIcon dir="left" />
                    </button>
                    <button type="button" className={styles.lightboxIconBtn} onClick={() => step(1)} aria-label="Next screenshot">
                      <ChevronIcon dir="right" />
                    </button>
                  </>
                )}
                <button type="button" className={`mono ${styles.lightboxClose}`} onClick={closeLightbox}>
                  Close
                </button>
              </span>
            </figcaption>
          </figure>
        </dialog>
      )}
    </>
  );
}

/**
 * Miniature product landing page for the active project:
 * centred header & actions, open interactive gallery, horizontal specifications,
 * and expandable plain-language implementation details.
 */
export function Inspector({ project, focusOnOpen = false }: { project: Project; focusOnOpen?: boolean }) {
  const transition = useSystem((s) => s.transition);
  const anchor = useAnchor<HTMLElement>('inspector');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set(project.details.map((d) => d.id)));

  useEffect(() => {
    setOpenIds(new Set(project.details.map((d) => d.id)));
    if (focusOnOpen) headingRef.current?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id]);

  const toggleDetail = (id: string): void => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const hasLiveLink = project.links.some((link) => link.kind === 'live');

  return (
    <article
      ref={anchor}
      className={styles.showcase}
      data-hue={Number(project.ref)}
      data-tone={project.tone}
      data-phase={transition}
      role="tabpanel"
      id={`panel-${project.id}`}
      aria-labelledby={`tab-${project.id}`}
    >
      <header className={styles.hero}>
        <p className={`mono ${styles.eyebrow}`}>{project.kind}</p>
        <h3 id={`inspect-${project.id}`} ref={headingRef} tabIndex={-1} className={styles.name}>
          {project.name}
        </h3>
        <p className={styles.summary}>{project.tagline}</p>

        <div className={styles.actions}>
          {project.links.map((link) => {
            const isPrimary = link.kind === 'live' || (!hasLiveLink && link.kind === 'source');
            return (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noreferrer noopener"
                className={`${styles.action} ${isPrimary ? styles.actionPrimary : styles.actionSecondary}`}
              >
                <LinkIcon kind={link.kind} />
                <span>{link.label}</span>
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            );
          })}
        </div>
      </header>

      <Gallery key={project.id} project={project} />

      <dl className={styles.specs} aria-label={`${project.name} technical specifications`}>
        {project.facts.map((fact) => (
          <div key={fact.label} className={styles.spec}>
            <dt className={`mono ${styles.specLabel}`}>{fact.label}</dt>
            <dd className={styles.specValue}>{fact.value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.details}>
        {project.details.map((section) => {
          const isOpen = openIds.has(section.id);
          const panelId = `detail-${project.id}-${section.id}`;
          return (
            <div key={section.id} className={styles.detailItem} data-open={isOpen}>
              <h4 className={styles.detailHeading}>
                <button
                  type="button"
                  className={styles.detailTrigger}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleDetail(section.id)}
                >
                  <span>{section.title}</span>
                  <span className={styles.detailIcon} aria-hidden="true" />
                </button>
              </h4>
              <div id={panelId} className={styles.detailCollapse} aria-hidden={!isOpen}>
                <div className={styles.detailInner}>
                  <p className={styles.detailBody}>{section.body}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

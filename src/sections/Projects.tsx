import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sectionMeta } from '../components/Nav';
import { Section } from '../components/Section';
import { projectById, projects, type Project } from '../content';
import { Inspector } from '../projects/Inspector';
import { selectHighlight, useSystem } from '../state/store';
import styles from './Projects.module.css';

interface TraceGeometry {
  width: number;
  startX: number;
  endX: number;
}

const TRACE_HEIGHT = 40;
const TRACE_MID_Y = 18;
const TRACE_END_Y = 35;

function buildTracePath(startX: number, endX: number): string {
  const dx = endX - startX;
  if (Math.abs(dx) < 2) {
    return `M ${endX.toFixed(1)} 0 L ${endX.toFixed(1)} ${TRACE_END_Y}`;
  }
  const dir = dx > 0 ? 1 : -1;
  const r = Math.min(7, Math.abs(dx) / 2, 10);
  return [
    `M ${startX.toFixed(1)} 0`,
    `L ${startX.toFixed(1)} ${(TRACE_MID_Y - r).toFixed(1)}`,
    `Q ${startX.toFixed(1)} ${TRACE_MID_Y} ${(startX + dir * r).toFixed(1)} ${TRACE_MID_Y}`,
    `L ${(endX - dir * r).toFixed(1)} ${TRACE_MID_Y}`,
    `Q ${endX.toFixed(1)} ${TRACE_MID_Y} ${endX.toFixed(1)} ${(TRACE_MID_Y + r).toFixed(1)}`,
    `L ${endX.toFixed(1)} ${TRACE_END_Y}`,
  ].join(' ');
}

function SelectorTab({
  project,
  active,
  index,
  tabRef,
  onSelect,
  onKeyDown,
}: {
  project: Project;
  active: boolean;
  index: number;
  tabRef: (el: HTMLButtonElement | null) => void;
  onSelect: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => void;
}) {
  const lit = useSystem((s) => {
    const h = selectHighlight(s);
    return h.primaryTech !== null && h.projects.has(project.id);
  });
  const hoverProject = useSystem((s) => s.hoverProject);

  return (
    <button
      ref={tabRef}
      id={`tab-${project.id}`}
      type="button"
      role="tab"
      aria-selected={active}
      aria-controls={`panel-${project.id}`}
      tabIndex={active ? 0 : -1}
      className={styles.tab}
      data-hue={Number(project.ref)}
      data-tone={project.tone}
      data-selected={active}
      data-lit={lit}
      onClick={onSelect}
      onKeyDown={(event) => onKeyDown(event, index)}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') hoverProject(project.id);
      }}
      onPointerLeave={() => hoverProject(null)}
      onFocus={() => hoverProject(project.id)}
      onBlur={() => hoverProject(null)}
    >
      <span className={`mono ${styles.tabRef}`}>{project.ref}</span>
      <span className={styles.tabName}>{project.name}</span>
    </button>
  );
}

export function Projects() {
  const selectedId = useSystem((s) => s.selectedProject);
  const selectProject = useSystem((s) => s.selectProject);
  const selected = selectedId ? projectById.get(selectedId) : undefined;
  // Always display a project: the chosen one, or the first by default.
  const shown = selected ?? projects[0]!;
  const activeIndex = Math.max(
    0,
    projects.findIndex((p) => p.id === shown.id),
  );

  const navWrapRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [trace, setTrace] = useState<TraceGeometry>({ width: 928, startX: 116, endX: 464 });

  const measureTrace = useCallback(() => {
    const wrap = navWrapRef.current;
    const activeTab = tabRefs.current[activeIndex];
    if (!wrap || !activeTab) return;
    const wrapRect = wrap.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    if (wrapRect.width <= 0) return;
    const rawStartX = tabRect.left - wrapRect.left + tabRect.width / 2;
    const clampedStartX = Math.max(6, Math.min(wrapRect.width - 6, rawStartX));
    setTrace({
      width: wrapRect.width,
      startX: clampedStartX,
      endX: wrapRect.width / 2,
    });
  }, [activeIndex]);

  useLayoutEffect(() => {
    measureTrace();
    const wrap = navWrapRef.current;
    const tabList = tabListRef.current;
    const observer = wrap ? new ResizeObserver(measureTrace) : null;
    if (wrap && observer) observer.observe(wrap);
    if (tabList) tabList.addEventListener('scroll', measureTrace, { passive: true });
    window.addEventListener('resize', measureTrace);
    return () => {
      observer?.disconnect();
      if (tabList) tabList.removeEventListener('scroll', measureTrace);
      window.removeEventListener('resize', measureTrace);
    };
  }, [measureTrace]);

  // On narrow viewports where the selector scrolls horizontally, keep the active tab in view.
  useEffect(() => {
    const tabList = tabListRef.current;
    const activeTab = tabRefs.current[activeIndex];
    if (!tabList || !activeTab) return;
    if (tabList.scrollWidth <= tabList.clientWidth + 2) return;
    const targetLeft = activeTab.offsetLeft + activeTab.offsetWidth / 2 - tabList.clientWidth / 2;
    tabList.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: useSystem.getState().reducedMotion ? 'auto' : 'smooth',
    });
  }, [activeIndex]);

  const choose = (projectId: string): void => {
    selectProject(projectId);
  };

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex = -1;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % projects.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + projects.length) % projects.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = projects.length - 1;
    if (nextIndex === -1) return;
    event.preventDefault();
    const nextProject = projects[nextIndex];
    if (!nextProject) return;
    choose(nextProject.id);
    tabRefs.current[nextIndex]?.focus();
  };

  const tracePath = buildTracePath(trace.startX, trace.endX);

  return (
    <Section
      id="projects"
      index={sectionMeta.projects.index}
      label="Projects"
      meta={`${projects.length} projects`}
      className={styles.section}
    >
      {/* Accessible section heading; visually removed to keep one clean hierarchy. */}
      <h2 id="projects-title" className="visually-hidden">
        Projects
      </h2>

      <div className={styles.container}>
        <div ref={navWrapRef} className={styles.selectorWrap} data-reveal>
          <div ref={tabListRef} className={styles.selector} role="tablist" aria-label="Projects" data-project-index>
            {projects.map((project, index) => (
              <SelectorTab
                key={project.id}
                project={project}
                active={project.id === shown.id}
                index={index}
                tabRef={(el) => {
                  tabRefs.current[index] = el;
                }}
                onSelect={() => choose(project.id)}
                onKeyDown={onTabKeyDown}
              />
            ))}
          </div>

          <div className={styles.traceWrap} aria-hidden="true">
            <svg
              className={styles.traceSvg}
              viewBox={`0 0 ${trace.width.toFixed(1)} ${TRACE_HEIGHT}`}
              width="100%"
              height={TRACE_HEIGHT}
              preserveAspectRatio="none"
            >
              <g key={shown.id}>
                <path className={styles.tracePath} d={tracePath} pathLength={1} />
                <path className={styles.tracePulse} d={tracePath} pathLength={1} />
                <circle className={styles.traceOriginHalo} cx={trace.startX} cy={0} r={6.5} />
                <circle className={styles.traceOrigin} cx={trace.startX} cy={0} r={2.6} />
                <circle className={styles.traceEnd} cx={trace.endX} cy={TRACE_END_Y} r={3.2} />
              </g>
            </svg>
          </div>
        </div>

        <div id="inspection-bay" className={styles.bay} data-reveal style={{ '--i': 1 } as React.CSSProperties}>
          <Inspector key={shown.id} project={shown} focusOnOpen={false} />
        </div>
      </div>
    </Section>
  );
}

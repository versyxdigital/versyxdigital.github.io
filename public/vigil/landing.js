for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const tabList = gallery.querySelector('[data-gallery-tabs]');
  const tabs = [...tabList.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Dashboard views');

  function select(active, focus = false) {
    tabs.forEach((tab, index) => {
      const selected = index === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[index].hidden = !selected;
    });
    if (focus) tabs[active].focus();
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);

    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index);
    });

    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowLeft':
          next = (index + tabs.length - 1) % tabs.length;
          break;
        case 'ArrowRight':
          next = (index + 1) % tabs.length;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = tabs.length - 1;
          break;
        case ' ':
          next = index;
          break;
        default:
          return;
      }

      event.preventDefault();
      select(next, true);
    });
  });

  const initial = tabs.findIndex(tab => tab.hash === window.location.hash);
  select(Math.max(0, initial));
}

// Interactive Engineering Roadmap (Flightpath + 3-Layer Architecture Schematic + Matrix Explorer)
const roadmapRoot = document.querySelector('[data-roadmap]');
if (roadmapRoot) {
  const modeButtons = [...roadmapRoot.querySelectorAll('[data-rm-mode]')];
  const railWrap = roadmapRoot.querySelector('[data-rm-rail-wrap]');
  const railRows = [...roadmapRoot.querySelectorAll('.roadmap-rail-row')].map(rowEl => ({
    nodes: [...rowEl.querySelectorAll('[data-rm-node]')],
    trackActive: rowEl.querySelector('[data-rm-track-active]'),
  }));
  const nodes = [...roadmapRoot.querySelectorAll('[data-rm-node]')];
  const filtersEl = roadmapRoot.querySelector('[data-rm-filters]');
  const statusGroup = roadmapRoot.querySelector('[data-rm-status-group]');
  const statusButtons = [...roadmapRoot.querySelectorAll('[data-rm-status-filter]')];
  const trackButtons = [...roadmapRoot.querySelectorAll('[data-rm-track-filter]')];
  const eyebrowEl = roadmapRoot.querySelector('[data-rm-stage-eyebrow]');
  const releaseLinkEl = roadmapRoot.querySelector('[data-rm-release-link]');
  const releaseTextEl = roadmapRoot.querySelector('[data-rm-release-text]');
  const titleEl = roadmapRoot.querySelector('[data-rm-stage-title]');
  const summaryEl = roadmapRoot.querySelector('[data-rm-stage-summary]');
  const layerHintEl = roadmapRoot.querySelector('[data-rm-layer-hint]');
  const layerButtons = [...roadmapRoot.querySelectorAll('[data-rm-layer]')];
  const wireCoreNative = roadmapRoot.querySelector('[data-rm-wire="core-native"]');
  const wireNativeWeb = roadmapRoot.querySelector('[data-rm-wire="native-web"]');
  const countEl = roadmapRoot.querySelector('[data-rm-count]');
  const stepperEl = roadmapRoot.querySelector('[data-rm-stepper]');
  const prevBtn = roadmapRoot.querySelector('[data-rm-prev]');
  const nextBtn = roadmapRoot.querySelector('[data-rm-next]');
  const prevLabel = roadmapRoot.querySelector('[data-rm-prev-label]');
  const nextLabel = roadmapRoot.querySelector('[data-rm-next-label]');
  const gridEl = roadmapRoot.querySelector('[data-rm-grid]');
  const cards = [...roadmapRoot.querySelectorAll('.rm-card')];
  const emptyEl = roadmapRoot.querySelector('[data-rm-empty]');
  const resetBtn = roadmapRoot.querySelector('[data-rm-reset]');

  const layerLabels = {
    core: 'collector-core',
    native: 'native-desktop',
    web: 'web-dashboard',
  };

  const state = {
    mode: 'timeline',
    milestone: 'm10',
    status: 'all',
    track: 'all',
    layer: null,
    hoverLayers: null,
    hoverLabel: null,
  };

  const parseLayers = raw =>
    new Set(
      (raw || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean),
    );

  const activeNode = () => nodes.find(n => n.dataset.rmNode === state.milestone) || nodes[0];

  const renderLayers = layersSet => {
    const hasCore = layersSet.has('core');
    const hasNative = layersSet.has('native');
    const hasWeb = layersSet.has('web');

    layerButtons.forEach(btn => {
      const key = btn.dataset.rmLayer || '';
      const lit = layersSet.has(key);
      btn.classList.toggle('is-lit', lit);
      btn.setAttribute('aria-pressed', String(state.layer === key));
    });

    if (wireCoreNative) {
      wireCoreNative.classList.toggle('is-lit', hasCore && (hasNative || hasWeb));
    }
    if (wireNativeWeb) {
      wireNativeWeb.classList.toggle('is-lit', hasWeb && (hasNative || hasCore));
    }

    if (layerHintEl) {
      if (state.hoverLabel) {
        layerHintEl.textContent = `Tracing: ${state.hoverLabel}`;
      } else if (state.layer) {
        layerHintEl.textContent = `Filtered to ${layerLabels[state.layer] || state.layer} (click to clear)`;
      } else if (state.mode === 'matrix') {
        layerHintEl.textContent = 'Click any layer to filter capabilities';
      } else {
        layerHintEl.textContent = 'Hover any card to trace layers';
      }
    }
  };

  const updateRoadmap = () => {
    const isTimeline = state.mode === 'timeline';
    const node = activeNode();
    const idx = node ? Number(node.dataset.rmIndex || 0) : 0;

    modeButtons.forEach(btn => {
      const current = btn.dataset.rmMode === state.mode;
      btn.classList.toggle('is-active', current);
      btn.setAttribute('aria-selected', String(current));
    });

    if (railWrap) railWrap.hidden = !isTimeline;
    if (stepperEl) stepperEl.hidden = !isTimeline;

    if (isTimeline && node) {
      nodes.forEach(btn => {
        const isCurrent = btn === node;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
        btn.setAttribute('tabindex', isCurrent ? '0' : '-1');
      });

      railRows.forEach(row => {
        if (!row.trackActive) return;
        const localIdx = row.nodes.indexOf(node);
        if (localIdx !== -1) {
          const denom = Math.max(1, row.nodes.length - 1);
          const localPct = (localIdx / denom) * 100;
          row.trackActive.style.opacity = '1';
          row.trackActive.style.setProperty('--active-pct', `${localPct}%`);
        } else {
          row.trackActive.style.opacity = '0';
          row.trackActive.style.setProperty('--active-pct', '0%');
        }
      });

      if (filtersEl) filtersEl.hidden = true;
      if (statusGroup) statusGroup.hidden = true;

      if (eyebrowEl) {
        eyebrowEl.textContent = node.dataset.rmEyebrow || '';
        eyebrowEl.classList.toggle('is-next', node.classList.contains('is-next'));
        eyebrowEl.classList.toggle('is-planned', node.classList.contains('is-planned'));
      }
      if (titleEl) titleEl.textContent = node.dataset.rmTitle || '';
      if (summaryEl) summaryEl.textContent = node.dataset.rmSummary || '';

      if (releaseLinkEl && releaseTextEl) {
        const href = node.dataset.rmRelease || '';
        if (href) {
          releaseLinkEl.hidden = false;
          releaseLinkEl.setAttribute('href', href);
          releaseTextEl.textContent = node.dataset.rmReleaseLabel || 'View release';
        } else {
          releaseLinkEl.hidden = true;
        }
      }

      if (prevBtn && prevLabel) {
        const prevNode = idx > 0 ? nodes[idx - 1] : null;
        prevBtn.disabled = !prevNode;
        prevLabel.textContent = prevNode ? prevNode.dataset.rmShort || 'Previous' : 'Start';
      }
      if (nextBtn && nextLabel) {
        const nextNode = idx < nodes.length - 1 ? nodes[idx + 1] : null;
        nextBtn.disabled = !nextNode;
        nextLabel.textContent = nextNode ? nextNode.dataset.rmShort || 'Next' : 'End';
      }
    } else {
      if (filtersEl) filtersEl.hidden = false;
      if (statusGroup) statusGroup.hidden = false;

      if (eyebrowEl) {
        eyebrowEl.textContent = `FULL ENGINEERING MATRIX · ${cards.length} CAPABILITIES`;
        eyebrowEl.classList.remove('is-next', 'is-planned');
      }
      if (titleEl) titleEl.textContent = 'All Shipped & Planned Vigil Capabilities';
      if (summaryEl) {
        summaryEl.textContent =
          'Filter every shipped and planned milestone capability by release status, functional track, or architecture layer across collector-core, native-desktop and web-dashboard.';
      }
      if (releaseLinkEl) releaseLinkEl.hidden = true;
    }

    statusButtons.forEach(btn => {
      const active = btn.dataset.rmStatusFilter === state.status;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    trackButtons.forEach(btn => {
      const active = btn.dataset.rmTrackFilter === state.track;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    let visibleCount = 0;
    const visibleLayers = new Set();

    cards.forEach(card => {
      const cardMs = card.dataset.rmMilestone || '';
      const cardStatus = card.dataset.rmStatus || '';
      const cardTrack = card.dataset.rmTrack || '';
      const cardLayers = parseLayers(card.dataset.rmLayers);

      let visible = true;
      if (isTimeline) {
        if (cardMs !== state.milestone) visible = false;
      } else {
        if (state.status !== 'all' && cardStatus !== state.status) visible = false;
        if (state.track !== 'all' && cardTrack !== state.track) visible = false;
      }
      if (state.layer && !cardLayers.has(state.layer)) {
        visible = false;
      }

      card.hidden = !visible;
      if (visible) {
        visibleCount += 1;
        cardLayers.forEach(l => visibleLayers.add(l));
      }
    });

    if (gridEl) gridEl.classList.toggle('is-single', visibleCount === 1);
    if (emptyEl) emptyEl.hidden = visibleCount > 0;

    if (countEl) {
      const noun = visibleCount === 1 ? 'capability' : 'capabilities';
      if (isTimeline && node) {
        const msNum = String(idx + 1).padStart(2, '0');
        countEl.textContent = `Showing ${visibleCount} ${noun} in Milestone ${msNum}`;
      } else {
        countEl.textContent = `Showing ${visibleCount} of ${cards.length} tracked capabilities`;
      }
    }

    const defaultLayers =
      state.hoverLayers ||
      (state.layer
        ? new Set([state.layer])
        : visibleLayers.size
          ? visibleLayers
          : parseLayers(node ? node.dataset.rmLayers : 'core,native,web'));
    renderLayers(defaultLayers);
  };

  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.rmMode || 'timeline';
      state.hoverLayers = null;
      state.hoverLabel = null;
      if (state.mode === 'timeline') {
        state.layer = null;
        state.track = 'all';
      }
      updateRoadmap();
    });
  });

  nodes.forEach(btn => {
    btn.addEventListener('click', () => {
      state.milestone = btn.dataset.rmNode || 'm10';
      state.track = 'all';
      state.layer = null;
      state.hoverLayers = null;
      state.hoverLabel = null;
      updateRoadmap();
    });

    btn.addEventListener('keydown', event => {
      const idx = Number(btn.dataset.rmIndex || 0);
      let target = null;
      if (event.key === 'ArrowRight') target = nodes[(idx + 1) % nodes.length];
      else if (event.key === 'ArrowLeft') target = nodes[(idx - 1 + nodes.length) % nodes.length];
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        const curRowIdx = railRows.findIndex(r => r.nodes.includes(btn));
        if (curRowIdx !== -1 && railRows.length > 1) {
          const colIdx = railRows[curRowIdx].nodes.indexOf(btn);
          const delta = event.key === 'ArrowDown' ? 1 : -1;
          const nextRow = railRows[(curRowIdx + delta + railRows.length) % railRows.length];
          if (nextRow && nextRow.nodes.length) {
            target = nextRow.nodes[Math.min(colIdx, nextRow.nodes.length - 1)];
          }
        }
      } else if (event.key === 'Home') target = nodes[0];
      else if (event.key === 'End') target = nodes[nodes.length - 1];
      if (target) {
        event.preventDefault();
        state.milestone = target.dataset.rmNode || 'm10';
        state.track = 'all';
        state.layer = null;
        updateRoadmap();
        target.focus();
      }
    });
  });

  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      const idx = Number(activeNode()?.dataset.rmIndex || 0);
      if (idx > 0) {
        state.milestone = nodes[idx - 1].dataset.rmNode || 'm1';
        state.track = 'all';
        state.layer = null;
        updateRoadmap();
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      const idx = Number(activeNode()?.dataset.rmIndex || 0);
      if (idx < nodes.length - 1) {
        state.milestone = nodes[idx + 1].dataset.rmNode || 'm13';
        state.track = 'all';
        state.layer = null;
        updateRoadmap();
      }
    });
  }

  statusButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      state.status = btn.dataset.rmStatusFilter || 'all';
      updateRoadmap();
    });
  });

  trackButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      state.track = btn.dataset.rmTrackFilter || 'all';
      updateRoadmap();
    });
  });

  layerButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.rmLayer || '';
      if (state.mode === 'timeline') {
        state.mode = 'matrix';
        state.status = 'all';
        state.track = 'all';
        state.layer = key;
      } else {
        state.layer = state.layer === key ? null : key;
      }
      state.hoverLayers = null;
      state.hoverLabel = null;
      updateRoadmap();
    });
  });

  cards.forEach(card => {
    const enter = () => {
      state.hoverLayers = parseLayers(card.dataset.rmLayers);
      const h4 = card.querySelector('h4');
      state.hoverLabel = h4 ? (h4.textContent || '').trim() : null;
      renderLayers(state.hoverLayers);
    };
    const leave = () => {
      state.hoverLayers = null;
      state.hoverLabel = null;
      updateRoadmap();
    };
    card.addEventListener('mouseenter', enter);
    card.addEventListener('mouseleave', leave);
    card.addEventListener('focus', enter);
    card.addEventListener('blur', leave);
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.status = 'all';
      state.track = 'all';
      state.layer = null;
      updateRoadmap();
    });
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rmMetrics = document.querySelector('[data-rm-metrics]');
  if (!prefersReduced && 'IntersectionObserver' in window) {
    if (rmMetrics) {
      rmMetrics.classList.add('is-awaiting');
      const mObs = new IntersectionObserver(
        entries => {
          if (entries.some(e => e.isIntersecting)) {
            rmMetrics.classList.remove('is-awaiting');
            mObs.disconnect();
          }
        },
        { threshold: 0.2 },
      );
      mObs.observe(rmMetrics);
    }
    if (railWrap) {
      railWrap.classList.add('is-awaiting');
      const rObs = new IntersectionObserver(
        entries => {
          if (entries.some(e => e.isIntersecting)) {
            railWrap.classList.remove('is-awaiting');
            rObs.disconnect();
          }
        },
        { threshold: 0.2 },
      );
      rObs.observe(railWrap);
    }
  }

  updateRoadmap();
}

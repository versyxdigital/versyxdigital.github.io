(() => {
  "use strict";

  const i18n = () => window.VersyxI18n || null;
  const tr = (key, fallback, params) => {
    const api = i18n();
    if (api && typeof api.t === "function") {
      return api.t(key, params);
    }
    if (!params) return fallback;
    return fallback.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) =>
      Object.prototype.hasOwnProperty.call(params, k) ? String(params[k]) : m
    );
  };
  const trPlural = (baseKey, n, fallbackOne, fallbackOther, params) => {
    const api = i18n();
    if (api && typeof api.tPlural === "function") {
      return api.tPlural(baseKey, n, params);
    }
    const tpl = n === 1 ? fallbackOne : fallbackOther;
    const merged = { ...(params || {}), n };
    return tpl.replace(/\{([a-zA-Z0-9_]+)\}/g, (m, k) =>
      Object.prototype.hasOwnProperty.call(merged, k) ? String(merged[k]) : m
    );
  };

  // 1. Mobile navigation drawer
  const mobileToggle = document.querySelector("[data-mobile-toggle]");
  const mobileNav = document.getElementById("mobile-nav");
  if (mobileToggle && mobileNav) {
    mobileToggle.addEventListener("click", () => {
      const expanded = mobileToggle.getAttribute("aria-expanded") === "true";
      mobileToggle.setAttribute("aria-expanded", String(!expanded));
      mobileNav.hidden = expanded;
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileToggle.setAttribute("aria-expanded", "false");
        mobileNav.hidden = true;
      });
    });
  }

  // 1b. Active section scroll tracking for desktop & mobile menu items
  const desktopNavLinks = Array.from(document.querySelectorAll('[data-scroll-nav] a[href^="#"]'));
  const mobileNavLinks = Array.from(document.querySelectorAll('[data-scroll-nav-mobile] a[href^="#"]'));

  if (desktopNavLinks.length) {
    const navSections = desktopNavLinks
      .map((link) => {
        const href = link.getAttribute("href") || "";
        const id = href.startsWith("#") ? href.slice(1) : "";
        const el = id ? document.getElementById(id) : null;
        return el ? { id, el } : null;
      })
      .filter(Boolean);

    const downloadEl = document.getElementById("download");
    const headerEl = document.querySelector(".site-header");
    let currentActiveId = "";
    let clickLockedId = "";
    let clickLockTimer = null;
    let rafPending = false;

    const setActiveNav = (activeId) => {
      if (activeId === currentActiveId) return;
      currentActiveId = activeId;
      const updateGroup = (links) => {
        links.forEach((link) => {
          const href = link.getAttribute("href") || "";
          const match = Boolean(activeId) && href === `#${activeId}`;
          link.classList.toggle("is-active", match);
          if (match) {
            link.setAttribute("aria-current", "location");
          } else {
            link.removeAttribute("aria-current");
          }
        });
      };
      updateGroup(desktopNavLinks);
      updateGroup(mobileNavLinks);
    };

    const computeActiveSection = () => {
      rafPending = false;
      if (!navSections.length) return;

      const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 64;
      const activationY = headerHeight + Math.min(180, Math.round(window.innerHeight * 0.28));

      if (clickLockedId) {
        const target = navSections.find((item) => item.id === clickLockedId);
        if (target) {
          const rect = target.el.getBoundingClientRect();
          if (rect.top <= activationY + 40 && rect.bottom >= headerHeight) {
            clickLockedId = "";
            if (clickLockTimer !== null) {
              clearTimeout(clickLockTimer);
              clickLockTimer = null;
            }
          } else {
            setActiveNav(clickLockedId);
            return;
          }
        }
      }

      // Clear active highlight when scrolled back to the hero above the first section
      const firstRect = navSections[0].el.getBoundingClientRect();
      if (firstRect.top > activationY) {
        setActiveNav("");
        return;
      }

      // Clear active highlight once scrolled past the last tracked section into Download
      const lastItem = navSections[navSections.length - 1];
      if (downloadEl) {
        const dlRect = downloadEl.getBoundingClientRect();
        const lastRect = lastItem.el.getBoundingClientRect();
        if (dlRect.top <= activationY && lastRect.bottom <= headerHeight + 48) {
          setActiveNav("");
          return;
        }
      }

      let activeId = navSections[0].id;
      for (const item of navSections) {
        const rect = item.el.getBoundingClientRect();
        if (rect.top <= activationY) {
          activeId = item.id;
        } else {
          break;
        }
      }
      setActiveNav(activeId);
    };

    const scheduleUpdate = () => {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(computeActiveSection);
    };

    const bindNavClicks = (links) => {
      links.forEach((link) => {
        link.addEventListener("click", () => {
          const href = link.getAttribute("href") || "";
          const id = href.startsWith("#") ? href.slice(1) : "";
          if (!id) return;
          clickLockedId = id;
          setActiveNav(id);
          if (clickLockTimer !== null) clearTimeout(clickLockTimer);
          clickLockTimer = setTimeout(() => {
            clickLockedId = "";
            clickLockTimer = null;
            computeActiveSection();
          }, 800);
        });
      });
    };

    bindNavClicks(desktopNavLinks);
    bindNavClicks(mobileNavLinks);

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    window.addEventListener("hashchange", scheduleUpdate);
    computeActiveSection();
  }

  // 2. Hero interactive workbench tour tabs
  const tourTabs = Array.from(document.querySelectorAll("[data-tour-tab]"));
  const tourImg = document.querySelector("[data-tour-img]");
  const tourLabel = document.querySelector("[data-tour-label]");
  const tourCaption = document.querySelector("[data-tour-caption]");
  let activeTourData = null;

  if (tourTabs.length && tourImg && tourLabel && tourCaption) {
    let currentTourTab = tourTabs[0];

    const applyTab = (tab, animate) => {
      currentTourTab = tab;
      tourTabs.forEach((btn) => {
        const isCurrent = btn === tab;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-selected", String(isCurrent));
      });

      const nextSrc = tab.dataset.img || "";
      const nextAlt = tab.dataset.alt || "";
      const nextLabel = tab.dataset.label || "";
      const nextCaption = tab.dataset.caption || "";
      activeTourData = {
        src: nextSrc,
        alt: nextAlt,
        title: nextLabel,
        caption: nextCaption,
      };

      if (animate && tourImg.getAttribute("src") !== nextSrc) {
        tourImg.classList.add("is-swapping");
        const finish = () => {
          tourImg.classList.remove("is-swapping");
        };
        tourImg.addEventListener("load", finish, { once: true });
        tourImg.addEventListener("error", finish, { once: true });
      }

      tourImg.src = nextSrc;
      tourImg.alt = nextAlt;
      tourLabel.textContent = nextLabel;
      tourCaption.textContent = nextCaption;
    };

    applyTab(tourTabs[0], false);

    tourTabs.forEach((tab) => {
      tab.addEventListener("click", () => applyTab(tab, true));
    });

    window.addEventListener("versyxdesk:langchange", () => {
      if (currentTourTab) applyTab(currentTourTab, false);
    });
  }

  // 3. Benchmark view toggle & gentle scroll reveal
  const benchButtons = Array.from(document.querySelectorAll("[data-bench-view]"));
  const benchPanels = Array.from(document.querySelectorAll("[data-bench-panel]"));

  benchButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.benchView;
      benchButtons.forEach((item) => {
        const active = item === btn;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-selected", String(active));
      });
      benchPanels.forEach((panel) => {
        panel.hidden = panel.dataset.benchPanel !== target;
      });
    });
  });

  const benchGrid = document.querySelector('[data-bench-panel="charts"]');
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (benchGrid && !prefersReduced && "IntersectionObserver" in window) {
    benchGrid.classList.add("is-awaiting");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          benchGrid.classList.remove("is-awaiting");
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(benchGrid);
  }

  // 4. Fullscreen Lightbox for all screenshots (gallery + hero tour + host card)
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.querySelector("[data-lightbox-img]");
  const lbTitle = document.querySelector("[data-lightbox-title]");
  const lbCaption = document.querySelector("[data-lightbox-caption]");
  const lbCounter = document.querySelector("[data-lightbox-counter]");
  const lbPrev = document.querySelector("[data-lightbox-prev]");
  const lbNext = document.querySelector("[data-lightbox-next]");
  const lbClosers = Array.from(document.querySelectorAll("[data-lightbox-close]"));

  // Build deduplicated ordered list of all product screenshots
  const rawTriggers = Array.from(document.querySelectorAll("[data-lightbox-trigger]"));
  let slides = [];
  let srcToIndex = new Map();

  const rebuildSlides = () => {
    slides = [];
    srcToIndex = new Map();
    const registerSlide = (item) => {
      if (!item.src) return;
      if (!srcToIndex.has(item.src)) {
        srcToIndex.set(item.src, slides.length);
        slides.push(item);
      }
    };

    tourTabs.forEach((tab) => {
      registerSlide({
        src: tab.dataset.img || "",
        alt: tab.dataset.alt || "",
        title: tab.dataset.label || "",
        caption: tab.dataset.caption || "",
      });
    });

    rawTriggers.forEach((btn) => {
      const imgEl = btn.querySelector("img");
      registerSlide({
        src: btn.dataset.img || (imgEl ? imgEl.getAttribute("src") : "") || "",
        alt: imgEl ? imgEl.getAttribute("alt") || "" : "",
        title: btn.dataset.title || "",
        caption: btn.dataset.caption || "",
      });
    });
  };

  rebuildSlides();

  let currentSlide = 0;
  let lastFocused = null;

  const renderSlide = (index) => {
    if (!slides.length || !lbImg || !lbTitle || !lbCaption || !lbCounter) return;
    currentSlide = (index + slides.length) % slides.length;
    const item = slides[currentSlide];
    lbImg.src = item.src;
    lbImg.alt = item.alt || item.title;
    lbTitle.textContent = item.title;
    lbCaption.textContent = item.caption;
    lbCounter.textContent = `${currentSlide + 1} / ${slides.length}`;
  };

  window.addEventListener("versyxdesk:langchange", () => {
    rebuildSlides();
    if (lightbox && !lightbox.hidden) {
      renderSlide(currentSlide);
    }
  });

  const openLightbox = (src, triggerEl) => {
    if (!lightbox || !slides.length) return;
    lastFocused = triggerEl || document.activeElement;
    const idx = srcToIndex.has(src) ? srcToIndex.get(src) : 0;
    renderSlide(idx);
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    const closeBtn = lightbox.querySelector(".lightbox-controls [data-lightbox-close]");
    if (closeBtn) closeBtn.focus();
  };

  const closeLightbox = () => {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
    }
  };

  document.querySelectorAll("[data-tour-zoom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (activeTourData) {
        openLightbox(activeTourData.src, btn);
      }
    });
  });

  rawTriggers.forEach((btn) => {
    btn.addEventListener("click", () => {
      openLightbox(btn.dataset.img || "", btn);
    });
  });

  if (lbPrev) lbPrev.addEventListener("click", () => renderSlide(currentSlide - 1));
  if (lbNext) lbNext.addEventListener("click", () => renderSlide(currentSlide + 1));
  lbClosers.forEach((el) => el.addEventListener("click", closeLightbox));

  document.addEventListener("keydown", (event) => {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      renderSlide(currentSlide - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      renderSlide(currentSlide + 1);
    }
  });

  // 5. Interactive Engineering Roadmap (Flightpath + 3-Crate Schematic + Matrix Explorer)
  const roadmapRoot = document.querySelector("[data-roadmap]");
  if (roadmapRoot) {
    const modeButtons = Array.from(roadmapRoot.querySelectorAll("[data-rm-mode]"));
    const railWrap = roadmapRoot.querySelector("[data-rm-rail-wrap]");
    const railRows = Array.from(roadmapRoot.querySelectorAll(".roadmap-rail-row")).map((rowEl) => ({
      nodes: Array.from(rowEl.querySelectorAll("[data-rm-node]")),
      trackActive: rowEl.querySelector("[data-rm-track-active]"),
    }));
    const nodes = Array.from(roadmapRoot.querySelectorAll("[data-rm-node]"));
    const filtersEl = roadmapRoot.querySelector("[data-rm-filters]");
    const statusGroup = roadmapRoot.querySelector("[data-rm-status-group]");
    const statusButtons = Array.from(roadmapRoot.querySelectorAll("[data-rm-status-filter]"));
    const trackButtons = Array.from(roadmapRoot.querySelectorAll("[data-rm-track-filter]"));
    const eyebrowEl = roadmapRoot.querySelector("[data-rm-stage-eyebrow]");
    const releaseLinkEl = roadmapRoot.querySelector("[data-rm-release-link]");
    const releaseTextEl = roadmapRoot.querySelector("[data-rm-release-text]");
    const titleEl = roadmapRoot.querySelector("[data-rm-stage-title]");
    const summaryEl = roadmapRoot.querySelector("[data-rm-stage-summary]");
    const crateHintEl = roadmapRoot.querySelector("[data-rm-crate-hint]");
    const crateButtons = Array.from(roadmapRoot.querySelectorAll("[data-rm-crate]"));
    const wireCoreHost = roadmapRoot.querySelector('[data-rm-wire="core-host"]');
    const wireHostApp = roadmapRoot.querySelector('[data-rm-wire="host-app"]');
    const countEl = roadmapRoot.querySelector("[data-rm-count]");
    const stepperEl = roadmapRoot.querySelector("[data-rm-stepper]");
    const prevBtn = roadmapRoot.querySelector("[data-rm-prev]");
    const nextBtn = roadmapRoot.querySelector("[data-rm-next]");
    const prevLabel = roadmapRoot.querySelector("[data-rm-prev-label]");
    const nextLabel = roadmapRoot.querySelector("[data-rm-next-label]");
    const gridEl = roadmapRoot.querySelector("[data-rm-grid]");
    const cards = Array.from(roadmapRoot.querySelectorAll(".rm-card"));
    const emptyEl = roadmapRoot.querySelector("[data-rm-empty]");
    const resetBtn = roadmapRoot.querySelector("[data-rm-reset]");

    const defaultMilestone =
      nodes.find((n) => n.classList.contains("is-active"))?.dataset.rmNode ||
      nodes[0]?.dataset.rmNode ||
      "m20";

    const state = {
      mode: "timeline",
      milestone: defaultMilestone,
      status: "all",
      track: "all",
      crate: null,
      hoverCrates: null,
      hoverLabel: null,
    };

    const parseCrates = (raw) =>
      new Set(
        (raw || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      );

    const activeNode = () => nodes.find((n) => n.dataset.rmNode === state.milestone) || nodes[0];

    const renderCrates = (cratesSet) => {
      const hasCore = cratesSet.has("core");
      const hasHost = cratesSet.has("host");
      const hasApp = cratesSet.has("app");

      crateButtons.forEach((btn) => {
        const key = btn.dataset.rmCrate || "";
        const lit = cratesSet.has(key);
        btn.classList.toggle("is-lit", lit);
        btn.setAttribute("aria-pressed", String(state.crate === key));
      });

      if (wireCoreHost) {
        wireCoreHost.classList.toggle("is-lit", hasCore && (hasHost || hasApp));
      }
      if (wireHostApp) {
        wireHostApp.classList.toggle("is-lit", hasApp && (hasHost || hasCore));
      }

      if (crateHintEl) {
        if (state.hoverLabel) {
          crateHintEl.textContent = tr("ui.rm_crate_showing", "Showing: {label}", {
            label: state.hoverLabel,
          });
        } else if (state.crate) {
          crateHintEl.textContent = tr(
            "ui.rm_crate_filtered",
            "Filtered to versyxdesk-{crate} (click to clear)",
            { crate: state.crate }
          );
        } else if (state.mode === "matrix") {
          crateHintEl.textContent = tr("ui.rm_crate_click", "Click any component to filter");
        } else {
          crateHintEl.textContent = tr("ui.rm_crate_hover", "Hover any card to highlight");
        }
      }
    };

    const updateRoadmap = () => {
      const isTimeline = state.mode === "timeline";
      const node = activeNode();
      const idx = node ? Number(node.dataset.rmIndex || 0) : 0;

      modeButtons.forEach((btn) => {
        const current = btn.dataset.rmMode === state.mode;
        btn.classList.toggle("is-active", current);
        btn.setAttribute("aria-selected", String(current));
      });

      if (railWrap) railWrap.hidden = !isTimeline;
      if (stepperEl) stepperEl.hidden = !isTimeline;

      if (isTimeline && node) {
        nodes.forEach((btn) => {
          const isCurrent = btn === node;
          btn.classList.toggle("is-active", isCurrent);
          btn.setAttribute("aria-selected", String(isCurrent));
          btn.setAttribute("tabindex", isCurrent ? "0" : "-1");
        });

        railRows.forEach((row) => {
          if (!row.trackActive) return;
          const localIdx = row.nodes.indexOf(node);
          if (localIdx !== -1) {
            const denom = Math.max(1, row.nodes.length - 1);
            const localPct = (localIdx / denom) * 100;
            row.trackActive.style.opacity = "1";
            row.trackActive.style.setProperty("--active-pct", `${localPct}%`);
          } else {
            row.trackActive.style.opacity = "0";
            row.trackActive.style.setProperty("--active-pct", "0%");
          }
        });

        if (filtersEl) filtersEl.hidden = true;
        if (statusGroup) statusGroup.hidden = true;

        if (eyebrowEl) {
          eyebrowEl.textContent = node.dataset.rmEyebrow || "";
          eyebrowEl.classList.toggle("is-next", node.classList.contains("is-next"));
          eyebrowEl.classList.toggle("is-planned", node.classList.contains("is-planned"));
          eyebrowEl.classList.toggle("is-backlog", node.classList.contains("is-backlog"));
        }
        if (titleEl) titleEl.textContent = node.dataset.rmTitle || "";
        if (summaryEl) summaryEl.textContent = node.dataset.rmSummary || "";

        if (releaseLinkEl && releaseTextEl) {
          const href = node.dataset.rmRelease || "";
          if (href) {
            releaseLinkEl.hidden = false;
            releaseLinkEl.setAttribute("href", href);
            releaseTextEl.textContent =
              node.dataset.rmReleaseLabel || tr("ui.rm_view_release", "View release");
          } else {
            releaseLinkEl.hidden = true;
          }
        }

        if (prevBtn && prevLabel) {
          const prevNode = idx > 0 ? nodes[idx - 1] : null;
          prevBtn.disabled = !prevNode;
          prevLabel.textContent = prevNode
            ? prevNode.dataset.rmShort || tr("ui.previous", "Previous")
            : tr("ui.start", "Start");
        }
        if (nextBtn && nextLabel) {
          const nextNode = idx < nodes.length - 1 ? nodes[idx + 1] : null;
          nextBtn.disabled = !nextNode;
          nextLabel.textContent = nextNode
            ? nextNode.dataset.rmShort || tr("ui.next", "Next")
            : tr("ui.end", "End");
        }
      } else {
        if (filtersEl) filtersEl.hidden = false;
        if (statusGroup) statusGroup.hidden = false;

        if (eyebrowEl) {
          eyebrowEl.textContent = tr(
            "ui.rm_matrix_eyebrow",
            "ALL CAPABILITIES · {total} TRACKED",
            { total: cards.length }
          );
          eyebrowEl.classList.remove("is-next", "is-planned", "is-backlog");
        }
        if (titleEl) {
          titleEl.textContent = tr("ui.rm_matrix_title", "All Tracked Capabilities");
        }
        if (summaryEl) {
          summaryEl.textContent = tr(
            "ui.rm_matrix_summary",
            "Filter every shipped and planned feature by release status, category, or app component."
          );
        }
        if (releaseLinkEl) releaseLinkEl.hidden = true;
      }

      statusButtons.forEach((btn) => {
        const active = btn.dataset.rmStatusFilter === state.status;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      trackButtons.forEach((btn) => {
        const active = btn.dataset.rmTrackFilter === state.track;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      let visibleCount = 0;
      const visibleCrates = new Set();

      cards.forEach((card) => {
        const cardMs = card.dataset.rmMilestone || "";
        const cardStatus = card.dataset.rmStatus || "";
        const cardTrack = card.dataset.rmTrack || "";
        const cardCrates = parseCrates(card.dataset.rmCrates);

        let visible = true;
        if (isTimeline) {
          if (cardMs !== state.milestone) visible = false;
        } else {
          if (state.status !== "all" && cardStatus !== state.status) visible = false;
          if (state.track !== "all" && cardTrack !== state.track) visible = false;
        }
        if (state.crate && !cardCrates.has(state.crate)) {
          visible = false;
        }

        card.hidden = !visible;
        if (visible) {
          visibleCount += 1;
          cardCrates.forEach((c) => visibleCrates.add(c));
        }
      });

      if (gridEl) {
        gridEl.classList.toggle("is-single", visibleCount === 1);
      }
      if (emptyEl) {
        emptyEl.hidden = visibleCount > 0;
      }
      if (countEl) {
        if (isTimeline && node) {
          const msNum = String(idx + 1).padStart(2, "0");
          countEl.textContent = trPlural(
            "ui.rm_count_timeline",
            visibleCount,
            "Showing {n} capability in Milestone {ms}",
            "Showing {n} capabilities in Milestone {ms}",
            { ms: msNum }
          );
        } else {
          countEl.textContent = tr(
            "ui.rm_count_matrix",
            "Showing {n} of {total} tracked capabilities",
            { n: visibleCount, total: cards.length }
          );
        }
      }

      const defaultCrates =
        state.hoverCrates ||
        (state.crate
          ? new Set([state.crate])
          : visibleCrates.size
            ? visibleCrates
            : parseCrates(node ? node.dataset.rmCrates : "core,host,app"));
      renderCrates(defaultCrates);
    };

    modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.mode = btn.dataset.rmMode || "timeline";
        state.hoverCrates = null;
        state.hoverLabel = null;
        if (state.mode === "timeline") {
          state.crate = null;
          state.track = "all";
        }
        updateRoadmap();
      });
    });

    nodes.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.milestone = btn.dataset.rmNode || defaultMilestone;
        state.track = "all";
        state.crate = null;
        state.hoverCrates = null;
        state.hoverLabel = null;
        updateRoadmap();
      });

      btn.addEventListener("keydown", (event) => {
        const idx = Number(btn.dataset.rmIndex || 0);
        let target = null;
        if (event.key === "ArrowRight") target = nodes[(idx + 1) % nodes.length];
        else if (event.key === "ArrowLeft") target = nodes[(idx - 1 + nodes.length) % nodes.length];
        else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          const curRowIdx = railRows.findIndex((r) => r.nodes.includes(btn));
          if (curRowIdx !== -1 && railRows.length > 1) {
            const colIdx = railRows[curRowIdx].nodes.indexOf(btn);
            const delta = event.key === "ArrowDown" ? 1 : -1;
            const nextRow = railRows[(curRowIdx + delta + railRows.length) % railRows.length];
            if (nextRow && nextRow.nodes.length) {
              target = nextRow.nodes[Math.min(colIdx, nextRow.nodes.length - 1)];
            }
          }
        } else if (event.key === "Home") target = nodes[0];
        else if (event.key === "End") target = nodes[nodes.length - 1];
        if (target) {
          event.preventDefault();
          state.milestone = target.dataset.rmNode || defaultMilestone;
          state.track = "all";
          state.crate = null;
          updateRoadmap();
          target.focus();
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        const idx = Number(activeNode()?.dataset.rmIndex || 0);
        if (idx > 0) {
          state.milestone = nodes[idx - 1].dataset.rmNode || "m1";
          state.track = "all";
          state.crate = null;
          updateRoadmap();
        }
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        const idx = Number(activeNode()?.dataset.rmIndex || 0);
        if (idx < nodes.length - 1) {
          state.milestone = nodes[idx + 1].dataset.rmNode || defaultMilestone;
          state.track = "all";
          state.crate = null;
          updateRoadmap();
        }
      });
    }

    statusButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.status = btn.dataset.rmStatusFilter || "all";
        updateRoadmap();
      });
    });

    trackButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.track = btn.dataset.rmTrackFilter || "all";
        updateRoadmap();
      });
    });

    crateButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.rmCrate || "";
        if (state.mode === "timeline") {
          state.mode = "matrix";
          state.status = "all";
          state.track = "all";
          state.crate = key;
        } else {
          state.crate = state.crate === key ? null : key;
        }
        state.hoverCrates = null;
        state.hoverLabel = null;
        updateRoadmap();
      });
    });

    cards.forEach((card) => {
      const enter = () => {
        state.hoverCrates = parseCrates(card.dataset.rmCrates);
        const h4 = card.querySelector("h4");
        state.hoverLabel = h4 ? (h4.textContent || "").trim() : null;
        renderCrates(state.hoverCrates);
      };
      const leave = () => {
        state.hoverCrates = null;
        state.hoverLabel = null;
        updateRoadmap();
      };
      card.addEventListener("mouseenter", enter);
      card.addEventListener("mouseleave", leave);
      card.addEventListener("focus", enter);
      card.addEventListener("blur", leave);
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.status = "all";
        state.track = "all";
        state.crate = null;
        updateRoadmap();
      });
    }

    // Gentle scroll reveal for shipped progress rail & telemetry fill
    const rmMetrics = document.querySelector("[data-rm-metrics]");
    if (!prefersReduced && "IntersectionObserver" in window) {
      if (rmMetrics) {
        rmMetrics.classList.add("is-awaiting");
        const mObs = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              rmMetrics.classList.remove("is-awaiting");
              mObs.disconnect();
            }
          },
          { threshold: 0.2 }
        );
        mObs.observe(rmMetrics);
      }
      if (railWrap) {
        railWrap.classList.add("is-awaiting");
        const rObs = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              railWrap.classList.remove("is-awaiting");
              rObs.disconnect();
            }
          },
          { threshold: 0.2 }
        );
        rObs.observe(railWrap);
      }
    }

    updateRoadmap();
    window.addEventListener("versyxdesk:langchange", () => updateRoadmap());
  }

  // 5b. Interactive Help Guides reader & code copy buttons
  const guidesRoot = document.querySelector("[data-guides]");
  if (guidesRoot) {
    const guidesNavEl = guidesRoot.querySelector(".guides-nav");
    const guideTabs = Array.from(guidesRoot.querySelectorAll("[data-guide-tab]"));
    const guidePanels = Array.from(guidesRoot.querySelectorAll("[data-guide-panel]"));
    const counterEl = guidesRoot.querySelector("[data-guide-counter]");
    const prevBtn = guidesRoot.querySelector("[data-guide-prev]");
    const nextBtn = guidesRoot.querySelector("[data-guide-next]");
    const prevLabel = guidesRoot.querySelector("[data-guide-prev-label]");
    const nextLabel = guidesRoot.querySelector("[data-guide-next-label]");

    let activeGuideIndex = 0;

    const guideTitle = (tab) => {
      const strong = tab ? tab.querySelector("strong") : null;
      return strong ? (strong.textContent || "").trim() : "";
    };

    const selectGuide = (index, opts = {}) => {
      if (!guideTabs.length) return;
      const clamped = Math.max(0, Math.min(guideTabs.length - 1, index));
      activeGuideIndex = clamped;
      const currentTab = guideTabs[clamped];
      const slug = currentTab.dataset.guideTab || "";

      guideTabs.forEach((tab, idx) => {
        const selected = idx === clamped;
        tab.classList.toggle("is-active", selected);
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
      });

      guidePanels.forEach((panel) => {
        panel.hidden = panel.dataset.guidePanel !== slug;
      });

      if (counterEl) {
        counterEl.textContent = tr("ui.guide_counter", "Guide {current} of {total}", {
          current: clamped + 1,
          total: guideTabs.length,
        });
      }
      if (prevBtn && prevLabel) {
        const prevTab = clamped > 0 ? guideTabs[clamped - 1] : null;
        prevBtn.disabled = !prevTab;
        prevLabel.textContent = prevTab ? guideTitle(prevTab) : tr("ui.start", "Start");
      }
      if (nextBtn && nextLabel) {
        const nextTab = clamped < guideTabs.length - 1 ? guideTabs[clamped + 1] : null;
        nextBtn.disabled = !nextTab;
        nextLabel.textContent = nextTab ? guideTitle(nextTab) : tr("ui.end", "End");
      }

      if (opts.focus) {
        currentTab.focus();
      }
      if (guidesNavEl && guidesNavEl.scrollWidth > guidesNavEl.clientWidth) {
        currentTab.scrollIntoView({
          behavior: opts.instant ? "auto" : prefersReduced ? "auto" : "smooth",
          block: "nearest",
          inline: "center",
        });
      }
      if (opts.scrollIntoView) {
        const section = document.getElementById("guides");
        if (section) {
          section.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
        }
      }
    };

    guideTabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => selectGuide(idx));
      tab.addEventListener("keydown", (event) => {
        let next = null;
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          next = (idx + 1) % guideTabs.length;
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          next = (idx - 1 + guideTabs.length) % guideTabs.length;
        } else if (event.key === "Home") {
          next = 0;
        } else if (event.key === "End") {
          next = guideTabs.length - 1;
        }
        if (next !== null) {
          event.preventDefault();
          selectGuide(next, { focus: true });
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        if (activeGuideIndex > 0) selectGuide(activeGuideIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (activeGuideIndex < guideTabs.length - 1) selectGuide(activeGuideIndex + 1);
      });
    }

    const applyGuideHash = (scroll) => {
      const hash = window.location.hash || "";
      if (!hash.startsWith("#guide-")) return;
      const slug = hash.slice("#guide-".length);
      const idx = guideTabs.findIndex((tab) => tab.dataset.guideTab === slug);
      if (idx !== -1) {
        selectGuide(idx, { scrollIntoView: scroll, instant: !scroll });
      }
    };

    selectGuide(0, { instant: true });
    applyGuideHash(false);
    window.addEventListener("hashchange", () => applyGuideHash(true));
    window.addEventListener("versyxdesk:langchange", () =>
      selectGuide(activeGuideIndex, { instant: true })
    );

    // Copy buttons inside Help Guides code snippets
    const copyButtons = Array.from(guidesRoot.querySelectorAll("[data-copy-code]"));
    copyButtons.forEach((btn) => {
      let resetTimer = null;
      btn.addEventListener("click", async () => {
        const wrap = btn.closest(".guide-code");
        const codeEl = wrap ? wrap.querySelector("pre code") : null;
        const text = codeEl ? codeEl.textContent || "" : "";
        if (!text) return;

        let copied = false;
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            await navigator.clipboard.writeText(text);
            copied = true;
          }
        } catch {
          copied = false;
        }

        if (!copied) {
          try {
            const area = document.createElement("textarea");
            area.value = text;
            area.setAttribute("readonly", "");
            area.style.position = "fixed";
            area.style.opacity = "0";
            document.body.appendChild(area);
            area.select();
            copied = document.execCommand("copy");
            document.body.removeChild(area);
          } catch {
            copied = false;
          }
        }

        if (copied) {
          const label = btn.querySelector("span");
          if (label) label.textContent = tr("ui.copied", "Copied");
          btn.classList.add("is-copied");
          if (resetTimer !== null) clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (label) label.textContent = tr("ui.copy", "Copy");
            btn.classList.remove("is-copied");
            resetTimer = null;
          }, 1800);
        }
      });
    });
  }

  // 6. Latest GitHub Release badge & release-tag link updater (static HTML fallback)
  const releaseTagEls = Array.from(document.querySelectorAll("[data-release-tag]"));
  const releaseLinkEls = Array.from(document.querySelectorAll("a[data-release-link]"));
  const releaseTitleEls = Array.from(document.querySelectorAll("[data-release-title]"));

  if (releaseTagEls.length || releaseLinkEls.length || releaseTitleEls.length) {
    const RELEASE_API = "https://api.github.com/repos/versyxdigital/versyxdesk/releases/latest";
    const RELEASE_TAG_PREFIX = "/versyxdigital/versyxdesk/releases/tag/";
    const CACHE_KEY = "versyxdesk:latest-release:v1";
    const CACHE_TTL_MS = 15 * 60 * 1000;
    const FETCH_TIMEOUT_MS = 5000;
    const TAG_RE =
      /^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;

    const parseTag = (rawTag) => {
      if (typeof rawTag !== "string") return null;
      const trimmed = rawTag.trim();
      if (!TAG_RE.test(trimmed)) return null;
      return {
        raw: trimmed,
        display: trimmed.startsWith("v") ? trimmed : `v${trimmed}`,
      };
    };

    const parseSafeReleaseUrl = (value, expectedDisplayTag) => {
      if (typeof value !== "string") return null;
      try {
        const parsed = new URL(value);
        if (
          parsed.origin !== "https://github.com" ||
          parsed.username ||
          parsed.password ||
          !parsed.pathname.startsWith(RELEASE_TAG_PREFIX) ||
          parsed.search ||
          parsed.hash
        ) {
          return null;
        }
        const suffix = parsed.pathname.slice(RELEASE_TAG_PREFIX.length);
        if (!suffix || suffix.includes("/") || suffix.includes("\\")) return null;
        const decoded = decodeURIComponent(suffix);
        if (!TAG_RE.test(decoded)) return null;
        const urlDisplayTag = decoded.startsWith("v") ? decoded : `v${decoded}`;
        if (expectedDisplayTag && urlDisplayTag !== expectedDisplayTag) return null;
        return parsed.href;
      } catch {
        return null;
      }
    };

    const normalizeRelease = (rawTag, rawUrl) => {
      const parsedTag = parseTag(rawTag);
      if (!parsedTag) return null;
      let url;
      if (rawUrl == null || rawUrl === "") {
        url = `https://github.com${RELEASE_TAG_PREFIX}${encodeURIComponent(parsedTag.raw)}`;
      } else {
        url = parseSafeReleaseUrl(rawUrl, parsedTag.display);
        if (!url) return null;
      }
      return { tag: parsedTag.display, url };
    };

    const applyRelease = ({ tag, url }) => {
      document.querySelectorAll("[data-release-tag]").forEach((el) => {
        el.textContent = tag;
      });
      releaseLinkEls.forEach((el) => {
        el.setAttribute("href", url);
      });
      releaseTitleEls.forEach((el) => {
        const template = el.dataset.releaseTitle || "";
        if (template) {
          el.setAttribute("title", template.replace(/\{tag\}/g, () => tag));
        }
      });
      const api = i18n();
      if (api && typeof api.setReleaseTag === "function") {
        api.setReleaseTag(tag);
      }
    };

    const readCachedRelease = () => {
      try {
        const raw = window.sessionStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return null;
        if (typeof parsed.fetchedAt !== "number" || !Number.isFinite(parsed.fetchedAt)) {
          return null;
        }
        const age = Date.now() - parsed.fetchedAt;
        if (age < 0 || age >= CACHE_TTL_MS) return null;
        if (typeof parsed.url !== "string" || !parsed.url) return null;
        return normalizeRelease(parsed.tag, parsed.url);
      } catch {
        return null;
      }
    };

    const writeCachedRelease = (release) => {
      try {
        window.sessionStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            tag: release.tag,
            url: release.url,
            fetchedAt: Date.now(),
          })
        );
      } catch {
        // Ignore storage quota or private-mode restrictions.
      }
    };

    const refreshLatestRelease = async () => {
      if (typeof window.fetch !== "function") return;
      let timeout = null;
      try {
        const AbortCtrl =
          typeof window.AbortController === "function"
            ? window.AbortController
            : typeof AbortController === "function"
              ? AbortController
              : null;
        const controller = AbortCtrl ? new AbortCtrl() : null;
        if (controller) {
          timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
        }
        const response = await window.fetch(RELEASE_API, {
          signal: controller ? controller.signal : undefined,
          credentials: "omit",
          headers: { Accept: "application/vnd.github+json" },
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!data || typeof data !== "object" || data.draft || data.prerelease) return;
        const release = normalizeRelease(data.tag_name, data.html_url);
        if (!release) return;
        applyRelease(release);
        writeCachedRelease(release);
      } catch {
        // Keep the static version badges and release links already present in the HTML.
      } finally {
        if (timeout !== null) clearTimeout(timeout);
      }
    };

    const cached = readCachedRelease();
    if (cached) {
      applyRelease(cached);
    } else if (typeof window.requestIdleCallback === "function") {
      window.requestIdleCallback(refreshLatestRelease, { timeout: 1500 });
    } else {
      setTimeout(refreshLatestRelease, 0);
    }
  }
})();

(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Mobile navigation drawer
  const mobileToggle = document.querySelector('[data-mobile-toggle]');
  const mobileNav = document.getElementById('mobile-nav');
  if (mobileToggle && mobileNav) {
    const closeMobileNav = () => {
      mobileToggle.setAttribute('aria-expanded', 'false');
      mobileNav.hidden = true;
    };

    mobileToggle.addEventListener('click', () => {
      const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', String(!expanded));
      mobileNav.hidden = expanded;
    });

    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', closeMobileNav);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        closeMobileNav();
        mobileToggle.focus();
      }
    });
  }

  // 2. Active section scroll tracking for desktop & mobile navigation
  const desktopNavLinks = [...document.querySelectorAll('[data-scroll-nav] a[href^="#"]')];
  const mobileNavLinks = [...document.querySelectorAll('[data-scroll-nav-mobile] a[href^="#"]')];

  if (desktopNavLinks.length) {
    const navSections = desktopNavLinks
      .map(link => {
        const href = link.getAttribute('href') || '';
        const id = href.startsWith('#') ? href.slice(1) : '';
        const el = id ? document.getElementById(id) : null;
        return el ? { id, el } : null;
      })
      .filter(Boolean);

    const downloadEl = document.getElementById('download');
    const headerEl = document.querySelector('.site-header');
    let currentActiveId = '';
    let clickLockedId = '';
    let clickLockTimer = null;
    let rafPending = false;

    const setActiveNav = activeId => {
      if (activeId === currentActiveId) return;
      currentActiveId = activeId;
      const updateGroup = links => {
        links.forEach(link => {
          const href = link.getAttribute('href') || '';
          const match = Boolean(activeId) && href === `#${activeId}`;
          link.classList.toggle('is-active', match);
          if (match) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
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
        const target = navSections.find(item => item.id === clickLockedId);
        if (target) {
          const rect = target.el.getBoundingClientRect();
          if (rect.top <= activationY + 40 && rect.bottom >= headerHeight) {
            clickLockedId = '';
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

      const firstRect = navSections[0].el.getBoundingClientRect();
      if (firstRect.top > activationY) {
        setActiveNav('');
        return;
      }

      const lastItem = navSections[navSections.length - 1];
      const lastRect = lastItem.el.getBoundingClientRect();
      if (downloadEl) {
        const dlRect = downloadEl.getBoundingClientRect();
        if (dlRect.top <= activationY && lastRect.bottom <= headerHeight + 48) {
          setActiveNav('');
          return;
        }
      } else if (lastRect.bottom <= headerHeight + 48) {
        setActiveNav('');
        return;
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

    const bindNavClicks = links => {
      links.forEach(link => {
        link.addEventListener('click', () => {
          const href = link.getAttribute('href') || '';
          const id = href.startsWith('#') ? href.slice(1) : '';
          if (!id || !navSections.some(item => item.id === id)) {
            clickLockedId = '';
            setActiveNav('');
            return;
          }
          clickLockedId = id;
          setActiveNav(id);
          if (clickLockTimer !== null) clearTimeout(clickLockTimer);
          clickLockTimer = setTimeout(() => {
            clickLockedId = '';
            clickLockTimer = null;
            computeActiveSection();
          }, 800);
        });
      });
    };

    bindNavClicks(desktopNavLinks);
    bindNavClicks(mobileNavLinks);

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('hashchange', scheduleUpdate);
    computeActiveSection();
  }

  // 3. Hero interactive product tour tabs
  const tourTabs = [...document.querySelectorAll('[data-tour-tab]')];
  const tourImg = document.querySelector('[data-tour-img]');
  const tourLabel = document.querySelector('[data-tour-label]');
  const tourCaption = document.querySelector('[data-tour-caption]');
  let activeTourData = null;

  if (tourTabs.length && tourImg && tourLabel && tourCaption) {
    const applyTab = (tab, animate) => {
      tourTabs.forEach(btn => {
        const isCurrent = btn === tab;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
      });

      const nextSrc = tab.dataset.img || '';
      const nextAlt = tab.dataset.alt || '';
      const nextLabel = tab.dataset.label || '';
      const nextCaption = tab.dataset.caption || '';
      const isContain = tab.dataset.fit === 'contain';
      activeTourData = {
        src: nextSrc,
        alt: nextAlt,
        title: nextLabel,
        caption: nextCaption,
      };

      if (animate && tourImg.getAttribute('src') !== nextSrc) {
        tourImg.classList.add('is-swapping');
        const finish = () => tourImg.classList.remove('is-swapping');
        tourImg.addEventListener('load', finish, { once: true });
        tourImg.addEventListener('error', finish, { once: true });
      }

      tourImg.classList.toggle('is-contain', isContain);
      tourImg.src = nextSrc;
      tourImg.alt = nextAlt;
      tourLabel.textContent = nextLabel;
      tourCaption.textContent = nextCaption;
    };

    applyTab(tourTabs[0], false);

    tourTabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => applyTab(tab, true));
      tab.addEventListener('keydown', event => {
        let next = null;
        if (event.key === 'ArrowRight') next = (idx + 1) % tourTabs.length;
        else if (event.key === 'ArrowLeft') next = (idx - 1 + tourTabs.length) % tourTabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tourTabs.length - 1;
        if (next !== null) {
          event.preventDefault();
          applyTab(tourTabs[next], true);
          tourTabs[next].focus();
        }
      });
    });
  }

  // 4. Unified smooth expandable toggles across the entire page
  const expandButtons = [...document.querySelectorAll('[data-expand-toggle]')];
  if (expandButtons.length) {
    const panelState = new WeakMap();

    const syncToggleLabel = (btn, isOpen) => {
      const labelEl = btn.querySelector('[data-toggle-label]');
      if (!labelEl) return;
      const next = isOpen ? btn.dataset.labelClose : btn.dataset.labelOpen;
      if (next) labelEl.textContent = next;
    };

    const setExpanded = (btn, open) => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;

      const prev = panelState.get(panel);
      if (prev && prev.timer) {
        clearTimeout(prev.timer);
      }
      const seq = (prev ? prev.seq : 0) + 1;
      const stateEntry = { seq, timer: null };
      panelState.set(panel, stateEntry);

      btn.setAttribute('aria-expanded', String(open));
      syncToggleLabel(btn, open);

      if (open) {
        panel.hidden = false;
        if (prefersReduced) {
          panel.classList.add('is-open');
        } else {
          void panel.offsetHeight;
          panel.classList.add('is-open');
        }
      } else {
        panel.classList.remove('is-open');
        if (prefersReduced) {
          panel.hidden = true;
        } else {
          const finishClose = () => {
            const latest = panelState.get(panel);
            if (!latest || latest.seq !== seq) return;
            panel.hidden = true;
            latest.timer = null;
          };
          panel.addEventListener('transitionend', finishClose, { once: true });
          stateEntry.timer = setTimeout(finishClose, 320);
        }
      }
    };

    expandButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        setExpanded(btn, !isOpen);
      });
    });
  }

  // 5. Accessible fullscreen lightbox for all screenshots
  const lightbox = document.getElementById('lightbox');
  const lbImg = document.querySelector('[data-lightbox-img]');
  const lbTitle = document.querySelector('[data-lightbox-title]');
  const lbCaption = document.querySelector('[data-lightbox-caption]');
  const lbCounter = document.querySelector('[data-lightbox-counter]');
  const lbPrev = document.querySelector('[data-lightbox-prev]');
  const lbNext = document.querySelector('[data-lightbox-next]');
  const lbClosers = [...document.querySelectorAll('[data-lightbox-close]')];
  const rawTriggers = [...document.querySelectorAll('[data-lightbox-trigger]')];

  const slides = [];
  const srcToIndex = new Map();
  const registerSlide = item => {
    if (!item.src || srcToIndex.has(item.src)) return;
    srcToIndex.set(item.src, slides.length);
    slides.push(item);
  };

  tourTabs.forEach(tab => {
    registerSlide({
      src: tab.dataset.img || '',
      alt: tab.dataset.alt || '',
      title: tab.dataset.label || '',
      caption: tab.dataset.caption || '',
    });
  });

  rawTriggers.forEach(btn => {
    const imgEl = btn.querySelector('img');
    registerSlide({
      src: btn.dataset.img || (imgEl ? imgEl.getAttribute('src') : '') || '',
      alt: imgEl ? imgEl.getAttribute('alt') || '' : '',
      title: btn.dataset.title || '',
      caption: btn.dataset.caption || '',
    });
  });

  let currentSlide = 0;
  let lastFocused = null;

  const renderSlide = index => {
    if (!slides.length || !lbImg || !lbTitle || !lbCaption || !lbCounter) return;
    currentSlide = (index + slides.length) % slides.length;
    const item = slides[currentSlide];
    lbImg.src = item.src;
    lbImg.alt = item.alt || item.title;
    lbTitle.textContent = item.title;
    lbCaption.textContent = item.caption;
    lbCounter.textContent = `${currentSlide + 1} / ${slides.length}`;
  };

  const openLightbox = (src, triggerEl) => {
    if (!lightbox || !slides.length) return;
    lastFocused = triggerEl || document.activeElement;
    const idx = srcToIndex.has(src) ? srcToIndex.get(src) : 0;
    renderSlide(idx);
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    const closeBtn = lightbox.querySelector('.lightbox-controls [data-lightbox-close]');
    if (closeBtn) closeBtn.focus();
  };

  const closeLightbox = () => {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove('lightbox-open');
    if (lastFocused && typeof lastFocused.focus === 'function') {
      lastFocused.focus();
    }
  };

  document.querySelectorAll('[data-tour-zoom]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (activeTourData) openLightbox(activeTourData.src, btn);
    });
  });

  rawTriggers.forEach(btn => {
    btn.addEventListener('click', () => {
      openLightbox(btn.dataset.img || '', btn);
    });
  });

  if (lbPrev) lbPrev.addEventListener('click', () => renderSlide(currentSlide - 1));
  if (lbNext) lbNext.addEventListener('click', () => renderSlide(currentSlide + 1));
  lbClosers.forEach(el => el.addEventListener('click', closeLightbox));

  document.addEventListener('keydown', event => {
    if (!lightbox || lightbox.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeLightbox();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      renderSlide(currentSlide - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      renderSlide(currentSlide + 1);
    }
  });

  // 6. Product Roadmap & Searchable Release History
  const roadmapRoot = document.querySelector('[data-roadmap]');
  if (roadmapRoot) {
    const jumpHistoryBtn = roadmapRoot.querySelector('[data-rm-jump-history]');
    const historySection = document.getElementById('release-history');
    if (jumpHistoryBtn && historySection) {
      jumpHistoryBtn.addEventListener('click', event => {
        event.preventDefault();
        historySection.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
        historySection.focus({ preventScroll: true });
      });
    }

    const searchInput = roadmapRoot.querySelector('[data-rm-search]');
    const searchClear = roadmapRoot.querySelector('[data-rm-search-clear]');
    const searchReset = roadmapRoot.querySelector('[data-rm-search-reset]');
    const searchStatus = roadmapRoot.querySelector('[data-rm-search-status]');
    const historyEmpty = roadmapRoot.querySelector('[data-rm-history-empty]');
    const historyFooter = roadmapRoot.querySelector('[data-rm-history-footer]');
    const showMoreBtn = roadmapRoot.querySelector('[data-rm-show-more]');
    const showMoreLabel = roadmapRoot.querySelector('[data-rm-show-more-label]');
    const relItems = [...roadmapRoot.querySelectorAll('[data-rm-rel-item]')];

    let showAllReleases = false;

    const syncShowMoreLabel = () => {
      if (!showMoreBtn || !showMoreLabel) return;
      showMoreBtn.setAttribute('aria-expanded', String(showAllReleases));
      const label = showAllReleases ? showMoreBtn.dataset.labelLess : showMoreBtn.dataset.labelMore;
      if (label) showMoreLabel.textContent = label;
    };

    const updateReleaseHistory = () => {
      const rawQuery = searchInput ? searchInput.value.trim() : '';
      const terms = rawQuery
        ? rawQuery
            .toLowerCase()
            .split(/\s+/)
            .filter(Boolean)
        : [];
      const isSearching = terms.length > 0;

      if (searchClear) searchClear.hidden = !isSearching;

      let matchCount = 0;
      relItems.forEach(item => {
        const isExtra = item.hasAttribute('data-rm-rel-extra');
        if (isSearching) {
          const hay = (item.textContent || '').toLowerCase();
          const matched = terms.every(term => hay.includes(term));
          item.hidden = !matched;
          if (matched) matchCount += 1;
        } else {
          item.hidden = isExtra && !showAllReleases;
          if (!item.hidden) matchCount += 1;
        }
      });

      if (historyFooter) historyFooter.hidden = isSearching;
      if (historyEmpty) historyEmpty.hidden = !isSearching || matchCount > 0;
      if (searchStatus) {
        if (isSearching) {
          searchStatus.hidden = false;
          const noun = matchCount === 1 ? 'matching release' : 'matching releases';
          searchStatus.textContent = `Showing ${matchCount} ${noun}`;
        } else {
          searchStatus.hidden = true;
          searchStatus.textContent = '';
        }
      }

      syncShowMoreLabel();
    };

    if (searchInput) {
      searchInput.addEventListener('input', updateReleaseHistory);
      searchInput.addEventListener('keydown', event => {
        if (event.key === 'Escape' && searchInput.value) {
          event.preventDefault();
          searchInput.value = '';
          updateReleaseHistory();
        }
      });
    }

    const clearSearch = () => {
      if (!searchInput) return;
      searchInput.value = '';
      updateReleaseHistory();
      searchInput.focus();
    };

    if (searchClear) searchClear.addEventListener('click', clearSearch);
    if (searchReset) searchReset.addEventListener('click', clearSearch);

    if (showMoreBtn) {
      showMoreBtn.addEventListener('click', () => {
        showAllReleases = !showAllReleases;
        updateReleaseHistory();
      });
    }

    updateReleaseHistory();
  }

  // 7. Interactive Help Guides Reader & Code Copy Buttons
  const guidesRoot = document.querySelector('[data-guides]');
  if (guidesRoot) {
    const guidesNavEl = guidesRoot.querySelector('.guides-nav');
    const guideTabs = [...guidesRoot.querySelectorAll('[data-guide-tab]')];
    const guidePanels = [...guidesRoot.querySelectorAll('[data-guide-panel]')];
    const counterEl = guidesRoot.querySelector('[data-guide-counter]');
    const prevBtn = guidesRoot.querySelector('[data-guide-prev]');
    const nextBtn = guidesRoot.querySelector('[data-guide-next]');
    const prevLabel = guidesRoot.querySelector('[data-guide-prev-label]');
    const nextLabel = guidesRoot.querySelector('[data-guide-next-label]');

    let activeGuideIndex = 0;

    const guideTitle = tab => {
      const strong = tab ? tab.querySelector('strong') : null;
      return strong ? (strong.textContent || '').trim() : '';
    };

    const selectGuide = (index, opts = {}) => {
      if (!guideTabs.length) return;
      const clamped = Math.max(0, Math.min(guideTabs.length - 1, index));
      activeGuideIndex = clamped;
      const currentTab = guideTabs[clamped];
      const slug = currentTab.dataset.guideTab || '';

      guideTabs.forEach((tab, idx) => {
        const selected = idx === clamped;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', String(selected));
        tab.setAttribute('tabindex', selected ? '0' : '-1');
      });

      guidePanels.forEach(panel => {
        panel.hidden = panel.dataset.guidePanel !== slug;
      });

      if (counterEl) {
        counterEl.textContent = `Guide ${clamped + 1} of ${guideTabs.length}`;
      }
      if (prevBtn && prevLabel) {
        const prevTab = clamped > 0 ? guideTabs[clamped - 1] : null;
        prevBtn.disabled = !prevTab;
        prevLabel.textContent = prevTab ? guideTitle(prevTab) : 'Start';
      }
      if (nextBtn && nextLabel) {
        const nextTab = clamped < guideTabs.length - 1 ? guideTabs[clamped + 1] : null;
        nextBtn.disabled = !nextTab;
        nextLabel.textContent = nextTab ? guideTitle(nextTab) : 'End';
      }

      if (opts.focus) {
        currentTab.focus();
      }
      if (guidesNavEl && guidesNavEl.scrollWidth > guidesNavEl.clientWidth && !opts.skipNavScroll) {
        const navRect = guidesNavEl.getBoundingClientRect();
        const tabRect = currentTab.getBoundingClientRect();
        const targetLeft =
          guidesNavEl.scrollLeft + (tabRect.left - navRect.left) - (navRect.width - tabRect.width) / 2;
        guidesNavEl.scrollTo({
          left: Math.max(0, targetLeft),
          behavior: opts.instant || prefersReduced ? 'auto' : 'smooth',
        });
      }
      if (opts.scrollIntoView) {
        const section = document.getElementById('guides');
        if (section) {
          section.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        }
      }
    };

    guideTabs.forEach((tab, idx) => {
      tab.addEventListener('click', () => selectGuide(idx));
      tab.addEventListener('keydown', event => {
        let next = null;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
          next = (idx + 1) % guideTabs.length;
        } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
          next = (idx - 1 + guideTabs.length) % guideTabs.length;
        } else if (event.key === 'Home') {
          next = 0;
        } else if (event.key === 'End') {
          next = guideTabs.length - 1;
        }
        if (next !== null) {
          event.preventDefault();
          selectGuide(next, { focus: true });
        }
      });
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        if (activeGuideIndex > 0) selectGuide(activeGuideIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        if (activeGuideIndex < guideTabs.length - 1) selectGuide(activeGuideIndex + 1);
      });
    }

    const applyGuideHash = scroll => {
      const hash = window.location.hash || '';
      if (!hash.startsWith('#guide-')) return;
      const slug = hash.slice('#guide-'.length);
      const idx = guideTabs.findIndex(tab => tab.dataset.guideTab === slug);
      if (idx !== -1) {
        selectGuide(idx, { scrollIntoView: scroll, instant: !scroll, skipNavScroll: !scroll });
      }
    };

    selectGuide(0, { instant: true, skipNavScroll: true });
    applyGuideHash(false);
    window.addEventListener('hashchange', () => applyGuideHash(true));

    // Copy buttons inside Help Guides code snippets
    const copyButtons = [...guidesRoot.querySelectorAll('[data-copy-code]')];
    copyButtons.forEach(btn => {
      let resetTimer = null;
      btn.addEventListener('click', async () => {
        const wrap = btn.closest('.guide-code');
        const codeEl = wrap ? wrap.querySelector('pre code') : null;
        const text = codeEl ? codeEl.textContent || '' : '';
        if (!text) return;

        let copied = false;
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            await navigator.clipboard.writeText(text);
            copied = true;
          }
        } catch {
          copied = false;
        }

        if (!copied) {
          try {
            const area = document.createElement('textarea');
            area.value = text;
            area.setAttribute('readonly', '');
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            copied = document.execCommand('copy');
            document.body.removeChild(area);
          } catch {
            copied = false;
          }
        }

        if (copied) {
          const label = btn.querySelector('span');
          if (label) label.textContent = 'Copied';
          btn.classList.add('is-copied');
          if (resetTimer !== null) clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            if (label) label.textContent = 'Copy';
            btn.classList.remove('is-copied');
            resetTimer = null;
          }, 1800);
        }
      });
    });
  }
})();

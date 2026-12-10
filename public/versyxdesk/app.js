(() => {
  "use strict";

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

  // 2. Hero interactive workbench tour tabs
  const tourTabs = Array.from(document.querySelectorAll("[data-tour-tab]"));
  const tourImg = document.querySelector("[data-tour-img]");
  const tourLabel = document.querySelector("[data-tour-label]");
  const tourCaption = document.querySelector("[data-tour-caption]");
  let activeTourData = null;

  if (tourTabs.length && tourImg && tourLabel && tourCaption) {
    const applyTab = (tab, animate) => {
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
  const slides = [];
  const srcToIndex = new Map();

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
})();

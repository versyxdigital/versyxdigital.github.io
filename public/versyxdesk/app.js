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

  // 5. Latest GitHub Release badge & release-tag link updater (static HTML fallback)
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
      releaseTagEls.forEach((el) => {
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

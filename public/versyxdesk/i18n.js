(() => {
  "use strict";

  const STORAGE_KEY = "versyxdesk:lang:v1";
  const CATALOG_VERSION = "0.2.0-r1";

  const LOCALES = [
    { code: "en", htmlLang: "en-GB", flag: "🇬🇧", short: "EN", native: "English" },
    { code: "fr", htmlLang: "fr", flag: "🇫🇷", short: "FR", native: "Français" },
    { code: "it", htmlLang: "it", flag: "🇮🇹", short: "IT", native: "Italiano" },
    { code: "de", htmlLang: "de", flag: "🇩🇪", short: "DE", native: "Deutsch" },
    { code: "pl", htmlLang: "pl", flag: "🇵🇱", short: "PL", native: "Polski" },
    { code: "es", htmlLang: "es", flag: "🇪🇸", short: "ES", native: "Español" },
    { code: "pt-BR", htmlLang: "pt-BR", flag: "🇧🇷", short: "PT", native: "Português (Brasil)" },
    { code: "ru", htmlLang: "ru", flag: "🇷🇺", short: "RU", native: "Русский" },
    { code: "uk", htmlLang: "uk", flag: "🇺🇦", short: "UK", native: "Українська" },
    { code: "ja", htmlLang: "ja", flag: "🇯🇵", short: "JA", native: "日本語" },
    { code: "zh-CN", htmlLang: "zh-CN", flag: "🇨🇳", short: "ZH", native: "简体中文" },
    { code: "ko", htmlLang: "ko", flag: "🇰🇷", short: "KO", native: "한국어" },
  ];

  const LOCALE_MAP = new Map(LOCALES.map((loc) => [loc.code, loc]));

  // Canonical 12x12 exonym matrix matching crates/versyxdesk-core/src/i18n/names.rs
  const LOCALIZED_NAMES = {
    en: {
      en: "English",
      fr: "French",
      it: "Italian",
      de: "German",
      pl: "Polish",
      es: "Spanish",
      "pt-BR": "Brazilian Portuguese",
      ru: "Russian",
      uk: "Ukrainian",
      ja: "Japanese",
      "zh-CN": "Standard Chinese",
      ko: "Korean",
    },
    fr: {
      en: "Anglais",
      fr: "Français",
      it: "Italien",
      de: "Allemand",
      pl: "Polonais",
      es: "Espagnol",
      "pt-BR": "Portugais brésilien",
      ru: "Russe",
      uk: "Ukrainien",
      ja: "Japonais",
      "zh-CN": "Chinois standard",
      ko: "Coréen",
    },
    it: {
      en: "Inglese",
      fr: "Francese",
      it: "Italiano",
      de: "Tedesco",
      pl: "Polacco",
      es: "Spagnolo",
      "pt-BR": "Portoghese brasiliano",
      ru: "Russo",
      uk: "Ucraino",
      ja: "Giapponese",
      "zh-CN": "Cinese standard",
      ko: "Coreano",
    },
    de: {
      en: "Englisch",
      fr: "Französisch",
      it: "Italienisch",
      de: "Deutsch",
      pl: "Polnisch",
      es: "Spanisch",
      "pt-BR": "Brasilianisches Portugiesisch",
      ru: "Russisch",
      uk: "Ukrainisch",
      ja: "Japanisch",
      "zh-CN": "Standardchinesisch",
      ko: "Koreanisch",
    },
    pl: {
      en: "Angielski",
      fr: "Francuski",
      it: "Włoski",
      de: "Niemiecki",
      pl: "Polski",
      es: "Hiszpański",
      "pt-BR": "Portugalski brazylijski",
      ru: "Rosyjski",
      uk: "Ukraiński",
      ja: "Japoński",
      "zh-CN": "Chiński standardowy",
      ko: "Koreański",
    },
    es: {
      en: "Inglés",
      fr: "Francés",
      it: "Italiano",
      de: "Alemán",
      pl: "Polaco",
      es: "Español",
      "pt-BR": "Portugués brasileño",
      ru: "Ruso",
      uk: "Ucraniano",
      ja: "Japonés",
      "zh-CN": "Chino estándar",
      ko: "Coreano",
    },
    "pt-BR": {
      en: "Inglês",
      fr: "Francês",
      it: "Italiano",
      de: "Alemão",
      pl: "Polonês",
      es: "Espanhol",
      "pt-BR": "Português do Brasil",
      ru: "Russo",
      uk: "Ucraniano",
      ja: "Japonês",
      "zh-CN": "Chinês padrão",
      ko: "Coreano",
    },
    ru: {
      en: "Английский",
      fr: "Французский",
      it: "Итальянский",
      de: "Немецкий",
      pl: "Польский",
      es: "Испанский",
      "pt-BR": "Бразильский португальский",
      ru: "Русский",
      uk: "Украинский",
      ja: "Японский",
      "zh-CN": "Стандартный китайский",
      ko: "Корейский",
    },
    uk: {
      en: "Англійська",
      fr: "Французька",
      it: "Італійська",
      de: "Німецька",
      pl: "Польська",
      es: "Іспанська",
      "pt-BR": "Бразильська португальська",
      ru: "Російська",
      uk: "Українська",
      ja: "Японська",
      "zh-CN": "Стандартна китайська",
      ko: "Корейська",
    },
    ja: {
      en: "英語",
      fr: "フランス語",
      it: "イタリア語",
      de: "ドイツ語",
      pl: "ポーランド語",
      es: "スペイン語",
      "pt-BR": "ブラジルポルトガル語",
      ru: "ロシア語",
      uk: "ウクライナ語",
      ja: "日本語",
      "zh-CN": "標準中国語",
      ko: "韓国語",
    },
    "zh-CN": {
      en: "英语",
      fr: "法语",
      it: "意大利语",
      de: "德语",
      pl: "波兰语",
      es: "西班牙语",
      "pt-BR": "巴西葡萄牙语",
      ru: "俄语",
      uk: "乌克兰语",
      ja: "日语",
      "zh-CN": "简体中文",
      ko: "韩语",
    },
    ko: {
      en: "영어",
      fr: "프랑스어",
      it: "이탈리아어",
      de: "독일어",
      pl: "폴란드어",
      es: "스페인어",
      "pt-BR": "브라질 포르투갈어",
      ru: "러시아어",
      uk: "우크라이나어",
      ja: "일본어",
      "zh-CN": "표준 중국어",
      ko: "한국어",
    },
  };

  // Canonical English fallbacks for dynamic JS UI keys
  const EN_UI_FALLBACK = {
    "ui.language_label": "LANGUAGE",
    "ui.language_auto": "Auto ({language})",
    "ui.language_change_title": "Change display language",
    "ui.language_trigger_aria": "Language: {language}",
    "ui.language_menu_aria": "Display language",
    "ui.copy": "Copy",
    "ui.copied": "Copied",
    "ui.start": "Start",
    "ui.end": "End",
    "ui.previous": "Previous",
    "ui.next": "Next",
    "ui.guide_counter": "Guide {current} of {total}",
    "ui.rm_view_release": "View release",
    "ui.rm_matrix_eyebrow": "ALL CAPABILITIES · {total} TRACKED",
    "ui.rm_matrix_title": "All Tracked Capabilities",
    "ui.rm_matrix_summary":
      "Filter every shipped and planned feature by release status, category, or app component.",
    "ui.rm_crate_showing": "Showing: {label}",
    "ui.rm_crate_filtered": "Filtered to versyxdesk-{crate} (click to clear)",
    "ui.rm_crate_click": "Click any component to filter",
    "ui.rm_crate_hover": "Hover any card to highlight",
    "ui.rm_count_timeline_one": "Showing {n} capability in Milestone {ms}",
    "ui.rm_count_timeline_few": "Showing {n} capabilities in Milestone {ms}",
    "ui.rm_count_timeline_many": "Showing {n} capabilities in Milestone {ms}",
    "ui.rm_count_timeline_other": "Showing {n} capabilities in Milestone {ms}",
    "ui.rm_count_matrix": "Showing {n} of {total} tracked capabilities",
    "ui.release_notes_title": "View {tag} release notes on GitHub",
  };

  const ALLOWED_INLINE_TAGS = new Set(["STRONG", "EM", "CODE", "KBD", "SPAN", "A"]);
  const SAFE_CLASS_RE = /^[a-z0-9 _-]+$/i;
  const SAFE_HREF_RE = /^(?:#|https?:\/\/|\.\.?\/|mailto:)/i;

  function matchBcp47(rawTag) {
    if (typeof rawTag !== "string") return null;
    const normalized = rawTag.trim().replace(/_/g, "-").toLowerCase();
    if (!normalized) return null;
    const parts = normalized.split("-");
    const primary = parts[0];
    if (primary === "zh") {
      // Do not serve Simplified Chinese to Traditional-only tags (zh-Hant, zh-TW, zh-HK, zh-MO)
      if (parts.some((p) => p === "hant" || p === "tw" || p === "hk" || p === "mo")) {
        return null;
      }
      return "zh-CN";
    }
    if (primary === "pt") return "pt-BR";
    if (LOCALE_MAP.has(primary)) return primary;
    return null;
  }

  function detectBrowserLocale() {
    const candidates = [];
    if (Array.isArray(navigator.languages)) {
      candidates.push(...navigator.languages);
    }
    if (typeof navigator.language === "string") {
      candidates.push(navigator.language);
    }
    for (const tag of candidates) {
      const matched = matchBcp47(tag);
      if (matched) return matched;
    }
    return "en";
  }

  function readStoredPreference() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && LOCALE_MAP.has(saved)) return saved;
    } catch {
      // Ignore storage restrictions in private browsing
    }
    return null;
  }

  function writeStoredPreference(codeOrNull) {
    try {
      if (codeOrNull && LOCALE_MAP.has(codeOrNull)) {
        window.localStorage.setItem(STORAGE_KEY, codeOrNull);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function readQueryOverride() {
    try {
      const params = new URLSearchParams(window.location.search);
      const raw = params.get("lang");
      if (!raw) return null;
      if (raw.toLowerCase() === "auto") return "auto";
      if (LOCALE_MAP.has(raw)) return raw;
      return matchBcp47(raw);
    } catch {
      return null;
    }
  }

  function formatPickerLabel(targetCode, activeCode) {
    const loc = LOCALE_MAP.get(targetCode);
    if (!loc) return targetCode;
    const native = loc.native;
    const names = LOCALIZED_NAMES[activeCode] || LOCALIZED_NAMES.en;
    const localized = names[targetCode] || native;
    if (targetCode === activeCode || native === localized) {
      return native;
    }
    return `${native} (${localized})`;
  }

  function selectPluralCategory(localeCode, count) {
    const n = Math.abs(Math.trunc(Number(count) || 0));
    if (localeCode === "ja" || localeCode === "zh-CN" || localeCode === "ko") {
      return "other";
    }
    if (localeCode === "fr" || localeCode === "pt-BR") {
      return n === 0 || n === 1 ? "one" : "other";
    }
    if (localeCode === "pl") {
      if (n === 1) return "one";
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return "few";
      return "many";
    }
    if (localeCode === "ru" || localeCode === "uk") {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return "one";
      if (mod10 >= 2 && mod10 <= 4 && !(mod100 >= 12 && mod100 <= 14)) return "few";
      return "many";
    }
    return n === 1 ? "one" : "other";
  }

  function interpolate(template, params) {
    if (!params) return template;
    return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) =>
      Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match
    );
  }

  function sanitizeNode(srcNode, releaseTag) {
    if (srcNode.nodeType === Node.TEXT_NODE) {
      return document.createTextNode(srcNode.nodeValue || "");
    }
    if (srcNode.nodeType !== Node.ELEMENT_NODE) {
      return null;
    }
    const tag = srcNode.tagName.toUpperCase();
    if (!ALLOWED_INLINE_TAGS.has(tag)) {
      return document.createTextNode(srcNode.textContent || "");
    }
    const el = document.createElement(tag.toLowerCase());
    if (tag === "SPAN" && srcNode.hasAttribute("data-release-tag")) {
      el.setAttribute("data-release-tag", "");
      el.textContent = releaseTag;
      return el;
    }
    const cls = srcNode.getAttribute("class");
    if (cls && SAFE_CLASS_RE.test(cls)) {
      el.setAttribute("class", cls);
    }
    if (tag === "A") {
      const href = (srcNode.getAttribute("href") || "").trim();
      if (SAFE_HREF_RE.test(href)) {
        el.setAttribute("href", href);
      } else {
        el.setAttribute("href", "#");
      }
      if (srcNode.getAttribute("target") === "_blank") {
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener noreferrer");
      }
    }
    srcNode.childNodes.forEach((child) => {
      const clean = sanitizeNode(child, releaseTag);
      if (clean) el.appendChild(clean);
    });
    return el;
  }

  function renderSafeHtml(targetEl, rawHtml, releaseTag) {
    const withTagSlot = String(rawHtml).replace(
      /\{tag\}/g,
      '<span data-release-tag="1"></span>'
    );
    const parsed = new DOMParser().parseFromString(withTagSlot, "text/html");
    const frag = document.createDocumentFragment();
    parsed.body.childNodes.forEach((child) => {
      const clean = sanitizeNode(child, releaseTag);
      if (clean) frag.appendChild(clean);
    });
    targetEl.replaceChildren(frag);
  }

  // State
  const catalogCache = new Map();
  let snapshotCaptured = false;
  let enMetaTitle = document.title;
  let enMetaDesc = "";
  const enTextSnap = new Map();
  const enHtmlSnap = new Map();
  const enAttrSnap = new Map();

  let detectedLocale = detectBrowserLocale();
  let mode = "auto";
  let activeLocale = "en";
  let activeCatalog = null;
  let releaseTag =
    (document.querySelector("[data-release-tag]")?.textContent || "").trim() || `v${CATALOG_VERSION}`;
  let applySeq = 0;

  function captureEnglishSnapshot() {
    if (snapshotCaptured) return;
    snapshotCaptured = true;
    enMetaTitle = document.title;
    const descEl = document.querySelector('meta[name="description"]');
    enMetaDesc = descEl ? descEl.getAttribute("content") || "" : "";

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      enTextSnap.set(el, el.textContent || "");
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const frag = document.createDocumentFragment();
      el.childNodes.forEach((child) => frag.appendChild(child.cloneNode(true)));
      enHtmlSnap.set(el, frag);
    });
    document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
      const spec = el.getAttribute("data-i18n-attr") || "";
      const map = new Map();
      spec.split(",").forEach((entry) => {
        const idx = entry.indexOf(":");
        if (idx === -1) return;
        const attr = entry.slice(0, idx).trim();
        if (attr) map.set(attr, el.getAttribute(attr) || "");
      });
      enAttrSnap.set(el, map);
    });
  }

  function t(key, params) {
    const raw =
      (activeCatalog && typeof activeCatalog[key] === "string" && activeCatalog[key]) ||
      EN_UI_FALLBACK[key] ||
      key;
    return interpolate(raw, params);
  }

  function tPlural(baseKey, count, params) {
    const cat = selectPluralCategory(activeLocale, count);
    const key = `${baseKey}_${cat}`;
    const fallbackKey = `${baseKey}_other`;
    const raw =
      (activeCatalog && typeof activeCatalog[key] === "string" && activeCatalog[key]) ||
      (activeCatalog && typeof activeCatalog[fallbackKey] === "string" && activeCatalog[fallbackKey]) ||
      EN_UI_FALLBACK[key] ||
      EN_UI_FALLBACK[fallbackKey] ||
      baseKey;
    return interpolate(raw, { ...(params || {}), n: count });
  }

  function syncReleaseTagsInDom() {
    document.querySelectorAll("[data-release-tag]").forEach((el) => {
      el.textContent = releaseTag;
    });
    document.querySelectorAll("[data-release-title]").forEach((el) => {
      const template = el.dataset.releaseTitle || "";
      if (template) {
        el.setAttribute("title", template.replace(/\{tag\}/g, () => releaseTag));
      }
    });
  }

  function applyDom(localeCode, catalog) {
    captureEnglishSnapshot();
    const loc = LOCALE_MAP.get(localeCode) || LOCALES[0];
    document.documentElement.setAttribute("lang", loc.htmlLang);

    const descEl = document.querySelector('meta[name="description"]');

    if (localeCode === "en" || !catalog) {
      document.title = enMetaTitle;
      if (descEl && enMetaDesc) descEl.setAttribute("content", enMetaDesc);
      enTextSnap.forEach((txt, el) => {
        el.textContent = txt;
      });
      enHtmlSnap.forEach((frag, el) => {
        el.replaceChildren(frag.cloneNode(true));
      });
      enAttrSnap.forEach((attrMap, el) => {
        attrMap.forEach((val, attr) => {
          el.setAttribute(attr, val);
        });
      });
    } else {
      if (typeof catalog["meta.title"] === "string") {
        document.title = catalog["meta.title"];
      }
      if (descEl && typeof catalog["meta.description"] === "string") {
        descEl.setAttribute("content", catalog["meta.description"]);
      }

      document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (!key) return;
        const val = catalog[key];
        if (typeof val === "string") {
          el.textContent = val;
        } else if (enTextSnap.has(el)) {
          el.textContent = enTextSnap.get(el);
        }
      });

      document.querySelectorAll("[data-i18n-html]").forEach((el) => {
        const key = el.getAttribute("data-i18n-html");
        if (!key) return;
        const val = catalog[key];
        if (typeof val === "string") {
          renderSafeHtml(el, val, releaseTag);
        } else if (enHtmlSnap.has(el)) {
          el.replaceChildren(enHtmlSnap.get(el).cloneNode(true));
        }
      });

      document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
        const spec = el.getAttribute("data-i18n-attr") || "";
        const fallbackMap = enAttrSnap.get(el);
        spec.split(",").forEach((entry) => {
          const idx = entry.indexOf(":");
          if (idx === -1) return;
          const attr = entry.slice(0, idx).trim();
          const key = entry.slice(idx + 1).trim();
          if (!attr || !key) return;
          const val = catalog[key];
          if (typeof val === "string") {
            el.setAttribute(attr, val);
          } else if (fallbackMap && fallbackMap.has(attr)) {
            el.setAttribute(attr, fallbackMap.get(attr));
          }
        });
      });
    }

    syncReleaseTagsInDom();
    renderLanguagePickers();

    window.dispatchEvent(
      new CustomEvent("versyxdesk:langchange", {
        detail: { locale: localeCode, mode, detected: detectedLocale },
      })
    );
  }

  async function loadCatalog(localeCode) {
    if (localeCode === "en") return null;
    if (catalogCache.has(localeCode)) return catalogCache.get(localeCode);
    const url = `./locales/${encodeURIComponent(localeCode)}.json?v=${CATALOG_VERSION}`;
    const response = await window.fetch(url, { credentials: "omit" });
    if (!response.ok) {
      throw new Error(`Failed to load locale ${localeCode}: ${response.status}`);
    }
    const data = await response.json();
    if (!data || typeof data !== "object") {
      throw new Error(`Invalid locale catalog ${localeCode}`);
    }
    catalogCache.set(localeCode, data);
    return data;
  }

  async function setLanguage(choice, opts = {}) {
    const persist = opts.persist !== false;
    const seq = ++applySeq;
    detectedLocale = detectBrowserLocale();

    let nextMode = "manual";
    let targetCode = choice;
    if (!choice || choice === "auto" || !LOCALE_MAP.has(choice)) {
      nextMode = "auto";
      targetCode = detectedLocale;
    }

    if (persist) {
      writeStoredPreference(nextMode === "manual" ? targetCode : null);
    }

    let catalog = null;
    if (targetCode !== "en") {
      try {
        catalog = await loadCatalog(targetCode);
      } catch {
        // Fallback gracefully to English if offline or missing
        targetCode = "en";
        catalog = null;
      }
    }

    if (seq !== applySeq) return;
    mode = nextMode;
    activeLocale = targetCode;
    activeCatalog = catalog;
    applyDom(activeLocale, activeCatalog);
  }

  // Dropdown UI wiring (Desktop navbar + Mobile drawer)
  const switcherEl = document.querySelector("[data-lang-switcher]");
  const triggerBtn = document.querySelector("[data-lang-trigger]");
  const triggerFlagEl = document.querySelector("[data-lang-trigger-flag]");
  const triggerCodeEl = document.querySelector("[data-lang-trigger-code]");
  const desktopMenuEl = document.querySelector("[data-lang-menu]");

  const mobileLangToggle = document.querySelector("[data-mobile-lang-toggle]");
  const mobileLangCurrent = document.querySelector("[data-mobile-lang-current]");
  const mobileLangList = document.querySelector("[data-mobile-lang-list]");

  function createFlagGraphic(localeCode, emoji) {
    const wrap = document.createElement("span");
    wrap.className = "lang-flag";
    wrap.setAttribute("aria-hidden", "true");
    wrap.dataset.flagEmoji = emoji || "";
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "lang-flag-svg");
    svg.setAttribute("viewBox", "0 0 24 16");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", `#flag-${localeCode}`);
    svg.appendChild(use);
    wrap.appendChild(svg);
    return wrap;
  }

  function buildOptionButton(option) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-option";
    btn.setAttribute("role", "menuitemradio");
    btn.setAttribute("aria-checked", String(option.checked));
    btn.dataset.langChoice = option.choice;
    btn.dataset.flagEmoji = option.flag;
    if (option.checked) btn.classList.add("is-selected");
    if (option.isAuto) btn.classList.add("is-auto");

    const flagSpan = createFlagGraphic(option.flagCode, option.flag);

    const labelSpan = document.createElement("span");
    labelSpan.className = "lang-label";
    labelSpan.textContent = option.label;

    btn.appendChild(flagSpan);
    btn.appendChild(labelSpan);

    if (option.checked) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "icon lang-check");
      svg.setAttribute("aria-hidden", "true");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", "#ic-check");
      svg.appendChild(use);
      btn.appendChild(svg);
    }

    return btn;
  }

  function populateMenuContainer(containerEl, onSelect) {
    if (!containerEl) return;
    containerEl.setAttribute("aria-label", t("ui.language_menu_aria"));
    const frag = document.createDocumentFragment();

    const detectedLoc = LOCALE_MAP.get(detectedLocale) || LOCALES[0];
    const detectedLocalizedName =
      (LOCALIZED_NAMES[activeLocale] || LOCALIZED_NAMES.en)[detectedLocale] || detectedLoc.native;
    const autoBtn = buildOptionButton({
      choice: "auto",
      flagCode: detectedLoc.code,
      flag: detectedLoc.flag,
      label: t("ui.language_auto", { language: detectedLocalizedName }),
      checked: mode === "auto",
      isAuto: true,
    });
    autoBtn.addEventListener("click", () => onSelect("auto"));
    frag.appendChild(autoBtn);

    const divider = document.createElement("div");
    divider.className = "lang-divider";
    divider.setAttribute("role", "separator");
    frag.appendChild(divider);

    LOCALES.forEach((loc) => {
      const isSelected = mode === "manual" && activeLocale === loc.code;
      const btn = buildOptionButton({
        choice: loc.code,
        flagCode: loc.code,
        flag: loc.flag,
        label: formatPickerLabel(loc.code, activeLocale),
        checked: isSelected,
        isAuto: false,
      });
      if (activeLocale === loc.code) {
        btn.classList.add("is-active-locale");
      }
      btn.addEventListener("click", () => onSelect(loc.code));
      frag.appendChild(btn);
    });

    containerEl.replaceChildren(frag);
  }

  function closeDesktopMenu(restoreFocus) {
    if (!desktopMenuEl || !triggerBtn || desktopMenuEl.hidden) return;
    desktopMenuEl.hidden = true;
    triggerBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus) triggerBtn.focus();
  }

  function openDesktopMenu(focusSelected) {
    if (!desktopMenuEl || !triggerBtn) return;
    desktopMenuEl.hidden = false;
    triggerBtn.setAttribute("aria-expanded", "true");
    if (focusSelected) {
      const items = Array.from(desktopMenuEl.querySelectorAll('[role="menuitemradio"]'));
      const current =
        items.find((el) => el.getAttribute("aria-checked") === "true") || items[0];
      if (current) current.focus();
    }
  }

  function renderLanguagePickers() {
    const loc = LOCALE_MAP.get(activeLocale) || LOCALES[0];
    if (triggerFlagEl) {
      triggerFlagEl.dataset.flagEmoji = loc.flag;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "lang-flag-svg");
      svg.setAttribute("viewBox", "0 0 24 16");
      svg.setAttribute("aria-hidden", "true");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", `#flag-${loc.code}`);
      svg.appendChild(use);
      triggerFlagEl.replaceChildren(svg);
    }
    if (triggerCodeEl) triggerCodeEl.textContent = loc.short;
    if (triggerBtn) {
      triggerBtn.setAttribute("title", t("ui.language_change_title"));
      triggerBtn.setAttribute(
        "aria-label",
        t("ui.language_trigger_aria", { language: loc.native })
      );
    }
    if (mobileLangCurrent) {
      const flagNode = createFlagGraphic(loc.code, loc.flag);
      const nameSpan = document.createElement("span");
      nameSpan.textContent = loc.native;
      mobileLangCurrent.replaceChildren(flagNode, nameSpan);
    }

    populateMenuContainer(desktopMenuEl, (choice) => {
      closeDesktopMenu(true);
      setLanguage(choice, { persist: true });
    });

    populateMenuContainer(mobileLangList, (choice) => {
      if (mobileLangList && mobileLangToggle) {
        mobileLangList.hidden = true;
        mobileLangToggle.setAttribute("aria-expanded", "false");
      }
      setLanguage(choice, { persist: true });
    });
  }

  if (triggerBtn && desktopMenuEl) {
    triggerBtn.addEventListener("click", () => {
      if (desktopMenuEl.hidden) {
        openDesktopMenu(true);
      } else {
        closeDesktopMenu(false);
      }
    });

    triggerBtn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        openDesktopMenu(true);
      }
    });

    desktopMenuEl.addEventListener("keydown", (event) => {
      const items = Array.from(desktopMenuEl.querySelectorAll('[role="menuitemradio"]'));
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      if (event.key === "Escape") {
        event.preventDefault();
        closeDesktopMenu(true);
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        items[(idx + 1 + items.length) % items.length].focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        items[0].focus();
      } else if (event.key === "End") {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (event.key === "Tab") {
        closeDesktopMenu(false);
      }
    });

    document.addEventListener("click", (event) => {
      if (switcherEl && !switcherEl.contains(event.target)) {
        closeDesktopMenu(false);
      }
    });
  }

  if (mobileLangToggle && mobileLangList) {
    mobileLangToggle.addEventListener("click", () => {
      const expanded = mobileLangToggle.getAttribute("aria-expanded") === "true";
      mobileLangToggle.setAttribute("aria-expanded", String(!expanded));
      mobileLangList.hidden = expanded;
    });
  }

  // Expose lightweight runtime API for app.js
  window.VersyxI18n = {
    LOCALES,
    LOCALIZED_NAMES,
    formatPickerLabel,
    getLocale: () => activeLocale,
    getMode: () => mode,
    getDetectedLocale: () => detectedLocale,
    t,
    tPlural,
    setLocale: (choice) => setLanguage(choice, { persist: true }),
    setReleaseTag: (nextTag) => {
      if (typeof nextTag === "string" && nextTag.trim()) {
        releaseTag = nextTag.trim();
        syncReleaseTagsInDom();
      }
    },
    getReleaseTag: () => releaseTag,
  };

  // Initialise on page load: ?lang= override > localStorage > navigator.languages auto-detect
  renderLanguagePickers();
  const queryOverride = readQueryOverride();
  if (queryOverride) {
    if (queryOverride === "auto") {
      if (detectedLocale !== "en") {
        setLanguage("auto", { persist: false });
      }
    } else if (queryOverride !== "en") {
      setLanguage(queryOverride, { persist: false });
    }
  } else {
    const stored = readStoredPreference();
    if (stored) {
      mode = "manual";
      if (stored !== "en") {
        setLanguage(stored, { persist: false });
      } else {
        activeLocale = "en";
        renderLanguagePickers();
      }
    } else if (detectedLocale !== "en") {
      setLanguage("auto", { persist: false });
    }
  }
})();

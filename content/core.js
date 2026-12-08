/* Better Annotations – core: constants, strings, profile store, helpers
 *
 * Loaded into the plugin scope by bootstrap.js. All modules attach
 * themselves to the object `BetterAnnotations`.
 */

/* global Zotero, ChromeUtils, Components */

var BetterAnnotations = {
  id: null,
  version: null,
  rootURI: null,
  PANE_ID: "better-annotations-prefpane",
  DATA_DIR: "better-annotations",
  MAX_COLORS: 40,
  // Built-in, read-only profile. “Zotero+” is an ordinary profile since 1.0.0-beta.2
  // (created at the first start as an example; its ID stays “zoteroplus”).
  PRESET_IDS: ["standard"],

  /** Zotero's eight default colors (in reader order). */
  STOCK_COLORS: ["#ffd400", "#ff6666", "#5fb236", "#2ea8e5", "#a28ae5", "#e56eee", "#f19837", "#aaaaaa"],
  /** Four extra colors that fill gaps in the color wheel: teal, pink, indigo, lime. */
  PLUS_COLORS: ["#2bc4a9", "#ff85b8", "#6b7ff0", "#b4d334"],
  /**
   * Palette “Pastel Bold” in the order of Zotero+. The profile “Better
   * Standard”, an empty profile and the templates start with it, so that
   * they share no color with the annotations already in the library
   * (beta.4, decisions of 2026-12-08). Zotero+ keeps Zotero's colors.
   */
  NEW_PROFILE_COLORS: ["#ffd966", "#ff8f8f", "#93d67f", "#7dc4ee", "#b29df2", "#eb8fe8", "#ffb26b", "#bdbdbd", "#73d9c1", "#ff9fc8", "#98a6f4", "#c8e36a"],

  /** The color of a Zotero+ slot in the palette of new profiles (other colors stay). */
  newProfileColor(color) {
    const i = [...this.STOCK_COLORS, ...this.PLUS_COLORS].indexOf(this.normalize(color));
    return i >= 0 ? this.NEW_PROFILE_COLORS[i] : color;
  },

  /**
   * Example palettes with 12 colors each. All use the same order as
   * Zotero+ (yellow, red, green, blue, purple, magenta, orange, gray,
   * teal, pink, indigo, lime), so colors can be mapped onto each other.
   * For display, all except Zotero+ can be sorted by hue.
   */
  get PALETTES() {
    return [
      { key: "palZoteroPlus", fixed: true, colors: [...this.STOCK_COLORS, ...this.PLUS_COLORS] },
      // beta.4: Pastel Bold second (decision of 2026-12-08); Better Standard, empty profiles and the templates use it
      { key: "palPastelBold", colors: [...this.NEW_PROFILE_COLORS] },
      { key: "palPastel", colors: ["#ffe9a3", "#ffb8b8", "#bfe8b5", "#aedaf2", "#cfc2f5", "#f3bdf2", "#ffd0a6", "#d9d9d9", "#aeeadb", "#ffc6de", "#bcc6f7", "#dcefa6"] },
      { key: "palNeon", colors: ["#ffff33", "#ff4d4d", "#39ff14", "#00e5ff", "#bf5fff", "#ff3fd2", "#ff9f1c", "#c8c8c8", "#00ffc6", "#ff6ec7", "#6e7bff", "#c6ff00"] },
      { key: "palStrong", colors: ["#fad51e", "#fa1e1e", "#1efa1e", "#1e9efa", "#6f1efa", "#dd1efa", "#fa851e", "#8c8c8c", "#1eface", "#fa1e8c", "#1e43fa", "#b8fa1e"] },
      { key: "palMuted", colors: ["#b8ae7d", "#b87d7d", "#7db87d", "#7d9fb8", "#927db8", "#b07db8", "#b8987d", "#a8a8a8", "#7db8ac", "#b87d9a", "#7d87b8", "#a6b87d"] },
      { key: "palEarth", colors: ["#d4a62a", "#c0613f", "#7a9a52", "#4f8a96", "#8d74a8", "#a35c8a", "#d9935f", "#a39b86", "#5f9e8f", "#c98a8a", "#5e6b9e", "#a3ad5a"] },
    ];
  },

  /**
   * Palettes that are no longer offered. Their colors still map onto the
   * slots of the other palettes when a palette is applied to a profile.
   */
  LEGACY_PALETTES: [
    ["#ede1a6", "#eda6a6", "#a6eda6", "#a6d0ed", "#c0a6ed", "#e4a6ed", "#edc7a6", "#d4d4d4", "#a6eddf", "#eda6ca", "#a6b2ed", "#d8eda6"],
  ],

  /** Index of the gray slot in every palette (it is always shown last when sorted). */
  GRAY_SLOT: 7,

  /** Colors of a palette in display order: Zotero order, or by hue with gray last. */
  paletteDisplay(pal, order) {
    if (pal.fixed || order !== "rainbow") {
      return pal.colors;
    }
    const gray = pal.colors[this.GRAY_SLOT];
    return [...this.rainbowSort(pal.colors.filter((c, i) => i !== this.GRAY_SLOT)), gray].filter(Boolean);
  },

  /**
   * Every setting with its default, type and level (design system “Better
   * for Zotero”, “Basic and advanced settings”). advanced: shown only while
   * “Show advanced settings” is on. view: a state switched at the element
   * itself (item pane, color picker); it is not shown on the settings page
   * and does not count for ↺. internal: never shown.
   */
  SCHEMA: {
    language: { def: "auto", type: "lang" },
    // General → Accent Color (as in Better Tabs): the plugin's own highlights
    // Zotero's blue first and default, an advanced setting (design system 1.6, decision of 2026-12-06 for all plugins);
    // “violet” = Annotation Amethyst. Saved choices stay.
    accentMode: { def: "zotero", type: "enum", values: ["zotero", "violet", "gray", "custom"], advanced: true },
    accentColor: { def: "#6b5bd6", type: "color", advanced: true },
    // Profiles → Labels (descriptions; where they appear: Appearance → toolbar and section)
    descriptionsEnabled: { def: false, type: "bool" },
    sectionDescriptions: { def: true, type: "bool" },
    popoutDescriptions: { def: true, type: "bool" },
    // Spacing and text size of the list in the section, the own area and the window (beta.4)
    panelSpacing: { def: "normal", type: "enum", values: ["small", "normal"] },
    panelTextSize: { def: "normal", type: "enum", values: ["small", "normal", "large"] },
    statsDescriptions: { def: false, type: "bool" },
    // Profiles → Assignment to Documents (applies to: all documents, each document)
    profilesPerDocument: { def: false, type: "bool" },
    profileFilterDefault: { def: false, type: "bool" },
    // Appearance → Annotations (page without advanced settings, decision of 2026-12-02)
    hideProfileTags: { def: true, type: "bool" },
    profileTagColor: { def: true, type: "bool" },
    // Appearance → Annotations: the reader's sidebar (phase 4, decisions E8 and E10: global)
    // Lines of the text and of the comment of an annotation that is not selected (Zotero: 3 each; separate since beta.4).
    // Only with “Custom” (sidebarLinesCustom, off by default): otherwise Zotero's own 3 lines apply
    sidebarLinesCustom: { def: false, type: "bool" },
    sidebarLines: { def: 3, type: "int", min: 1, max: 5 },
    sidebarCommentLines: { def: 3, type: "int", min: 1, max: 5 },
    sidebarExpandSelected: { def: true, type: "bool" },
    sidebarOutlineSelected: { def: true, type: "bool" },
    sidebarPreview: { def: true, type: "bool" },
    sidebarHideComments: { def: false, type: "bool" },
    sidebarHideTags: { def: false, type: "bool" },
    // The list of annotations follows the scrolling of the PDF (test.9, T7): the button shows by default (beta.4), the state is off
    sidebarFollowButton: { def: true, type: "bool" },
    sidebarFollow: { def: false, type: "bool", view: true },
    // The area with colors and tags at the bottom of the reader's sidebar folded to a strip (test.9, 3.4)
    sidebarTagsFolded: { def: false, type: "bool", view: true },
    // Subcategories in the statistics of the toolbar button (test.10, off by default)
    statsSubs: { def: false, type: "bool" },
    sidebarButtons: { def: true, type: "bool" },
    // A click on an annotation scrolls only when it is out of view, along the reading direction
    scrollIfNeeded: { def: true, type: "bool" },
    // Appearance → Selection Popup
    popupLayout: { def: "flow", type: "enum", values: ["flow", "fixed"] },
    popupFixedColumns: { def: 9, type: "int", min: 4, max: 17 },
    popupColumns: { def: 8, type: "int", min: 4, max: 16 },
    showPopupButton: { def: true, type: "bool" },
    // Appearance → Context Menu and Color Menu
    menuLimit: { def: 8, type: "int", min: 1, max: 20 },
    // Appearance → Section in the Item Pane (A31: Zotero's name of the pane)
    showItemPaneSection: { def: true, type: "bool" },
    sidenavPlacement: { def: "group", type: "enum", values: ["group", "separate"] },
    panelSharedHint: { def: true, type: "bool" },
    // Appearance → Reader Toolbar (button with the statistics, Zotero's tools above the middle)
    showToolbarButton: { def: true, type: "bool" },
    // Button in the reader's toolbar (beta.4-test.7, like the library tab of Better Tabs): a button with the
    // profile name or compact (icon and arrow); its width flexible or fixed (dragging its left edge sets it)
    toolbarForm: { def: "button", type: "enum", values: ["button", "compact"] },
    toolbarWidthMode: { def: "flexible", type: "enum", values: ["flexible", "fixed"] },
    toolbarWidth: { def: 170, type: "int", min: 64, max: 400 },
    statsSharedHint: { def: true, type: "bool" },
    // Size of the statistics after dragging its corner (0: automatic)
    statsWidth: { def: 0, type: "int", min: 0, max: 2000 },
    statsHeight: { def: 0, type: "int", min: 0, max: 2000 },
    centerReaderTools: { def: true, type: "bool" },
    // Profiles → Labels: subcategories below each label, stored as tags (phase 6, off: writes to the library)
    subsEnabled: { def: false, type: "bool" },
    // Prefixes of “Labels as Tags” used for tags of subcategories so far (they are still recognized)
    subsPrefixes: { def: [], type: "list", internal: true },
    // Library → Labels as Tags
    tagsEnabled: { def: false, type: "bool" },
    tagPrefix: { def: "", type: "string", max: 40, advanced: true },
    // Area of recoloring, export and assignment (input of the actions, not reset by ↺)
    scopeSubcollections: { def: true, type: "bool", internal: true },
    // Library → Export
    exportFormat: { def: "xlsx", type: "enum", values: ["xlsx", "csv", "html"] },
    exportSort: { def: "doc", type: "enum", values: ["doc", "label"] },
    exportImages: { def: true, type: "bool" },
    exportDescriptions: { def: true, type: "bool" },
    exportLabeledOnly: { def: false, type: "bool" },
    // General → Timing and Animations: one delay for everything that appears on hover (advanced, decision E6)
    hoverDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    delaysSeparate: { def: false, type: "bool", advanced: true },
    tooltipDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    statsDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    hideDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    animations: { def: true, type: "bool" },
    // General → Settings Window (kit 1.8.0, design system 1.17): fit and center the window when the page is shown first
    fitSettingsWindow: { def: true, type: "bool" },
    animationDuration: { def: 160, type: "int", min: 50, max: 400, advanced: true },
    // Waiting while dragging: a list opens after the pointer rests on its label (design system “Timing”, 2026-12-04)
    dragDelay: { def: 300, type: "int", min: 100, max: 1000, advanced: true },
    // Preview of an annotation in the reader's sidebar: its own delay like the common one (design system 1.2, 2026-12-03)
    previewDelay: { def: 250, type: "int", min: 0, max: 1000, advanced: true },
    // Profiles → Labels: shades of the label color for subcategories (only in the interface)
    subsShade: { def: true, type: "bool" },
    // Animate even if the system asks for reduced motion (a notice says so once)
    ignoreReducedMotion: { def: true, type: "bool" },
    // General → Menus (advanced card): every entry the plugin adds to Zotero's menus
    menuAnnotationCustomize: { def: true, type: "bool", advanced: true },
    menuColorCustomize: { def: true, type: "bool", advanced: true },
    menuSectionPopout: { def: true, type: "bool", advanced: true },
    menuSectionPlacement: { def: true, type: "bool", advanced: true },
    menuSectionRemove: { def: true, type: "bool", advanced: true },
    // States switched at the element itself
    keepToolColor: { def: true, type: "bool", view: true },
    // item pane: also list the other profiles of the document (true: their codes in use, "every": all their codes; test.9, T3)
    panelShowOthers: { def: false, type: "enum", values: [false, true, "every"], view: true },
    panelCollapsedProfiles: { def: [], type: "list", view: true }, // item pane, window, statistics: folded profiles (IDs, "none")
    subsClosed: { def: [], type: "list", view: true }, // item pane: labels whose subcategories are folded
    // Hidden labels and subcategories per profile (beta.4): "<profile ID>|<ID>", see content/visibility.js
    hiddenCodes: { def: [], type: "list", max: 400, view: true },
    // Width of the context pane while the own area is shown (beta.4; 0: Zotero's width)
    ownPaneWidth: { def: 0, type: "int", min: 0, max: 4000, view: true },
    paletteOrder: { def: "rainbow", type: "enum", values: ["rainbow", "zotero"], view: true },
    // Internal
    uiTab: { def: "profiles", type: "enum", values: ["profiles", "display", "library", "general", "about"], internal: true },
    uiAdvanced: { def: false, type: "bool", internal: true },
    recentColors: { def: [], type: "colors", internal: true },
    tipProfilesShown: { def: false, type: "bool", internal: true },
    // Request for feedback (see Feedback): first start, next date, done
    firstUse: { def: "", type: "date", internal: true },
    feedbackDue: { def: "", type: "date", internal: true },
    feedbackDone: { def: false, type: "bool", internal: true },
    // Other plugins for annotation colors (see Conflicts): warning closed for, dialog shown for
    conflictDismissed: { def: [], type: "list", internal: true },
    conflictWarned: { def: [], type: "list", internal: true },
    motionNoticeShown: { def: false, type: "bool", internal: true },
  },

  get DEFAULT_SETTINGS() {
    const out = {};
    for (const [key, rule] of Object.entries(this.SCHEMA)) {
      out[key] = Array.isArray(rule.def) ? rule.def.slice() : rule.def;
    }
    return out;
  },

  /** A value checked against its rule; undefined if it does not fit. */
  cleanSetting(key, v) {
    const rule = this.SCHEMA[key];
    if (!rule) {
      return undefined;
    }
    switch (rule.type) {
      case "bool":
        return typeof v === "boolean" ? v : undefined;
      case "int": {
        const n = parseInt(v, 10);
        return Number.isFinite(n) ? Math.max(rule.min, Math.min(rule.max, n)) : undefined;
      }
      case "enum":
        return rule.values.includes(v) ? v : undefined;
      case "lang":
        return v === "auto" || this.LANGUAGES.some(([code]) => code === v) ? v : undefined;
      case "string":
        return typeof v === "string" ? v.slice(0, rule.max || 200) : undefined;
      case "date":
        return typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : undefined;
      case "list":
        return Array.isArray(v) ? v.filter(x => typeof x === "string").slice(0, rule.max || 50) : undefined;
      case "color":
        return this.normalize(v) || undefined;
      case "colors":
        return Array.isArray(v) ? v.map(c => this.normalize(c)).filter(Boolean).filter((c, i, a) => a.indexOf(c) === i).slice(0, 12) : undefined;
      default:
        return undefined;
    }
  },

  /**
   * Accent color of the plugin's own highlights (profile label in the reader,
   * frame of the selected annotation, chosen row in the item pane):
   * Zotero's blue (default), Annotation Amethyst, gray or a chosen color. Buttons and focus rings keep
   * Zotero's accent color, as in Better Tabs.
   */
  accentValue(theme = "light") {
    switch (this.setting("accentMode")) {
      case "violet":
        return this.Design.color("brand", theme === "dark" ? "dark" : "light");
      case "gray":
        return "var(--fill-secondary, #8c8c8c)"; // design-allow: Zotero's gray (fallback)
      case "custom":
        return this.normalize(this.setting("accentColor")) || this.Design.color("brand");
      default:
        return "var(--color-accent, var(--accent-blue, #4072e5))"; // design-allow: Zotero's accent (fallback)
    }
  },

  /** CSS that sets the variable --bac-hl (accent of the plugin) for a selector, in light and dark mode. */
  accentCSS(selector) {
    const light = this.accentValue("light");
    const dark = this.accentValue("dark");
    return `${selector} { --bac-hl: ${light}; }` + (dark !== light
      ? `\n@media (prefers-color-scheme: dark) { ${selector} { --bac-hl: ${dark}; } }` : "");
  },

  /** Accent of the plugin for the current mode of a window (elements without the variable). */
  accentFor(win) {
    let dark = false;
    try {
      dark = !!win && win.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    catch (e) {}
    return this.accentValue(dark ? "dark" : "light");
  },

  /** Delay before an element appears on hover, in ms: the common delay or the element's own. kind: tooltip | stats. */
  delay(kind) {
    const key = { tooltip: "tooltipDelay", stats: "statsDelay" }[kind];
    return this.setting("delaysSeparate") && key ? this.setting(key) : this.setting("hoverDelay");
  },

  /** Whether animations may run in a window: setting “Animations” and the system's “reduced motion”. */
  motionAllowed(win) {
    if (!this.setting("animations")) {
      return false;
    }
    return !this.systemReducesMotion(win) || this.setting("ignoreReducedMotion");
  },

  /** Duration of an animation in ms, 0 when animations are off. */
  animationMs(win) {
    return this.motionAllowed(win) ? this.setting("animationDuration") : 0;
  },

  systemReducesMotion(win) {
    try {
      return !!(win || Zotero.getMainWindow()).matchMedia("(prefers-reduced-motion: reduce)").matches;
    }
    catch (e) {
      return false;
    }
  },

  /**
   * Once after the installation or the update: the plugin animates although
   * the system asks for reduced motion. Say so and where to change it.
   */
  motionNotice(win) {
    try {
      if (this.setting("motionNoticeShown")) {
        return;
      }
      // Only once the situation arises: a system that asks for reduced motion later still gets the notice
      if (!(this.setting("animations") && this.setting("ignoreReducedMotion") && this.systemReducesMotion(win))) {
        return;
      }
      this.Store.setSetting("motionNoticeShown", true).catch(e => this.logError(e));
      this.setTimeout(() => this.notify(this.S("motionNotice")), 2500);
    }
    catch (e) {
      this.logError(e);
    }
  },

  // ---------------------------------------------------------------------
  // Project and strings
  // ---------------------------------------------------------------------

  /** Links for “Help and Links”. repo, zoteroMin and zoteroMax are read from manifest.json at startup. */
  PROJECT: {
    repo: "https://github.com/CorsiQa/zotero-better-annotations",
    get docs() {
      return this.repo + "/blob/main/docs/README.md";
    },
    get releases() {
      return this.repo + "/releases";
    },
    get issues() {
      return this.repo + "/issues";
    },
    get community() {
      return this.repo + "/discussions";
    },
    get featureRequest() {
      return this.repo + "/issues/new?template=feature_request.yml";
    },
    get bugReport() {
      return this.repo + "/issues/new?template=bug_report.yml";
    },
    license: "AGPL-3.0-or-later",
    zoteroMin: "7",
    zoteroMax: "10",
    credits: [
      ["Just Enough Color", "MCXCC303", "https://github.com/MCXCC303/just-enough-color", "creditJEC"],
      ["Zotero Highlight Color Descriptions", "paulMrG2", "https://github.com/paulMrG2/zotero-highlight-descriptions", "creditHD"],
      ["Annotation Color Customizer", "aidecameron", "https://github.com/aidecameron/zotero-annotation-color-customizer", "creditACC"],
    ],
  },

  /** Strings per language, loaded from content/locale/*.js. */
  STRINGS: {},

  /** Language code, display name, locale for dates. */
  LANGUAGES: [
    ["auto", null],
    ["en", "English", "en-US"],
    ["de", "Deutsch", "de-DE"],
    ["es", "Español", "es-ES"],
    ["fr", "Français", "fr-FR"],
    ["it", "Italiano", "it-IT"],
    ["ja", "日本語", "ja-JP"],
    ["pl", "Polski", "pl-PL"],
    ["pt", "Português", "pt-BR"],
    ["ru", "Русский", "ru-RU"],
    ["zh", "简体中文", "zh-CN"],
    ["zh-TW", "繁體中文", "zh-TW"],
  ],

  /** Map a Zotero locale (e.g. "pt-BR", "zh-TW", "nn-NO") to a plugin language. */
  mapLocale(locale) {
    const l = String(locale || "en").replace("_", "-").toLowerCase();
    if (/^zh-(tw|hk|mo|hant)/.test(l)) {
      return "zh-TW";
    }
    return l.split("-")[0];
  },

  /** A list in the language of the plugin: “A, B und C”. */
  listText(items) {
    try {
      return new Intl.ListFormat(this.lang === "zh-TW" ? "zh-TW" : this.lang, { style: "long", type: "conjunction" }).format(items.map(String));
    }
    catch (e) {
      return items.join(", ");
    }
  },

  get lang() {
    let l = this.Store && this.Store.data && this.Store.data.settings.language;
    if (!l || l === "auto") {
      try {
        l = this.mapLocale(Zotero.locale);
      }
      catch (e) {
        l = "en";
      }
    }
    return this.STRINGS[l] ? l : "en";
  },

  get dateLocale() {
    const entry = this.LANGUAGES.find(([code]) => code === this.lang);
    return entry && entry[2] ? entry[2] : "en-US";
  },

  /**
   * Get a translated string; {placeholders} are replaced. Texts shared by the
   * family (content/family-strings.js) come from the family UI kit.
   */
  S(key, args) {
    const table = this.STRINGS[this.lang] || this.STRINGS.en;
    let text = key in table ? table[key] : this.STRINGS.en[key];
    if (text === undefined) {
      text = this.Kit ? this.Kit.text(this.lang, key, table.pluginName || this.STRINGS.en.pluginName) : undefined;
    }
    text ??= key;
    if (args && typeof text === "string") {
      for (const [k, v] of Object.entries(args)) {
        text = text.split("{" + k + "}").join(String(v));
      }
    }
    return text;
  },

  /**
   * State of a reader (annotations, tool, filter, read-only). Zotero keeps it
   * in the internal reader; older test setups had it on the reader itself.
   */
  readerState(reader) {
    try {
      const state = reader && reader._internalReader && reader._internalReader._state;
      if (state) {
        return state;
      }
    }
    catch (e) {}
    return (reader && reader._state) || null;
  },

  /** Are descriptions of labels used (card “Descriptions” on the page “Profiles”)? */
  descriptionsOn() {
    return this.setting("descriptionsEnabled") === true;
  },

  setting(key) {
    const s = this.Store && this.Store.data ? this.Store.data.settings : {};
    return key in s ? s[key] : this.DEFAULT_SETTINGS[key];
  },

  formatDate(iso) {
    try {
      return new Date(iso).toLocaleString(this.dateLocale,
        { dateStyle: "medium", timeStyle: "short" });
    }
    catch (e) {
      return iso;
    }
  },

  // ---------------------------------------------------------------------
  // Lifecycle
  // ---------------------------------------------------------------------
  async startup({ id, version, rootURI }) {
    this.id = id;
    this.version = version;
    this.rootURI = rootURI;
    Zotero.BetterAnnotations = this;

    await this.readManifest();
    await this.Store.init();
    try {
      await this.Profiles.init();
    }
    catch (e) {
      this.logError(e);
    }
    // Hook into the reader first: Zotero restores open tabs during startup
    this.Reader.register();
    try {
      await this.Library.init();
    }
    catch (e) {
      this.logError(e);
    }
    try {
      this.Panel.init();
    }
    catch (e) {
      this.logError(e);
    }

    try {
      await Zotero.PreferencePanes.register({
        pluginID: id,
        id: this.PANE_ID,
        src: rootURI + "content/preferences.xhtml",
        label: this.S("pluginName"),
        // Small version of the logo for 16 to 24 px (design system “Better for Zotero”)
        image: rootURI + "content/icons/icon-16.svg",
      });
    }
    catch (e) {
      this.logError(e);
    }

    try {
      this.Feedback.init();
    }
    catch (e) {
      this.logError(e);
    }
    this.Conflicts.init().catch(e => this.logError(e));
    // Once: the plugin animates although the system asks for reduced motion (design system, “Timing”)
    Promise.resolve(Zotero.uiReadyPromise).then(() => this.motionNotice(Zotero.getMainWindow())).catch(e => this.logError(e));

    this.log("started, version " + version);
  },

  /**
   * manifest.json is the single source for the repository URL and the
   * supported Zotero versions shown on the About tab.
   */
  async readManifest() {
    try {
      const m = JSON.parse(await Zotero.File.getContentsFromURLAsync(this.rootURI + "manifest.json"));
      const z = m.applications && m.applications.zotero;
      if (m.author) {
        this.PROJECT.author = m.author;
      }
      if (m.homepage_url) {
        this.PROJECT.repo = m.homepage_url.replace(/\/$/, "");
      }
      if (z) {
        this.PROJECT.zoteroMin = String(z.strict_min_version || "").replace(/(\.0)+$/, "");
        this.PROJECT.zoteroMax = String(z.strict_max_version || "").replace(/\.\*$/, "");
      }
    }
    catch (e) {
      this.logError(e);
    }
  },

  shutdown() {
    for (const part of [this.Panel, this.Reader, this.Library, this.Profiles, this.Feedback, this.Conflicts]) {
      try {
        part.shutdown();
      }
      catch (e) {
        this.logError(e);
      }
    }
    if (Zotero.BetterAnnotations === this) {
      delete Zotero.BetterAnnotations;
    }
  },

  // ---------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------
  log(msg) {
    Zotero.debug("[BetterAnnotations] " + msg);
  },

  /**
   * Is a node of a reader document still usable? When a reader tab closes,
   * Firefox cuts the plugin's references into its document (“dead object”):
   * every access then throws. Loops over stored documents and elements test
   * them with this first, so that one closed tab does not stop the others.
   */
  alive(node) {
    try {
      const Cu = typeof Components !== "undefined" ? Components.utils : null;
      if (!node || (Cu && typeof Cu.isDeadWrapper === "function" && Cu.isDeadWrapper(node))) {
        return false;
      }
      return node.nodeType === 9 ? !!node.defaultView && !!node.documentElement : node.isConnected;
    }
    catch (e) {
      return false;
    }
  },

  logError(e) {
    Zotero.debug("[BetterAnnotations] Error: " + (e && e.stack ? e.stack : e));
    try {
      Zotero.logError(e);
    }
    catch (_) {}
  },

  /** setTimeout via the main window (not guaranteed to exist in the plugin scope). */
  setTimeout(fn, ms) {
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    if (win) {
      return win.setTimeout(fn, ms || 0);
    }
    Zotero.Promise.delay(ms || 0).then(fn);
    return 0;
  },

  /** Normalize a color to "#rrggbb" (lower case); null if invalid. */
  normalize(color) {
    if (typeof color !== "string") {
      return null;
    }
    const c = color.trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(c)) {
      return c;
    }
    if (/^#[0-9a-f]{3}$/.test(c)) {
      return "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    }
    if (/^[0-9a-f]{6}$/.test(c)) {
      return "#" + c;
    }
    const m = c.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (m) {
      return "#" + [m[1], m[2], m[3]].map(v => Math.max(0, Math.min(255, +v)).toString(16).padStart(2, "0")).join("");
    }
    return null;
  },

  /** "#rrggbb" → { h: 0–360, s: 0–1, v: 0–1 }. */
  hexToHsv(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16 & 255) / 255;
    const g = (n >> 8 & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const d = max - min;
    let h = 0;
    if (d) {
      if (max === r) {
        h = ((g - b) / d) % 6;
      }
      else if (max === g) {
        h = (b - r) / d + 2;
      }
      else {
        h = (r - g) / d + 4;
      }
      h *= 60;
      if (h < 0) {
        h += 360;
      }
    }
    return { h, s: max ? d / max : 0, v: max };
  },

  hsvToHex({ h, s, v }) {
    const f = (n) => {
      const k = (n + h / 60) % 6;
      return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return "#" + [f(5), f(3), f(1)].map(x => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
  },

  /** Rainbow order: by hue starting with red, grays last. */
  rainbowSort(colors) {
    const key = (c) => {
      const { h, s } = this.hexToHsv(c);
      return s < 0.15 ? 1000 + (1 - this.hexToHsv(c).v) : h;
    };
    return colors.slice().sort((a, b) => key(a) - key(b));
  },

  /** Light colors get ink, dark colors white on top of them (check marks, text on a fill). */
  isLightColor(color) {
    const hex = this.normalize(color);
    if (!hex) {
      return true;
    }
    const n = parseInt(hex.slice(1), 16);
    const lin = (v) => {
      v /= 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
    // Contrast with white below about 3:1 means the color is light
    return L > 0.3;
  },

  uid(prefix) {
    return (prefix || "id") + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  },

  /** Zotero's name of a default color in the current language (or null). */
  stockName(color) {
    const i = this.STOCK_COLORS.indexOf(this.normalize(color));
    return i >= 0 ? this.S("stockNames")[i] : null;
  },

  /** Visible in menus: enabled and label not empty (spaces count as a label). */
  isVisible(entry) {
    return entry.enabled !== false && typeof entry.label === "string" && entry.label.length > 0;
  },

  visibleColors(profile) {
    return profile.colors.filter(c => this.isVisible(c));
  },

  MAX_DESCRIPTION: 2000,

  /** Description of a label: plain text with line breaks, without trailing spaces. */
  cleanDescription(text) {
    if (typeof text !== "string") {
      return "";
    }
    return text.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").replace(/^\n+|\s+$/g, "").slice(0, this.MAX_DESCRIPTION);
  },

  /** Shortened description for tooltips: at most `lines` lines and `chars` characters. */
  shortDescription(text, lines = 4, chars = 220) {
    const clean = this.cleanDescription(text);
    if (!clean) {
      return "";
    }
    let out = clean.split("\n").slice(0, lines).join("\n");
    if (out.length > chars) {
      out = out.slice(0, chars).replace(/\s+\S*$/, "");
    }
    return out.length < clean.length ? out.replace(/[\s.,;:]+$/, "") + "…" : out;
  },

  /**
   * Let a text field grow with its content. Also sizes fields that were
   * created while hidden (closed section, hidden settings tab) as soon as
   * they become visible. Returns the function that recalculates the height.
   */
  autoGrow(area) {
    const grow = () => {
      if (!area.isConnected || !area.getClientRects().length) {
        area.style.height = "";
        return;
      }
      area.style.height = "auto";
      // scrollHeight excludes the border; with border-box sizing it must be added
      const cs = area.ownerDocument.defaultView.getComputedStyle(area);
      const border = cs.boxSizing === "border-box" ? (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0) : 0;
      area.style.height = (area.scrollHeight + border) + "px";
    };
    let lastWidth = -1;
    try {
      const RO = area.ownerDocument.defaultView.ResizeObserver;
      if (RO) {
        new RO(() => {
          if (area.clientWidth !== lastWidth) {
            lastWidth = area.clientWidth;
            grow();
          }
        }).observe(area);
      }
    }
    catch (e) {}
    area.addEventListener("input", grow);
    area.addEventListener("focus", grow);
    area.addEventListener("blur", grow);
    this.setTimeout(grow, 0);
    return grow;
  },

  /**
   * Text for a system tooltip: the label, then the shortened description
   * after an empty line, each line marked with “›”.
   */
  tooltipText(label, description) {
    const name = String(label || "").trim();
    const desc = this.descriptionsOn() ? this.shortDescription(description) : "";
    if (!desc) {
      return name;
    }
    return name + "\n\n" + desc.split("\n").map(l => "› " + l).join("\n");
  },

  /**
   * Name of a color in lists and statistics: its label, Zotero's name of the
   * color, else “No label” (the color code only in tooltips).
   */
  listName(color, profile) {
    const entry = profile && profile.colors.find(c => c.color === color);
    if (entry && entry.label.trim()) {
      return entry.label.trim();
    }
    return this.stockName(color) || this.S("noLabel");
  },

  /**
   * “· n” after a name: separator dot and number of annotations (beta.4-test.7:
   * without the pencil icon, decision of 2026-12-08). Returns one element.
   */
  countLabel(doc, n) {
    const box = doc.createElement("span");
    box.className = "bac-count";
    const dot = doc.createElement("span");
    dot.className = "bac-sepdot";
    dot.setAttribute("aria-hidden", "true");
    dot.textContent = "\u00b7";
    const num = doc.createElement("span");
    num.className = "bac-count-n";
    num.textContent = n === null || n === undefined ? "" : String(n);
    box.append(dot, num);
    return box;
  },

  /**
   * CSS for countLabel(), in em so it fits every font size. The dot is the
   * middle dot of the font in bold (a little heavier than in normal weight);
   * it has the secondary color like “Profile:”.
   */
  COUNT_CSS: `
.bac-count { display: inline-flex; align-items: baseline; flex: none; font-variant-numeric: tabular-nums; }
.bac-sepdot { flex: none; margin: 0 .3em; font-weight: 700; color: var(--fill-secondary, GrayText); }
/* In buttons whose parts already have a gap (4 px), the gap stands before the dot */
.bac-tb-main .bac-sepdot, .bac-p-menu .bac-sepdot { margin-inline-start: 0; }
`,

  /** Name under which a color is shown (e.g. in lists and statistics). */
  displayName(color, profile) {
    const p = profile || this.Store.getActive();
    const entry = p.colors.find(c => c.color === color);
    if (entry && entry.label.trim()) {
      return entry.label.trim();
    }
    return this.stockName(color) || color;
  },

  /** Open the settings; delayed so that a menu can close first. */
  openPrefs() {
    this.setTimeout(() => {
      try {
        if (Zotero.Utilities?.Internal?.openPreferences) {
          Zotero.Utilities.Internal.openPreferences(this.PANE_ID);
          return;
        }
        Zotero.getMainWindow().openDialog("chrome://zotero/content/preferences/preferences.xhtml", "zotero-prefs",
          "chrome,titlebar,toolbar,centerscreen,resizable=yes", { pane: this.PANE_ID });
      }
      catch (e) {
        this.logError(e);
      }
    }, 120);
  },

  /** Remember a color chosen in the picker (at most 12, newest first). */
  async addRecentColor(color) {
    const c = this.normalize(color);
    if (!c) {
      return;
    }
    const list = [c, ...(this.setting("recentColors") || []).filter(x => x !== c)].slice(0, 12);
    await this.Store.setSetting("recentColors", list);
  },

  /** File name from a profile name (without invalid characters). */
  safeFileName(name) {
    const cleaned = String(name || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
    return cleaned || "Profile";
  },

  /**
   * Zotero's notification. win: the window it belongs to (default: the main
   * window). Zotero opens it as a dependent window of that window, which
   * brings that window to the front on Windows, so messages of the settings
   * pass the settings window.
   */
  notify(text, win) {
    try {
      const pw = new Zotero.ProgressWindow(win && !win.closed ? { window: win } : {});
      pw.changeHeadline(this.S("pluginName"));
      pw.addDescription(text);
      pw.show();
      // Long notices stay longer (reading time)
      pw.startCloseTimer(Math.min(12000, Math.max(5000, String(text).length * 60)));
    }
    catch (e) {
      this.log(text);
    }
  },
};

// Namespace of the family UI kit (content/family-ui.js, shared by all plugins of “Better for Zotero”)
var FamilyHost = BetterAnnotations;
BetterAnnotations.KIT_PREFIX = "bac";

// -------------------------------------------------------------------------
// Icons: one set of line icons for the whole plugin (UI guidelines 7.6)
// -------------------------------------------------------------------------
BetterAnnotations.Icons = {
  /**
   * Drawn like Zotero's own 16 px icons (chrome://zotero/skin/16/universal):
   * the shapes fill the box from about 1.5 to 14.5, lines are 1 px wide at
   * every size and sit on the pixel grid (coordinates on .5). Every function
   * has one icon, wherever it appears (UI guidelines 7.6).
   */
  FUNNEL: "M1.5 2.5h13l-5 5.5v5.5l-3 1.5v-7z",

  /**
   * Icons for the toolbars of Zotero's reader, drawn like its 20 px icons
   * (zotero/reader res/icons/20): lines 1.25 px wide in a grid of 20 units.
   */
  GRID20: new Set(["bars", "comment-off", "tag-off", "follow"]),
  _maskId: 0,

  /**
   * Line icon in the current text color. kind: funnel, funnel-plus, funnel-all,
   * funnel-one, keep, describe, comment, tag, tune, edit, marker, profiles, globe, close, plus, chevron,
   * bars, up, down, comment-off, tag-off, unfold-all, fold-all. size: displayed size in px (the grid is 16 units, chevron 8,
   * bars 20). weight: line width on screen in px (1 as Zotero's icons; the
   * close cross of the design system uses 1.5).
   */
  make(doc, kind, size, weight = 1) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    const grid = kind === "chevron" ? 8 : this.GRID20.has(kind) ? 20 : 16;
    const px = size || grid;
    svg.setAttribute("width", String(px));
    svg.setAttribute("height", String(px));
    svg.setAttribute("viewBox", "0 0 " + grid + " " + grid);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("data-bac-icon", kind);
    // One pixel on screen at every size, as in Zotero's icons
    const stroke = Math.round((grid / px) * weight * 1000) / 1000;
    const line = (d) => {
      const el = doc.createElementNS(NS, "path");
      el.setAttribute("d", d);
      el.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:" + stroke + ";stroke-linecap:round;stroke-linejoin:round");
      svg.append(el);
    };
    const shape = (tag, attrs, filled) => {
      const el = doc.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, String(v));
      }
      el.setAttribute("style", filled ? "fill:currentColor" : "fill:none;stroke:currentColor;stroke-width:" + stroke);
      svg.append(el);
    };
    switch (kind) {
      case "funnel":
        line(this.FUNNEL);
        break;
      case "funnel-plus":
        // All profiles: the funnel with a small “+”
        line(this.FUNNEL);
        line("M13 10v5M10.5 12.5h5");
        break;
      case "funnel-all":
        // All profiles with all their codes: the funnel with a small list
        line(this.FUNNEL);
        line("M10.5 10.5h5M10.5 13h5M10.5 15.5h5");
        break;
      case "funnel-one":
        // Only this profile: the funnel with a small “1”
        line(this.FUNNEL);
        line("M12 11l1.5-1v5");
        break;
      case "keep":
        // Repeat: the color stays selected for further annotations
        line("M1.5 7.5V6a2.5 2.5 0 0 1 2.5-2.5h10.5M11.5.5l3 3-3 3M14.5 8.5V10a2.5 2.5 0 0 1-2.5 2.5H1.5M4.5 9.5l-3 3 3 3");
        break;
      case "describe":
        line("M1.5 3.5h13M1.5 6.5h13M1.5 9.5h9M1.5 12.5h6");
        break;
      case "comment":
        // Comments of annotations: a speech bubble
        line("M2.5 2.5h11a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-6l-3 3v-3h-2a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1z");
        break;
      case "tag":
        // Tags: a label with a hole
        line("M1.5 2.5v5l7 7 6-6-7-7h-5a1 1 0 0 0-1 1z");
        shape("circle", { cx: 5, cy: 6, r: 1.2 });
        break;
      case "tune":
        // Settings: three sliders
        line("M1.5 3.5h7M12.5 3.5h2M1.5 8.5h1.5M7 8.5h7.5M1.5 13.5h8M13.5 13.5h1");
        for (const [cx, cy] of [[10.5, 3.5], [5, 8.5], [11.5, 13.5]]) {
          shape("circle", { cx, cy, r: 1.5 });
        }
        break;
      case "edit":
        line("M11.5 1.5l3 3-9 9-4 1 1-4z M10 3l3 3");
        break;
      case "marker":
        // Annotations: a highlighter over a line of text
        line("M10.5 1.5l4 4-6 6h-4v-4z");
        line("M1.5 14.5h13");
        break;
      case "profiles":
        // Other profiles: two squares
        shape("rect", { x: 6.5, y: 1.5, width: 8, height: 8, rx: 2 });
        shape("rect", { x: 1.5, y: 6.5, width: 8, height: 8, rx: 2 });
        break;
      case "globe":
        line("M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM1.5 8h13M8 1.5c1.8 1.8 2.6 4 2.6 6.5S9.8 12.7 8 14.5M8 1.5C6.2 3.3 5.4 5.5 5.4 8s.8 4.7 2.6 6.5");
        break;
      case "close":
        line("M4.5 4.5l7 7M11.5 4.5l-7 7");
        break;
      case "plus":
        // Add (subcategories)
        line("M8 2.5v11M2.5 8h11");
        break;
      case "unfold-all":
        // Open all subcategories: two chevrons pointing apart
        line("M2.5 8h11M5 5l3-3 3 3M5 11l3 3 3-3");
        break;
      case "fold-all":
        // Fold all subcategories: two chevrons pointing together
        line("M2.5 8h11M5 2l3 3 3-3M5 14l3-3 3 3");
        break;
      case "up":
        line("M8 13.5v-11M3.5 7 8 2.5 12.5 7");
        break;
      case "down":
        line("M8 2.5v11M3.5 9 8 13.5 12.5 9");
        break;
      case "chevron":
        line("M1 2.75 4 5.75 7 2.75");
        break;
      case "follow":
        // Follow the document (sidebar of the reader): two scroll tracks that move down together, linked
        line("M6 3.5v12M14 3.5v12M3.75 13.25 6 15.5l2.25-2.25M11.75 13.25 14 15.5l2.25-2.25M8.5 8.5h3");
        break;
      case "comment-off":
      case "tag-off": {
        // Hide comments / hide tags (sidebar of the reader): the icon with a
        // slash from top left to bottom right and a gap on both sides of it,
        // as in Zotero's “hide” icon (16/universal/hide.svg). The tag is
        // turned by 90° so that the slash crosses it instead of running along it.
        // Drawn inside 2–18 px like Zotero's 20 px icons (16 px of ink)
        const SLASH = "M3.25 3.25l13.5 13.5";
        const id = "bac-off-" + (++this._maskId);
        const mask = doc.createElementNS(NS, "mask");
        mask.setAttribute("id", id);
        mask.setAttribute("maskUnits", "userSpaceOnUse");
        const keep = doc.createElementNS(NS, "rect");
        for (const [k, v] of [["x", 0], ["y", 0], ["width", 20], ["height", 20], ["fill", "#fff"]]) {
          keep.setAttribute(k, String(v));
        }
        const cut = doc.createElementNS(NS, "path");
        cut.setAttribute("d", SLASH);
        cut.setAttribute("style", "fill:none;stroke:#000;stroke-width:" + (stroke * 3) + ";stroke-linecap:round");
        mask.append(keep, cut);
        svg.append(mask);
        const g = doc.createElementNS(NS, "g");
        g.setAttribute("mask", "url(#" + id + ")");
        svg.append(g);
        const part = (d) => {
          const el = doc.createElementNS(NS, "path");
          el.setAttribute("d", d);
          el.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:" + stroke + ";stroke-linecap:round;stroke-linejoin:round");
          g.append(el);
        };
        if (kind === "comment-off") {
          part("M3.875 3.625h12.25a1.25 1.25 0 0 1 1.25 1.25v7.5a1.25 1.25 0 0 1-1.25 1.25H9.5l-3.5 3.125v-3.125H3.875a1.25 1.25 0 0 1-1.25-1.25v-7.5a1.25 1.25 0 0 1 1.25-1.25z");
        }
        else {
          part("M17.3125 3.8125v5.625l-7.875 7.875-6.75-6.75 7.875-7.875h5.625a1.125 1.125 0 0 1 1.125 1.125z");
          const hole = doc.createElementNS(NS, "circle");
          for (const [k, v] of [["cx", 13.9375], ["cy", 6.0625], ["r", 1.35]]) {
            hole.setAttribute(k, String(v));
          }
          hole.setAttribute("style", "fill:currentColor");
          g.append(hole);
        }
        line(SLASH);
        break;
      }
      case "bars":
        // The four bars of the logo without the card (widths 60/44/52/34 of
        // the logo). Steps of 0.8 px: whole device pixels at 125 % and 250 %.
        for (const [y, w] of [[4.4, 14.4], [7.6, 10.4], [10.8, 12.8], [14, 8]]) {
          shape("rect", { x: 2.8, y, width: w, height: 1.6, rx: 0.8 }, true);
        }
        break;
    }
    return svg;
  },
};

// -------------------------------------------------------------------------
// Profile store (JSON file in the Zotero data directory)
// -------------------------------------------------------------------------
BetterAnnotations.Store = {
  dir: null,
  path: null,
  data: null,
  pendingDraft: null, // unsaved draft, kept if the settings window was closed
  _lastRaw: null,
  _listeners: new Set(),

  get SB() {
    return BetterAnnotations;
  },

  join(...parts) {
    return parts.join(Zotero.isWin ? "\\" : "/");
  },

  /** Observers for changes (active profile, profiles, settings). */
  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  emit(what) {
    for (const fn of [...this._listeners]) {
      try {
        fn(what);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  async readJSON(path) {
    let raw;
    try {
      raw = await Zotero.File.getContentsAsync(path);
    }
    catch (e) {
      return { raw: null, data: null }; // file missing
    }
    try {
      return { raw, data: JSON.parse(raw) };
    }
    catch (e) {
      this.SB.logError(e);
      try {
        await Zotero.File.putContentsAsync(path + ".broken-" + Date.now(), raw);
      }
      catch (_) {}
      return { raw: null, data: null };
    }
  },

  async writeJSON(path, obj) {
    await Zotero.File.createDirectoryIfMissingAsync(this.dir);
    await Zotero.File.putContentsAsync(path, JSON.stringify(obj, null, 1));
  },

  async init() {
    const SB = this.SB;
    this.dir = this.join(Zotero.DataDirectory.dir, SB.DATA_DIR);
    await this.moveOldDataDir();
    this.path = this.join(this.dir, "profiles.json");
    const { raw, data } = await this.readJSON(this.path);
    if (data) {
      this._lastRaw = raw;
      // Before the settings move to a new structure: keep the old file once
      if (!(data.version >= 5)) {
        try {
          await Zotero.File.putContentsAsync(this.path.replace(/\.json$/, "") + ".before-v5.json", raw);
        }
        catch (e) {
          this.SB.logError(e);
        }
      }
      this.data = this.sanitize(data);
      // Store a migrated file at once, so that a migration runs only once
      if (!(data.version >= 7)) {
        await this.persist();
      }
      return;
    }
    // First start: create new data. Existing annotations are not changed.
    this.data = this.sanitize(null);
    // Labels of other color plugins are offered, not taken over unasked (see Conflicts)
    await this.persist();
  },

  /**
   * Test versions before the public release stored their data in
   * "better-annotation-colors". Move that folder once if the new one is missing.
   */
  async moveOldDataDir() {
    try {
      const oldDir = Zotero.File.pathToFile(this.join(Zotero.DataDirectory.dir, "better-annotation-colors"));
      const newDir = Zotero.File.pathToFile(this.dir);
      if (!newDir.exists() && oldDir.exists() && oldDir.isDirectory()) {
        oldDir.moveTo(null, this.SB.DATA_DIR);
        this.SB.log("moved old data folder to " + this.dir);
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Turn unknown or broken content into a valid data object. */
  sanitize(input) {
    const SB = this.SB;
    const out = {
      version: 7,
      activeProfileId: "standard",
      settings: Object.assign({}, SB.DEFAULT_SETTINGS),
      profiles: [],
      collectionRules: [],
      backups: [],
    };
    if (!input || typeof input !== "object") {
      // First start: “Standard” in use, so that existing annotations count
      // there; “Zotero+” as an example profile to switch to
      out.profiles.push(this.plusProfile());
      out.activeProfileId = "standard";
      return out;
    }
    const s = Object.assign({}, input.settings && typeof input.settings === "object" ? input.settings : {});
    // Version 5 (design system “Better for Zotero”): settings in the new structure
    if (!(input.version >= 5)) {
      // One entry “Customize Annotations…” per menu (General → Menus)
      if (typeof s.showMenuEntry === "boolean") {
        s.menuAnnotationCustomize = s.showMenuEntry;
        s.menuColorCustomize = s.showMenuEntry;
      }
      // Labels in the selection popup: Zotero's own tooltip chosen → an own, slower delay
      if (s.instantTooltip === false) {
        s.delaysSeparate = true;
        s.tooltipDelay = 500;
      }
    }
    // Version 6: the duration of animations is 160 ms in all plugins (design system 1.8); test versions stored 200 ms
    if (!(input.version >= 6) && s.animationDuration === 200) {
      delete s.animationDuration;
    }
    // Version 7 (beta.4): the three buttons of the reader's sidebar show by default; the comment gets its own number of lines
    if (!(input.version >= 7)) {
      delete s.sidebarFollowButton;
      if (s.sidebarCommentLines === undefined && s.sidebarLines !== undefined) {
        s.sidebarCommentLines = s.sidebarLines;
      }
      // A number of lines other than Zotero's 3 chosen in beta.3: keep it as “Custom”
      if (s.sidebarLinesCustom === undefined && s.sidebarLines !== undefined && Number(s.sidebarLines) !== 3) {
        s.sidebarLinesCustom = true;
      }
    }
    // Pages of 1.0.0-beta.3 (only the page shown last, no setting): the tab “Advanced”
    // no longer exists, “Colors and Profiles” is “Profiles”, “Export” is part of “Library”
    if (s.uiTab === "colors" || s.uiTab === "advanced") {
      s.uiTab = "profiles";
    }
    else if (s.uiTab === "export") {
      s.uiTab = "library";
    }
    for (const key of Object.keys(SB.SCHEMA)) {
      const v = SB.cleanSetting(key, s[key]);
      if (v !== undefined) {
        out.settings[key] = v;
      }
    }
    // 1.0.0-beta.2: one toolbar button instead of two; hidden only if both were hidden
    if (typeof s.showToolbarButton !== "boolean" && s.showToolbarProfile === false && s.showToolbarStats === false) {
      out.settings.showToolbarButton = false;
    }

    const names = new Set();
    for (const p of Array.isArray(input.profiles) ? input.profiles : []) {
      const profile = this.sanitizeProfile(p);
      if (!profile || SB.PRESET_IDS.includes(profile.id)) {
        continue;
      }
      if (out.profiles.some(x => x.id === profile.id)) {
        profile.id = SB.uid("p");
      }
      let name = profile.name;
      let n = 2;
      while (names.has(name.toLowerCase())) {
        name = profile.name + " (" + n++ + ")";
      }
      profile.name = name;
      names.add(name.toLowerCase());
      out.profiles.push(profile);
    }
    // Data from 1.0.0-beta.1: “Zotero+” was built in; it becomes an ordinary profile
    // with the same ID, so document choices, rules and tags keep working
    if (!(input.version >= 4) && !out.profiles.some(p => p.id === "zoteroplus")) {
      // Zotero's colors: the annotations of these users have them
      const plus = this.plusProfile();
      let name = plus.name;
      let n = 2;
      while (names.has(name.toLowerCase())) {
        name = plus.name + " (" + n++ + ")";
      }
      plus.name = name;
      names.add(name.toLowerCase());
      out.profiles.unshift(plus);
    }
    const active = input.activeProfileId;
    if (SB.PRESET_IDS.includes(active) || out.profiles.some(p => p.id === active)) {
      out.activeProfileId = active;
    }
    out.collectionRules = this.sanitizeRules(input.collectionRules, out.profiles);
    // Descriptions stay visible for profiles that already have them
    if (typeof s.descriptionsEnabled !== "boolean") {
      out.settings.descriptionsEnabled = out.profiles.some(p => p.colors.some(c => c.description));
    }
    if (Array.isArray(input.backups)) {
      out.backups = input.backups.filter(b => b && typeof b.file === "string" && typeof b.created === "string")
        .map(b => ({ file: b.file, created: b.created, kind: b.kind === "initial" ? "initial" : "manual", count: +b.count || 0 }));
    }
    return out;
  },

  /** Collection rules: { id, lib, key, profileId, sub }; library and key identify the collection. */
  sanitizeRules(list, profiles) {
    const SB = this.SB;
    const known = new Set([...SB.PRESET_IDS, ...(profiles || this.data.profiles).map(p => p.id)]);
    const out = [];
    for (const r of Array.isArray(list) ? list : []) {
      if (!r || typeof r.key !== "string" || !r.key || !Number.isFinite(+r.lib) || !known.has(r.profileId)) {
        continue;
      }
      out.push({ id: typeof r.id === "string" && r.id ? r.id : SB.uid("r"), lib: +r.lib, key: r.key, profileId: r.profileId, sub: r.sub !== false });
    }
    return out.slice(0, 200);
  },

  async setRules(rules) {
    this.data.collectionRules = this.sanitizeRules(rules);
    await this.persist();
    this.emit("rules");
  },

  clampInt(v, min, max, fallback) {
    const n = parseInt(v, 10);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  },

  /** Validate and clean a profile; null if it contains no valid color. */
  sanitizeProfile(p) {
    const SB = this.SB;
    if (!p || typeof p !== "object") {
      return null;
    }
    const colors = [];
    const seen = new Set();
    for (const c of Array.isArray(p.colors) ? p.colors : []) {
      const color = SB.normalize(c && c.color);
      if (!color || seen.has(color)) {
        continue;
      }
      seen.add(color);
      const label = typeof c.label === "string" ? c.label.slice(0, 200) : "";
      const entry = {
        id: typeof c.id === "string" && c.id ? c.id : SB.uid("c"),
        color,
        label,
        enabled: c.enabled !== false,
      };
      const description = SB.cleanDescription(c.description);
      if (description) {
        entry.description = description;
      }
      const subs = this.sanitizeSubs(c.subs, 2);
      if (subs.length) {
        entry.subs = subs;
      }
      colors.push(entry);
      if (colors.length >= SB.MAX_COLORS) {
        break;
      }
    }
    if (!colors.length) {
      return null;
    }
    const name = (typeof p.name === "string" && p.name.trim()) ? p.name.trim().slice(0, 100) : "Profile";
    return {
      id: typeof p.id === "string" && p.id ? p.id : SB.uid("p"),
      name,
      colors,
      modified: typeof p.modified === "string" ? p.modified : new Date().toISOString(),
    };
  },

  /**
   * Subcategories of a color (phase 6): two levels, names unique per level
   * (case ignored), empty names dropped. level: 2 below the color, 3 below that.
   */
  sanitizeSubs(list, level) {
    const SB = this.SB;
    const out = [];
    const seen = new Set();
    for (const s of Array.isArray(list) ? list : []) {
      if (!s || typeof s !== "object") {
        continue;
      }
      const label = typeof s.label === "string" ? s.label.replace(/\s+/g, " ").trim().slice(0, SB.Subs.MAX_LABEL) : "";
      const key = label.toLocaleLowerCase();
      if (!label || seen.has(key)) {
        continue;
      }
      seen.add(key);
      const node = { id: typeof s.id === "string" && s.id ? s.id : SB.uid("s"), label };
      const description = SB.cleanDescription(s.description);
      if (description) {
        node.description = description;
      }
      if (level < 3) {
        const kids = this.sanitizeSubs(s.subs, level + 1);
        if (kids.length) {
          node.subs = kids;
        }
      }
      out.push(node);
      if (out.length >= SB.Subs.MAX_PER_LEVEL) {
        break;
      }
    }
    return out;
  },

  async persist() {
    const json = JSON.stringify(this.data, null, 2);
    await Zotero.File.createDirectoryIfMissingAsync(this.dir);
    if (this._lastRaw && this._lastRaw !== json) {
      try {
        await Zotero.File.putContentsAsync(this.path + ".bak", this._lastRaw);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
    await Zotero.File.putContentsAsync(this.path, json);
    this._lastRaw = json;
  },

  // --- Built-in presets ------------------------------------------------

  isPreset(id) {
    return this.SB.PRESET_IDS.includes(id);
  },

  /** Zotero without changes: eight colors named after the color. */
  zoteroPreset() {
    const SB = this.SB;
    return {
      id: "standard",
      name: SB.S("presetZotero"),
      preset: true,
      standard: true,
      colors: SB.STOCK_COLORS.map((color, i) => ({ id: "std" + i, color, label: SB.S("stockNames")[i], enabled: true })),
    };
  },

  /**
   * Plugin default “Zotero+”: Zotero's eight colors with labels for
   * literature work, then four more colors without a label.
   */
  plusPreset() {
    const SB = this.SB;
    const labels = SB.S("plusLabels");
    return {
      id: "zoteroplus",
      name: SB.S("presetPlus"),
      preset: true,
      colors: [...SB.STOCK_COLORS, ...SB.PLUS_COLORS].map((color, i) => ({
        id: "plus" + i,
        color,
        label: labels[i] || "",
        enabled: true,
      })),
    };
  },

  /**
   * “Better Standard” (beta.4, decision of 2026-12-08): the eight labels of
   * Zotero+ in the palette Pastel Bold, without the empty colors, so that a
   * new profile shares no color with the annotations already in the library.
   */
  betterPreset() {
    const SB = this.SB;
    const labels = SB.S("plusLabels");
    return {
      id: "betterstandard",
      name: SB.S("presetBetter"),
      preset: true,
      colors: labels.map((label, i) => ({
        id: "better" + i,
        color: SB.NEW_PROFILE_COLORS[i],
        label,
        enabled: true,
      })),
    };
  },

  getProfiles() {
    return this.data.profiles;
  },

  /** “Zotero+” as an ordinary profile (first start; migration of data from 1.0.0-beta.1). */
  plusProfile() {
    const p = this.plusPreset();
    delete p.preset;
    p.modified = new Date().toISOString();
    return p;
  },

  getProfile(id) {
    if (id === "standard") {
      return this.zoteroPreset();
    }
    return this.data.profiles.find(p => p.id === id) || null;
  },

  /**
   * Profile in use (copy): the profile of the document in the selected reader
   * tab, else the default profile. Code for a specific reader asks
   * BetterAnnotations.Profiles.profileForReader(reader).
   */
  getActive() {
    if (this.SB.Profiles) {
      return this.SB.Profiles.profile(this.SB.Profiles.currentId());
    }
    return this.getDefault();
  },

  /** Default profile (copy): for documents without choice, profile annotations or matching rule. */
  getDefault() {
    const p = this.getProfile(this.data.activeProfileId) || this.zoteroPreset();
    return JSON.parse(JSON.stringify(p));
  },

  /** All profiles for menus: presets first. */
  listForMenu() {
    return [
      { id: "standard", name: this.SB.S("presetZotero") },
      ...this.data.profiles.map(p => ({ id: p.id, name: p.name })),
    ];
  },

  isNameTaken(name, exceptId) {
    const SB = this.SB;
    const n = String(name).trim().toLowerCase();
    if (SB.S("presetZotero").toLowerCase() === n) {
      return true;
    }
    return this.data.profiles.some(p => p.id !== exceptId && p.name.toLowerCase() === n);
  },

  /** Set the default profile (the stored key keeps its old name “activeProfileId”). */
  async setDefault(id) {
    if (!this.getProfile(id)) {
      id = "standard";
    }
    this.data.activeProfileId = id;
    await this.persist();
    this.emit("active");
  },

  /** Create or update a profile; returns the saved profile. */
  async saveProfile(profile, { activate = false } = {}) {
    const clean = this.sanitizeProfile(profile);
    if (!clean || this.isPreset(clean.id)) {
      throw new Error(this.SB.S("dlgEmpty"));
    }
    clean.modified = new Date().toISOString();
    const idx = this.data.profiles.findIndex(p => p.id === clean.id);
    if (idx >= 0) {
      this.data.profiles[idx] = clean;
    }
    else {
      this.data.profiles.push(clean);
    }
    if (activate) {
      this.data.activeProfileId = clean.id;
    }
    await this.persist();
    this.emit("profiles");
    return clean;
  },

  async deleteProfile(id) {
    this.data.profiles = this.data.profiles.filter(p => p.id !== id);
    if (this.data.activeProfileId === id) {
      this.data.activeProfileId = "standard";
    }
    this.data.collectionRules = (this.data.collectionRules || []).filter(r => r.profileId !== id);
    try {
      this.SB.Profiles.forgetProfile(id);
    }
    catch (e) {
      this.SB.logError(e);
    }
    await this.persist();
    this.emit("profiles");
  },

  async setSetting(key, value) {
    const SB = this.SB;
    if (!SB.SCHEMA[key]) {
      throw new Error("unknown setting " + key);
    }
    const v = SB.cleanSetting(key, value);
    this.data.settings[key] = v === undefined ? SB.DEFAULT_SETTINGS[key] : v;
    await this.persist();
    this.emit("settings");
  },

  /** Several settings at once: saved and announced once (no state in between is drawn). */
  async setSettings(values) {
    const SB = this.SB;
    for (const [key, value] of Object.entries(values)) {
      if (!SB.SCHEMA[key]) {
        throw new Error("unknown setting " + key);
      }
      const v = SB.cleanSetting(key, value);
      this.data.settings[key] = v === undefined ? SB.DEFAULT_SETTINGS[key] : v;
    }
    await this.persist();
    this.emit("settings");
  },

  /** Reset some settings to their defaults (a card or a page of the settings). */
  async resetKeys(keys) {
    const defs = this.SB.DEFAULT_SETTINGS;
    for (const key of keys) {
      if (key in defs) {
        this.data.settings[key] = defs[key];
      }
    }
    await this.persist();
    this.emit("settings");
  },

  /** A profile as a standalone file (format “better-annotations/profile”). */
  exportProfile(profile) {
    return {
      format: "better-annotations/profile",
      formatVersion: 1,
      plugin: this.SB.version,
      exported: new Date().toISOString(),
      name: profile.name,
      colors: profile.colors.map((c) => {
        const out = { color: c.color, label: c.label, enabled: c.enabled !== false };
        if (c.description) {
          out.description = c.description;
        }
        if (Array.isArray(c.subs) && c.subs.length) {
          out.subs = JSON.parse(JSON.stringify(c.subs));
        }
        return out;
      }),
    };
  },

  /**
   * Import profiles from a file; returns the imported profiles.
   * Accepts single profiles, older multi-profile files and full backups.
   */
  async importProfiles(obj) {
    const SB = this.SB;
    let list = [];
    if (obj && Array.isArray(obj.colors)) {
      list = [obj];
    }
    else if (Array.isArray(obj?.profiles)) {
      list = obj.profiles;
    }
    else if (obj?.files?.["profiles.json"]?.profiles) {
      list = obj.files["profiles.json"].profiles;
    }
    const imported = [];
    for (const p of list) {
      const clean = this.sanitizeProfile(p);
      if (!clean) {
        continue;
      }
      clean.id = SB.uid("p");
      let name = clean.name;
      let n = 2;
      while (this.isNameTaken(name)) {
        name = clean.name + " (" + n++ + ")";
      }
      clean.name = name;
      this.data.profiles.push(clean);
      imported.push(clean);
    }
    if (imported.length) {
      await this.persist();
      this.emit("profiles");
    }
    return imported;
  },
};

// -------------------------------------------------------------------------
// Updates: uses Zotero's add-on manager and therefore the same
// update_url from manifest.json as the automatic update check.
// -------------------------------------------------------------------------
BetterAnnotations.Updates = {
  state: { status: "idle", version: null, install: null, checked: null },
  _listeners: new Set(),

  get SB() {
    return BetterAnnotations;
  },

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  },

  set(state) {
    this.state = Object.assign({ version: null, install: null, checked: this.state.checked, autoUpdate: this.state.autoUpdate }, state);
    for (const fn of [...this._listeners]) {
      try {
        fn(this.state);
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  addonManager() {
    try {
      return ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs").AddonManager;
    }
    catch (e) {
      return ChromeUtils.import("resource://gre/modules/AddonManager.jsm").AddonManager;
    }
  },

  /**
   * Does Zotero install updates of this plugin by itself? Depends on the plugin's
   * setting “Allow automatic updates” (Default/On/Off); “Default”
   * follows the general setting “Update plugins automatically”.
   */
  autoUpdateEnabled(AM, addon) {
    try {
      const v = addon.applyBackgroundUpdates;
      if (v === AM.AUTOUPDATE_DISABLE) {
        return false;
      }
      if (v === AM.AUTOUPDATE_ENABLE) {
        return true;
      }
      return AM.autoUpdateDefault !== false;
    }
    catch (e) {
      return null;
    }
  },

  /**
   * Turn on automatic updates for this plugin. If the general setting is
   * already “automatic”, “Default” is enough; otherwise “On”.
   */
  async enableAutoUpdates() {
    const AM = this.addonManager();
    const addon = await AM.getAddonByID(this.SB.id);
    if (!addon) {
      return;
    }
    addon.applyBackgroundUpdates = AM.autoUpdateDefault ? AM.AUTOUPDATE_DEFAULT : AM.AUTOUPDATE_ENABLE;
    this.set(Object.assign({}, this.state, { autoUpdate: true }));
  },

  /** Ask Zotero's add-on manager for a newer version; the result goes to this.state. */
  async check() {
    if (this.state.status === "checking" || this.state.status === "installing") {
      return this.state;
    }
    this.set({ status: "checking" });
    try {
      const AM = this.addonManager();
      const addon = await AM.getAddonByID(this.SB.id);
      if (!addon) {
        throw new Error("add-on not found");
      }
      this.state.autoUpdate = this.autoUpdateEnabled(AM, addon);
      const result = await new Promise((resolve) => {
        let available = null;
        let settled = false;
        const finish = (r) => {
          if (!settled) {
            settled = true;
            resolve(r);
          }
        };
        addon.findUpdates({
          onUpdateAvailable: (a, install) => {
            available = install;
          },
          onNoUpdateAvailable: () => {},
          onUpdateFinished: (a, error) => {
            if (error) {
              finish({ status: "error" });
            }
            else if (available) {
              finish({ status: "available", version: available.version, install: available });
            }
            else {
              finish({ status: "current" });
            }
          },
        }, AM.UPDATE_WHEN_USER_REQUESTED);
        this.SB.setTimeout(() => finish({ status: "error" }), 30000);
      });
      this.set(Object.assign(result, { checked: new Date().toISOString() }));
    }
    catch (e) {
      this.SB.logError(e);
      this.set({ status: "error" });
    }
    return this.state;
  },

  install() {
    const install = this.state.install;
    if (!install) {
      return;
    }
    const version = this.state.version;
    this.set({ status: "installing", version, install });
    try {
      install.addListener({
        onInstallEnded: () => this.set({ status: "installed", version }),
        onInstallFailed: () => this.set({ status: "error" }),
        onDownloadFailed: () => this.set({ status: "error" }),
        onInstallCancelled: () => this.set({ status: "available", version, install }),
      });
      install.install();
    }
    catch (e) {
      this.SB.logError(e);
      this.set({ status: "error" });
    }
  },
};

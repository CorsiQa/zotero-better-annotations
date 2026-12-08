/* Better Annotations – settings page
 *
 * Builds the user interface in Zotero's settings window: profile selection,
 * color list with drag and drop, color picker, save/discard, options
 * and import/export.
 */

/* global Zotero, Services, ChromeUtils, BetterAnnotations */

BetterAnnotations.Prefs = {
  init(win) {
    try {
      const doc = win.document;
      const root = doc.getElementById("bac-root");
      if (!root || root.hasAttribute("data-ready")) {
        return;
      }
      root.setAttribute("data-ready", "0");
      // Zotero loads the pane already on hover of its entry; it is built when it is shown (kit 1.3.0)
      BetterAnnotations.Kit.whenShown(root, () => {
        try {
          const pane = new BetterAnnotations.PaneController(win, doc, root);
          this.current = pane; // for debugging
          pane.start();
          // Window of the family: largest width of the page, 3/4 of the screen height (only grows), centered;
          // only while General → Settings Window is on (kit 1.8.0)
          if (BetterAnnotations.setting("fitSettingsWindow") !== false) {
            win.requestAnimationFrame(() => BetterAnnotations.Kit.fitSettingsWindow(root));
          }
        }
        catch (e) {
          BetterAnnotations.logError(e);
        }
      });
    }
    catch (e) {
      BetterAnnotations.logError(e);
    }
  },
};

BetterAnnotations.PaneController = class {
  constructor(win, doc, root) {
    this.win = win;
    this.doc = doc;
    this.root = root;
    this.SB = BetterAnnotations;
    this.Store = BetterAnnotations.Store;
    this.usage = new Map();
    this.picker = null;
    this.notice = null;
  }

  S(key, args) {
    return this.SB.S(key, args);
  }

  // -------------------------------------------------------------------
  // DOM helpers
  // -------------------------------------------------------------------

  /** HTML element: h("div", { class, text, title, style, on: {click} }, ...children) */
  h(tag, attrs, ...children) {
    const el = this.doc.createElementNS("http://www.w3.org/1999/xhtml", tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) {
        continue;
      }
      if (k === "class") {
        el.className = v;
      }
      else if (k === "text") {
        el.textContent = v;
      }
      else if (k === "style") {
        el.style.cssText = v;
      }
      else if (k === "on") {
        for (const [type, fn] of Object.entries(v)) {
          el.addEventListener(type, fn);
        }
      }
      else if (k === "value") {
        el.value = v;
      }
      else if (k === "checked") {
        el.checked = !!v;
      }
      else if (k === "disabled") {
        el.disabled = true;
      }
      else {
        el.setAttribute(k, v === true ? "" : String(v));
      }
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) {
        continue;
      }
      el.append(typeof c === "string" ? this.doc.createTextNode(c) : c);
    }
    return el;
  }

  /** Native Zotero button (XUL), matching the rest of the settings. */
  button(label, onCommand, { disabled = false, tooltip = null } = {}) {
    const b = this.doc.createXULElement("button");
    b.classList.add("bac-xbtn");
    b.setAttribute("label", label);
    if (tooltip) {
      b.setAttribute("tooltiptext", tooltip);
    }
    if (disabled) {
      b.setAttribute("disabled", "true");
    }
    b.addEventListener("command", () => onCommand());
    return b;
  }

  setDisabled(el, disabled) {
    if (disabled) {
      el.setAttribute("disabled", "true");
    }
    else {
      el.removeAttribute("disabled");
    }
  }

  checkbox(label, checked, onChange) {
    const cb = this.doc.createXULElement("checkbox");
    cb.setAttribute("label", label);
    if (checked) {
      cb.setAttribute("checked", "true");
    }
    cb.addEventListener("command", () => onChange(cb.checked ?? cb.hasAttribute("checked")));
    return cb;
  }

  /** A XUL menulist from [{ value, label }] that calls onSelect with the chosen value. */
  menulist(items, selected, onSelect) {
    const doc = this.doc;
    const ml = doc.createXULElement("menulist");
    const popup = doc.createXULElement("menupopup");
    ml.append(popup);
    for (const it of items) {
      if (it === "-") {
        popup.append(doc.createXULElement("menuseparator"));
        continue;
      }
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("label", it.label);
      mi.setAttribute("value", it.value);
      if (it.image) {
        mi.classList.add("menuitem-iconic");
        mi.setAttribute("image", it.image);
      }
      if (it.disabled) {
        mi.setAttribute("disabled", "true");
      }
      if (it.indent) {
        // Indent in the list only; the closed menu shows the name without spaces
        mi.style.paddingInlineStart = (12 + 16 * it.indent) + "px";
      }
      if (it.value === selected) {
        mi.setAttribute("selected", "true");
      }
      popup.append(mi);
    }
    ml.addEventListener("command", () => {
      const item = ml.selectedItem;
      onSelect(item ? item.getAttribute("value") : null);
    });
    this.SB.setTimeout(() => this.selectMenu(ml, selected), 0);
    return ml;
  }

  selectMenu(ml, value) {
    try {
      const item = Array.from(ml.querySelectorAll("[value]")).find(i => i.getAttribute("value") === value);
      if (item) {
        ml.selectedItem = item;
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /** Section in the style of Zotero's settings. */
  section(title, ...children) {
    const doc = this.doc;
    const box = doc.createXULElement("groupbox");
    box.classList.add("bac-section");
    const label = doc.createXULElement("label");
    label.append(this.h("h2", { text: title }));
    box.append(label, ...children);
    return box;
  }

  clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // -------------------------------------------------------------------
  // Startup and state
  // -------------------------------------------------------------------
  start() {
    this.root.setAttribute("data-ready", "1");
    this.injectStyle();
    // Opened from a document (“Manage Profiles…”): show its profile
    this._seenCurrentId = this.SB.Profiles.currentId();
    this.loadDraft(this._seenCurrentId);
    const pending = this.Store.pendingDraft;
    this.Store.pendingDraft = null;
    if (pending && pending.baseId === this.baseId) {
      this.draft = pending.draft;
      this.notice = this.S("restoredDraft");
    }
    this.render();
    this.loadUsage();
    this._unlisten = this.Store.onChange(what => this.onStoreChange(what));
    this._unlistenUpdates = this.SB.Updates.onChange(() => this.updateBadge());
    this._unlistenConflicts = this.SB.Conflicts.onChange(() => this.renderConflictWarning());
    this.checkForUpdates();
    // The selection in the main window can change while the settings are open
    let focusTimer = null;
    this.win.addEventListener("focus", (e) => {
      if (e.target !== this.win && e.target !== this.doc) {
        return;
      }
      this.win.clearTimeout(focusTimer);
      focusTimer = this.win.setTimeout(() => {
        if (!this.picker && !this.popover && !this.root.classList.contains("bac-busy")) {
          this.refreshScopes();
          // Back in the settings window: the page Profiles follows the Zotero tab chosen meanwhile
          if (this.tab === "profiles" && this.root.isConnected && this.syncShownProfile()) {
            this.render();
          }
        }
      }, 250);
    });
    // Tabs and preview stay at the top; their height can change with the width of the window
    this.win.addEventListener("resize", () => this.updateSticky());

    // Ask before the settings window closes with unsaved changes
    this.win.addEventListener("close", (e) => this.onWindowClose(e));
    // Light and dark mode: the gap around the sticky tabs has the page color as a
    // fixed value (updateSticky); it is read again after the switch
    let scheme = null;
    try {
      scheme = this.win.matchMedia("(prefers-color-scheme: dark)");
    }
    catch (e) {}
    const onScheme = () => {
      this.win.requestAnimationFrame(() => this.updateSticky());
      this.win.setTimeout(() => this.updateSticky(), 250); // Zotero may switch its colors a moment later
    };
    if (scheme) {
      scheme.addEventListener("change", onScheme);
    }
    this.win.addEventListener("unload", () => {
      if (scheme) {
        scheme.removeEventListener("change", onScheme);
      }
      this._unlisten();
      this._unlistenUpdates();
      this._unlistenConflicts();
      this.closePicker(false);
      this.closePopover();
      if (this.isDirty()) {
        this.Store.pendingDraft = { baseId: this.baseId, draft: this.clone(this.draft) };
      }
    });
  }

  onWindowClose(e) {
    if (this._closing || !this.isDirty()) {
      return;
    }
    e.preventDefault();
    const choice = this.askUnsaved();
    if (choice === 1) {
      return;
    }
    const close = () => {
      this._closing = true;
      this.win.close();
    };
    if (choice === 2) {
      this.loadDraft(this.baseId);
      close();
      return;
    }
    this.save({ rerender: false }).then((ok) => {
      if (ok) {
        close();
      }
    });
  }

  loadDraft(id) {
    const p = this.Store.getProfile(id) || this.Store.zoteroPreset();
    this.baseId = p.id;
    this.draft = this.clone(p);
    for (const c of this.draft.colors) {
      c.label = typeof c.label === "string" ? c.label : "";
      c.enabled = c.enabled !== false;
      c.description = typeof c.description === "string" ? c.description : "";
      // Subcategories (phase 6): two levels, each node with label, description and (level 2) children
      c.subs = Array.isArray(c.subs) ? c.subs : [];
      for (const s of c.subs) {
        s.description = typeof s.description === "string" ? s.description : "";
        s.subs = Array.isArray(s.subs) ? s.subs : [];
        for (const t of s.subs) {
          t.description = typeof t.description === "string" ? t.description : "";
        }
      }
    }
    this.snapshot = this.serialize(this.draft);
    this.baseClone = this.clone(this.draft);
  }

  /**
   * A description was edited in the item pane or the separate window while
   * this page has a draft of the same profile with unsaved changes (roadmap
   * test.9, 2.3): the draft takes over the new descriptions by ID, so that
   * saving the draft keeps them. Other changes of the draft stay.
   */
  mergeDescriptions() {
    const stored = this.Store.getProfile(this.baseId);
    if (!stored || !this.baseClone) {
      return false;
    }
    const desc = x => this.SB.cleanDescription(x && x.description);
    const all = (colors) => {
      const map = new Map();
      for (const c of colors || []) {
        map.set(c.id, c);
        for (const s2 of c.subs || []) {
          map.set(s2.id, s2);
          for (const t of s2.subs || []) {
            map.set(t.id, t);
          }
        }
      }
      return map;
    };
    const now = all(stored.colors);
    const base = all(this.baseClone.colors);
    const draft = all(this.draft.colors);
    let changed = false;
    for (const [id, el] of now) {
      const b = base.get(id);
      if (b && desc(b) !== desc(el)) {
        b.description = desc(el);
        if (draft.has(id)) {
          draft.get(id).description = desc(el);
        }
        changed = true;
      }
    }
    if (changed) {
      this.snapshot = this.serialize(this.baseClone);
    }
    return changed;
  }

  serialize(d) {
    const desc = x => this.SB.cleanDescription(x);
    const subs = list => (list || []).map(s => [s.id, s.label, desc(s.description), subs(s.subs)]);
    return JSON.stringify(d.colors.map(c => [c.id, c.color, c.label, c.enabled !== false, desc(c.description), subs(c.subs)]));
  }

  isDirty() {
    return this.serialize(this.draft) !== this.snapshot;
  }

  isPreset() {
    return this.Store.isPreset(this.baseId);
  }

  /** Colors in use; with “Profile per Document” only the annotations of the profile shown. */
  async loadUsage() {
    this.usage = await this.SB.Library.getColorUsage(null, this.SB.Profiles.enabled() ? this.baseId : null);
    this.updateUsage();
    if (this.recolorBox) {
      this.renderRecolor();
    }
  }

  // -------------------------------------------------------------------
  // Rendering
  // -------------------------------------------------------------------
  /** The pages of the settings, in this order (design system “Better for Zotero”, structure agreed on 2026-12-01). */
  get TABS() {
    return [["profiles", "tabProfiles"], ["display", "tabDisplay"], ["library", "tabLibrary"],
      ["general", "tabGeneral"], ["about", "tabAbout"]];
  }

  render() {
    this.closePicker(false);
    this.closePopover();
    // Font sizes of the page follow the base font of the window (A32; 1 at Zotero's 13 px)
    this.root.style.setProperty("--bac-fs", String(this.SB.Kit.fontScale(this.root.parentElement || this.root)));
    const scroller = this.pageScroller();
    const scrollTop = scroller ? scroller.scrollTop : 0;
    const style = this.root.querySelector("style");
    this.root.replaceChildren();
    if (style) {
      this.root.append(style);
    }
    const settings = this.Store.data.settings;
    this.applyMotion();

    // --- Header: name, version, update status, language, advanced settings
    this.root.append(this.renderHeader());

    // --- Pages ------------------------------------------------------------
    const tabs = this.TABS;
    if (!tabs.some(([id]) => id === this.tab)) {
      this.tab = tabs.some(([id]) => id === settings.uiTab) ? settings.uiTab : "profiles";
    }
    this.tabButtons = new Map();
    this.panels = new Map();
    const nav = this.h("div", { class: "bac-tabs", role: "tablist" });
    for (const [id, key] of tabs) {
      const b = this.h("button", {
        class: "bac-tab",
        role: "tab",
        "data-tab": id,
        on: { click: () => this.showTab(id) },
      }, this.h("span", { class: "bac-tab-label", text: this.S(key) }));
      this.tabButtons.set(id, b);
      nav.append(b);
      this.panels.set(id, this.h("div", { class: "bac-panel", role: "tabpanel", "data-tab": id }));
    }
    this.root.append(nav, ...this.panels.values());
    this.navEl = nav;
    // A line at the lower edge of the head zone while content lies below it (kit 1.5.0)
    this._stopEdge?.();
    this._stopEdge = this.SB.Kit.stickyEdge(nav);
    this.conflictEl = null;
    this.renderConflictWarning();

    this.statusEl = this.h("span", { class: "bac-status" });
    this.saveBtn = this.button(this.S("btnSave"), () => this.save());
    this.saveBtn.classList.add("bac-save");
    this.discardBtn = this.button(this.S("btnDiscard"), () => this.discard());
    // Content of the pages: content/prefs-pages.js
    for (const [id] of tabs) {
      try {
        this.renderPage(id, this.panels.get(id));
      }
      catch (e) {
        this.SB.logError(e);
        this.panels.get(id).append(this.h("div", { class: "bac-warning", text: String(e) }));
      }
    }

    // Save bar for the profile: appears on every page while there are unsaved
    // changes and stays at the bottom of the visible area
    this.actionsBar = this.h("div", { class: "bac-bar bac-savebar", role: "region", "aria-label": this.S("unsaved") },
      this.statusEl,
      this.h("span", { class: "bac-spacer" }),
      this.discardBtn,
      this.saveBtn,
    );
    this.root.append(this.actionsBar);

    // Results of actions and other one-time messages: a notification of Zotero (design system: the notice box is
    // reserved for a state of the system)
    const message = this.notice;
    this.notice = null;
    if (message) {
      // Shown at the settings window, which stays in front
      this.SB.notify(message, this.win);
    }
    this.showTab(this.tab, false);
    this.updateDirty();
    if (scroller) {
      scroller.scrollTop = scrollTop;
    }
  }

  /** Strings of a template in the current language. */
  templateText(t) {
    const SB = this.SB;
    if (t.builtin) {
      const labels = SB.S("plusLabels");
      const better = t.id === "betterstandard";
      return {
        name: SB.S(better ? "tplBetterName" : "tplPlusName"),
        description: SB.S(better ? "tplBetterDesc" : "tplPlusDesc"),
        labels: t.colors.map((c, i) => labels[i] || ""),
      };
    }
    return t.text[SB.lang] || t.text.en;
  }

  /** Template library: plugin default and ready-made profiles based on established frameworks. */
  renderLibrary() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const cards = (SB.TEMPLATES || []).map((t) => {
      const text = this.templateText(t);
      let source = S("librarySourceNone");
      if (t.builtin) {
        source = S("librarySourcePlugin");
      }
      else if (t.source) {
        source = S("librarySource", { source: t.source });
      }
      return this.h("div", { class: "bac-tpl" + (t.builtin ? " bac-tpl-builtin" : "") },
        this.h("div", { class: "bac-tpl-name", text: text.name }),
        this.h("div", { class: "bac-tpl-source", text: source }),
        this.h("div", { class: "bac-tpl-desc", text: text.description }),
        this.h("div", { class: "bac-chips" }, t.colors.map((c, i) => {
          const dot = this.h("span", { class: "bac-chip-dot" });
          dot.style.background = c;
          const label = text.labels[i];
          const description = text.descriptions && text.descriptions[i];
          return label
            ? this.h("span", { class: "bac-chip", title: description ? SB.tooltipText(label, description) : null }, dot, label)
            : this.h("span", { class: "bac-chip bac-chip-empty" }, dot, S("chipEmpty"));
        })),
        this.h("div", { class: "bac-bar bac-end bac-tpl-actions" }, this.button(S("btnUseTemplate"), () => this.useTemplate(t))),
      );
    });
    return this.h("div", { class: "bac-library bac-norow" },
      this.h("div", { class: "bac-library-title", text: S("libraryTitle") }),
      this.h("div", { class: "bac-hint", text: S("libraryIntro") + " " + S(SB.descriptionsOn() ? "libraryDescOn" : "libraryDescOff") }),
      this.h("div", { class: "bac-tpl-grid" }, cards),
      this.h("div", { class: "bac-bar bac-community" },
        this.h("span", { class: "bac-hint bac-grow", text: S("libraryCommunity") }),
        this.button(S("btnCommunity"), () => {}, { disabled: true, tooltip: S("comingSoonTip") }),
      ),
    );
  }

  uniqueProfileName(base) {
    let name = base;
    let n = 2;
    while (this.Store.isNameTaken(name)) {
      name = base + " " + n++;
    }
    return name;
  }

  async useTemplate(t) {
    const SB = this.SB;
    const text = this.templateText(t);
    if (!(await this.resolveUnsaved())) {
      return;
    }
    const name = this.promptName(this.S("dlgTemplateTitle"), this.S("dlgNameText"), this.uniqueProfileName(text.name));
    if (!name) {
      return;
    }
    // Descriptions of the labels come along (shown once descriptions are on: Profiles → Labels)
    const colors = t.colors.map((color, i) => ({
      id: SB.uid("c"), color, label: text.labels[i] || "", enabled: true,
      description: (text.descriptions && text.descriptions[i]) || "",
    }));
    try {
      const saved = await this.own(() => this.Store.saveProfile({ id: SB.uid("p"), name, colors }));
      await this.afterNewProfile(saved);
      this.loadDraft(saved.id);
      this.libraryOpen = false;
      this.render();
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  /** Header with icon, name, version, update status and language selection. */
  renderHeader() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const icon = this.h("img", { class: "bac-logo", src: SB.rootURI + "content/icons/icon.svg", alt: "" });
    this.badge = this.h("span", { class: "bac-badge" });
    this.updateBtn = this.button(S("btnCheckUpdates"), () => this.onUpdateButton());
    const languageMenu = this.menulist(
      SB.LANGUAGES.map(([value, label]) => ({ value, label: value === "auto" ? S("langAuto") : label })),
      this.Store.data.settings.language || "auto",
      lang => this.onLanguage(lang),
    );
    languageMenu.classList.add("bac-lang");
    languageMenu.setAttribute("tooltiptext", S("infoGeneral"));
    const header = this.h("div", { class: "bac-header" },
      icon,
      this.h("div", { class: "bac-head-main" },
        this.h("div", { class: "bac-head-title" },
          this.h("span", { class: "bac-name", text: S("pluginName") }),
          this.h("span", { class: "bac-version", text: "v" + (SB.version || "?") }),
          this.badge,
          this.info(S("infoUpdates")),
        ),
        this.h("div", { class: "bac-tagline", text: S("tagline") }),
        this.updateHint = this.h("div", { class: "bac-update-hint", hidden: true },
          this.updateHintText = this.h("span"),
          this.h("div", { class: "bac-bar bac-end" },
            this.button(S("btnEnableAutoUpdates"), () => this.onEnableAutoUpdates())),
        ),
      ),
      this.h("div", { class: "bac-head-side" },
        this.updateBtn,
        // The explanation is short: a tooltip on the globe and the menu instead of an “i”
        this.h("div", { class: "bac-lang-row", title: S("infoGeneral") }, this.globeIcon(), languageMenu),
        this.advancedToggle(),
      ),
    );
    this.updateBadge();
    return header;
  }

  globeIcon() {
    const svg = this.SB.Icons.make(this.doc, "globe", 14);
    svg.setAttribute("class", "bac-globe");
    return svg;
  }

  /**
   * Card: a head (light gray) with title, optional “i” and a short
   * description, and a body whose rows are separated by lines across the
   * whole width. Hints (.bac-hint) belong to the row above them.
   */
  card(title, infoText, description, ...children) {
    const titleRow = this.h("div", { class: "bac-card-title" }, this.h("h3", { text: title }), infoText ? this.info(infoText) : null);
    const head = this.h("div", { class: "bac-card-head" }, titleRow,
      description ? this.h("div", { class: "bac-card-desc", text: description }) : null);
    const body = this.h("div", { class: "bac-card-body" });
    for (const child of children.flat().filter(Boolean)) {
      // Plain boxes that a render function fills later
      if (child.localName === "div" && !child.className) {
        child.classList.add("bac-box");
      }
      body.append(this.asRow(child));
    }
    const card = this.h("section", { class: "bac-card" }, head, body);
    card.dataset.title = title;
    this.syncCardBody(card);
    return card;
  }

  /** Hide the body of a card that has nothing to show (e.g. a function that is off). */
  syncCardBody(card) {
    const body = card && card.querySelector(":scope > .bac-card-body");
    if (!body) {
      return;
    }
    const empty = ![...body.children].some(c => !c.hidden && !(c.classList.contains("bac-box") && !c.childElementCount));
    body.hidden = empty;
    card.classList.toggle("bac-card-nobody", empty);
  }

  /**
   * On/off switch in the head of the card that contains `box`. A card that is
   * off is shown muted; its options are hidden.
   */
  setCardSwitch(box, on, label, onChange) {
    const card = box.closest(".bac-card");
    if (!card) {
      return;
    }
    const titleRow = card.querySelector(".bac-card-title");
    const title = titleRow.querySelector("h3");
    if (title && !title.id) {
      title.id = this.SB.uid("bac-h");
    }
    titleRow.querySelector(".bac-switch")?.remove();
    if (!titleRow.querySelector(".bac-title-gap")) {
      titleRow.append(this.h("span", { class: "bac-title-gap" }));
    }
    const sw = this.h("button", {
      class: "bac-switch",
      role: "switch",
      "aria-checked": on ? "true" : "false",
      "aria-label": label,
      "aria-describedby": title ? title.id : null,
      title: label,
      on: { click: () => onChange(!on) },
    }, this.h("span", { class: "bac-switch-knob", "aria-hidden": "true" }));
    titleRow.append(sw);
    card.classList.toggle("bac-card-off", !on);
  }

  /** Replace the content of a box; empty entries (null, false) are left out. */
  fill(box, ...children) {
    box.replaceChildren(...children.flat().filter(Boolean).map(c => this.asRow(c)));
    const card = box.closest(".bac-card");
    this.syncCardBody(card);
    if (card) {
      this.applyAdvancedMode(card);
      this.refreshResets();
    }
  }

  /**
   * A row of a card is always a block: Zotero's XUL checkboxes and buttons
   * keep the width of their text, so their line would end there.
   */
  asRow(el) {
    const name = el && el.localName;
    if (name === "checkbox" || name === "button" || name === "menulist") {
      return this.h("div", { class: "bac-optrow" }, el);
    }
    return el;
  }

  /** Part of a card with a heading; title may be [title, text of an “i”]. */
  subsection(title, ...children) {
    const [text, info] = Array.isArray(title) ? title : [title, null];
    return this.h("div", { class: "bac-subsec" },
      text ? this.h("div", { class: "bac-subhead-row" }, this.h("h4", { class: "bac-subhead", text }), info ? this.info(info) : null) : null,
      ...children);
  }

  /** Row with a label on the left and its control on the right; info: text of a small “i”. */
  field(label, control, info) {
    return this.h("div", { class: "bac-field" },
      this.h("span", { class: "bac-field-label" }, this.h("label", { text: label }), info ? this.info(info) : null),
      control);
  }

  /**
   * Number with − and + (instead of the system's spin buttons): a field for
   * typing, arrow keys and the two buttons.
   */
  stepper(value, min, max, label, onChange, fallback, step = 1) {
    let current = Number(value);
    const input = this.h("input", {
      class: "bac-step-val",
      type: "text",
      inputmode: "numeric",
      role: "spinbutton",
      "aria-label": String(label || "").replace(/:\s*$/, ""),
      "aria-valuemin": String(min),
      "aria-valuemax": String(max),
    });
    // Drawn signs: text glyphs sit on the baseline, not in the middle
    const sign = (plus) => {
      const NS = "http://www.w3.org/2000/svg";
      const svg = this.doc.createElementNS(NS, "svg");
      svg.setAttribute("width", "10");
      svg.setAttribute("height", "10");
      svg.setAttribute("viewBox", "0 0 10 10");
      svg.setAttribute("aria-hidden", "true");
      const p = this.doc.createElementNS(NS, "path");
      p.setAttribute("d", plus ? "M1.5 5h7M5 1.5v7" : "M1.5 5h7");
      p.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.2;stroke-linecap:round");
      svg.append(p);
      return svg;
    };
    const dec = this.h("button", { class: "bac-step-btn", tabindex: "-1", "aria-hidden": "true" }, sign(false));
    const inc = this.h("button", { class: "bac-step-btn", tabindex: "-1", "aria-hidden": "true" }, sign(true));
    const show = () => {
      input.value = String(current);
      input.setAttribute("aria-valuenow", String(current));
      dec.disabled = current <= min;
      inc.disabled = current >= max;
    };
    const commit = (v) => {
      const next = this.Store.clampInt(v, min, max, fallback !== undefined ? fallback : min);
      const changed = next !== current;
      current = next;
      show();
      if (changed) {
        onChange(current);
      }
    };
    dec.addEventListener("click", () => commit(current - step));
    inc.addEventListener("click", () => commit(current + step));
    input.addEventListener("change", () => commit(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        commit(current + (e.key === "ArrowUp" ? step : -step));
      }
      else if (e.key === "Enter") {
        commit(input.value);
      }
    });
    show();
    return this.h("div", { class: "bac-stepper" }, dec, input, inc);
  }

  /** One sentence below an option. */
  hint(text) {
    return this.h("div", { class: "bac-hint", text });
  }

  // -------------------------------------------------------------------
  // Building blocks of the design system “Better for Zotero”
  // (adapted from Better Tabs, content/prefs-ui.js and prefs-pages.js,
  // commit 6f3538e; prefix btabs → bac)
  // -------------------------------------------------------------------

  /**
   * Save one setting. rerender: build the page again (for options that show
   * or hide other options); otherwise only the resets follow.
   */
  async setKey(key, value, { rerender = false } = {}) {
    try {
      await this.own(() => this.Store.setSetting(key, value));
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
      return;
    }
    if (rerender) {
      this.render();
      return;
    }
    this.refreshResets();
  }

  /** Mark a control with the keys of the settings it changes (for the advanced mode and the dot). */
  keyed(el, ...keys) {
    if (el && el.dataset) {
      el.dataset.bacKeys = keys.join(" ");
    }
    return el;
  }

  /** Joined buttons for a choice of two to four short values; items: [{ value, label, tooltip }]. */
  segments(items, selected, onSelect, label) {
    const box = this.h("span", { class: "bac-segs", role: "radiogroup", "aria-label": label || null });
    const buttons = items.map(it => this.h("button", {
      class: "bac-seg" + (it.value === selected ? " bac-seg-on" : ""),
      role: "radio",
      "aria-checked": it.value === selected ? "true" : "false",
      title: it.tooltip || null,
      "data-value": it.value,
      on: {
        click: () => {
          for (const b of buttons) {
            const on = b.getAttribute("data-value") === it.value;
            b.classList.toggle("bac-seg-on", on);
            b.setAttribute("aria-checked", on ? "true" : "false");
          }
          onSelect(it.value);
        },
      },
    }, it.label));
    box.append(...buttons);
    return box;
  }

  /** Segments for a setting. */
  seg(key, items, { rerender = false, label = null } = {}) {
    return this.keyed(this.segments(items, this.SB.setting(key), v => this.setKey(key, v, { rerender }), label), key);
  }

  /** Checkbox for a setting, optionally with an “i”. */
  check(key, labelKey, { rerender = false, info = null, after = null } = {}) {
    const cb = this.checkbox(this.S(labelKey), this.SB.setting(key) === true, async (v) => {
      await this.setKey(key, v, { rerender });
      if (after) {
        after(v);
      }
    });
    return this.keyed(info ? this.h("span", { class: "bac-check-info" }, cb, this.info(info)) : cb, key);
  }

  /** Row with a number field for a setting (a whole number in a small range). */
  number(key, labelKey, { info = null, after = null, min = null, max = null, step = 1, value = null } = {}) {
    const rule = this.SB.SCHEMA[key];
    const lo = min !== null ? min : rule.min;
    const hi = max !== null ? max : rule.max;
    return this.keyed(this.field(this.S(labelKey), this.stepper(value !== null ? value : this.SB.setting(key), lo, hi, this.S(labelKey),
      v => this.setKey(key, v).then(() => after && after(v)), rule.def || lo, step), info), key);
  }

  /**
   * Block “Advanced” at the end of a card or of a part of a card: fine
   * values and rare variants (keys with advanced: true in SB.SCHEMA). Shown
   * only while “Show advanced settings” is on.
   */
  advanced(...rows) {
    const list = rows.flat().filter(Boolean);
    if (!list.length) {
      return null;
    }
    const el = this.subsection([this.S("tabAdvanced"), this.S("infoAdvancedBlock")], ...list);
    el.classList.add("bac-adv");
    return el;
  }

  /**
   * Basic mode (switch “Show advanced settings” off): only visibility
   * changes, never a value. Hidden are the blocks “Advanced”, rows of
   * advanced settings and cards whose settings are all advanced. With the
   * advanced settings shown, these are set apart by a line at their start.
   */
  applyAdvancedMode(scope) {
    const SB = this.SB;
    const basic = !SB.setting("uiAdvanced");
    const advKey = k => !!(SB.SCHEMA[k] && SB.SCHEMA[k].advanced);
    const hide = el => el.classList.add("bac-adv-hidden");
    const cards = scope.classList && scope.classList.contains("bac-card") ? [scope] : [...scope.querySelectorAll(".bac-card")];
    for (const card of cards) {
      card.querySelectorAll(":scope > .bac-card-head .bac-card-dot").forEach(d => d.remove());
      const cardKeys = card.bacCardKeys || [];
      if (cardKeys.length && cardKeys.every(advKey)) {
        card.classList.toggle("bac-adv-hidden", basic);
        card.classList.toggle("bac-adv-card", !basic);
        continue;
      }
      for (const el of card.querySelectorAll("[data-bac-keys]")) {
        const keys = el.dataset.bacKeys.split(" ").filter(Boolean);
        if (el.closest(".bac-adv") || !keys.length || !keys.every(advKey)) {
          continue;
        }
        const row = el.closest(".bac-field") || el;
        if (basic) {
          hide(row);
        }
        else {
          row.classList.add("bac-adv-row");
        }
      }
      if (!basic) {
        continue;
      }
      card.querySelectorAll(".bac-adv").forEach(hide);
      // Containers whose rows are all hidden, the innermost first
      const boxes = [...card.querySelectorAll(".bac-checks, .bac-optrow, .bac-subsec, .bac-box")].reverse();
      for (const box of boxes) {
        const rows = [...box.children].filter(c => !c.classList.contains("bac-subhead-row") && !c.classList.contains("bac-hint"));
        if (rows.length && rows.every(c => c.classList.contains("bac-adv-hidden"))) {
          hide(box);
        }
      }
      this.markHiddenChanges(card);
      this.syncCardBody(card);
    }
  }

  /**
   * Basic mode: a dot in the head of a card whose hidden advanced settings
   * differ from their defaults; not while the function of the card is off.
   */
  markHiddenChanges(card) {
    const SB = this.SB;
    const sw = card.bacSwitchKey;
    if (sw && SB.setting(sw) !== true) {
      return;
    }
    const keys = new Set((card.bacCardKeys || []).filter(k => SB.SCHEMA[k] && SB.SCHEMA[k].advanced));
    for (const el of card.querySelectorAll(".bac-adv-hidden[data-bac-keys], .bac-adv-hidden [data-bac-keys]")) {
      el.dataset.bacKeys.split(" ").filter(Boolean).forEach(k => keys.add(k));
    }
    if (![...keys].some(k => this.changed(k))) {
      return;
    }
    const row = card.querySelector(":scope > .bac-card-head > .bac-card-title");
    if (!row) {
      return;
    }
    const tip = this.S("advHiddenChangedCard");
    const dot = this.h("span", { class: "bac-adv-dot bac-card-dot", title: tip, "aria-label": tip, role: "img" });
    const anchor = row.querySelector(":scope > .bac-title-gap, :scope > .bac-card-reset, :scope > .bac-switch");
    anchor ? anchor.before(dot) : row.append(dot);
  }

  /** Whether a setting differs from its default. */
  changed(key) {
    const s = this.Store.data.settings;
    return JSON.stringify(key in s ? s[key] : this.SB.SCHEMA[key].def) !== JSON.stringify(this.SB.SCHEMA[key].def);
  }

  /** Whether an advanced setting differs from its default (dot at the switch in the header). */
  hiddenChanges() {
    const SB = this.SB;
    return Object.entries(SB.SCHEMA).some(([k, rule]) => rule.advanced && this.changed(k)
      && !(this.constructor.GATES[k] && SB.setting(this.constructor.GATES[k]) !== true));
  }

  /** Advanced settings that only act while a function is on: they do not count while it is off. */
  static get GATES() {
    return { hideProfileTags: "profilesPerDocument", profileTagColor: "profilesPerDocument", statsSharedHint: "showToolbarButton",
      panelSharedHint: "showItemPaneSection", sidenavPlacement: "showItemPaneSection", tagPrefix: "tagsEnabled" };
  }

  /** Switch in the header: show the advanced settings or only the basic ones. */
  advancedToggle() {
    const on = !!this.SB.setting("uiAdvanced");
    const label = this.h("span", { class: "bac-adv-label", id: this.SB.uid("bac-adv") }, this.S("optShowAdvanced"));
    const dot = !on && this.hiddenChanges();
    return this.h("div", { class: "bac-adv-toggle", title: this.S("infoShowAdvanced") + (dot ? "\n\n" + this.S("advHiddenChanged") : "") },
      label,
      dot ? this.h("span", { class: "bac-adv-dot", role: "img", "aria-label": this.S("advHiddenChanged") }) : null,
      this.h("button", {
        class: "bac-switch",
        role: "switch",
        "aria-checked": on ? "true" : "false",
        "aria-labelledby": label.id,
        on: { click: () => this.setKey("uiAdvanced", !on, { rerender: true }) },
      }, this.h("span", { class: "bac-switch-knob", "aria-hidden": "true" })));
  }

  /**
   * ↺ in the head of a card: resets its settings. keys: the settings of the
   * card; switchKey: its on/off switch. A switch that changes the library
   * when it changes (dataSwitch) is never reset by ↺ or the page reset; only
   * its options are (decision of 2026-12-01).
   */
  withReset(card, keys, { switchKey = null, dataSwitch = false } = {}) {
    const resettable = keys.filter(k => !(dataSwitch && k === switchKey));
    card.bacCardKeys = keys;
    card.bacSwitchKey = switchKey;
    for (const k of resettable) {
      this._pageKeys && this._pageKeys.add(k);
    }
    const row = card.querySelector(":scope > .bac-card-head > .bac-card-title");
    if (!row.querySelector(".bac-title-gap")) {
      row.append(this.h("span", { class: "bac-title-gap" }));
    }
    const title = card.dataset.title;
    const tip = this.S(dataSwitch ? "btnResetCardOptions" : "btnResetCard", { title });
    const NS = "http://www.w3.org/2000/svg";
    const svg = this.doc.createElementNS(NS, "svg");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    const path = this.doc.createElementNS(NS, "path");
    path.setAttribute("d", "M3.5 8a4.5 4.5 0 1 0 1.3-3.2M3.5 2.5v2.8h2.8");
    path.setAttribute("style", "fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round");
    svg.append(path);
    const btn = this.h("button", {
      class: "bac-card-reset",
      title: tip,
      "aria-label": tip,
      on: { click: () => this.resetSettings(resettable) },
    }, svg);
    btn.bacKeys = resettable;
    btn.bacSwitchKey = dataSwitch ? null : switchKey;
    btn.bacCard = card;
    const sw = row.querySelector(":scope > .bac-switch");
    sw ? sw.before(btn) : row.append(btn);
    this.refreshReset(btn);
    return card;
  }

  async resetSettings(keys) {
    await this.own(() => this.Store.resetKeys(keys));
    // Tag colors follow their setting
    if (keys.includes("profileTagColor") && this.SB.Profiles.enabled()) {
      await this.SB.Profiles.syncTagColors().catch(e => this.SB.logError(e));
    }
    this.render();
  }

  /** ↺ shows only while a setting of its card differs from the default; options of a function that is off do not count. */
  refreshReset(btn) {
    const SB = this.SB;
    const card = btn.bacCard;
    const sw = card && card.bacSwitchKey;
    const off = sw && SB.setting(sw) !== true;
    const keys = off ? btn.bacKeys.filter(k => k === sw) : btn.bacKeys;
    btn.hidden = !keys.some(k => this.changed(k));
  }

  refreshResets() {
    if (!this.root) {
      return;
    }
    for (const el of this.root.querySelectorAll(".bac-card-reset")) {
      this.refreshReset(el);
    }
    for (const el of this.root.querySelectorAll(".bac-page-reset > button")) {
      this.setDisabled(el, !el.bacKeys.some(k => this.changed(k)));
    }
  }

  /**
   * Keys that “Reset All Settings…” returns to their defaults: every setting
   * of the pages, also the advanced ones. Not: internal values and states of
   * views outside the settings, and the switches that change the library
   * (design system 1.8, card “Reset”).
   */
  resetAllKeys() {
    const keep = new Set(["tagsEnabled", "profilesPerDocument", "subsEnabled"]);
    return Object.entries(this.SB.SCHEMA).filter(([k, r]) => !r.internal && !r.view && !keep.has(k)).map(([k]) => k);
  }

  /** Reset all settings after a question; with a full backup first if wanted. */
  async resetAll() {
    const S = (k, a) => this.S(k, a);
    const ps = Services.prompt;
    const flags = ps.BUTTON_POS_0 * ps.BUTTON_TITLE_IS_STRING + ps.BUTTON_POS_1 * ps.BUTTON_TITLE_IS_STRING
      + ps.BUTTON_POS_2 * ps.BUTTON_TITLE_IS_STRING + ps.BUTTON_POS_1_DEFAULT;
    const title = S("btnResetAll").replace("…", "");
    const choice = ps.confirmEx(this.win, title, S("resetAllConfirm"), flags,
      S("btnResetShort"), S("dlgCancel"), S("resetAllBackup"), null, {});
    if (choice === 1) {
      return;
    }
    if (choice === 2 && !(await this.saveFullBackup())) {
      return;
    }
    await this.resetSettings(this.resetAllKeys());
    this.notice = S("resetAllDone");
    this.render();
  }

  /** Footer of a function page: resets all its settings after a question. */
  pageResetRow(pageTitle) {
    const keys = [...(this._pageKeys || [])];
    if (!keys.length) {
      return null;
    }
    const button = this.button(this.S("btnResetPage"), () => {
      if (this.confirmAction(this.S("btnResetPage").replace("…", ""), this.S("resetPageConfirm", { page: pageTitle }), this.S("btnResetShort"))) {
        this.resetSettings(keys);
      }
    });
    button.bacKeys = keys;
    this.setDisabled(button, !keys.some(k => this.changed(k)));
    return this.h("div", { class: "bac-page-reset" }, button);
  }

  /** One slider with a number field and its unit (a duration, a width, a strength). */
  rangeSingle(key, { step = 1, unit = "", label = null } = {}) {
    const rule = this.SB.SCHEMA[key];
    let value = this.SB.setting(key);
    const input = this.h("input", {
      type: "range", class: "bac-range-input", min: String(rule.min), max: String(rule.max), step: String(step),
      value: String(value), "aria-label": label || key,
    });
    const fillEl = this.h("span", { class: "bac-range-fill" });
    const track = this.h("div", { class: "bac-range" }, this.h("span", { class: "bac-range-track" }), fillEl, input);
    const paint = () => {
      fillEl.style.insetInlineStart = "0%";
      fillEl.style.insetInlineEnd = (100 - ((value - rule.min) / (rule.max - rule.min)) * 100) + "%";
    };
    let timer = null;
    const stepEl = this.stepper(value, rule.min, rule.max, label || key, (v) => {
      value = v;
      input.value = String(v);
      paint();
      this.setKey(key, v);
    }, rule.def, step);
    input.addEventListener("input", () => {
      value = Number(input.value);
      const field = stepEl.querySelector(".bac-step-val");
      if (field) {
        field.value = String(value);
      }
      paint();
      this.win.clearTimeout(timer);
      timer = this.win.setTimeout(() => this.setKey(key, value), 60);
    });
    input.addEventListener("change", () => this.win.setTimeout(() => this.refreshStepper(stepEl, value, rule.min, rule.max), 0));
    paint();
    return this.keyed(this.h("div", { class: "bac-rangepair" }, track,
      this.h("span", { class: "bac-range-end" }, stepEl, unit ? this.h("span", { class: "bac-range-unit", text: unit }) : null)), key);
  }

  /** State of the − and + buttons of a number field after a change from outside. */
  refreshStepper(el, value, min, max) {
    const [dec, inc] = el.querySelectorAll(".bac-step-btn");
    if (dec && inc) {
      dec.disabled = value <= min;
      inc.disabled = value >= max;
    }
  }

  /** Animations of the settings page: duration from “Timing and Animations”, none when they are off. */
  applyMotion() {
    const ms = this.SB.animationMs(this.win);
    this.root.style.setProperty("--bac-anim", ms + "ms");
    this.root.classList.toggle("bac-nomotion", !ms);
  }

  /** The element of the settings window that scrolls. */
  pageScroller() {
    let el = this.root.parentElement;
    while (el) {
      const cs = this.win.getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight) {
        return el;
      }
      el = el.parentElement;
    }
    return null;
  }

  /** The page tabs stay at the top (sticky); the gap below them has the color of the page. */
  updateSticky() {
    try {
      if (!this.navEl || !this.root.isConnected) {
        return;
      }
      const cs = this.win.getComputedStyle(this.navEl);
      this.root.style.setProperty("--bac-nav-h", (this.navEl.offsetHeight + (parseFloat(cs.marginBottom) || 0)) + "px");
      // Background of the page: the first element above the root with a color of its own
      for (let el = this.root.parentElement; el; el = el.parentElement) {
        const bg = this.win.getComputedStyle(el).backgroundColor;
        if (bg && bg !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(bg)) {
          this.root.style.setProperty("--bac-page", bg);
          break;
        }
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /** Bottom edge of what stays at the top of the page (the tabs). */
  stickyBottom() {
    const scroller = this.pageScroller();
    const top = scroller ? scroller.getBoundingClientRect().top : 0;
    return top + (parseFloat(this.root.style.getPropertyValue("--bac-nav-h")) || 0);
  }

  /**
   * Light up a card once (outline in the accent color, head tinted, 2.6 s,
   * no movement). The class goes when its animation ends or is cancelled.
   */
  flashCard(card) {
    for (const el of this.root.querySelectorAll(".bac-flash")) {
      el.classList.remove("bac-flash");
    }
    const done = (e) => {
      if (e && e.target !== card) {
        return;
      }
      card.classList.remove("bac-flash");
      card.removeEventListener("animationend", done);
      card.removeEventListener("animationcancel", done);
    };
    card.addEventListener("animationend", done);
    card.addEventListener("animationcancel", done);
    card.classList.add("bac-flash");
    this.win.setTimeout(() => done(), 2800);
  }

  /** Go to a card: switch the page, scroll there, light the card up. */
  goToCard(tab, titleKey) {
    if (this.tab !== tab) {
      this.showTab(tab);
    }
    const title = this.S(titleKey);
    const card = [...this.panels.get(tab).querySelectorAll(".bac-card")].find(c => c.dataset.title === title);
    if (!card) {
      return;
    }
    const scroller = this.pageScroller();
    const delta = card.getBoundingClientRect().top - (this.stickyBottom() + 10);
    const behavior = this.SB.animationMs(this.win) ? "smooth" : "auto";
    if (scroller) {
      scroller.scrollBy({ top: delta, behavior });
    }
    else {
      card.scrollIntoView({ block: "center", behavior });
    }
    this.win.clearTimeout(this._flashTimer);
    this._flashTimer = this.win.setTimeout(() => this.tab === tab && this.flashCard(card), behavior === "smooth" ? 380 : 0);
  }

  /** Small “i” that shows an explanation on hover or focus. */
  info(text) {
    const pop = this.h("span", { class: "bac-info-pop", role: "tooltip" },
      String(text).split("\n\n").map(par => this.h("span", { class: "bac-info-par", text: par })));
    const icon = this.h("span", {
      class: "bac-info",
      tabindex: "0",
      role: "button",
      "aria-label": this.S("infoTitle"),
    }, "i", pop);
    // Fixed positioning keeps the box inside the visible settings area, so
    // neither Zotero's navigation on the left nor scroll containers cut it off.
    const place = () => {
      const margin = 8;
      const rootRect = this.root.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();
      const viewWidth = this.win.innerWidth;
      const viewHeight = this.win.innerHeight;
      const minLeft = Math.max(rootRect.left, 0) + margin;
      const maxRight = Math.min(rootRect.right, viewWidth) - margin;
      const width = Math.max(200, Math.min(330, maxRight - minLeft));
      const left = Math.min(Math.max(iconRect.left - 10, minLeft), maxRight - width);
      Object.assign(pop.style, { position: "fixed", width: width + "px", left: left + "px", top: (iconRect.bottom + 7) + "px", right: "auto" });
      // Above the icon if there is not enough room below
      const height = pop.offsetHeight || 0;
      if (iconRect.bottom + 7 + height > viewHeight - margin && iconRect.top - 7 - height > margin) {
        pop.style.top = (iconRect.top - 7 - height) + "px";
      }
    };
    icon.addEventListener("mouseenter", place);
    icon.addEventListener("focus", place);
    return icon;
  }

  /**
   * The card Profile shows the profile of the selected Zotero tab: the
   * document's profile in a reader tab, else the active one (roadmap test.9,
   * 1.4). Not while a draft has unsaved changes.
   */
  syncShownProfile() {
    try {
      const id = this.SB.Profiles.currentId();
      // Only when the profile of the document changed meanwhile (beta.4-test.6): a profile the user
      // chose or just made here stays shown, also after a dialog gave the focus back to the window
      if (id === this._seenCurrentId) {
        return false;
      }
      this._seenCurrentId = id;
      if (!id || id === this.baseId || this.isDirty()) {
        return false;
      }
      this.loadDraft(id);
      return true;
    }
    catch (e) {
      this.SB.logError(e);
      return false;
    }
  }

  showTab(id, persist = true) {
    if (id === "profiles" && this.tab !== "profiles" && persist && this.syncShownProfile()) {
      this.tab = id;
      this.render();
      return;
    }
    this.tab = id;
    for (const [key, panel] of this.panels) {
      panel.hidden = key !== id;
      this.tabButtons.get(key).classList.toggle("bac-tab-on", key === id);
      this.tabButtons.get(key).setAttribute("aria-selected", key === id ? "true" : "false");
    }
    this.win.requestAnimationFrame(() => {
      this.updateSticky();
      if (id === "profiles") {
        this.layoutIndents();
      }
    });
    if (persist && this.Store.data.settings.uiTab !== id) {
      this.own(() => this.Store.setSetting("uiTab", id));
    }
  }

  openURL(url) {
    try {
      Zotero.launchURL(url);
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  // --- Updates ---------------------------------------------------------
  updateBadge() {
    if (!this.badge) {
      return;
    }
    const S = (k, a) => this.S(k, a);
    const st = this.SB.Updates.state;
    const map = {
      idle: ["", ""],
      checking: [S("upChecking"), "busy"],
      current: [S("upCurrent"), "ok"],
      available: [S("upAvailable", { v: st.version }), "warn"],
      error: [S("upError"), "err"],
      installing: [S("upInstalling"), "busy"],
      installed: [S("upInstalled"), "ok"],
    };
    const [text, kind] = map[st.status] || map.idle;
    this.badge.textContent = text;
    this.badge.className = "bac-badge" + (kind ? " bac-badge-" + kind : "");
    this.badge.hidden = !text;
    if (st.status === "error") {
      this.badge.setAttribute("title", S("upErrorTip"));
    }
    else {
      this.badge.removeAttribute("title");
    }
    if (this.updateHint) {
      // Notice when Zotero does not install the update by itself
      const show = st.status === "available" && st.autoUpdate === false;
      this.updateHint.hidden = !show;
      this.updateHintText.textContent = show ? S("upAutoOffHint", { v: st.version }) : "";
    }
    if (this.updateBtn) {
      this.updateBtn.setAttribute("label", st.status === "available" ? S("btnInstallUpdate") : S("btnCheckUpdates"));
      this.setDisabled(this.updateBtn, st.status === "checking" || st.status === "installing" || st.status === "installed");
    }
  }

  /**
   * Check for updates when the settings open. If automatic updates are
   * allowed, the plugin installs a found update right away, as Zotero's
   * add-on manager does. Unsaved changes take precedence: then the
   * “Install Update” button is shown instead.
   */
  async checkForUpdates() {
    const U = this.SB.Updates;
    const st = U.state.status === "idle" ? await U.check() : U.state;
    if (st.status === "available" && st.autoUpdate === true && !this.isDirty()) {
      U.install();
    }
  }

  async onEnableAutoUpdates() {
    try {
      await this.SB.Updates.enableAutoUpdates();
      this.notice = this.S("upAutoEnabled");
      this.render();
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  onUpdateButton() {
    const U = this.SB.Updates;
    if (U.state.status === "available") {
      U.install();
    }
    else {
      U.check();
    }
  }

  /** Mark own changes to the store so that the observer ignores them. */
  async own(fn) {
    this._self = (this._self || 0) + 1;
    try {
      return await fn();
    }
    finally {
      this._self--;
    }
  }

  /** React to changes made elsewhere (reader, item pane) unless this page made them. */
  onStoreChange(what) {
    if (this._self) {
      return;
    }
    // Changed in a context menu (toolbar button, section header)
    if (what === "settings") {
      if (this.toolbarBox && this.toolbarBox.isConnected) {
        this.renderToolbarCard();
      }
      if (this.sectionBox && this.sectionBox.isConnected) {
        this.renderSectionCard();
      }
      this.refreshResets();
      }
    // A description was edited elsewhere with a draft pending here: the draft takes it over
    if (what === "profiles" && this.isDirty() && this.mergeDescriptions()) {
      if (this.listEl) {
        this.renderList();
        this.updateDirty();
      }
      return;
    }
    // A description was edited elsewhere (separate window): take it over if nothing is pending here
    if (what === "profiles" && !this.isDirty() && this.Store.getProfile(this.baseId)
      && this.serialize(this.Store.getProfile(this.baseId)) !== this.snapshot) {
      this.loadDraft(this.baseId);
      if (this.listEl) {
        this.renderList();
        this.updateDirty();
      }
      return;
    }
    // Without “Profile per Document” the settings show the active profile, as in the reader
    if (what === "active" && !this.SB.Profiles.enabled() && this.Store.data.activeProfileId !== this.baseId) {
      if (this.isDirty()) {
        this.notice = this.S("externalSwitch", { name: this.SB.Profiles.name(this.Store.data.activeProfileId) });
      }
      else {
        this.loadDraft(this.Store.data.activeProfileId);
      }
      this.render();
      return;
    }
    if (what === "active" && this.SB.Profiles.enabled()) {
      this.syncDefaultMenus(this.SB.Profiles.defaultId());
    }
    // With it, the profile shown here is only for editing; other changes concern the document profiles
    if ((what === "active" || what === "rules" || what === "profiles") && this.docProfileBox && this.docProfileBox.isConnected) {
      this.renderDocProfiles();
    }
  }

  /** Color swatch as an image for XUL menu items. */
  swatchImage(color) {
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect x='1' y='1' width='14' height='14' rx='3' fill='"
      + color + "' stroke='" + this.SB.Design.UI.swatchLine + "'/></svg>";
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  // -------------------------------------------------------------------
  // Tags, recoloring, backups, history
  // -------------------------------------------------------------------
  get Library() {
    return this.SB.Library;
  }

  async onTagsToggle(value) {
    if (value) {
      if (!this.confirmAction(this.S("dlgEnableTagsTitle"), this.S("dlgEnableTagsText"), this.S("dlgEnable"))) {
        this.renderTags();
        return;
      }
      await this.Library.ensureColorCache();
    }
    await this.own(() => this.Store.setSetting("tagsEnabled", value));
    this.renderTags();
  }

  // --- Profile per document: default profile and collection rules -----

  /** All collections for a menu: library names as headers, subcollections indented. */
  collectionItems() {
    const items = [];
    let libraries = [];
    try {
      libraries = Zotero.Libraries.getAll().filter(l => l.libraryType === "user" || l.libraryType === "group");
    }
    catch (e) {
      this.SB.logError(e);
    }
    for (const lib of libraries) {
      let colls = [];
      try {
        colls = Zotero.Collections.getByLibrary(lib.libraryID, true);
      }
      catch (e) {}
      if (!colls.length) {
        continue;
      }
      if (items.length) {
        items.push("-");
      }
      items.push({ value: "lib-" + lib.libraryID, label: lib.name, disabled: true });
      for (const c of colls) {
        items.push({ value: lib.libraryID + "/" + c.key, label: c.name, indent: (c.level || 0) + 1 });
      }
    }
    return items;
  }

  /** Path of a collection for messages: “Parent › Child”. */
  collectionPath(coll) {
    const names = [];
    for (let c = coll; c; c = c.parentID ? Zotero.Collections.get(c.parentID) : null) {
      names.unshift(c.name);
    }
    return names.join(" › ");
  }

  /**
   * Turn “Profile per Document” on: new annotations get profile tags;
   * existing annotations without one can get the tag of their document's
   * profile. Turn it off: one profile for all documents again; the tags can
   * stay or be removed.
   */
  async onProfilesToggle(value) {
    const S = (k, a) => this.S(k, a);
    const P = this.SB.Profiles;
    if (value) {
      const choice = this.confirm3(S("dlgProfilesOnTitle"), S("dlgProfilesOnText", { profile: P.name(P.defaultId()) }),
        S("btnEnableAndAssign"), S("btnEnableOnly"), 0);
      if (choice === 1) {
        this.renderDocProfiles();
        return;
      }
      await this.own(() => this.Store.setSetting("profilesPerDocument", true));
      let assigned = false;
      if (choice === 0) {
        const changes = await this.Library.planProfileAssignByDocument();
        if (changes.length) {
          await this.runLibraryTask(() => this.Library.run("profileAssignAll", {}, changes));
          assigned = true;
        }
      }
      if (!assigned) {
        await P.syncTagColors();
        this.render();
      }
      // After the assignment: what the profile tag does and where it is
      this.noticeProfilesChanged(true);
      return;
    }
    const changes = await this.Library.planRemoveProfileTags();
    let remove = false;
    if (changes.length) {
      const choice = this.confirm3(S("dlgProfilesOffTitle"), S("dlgProfilesOffText", { n: changes.length }),
        S("btnKeepProfileTags"), S("btnRemoveProfileTags"), 0);
      if (choice === 1) {
        this.renderDocProfiles();
        return;
      }
      remove = choice === 2;
    }
    await this.own(() => this.Store.setSetting("profilesPerDocument", false));
    this.noticeProfilesChanged(false);
    if (remove) {
      await this.runLibraryTask(() => this.Library.run("profileRemoveAll", {}, changes));
      return;
    }
    this.render();
  }

  /**
   * After turning “Profile per Document” on: a dialog on what the profile tag
   * does and that the reader hides it (read once, so not a notice that fades).
   * After turning it off: a notice. Both mention stale label tags.
   */
  noticeProfilesChanged(on) {
    const SB = this.SB;
    const P = SB.Profiles;
    // Profiles of annotations change, label tags are not rewritten by themselves
    const stale = SB.setting("tagsEnabled") && this.Library.registry.size ? this.S("noticeLabelTagsStale") : "";
    try {
      if (on) {
        const text = [
          this.S("dlgProfileTagText", { profile: P.name(P.defaultId()) }),
          this.S(SB.setting("hideProfileTags") !== false ? "dlgProfileTagHidden" : "dlgProfileTagShown"),
          stale,
        ].filter(Boolean).join("\n\n");
        Services.prompt.alert(this.win, this.S("dlgProfileTagTitle"), text);
        return;
      }
      SB.notify(this.S("noticeProfilesOff", { profile: P.name(P.defaultId()) }) + (stale ? " " + stale : ""), this.win);
    }
    catch (e) {
      SB.logError(e);
    }
  }

  async assignProfileTags() {
    const P = this.SB.Profiles;
    const id = this.assignProfile;
    const scope = this.assignScope.resolve();
    const changes = await this.Library.planProfileAssign(scope, id);
    if (!changes.length) {
      this.alert(this.S("assignNone"));
      return;
    }
    const text = this.S("dlgAssignText", { n: changes.length, scope: scope.label, tag: P.tagFor(id) });
    if (!this.confirmAction(this.S("dlgAssignTitle"), text, this.S("dlgAssign"))) {
      return;
    }
    await this.runLibraryTask(() => this.Library.run("profileAssign", { profile: P.name(id), scope: scope.label }, changes));
  }

  // --- Areas (document, selection, collection, library) ----------------

  /** Area selection for recoloring and export; remembers the choice per card. */
  scopeControls(key, onChange) {
    const S = (k, a) => this.S(k, a);
    const Library = this.Library;
    const ctx = Library.scopeContext();
    const options = Library.scopeOptions(ctx);
    this.scopeSel = this.scopeSel || {};
    let value = this.scopeSel[key];
    if (!options.some(o => o.value === value && !o.disabled)) {
      value = ["doc", "collection", "library", "all"].find(v => options.some(o => o.value === v && !o.disabled));
    }
    this.scopeSel[key] = value;
    const resolve = () => {
      const opt = options.find(o => o.value === this.scopeSel[key]);
      const scope = Object.assign({}, opt.scope);
      if (scope.type === "collection") {
        scope.sub = this.SB.setting("scopeSubcollections") !== false;
      }
      scope.label = opt.label;
      scope.name = opt.name;
      return scope;
    };
    const isCollection = v => v === "collection" || v === "parent";
    const sub = this.checkbox(S("optSubcollections"), this.SB.setting("scopeSubcollections") !== false, (v) => {
      this.own(() => this.Store.setSetting("scopeSubcollections", v)).then(() => onChange(resolve()));
    });
    sub.hidden = !isCollection(value);
    const menu = this.menulist(options, value, (v) => {
      this.scopeSel[key] = v;
      sub.hidden = !isCollection(v);
      onChange(resolve());
    });
    menu.classList.add("bac-scope-menu");
    const refresh = this.button(S("btnRefreshScope"), () => this.refreshScopes(), { tooltip: S("refreshScopeTip") });
    // Label left, menu and “Refresh” right; “with subcollections” below the menu
    const el = this.h("div", { class: "bac-field bac-scope" },
      this.h("span", { class: "bac-field-label" }, this.h("label", { text: S("scopeLabel") })),
      this.h("div", { class: "bac-inline" }, menu, refresh),
      this.h("span"),
      sub,
    );
    return { el, resolve };
  }

  /** Read the selection in the main window again (e.g. after switching collections). */
  refreshScopes() {
    if (this.recolorBox) {
      this.renderRecolor();
    }
    if (this.docProfileBox && this.SB.Profiles.enabled()) {
      this.renderDocProfiles();
    }
    if (this.exportBox) {
      this.renderExport();
    }
  }

  /** Menu “Profile:” for recoloring and export: all profiles or one profile. */
  profileFilter(key, onChange) {
    const S = (k, a) => this.S(k, a);
    this.profileSel = this.profileSel || {};
    const list = this.Store.listForMenu();
    if (this.profileSel[key] && !list.some(p => p.id === this.profileSel[key])) {
      this.profileSel[key] = "";
    }
    const items = [{ value: "", label: S("filterAllProfiles") }, "-", ...list.map(p => ({ value: p.id, label: p.name }))];
    const menu = this.menulist(items, this.profileSel[key] || "", (v) => {
      this.profileSel[key] = v || "";
      onChange(v || null);
    });
    return menu;
  }

  filterValue(key) {
    if (!this.SB.Profiles.enabled()) {
      return null;
    }
    return (this.profileSel && this.profileSel[key]) || null;
  }

  // --- Export of annotations ------------------------------------------

  /** Show the number of annotations in the selected area. */
  async updateExportCount() {
    const token = (this._exportToken = (this._exportToken || 0) + 1);
    const scope = this.exportScope.resolve();
    const only = this.filterValue("export");
    const labeledOnly = this.SB.setting("exportLabeledOnly") === true;
    let n = 0;
    if (labeledOnly) {
      // Labels depend on the profile of each annotation
      n = await this.SB.Export.count(scope, { only, labeledOnly });
    }
    else {
      for (const count of (await this.Library.getColorUsage(scope, only)).values()) {
        n += count;
      }
    }
    if (token !== this._exportToken) {
      return;
    }
    this.exportCount.textContent = this.S("exportCount", { n });
    this.setDisabled(this.exportBtn, !n);
  }

  /** Ask for a file and write the annotations in the chosen format. */
  async exportAnnotations() {
    const SB = this.SB;
    const E = SB.Export;
    const scope = this.exportScope.resolve();
    const format = SB.setting("exportFormat");
    const only = this.filterValue("export");
    const profile = only ? SB.Profiles.profile(only) : this.Store.getActive();
    const ext = E.extension(format);
    const fileName = SB.safeFileName(scope.name) + " - " + this.S("fileAnnotations") + "." + ext;
    const filter = { xlsx: ["Excel", "*.xlsx"], csv: ["CSV", "*.csv"], html: ["HTML", "*.html; *.htm"] }[ext];
    const path = await this.pickFile(true, fileName, { title: this.S("btnExportAnnotations"), filters: [filter] });
    if (!path) {
      return;
    }
    this.root.classList.add("bac-busy");
    this.exportCount.textContent = this.S("working");
    try {
      const rows = await E.collect(scope, {
        labeledOnly: SB.setting("exportLabeledOnly") === true,
        images: format !== "csv" && SB.setting("exportImages") !== false,
        sort: SB.setting("exportSort"),
        only,
        onProgress: (n, total) => {
          if (this.exportCount && this.exportCount.isConnected) {
            this.exportCount.textContent = this.S("exportProgress", { n, total });
          }
        },
      });
      this.exportCount.textContent = this.S("working");
      if (!rows.length) {
        this.alert(this.S("exportNone"));
        return;
      }
      const n = await E.write(path, format, rows, {
        images: SB.setting("exportImages") !== false,
        descriptions: format !== "html" && SB.descriptionsOn() && SB.setting("exportDescriptions") === true,
        sort: SB.setting("exportSort"),
        profile: only ? profile.name : E.profileNames(rows),
        profileObj: profile,
        scope: scope.label,
        date: SB.formatDate(new Date().toISOString()),
      });
      this.notice = this.S("exportDone", { n, file: String(path).split(/[\\/]/).pop() });
      this.render();
      // Only after the file is complete and Zotero has drawn the page again
      SB.setTimeout(() => this.revealFile(path), 500);
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
    finally {
      this.root.classList.remove("bac-busy");
      if (this.exportCount && this.exportCount.isConnected) {
        this.updateExportCount();
      }
    }
  }

  /** Display name of a color: label in the editor, else in another profile, else the color name. */
  colorName(color) {
    const own = this.draft.colors.find(c => c.color === color);
    if (own && own.label.trim()) {
      return own.label.trim();
    }
    for (const p of [this.Store.getActive(), ...this.Store.getProfiles(), this.Store.plusPreset()]) {
      const entry = p.colors.find(c => c.color === color);
      if (entry && entry.label.trim()) {
        return this.S("colorInProfile", { label: entry.label.trim(), profile: p.name });
      }
    }
    return this.SB.stockName(color) || color;
  }

  renderRecolor() {
    const S = (k, a) => this.S(k, a);
    const box = this.recolorBox;
    const scope = this.scopeControls("recolor", () => this.fillRecolor());
    this.recolorScope = scope;
    this.recolorFromSlot = this.h("span", { class: "bac-slot" });
    this.recolorToSlot = this.h("span", { class: "bac-slot" });
    this.recolorTags = this.SB.setting("tagsEnabled") === true;
    this.recolorBtn = this.button(S("btnRecolor"), () => this.manualRecolor(), { disabled: true });
    const profileMenu = this.profileFilter("recolor", () => this.fillRecolor());
    this.fill(box,
      scope.el,
      this.SB.Profiles.enabled() ? this.field(S("filterProfile"), profileMenu) : null,
      // From and to: one change, one row
      this.h("div", { class: "bac-stack" },
        this.field(S("recolorFrom"), this.recolorFromSlot),
        this.field(S("recolorTo"), this.recolorToSlot)),
      this.isDirty() ? this.hint(S("recolorDraftHint")) : null,
      this.checkbox(S("optRecolorTags"), this.recolorTags, (v) => {
        this.recolorTags = v;
      }),
      this.h("div", { class: "bac-bar bac-end" }, this.recolorBtn),
    );
    this.fillRecolor();
  }

  /** Load the color lists for the selected area. */
  async fillRecolor() {
    const S = (k, a) => this.S(k, a);
    const token = (this._recolorToken = (this._recolorToken || 0) + 1);
    const scope = this.recolorScope.resolve();
    const usage = await this.Library.getColorUsage(scope, this.filterValue("recolor"));
    if (token !== this._recolorToken) {
      return;
    }
    const used = [...usage.entries()].sort((a, b) => b[1] - a[1]);
    const fromItems = used.map(([color, n]) => ({
      value: color,
      label: S("colorOption", { label: this.colorName(color), n }),
      image: this.swatchImage(color),
    }));
    // Target: colors from the editor (including unsaved ones), then other colors in use
    const toItems = this.draft.colors.map(c => ({
      value: c.color,
      label: c.label.trim() || this.SB.stockName(c.color) || c.color,
      image: this.swatchImage(c.color),
    }));
    const others = used.filter(([color]) => !this.draft.colors.some(c => c.color === color));
    if (others.length) {
      toItems.push("-", ...others.map(([color]) => ({ value: color, label: this.colorName(color), image: this.swatchImage(color) })));
    }
    if (!fromItems.some(i => i.value === this.recolorFrom)) {
      this.recolorFrom = fromItems[0] ? fromItems[0].value : null;
    }
    if (!toItems.some(i => i.value === this.recolorTo)) {
      this.recolorTo = this.draft.colors[0] ? this.draft.colors[0].color : null;
    }
    this.recolorFromSlot.replaceChildren(fromItems.length
      ? this.menulist(fromItems, this.recolorFrom, (v) => {
        this.recolorFrom = v;
      })
      : this.h("span", { class: "bac-hint", text: S("recolorNoAnnotations") }));
    this.recolorToSlot.replaceChildren(this.menulist(toItems, this.recolorTo, (v) => {
      this.recolorTo = v;
    }));
    this.setDisabled(this.recolorBtn, !fromItems.length);
  }

  renderBackups() {
    const S = (k, a) => this.S(k, a);
    const rows = this.Store.data.backups.map(b => this.h("div", { class: "bac-logrow" },
      this.h("span", {
        class: "bac-logtext",
        text: S("backupRow", {
          date: this.SB.formatDate(b.created),
          kind: S(b.kind === "initial" ? "backupKindInitial" : "backupKindManual"),
          n: b.count,
        }),
      }),
      this.button(S("btnRestore"), () => this.restoreBackup(b)),
    ));
    // The button first and on the left, as in “Settings and Profiles”; the list of backups below it
    this.fill(this.backupBox,
      this.h("div", { class: "bac-bar" }, this.button(S("btnCreateBackup"), () => this.createBackup())),
      ...(rows.length ? rows : [this.h("div", { class: "bac-hint bac-hint-row", text: S("noBackups") })]),
    );
  }

  renderHistory() {
    const S = (k, a) => this.S(k, a);
    const rows = this.Library.history.map(e => this.h("div", { class: "bac-logrow" + (e.undone ? " bac-undone" : "") },
      this.h("span", { class: "bac-logtext", text: this.SB.formatDate(e.time) + " · " + this.Library.describe(e) }),
      e.undone
        ? this.h("span", { class: "bac-hint bac-undone-label", text: S("undone") })
        : this.button(S("btnUndo"), () => this.undoEntry(e)),
    ));
    this.fill(this.historyBox,
      ...(rows.length ? rows : [this.h("div", { class: "bac-hint bac-hint-row", text: S("historyEmpty") })]),
    );
  }

  /** Two buttons: action and cancel. Returns true if confirmed. */
  confirmAction(title, text, actionLabel) {
    const ps = Services.prompt;
    const flags = ps.BUTTON_POS_0 * ps.BUTTON_TITLE_IS_STRING + ps.BUTTON_POS_1 * ps.BUTTON_TITLE_IS_STRING
      + ps.BUTTON_POS_1_DEFAULT;
    return ps.confirmEx(this.win, title, text, flags, actionLabel, this.S("dlgCancel"), null, null, {}) === 0;
  }

  /** Run long tasks, report the result and refresh the view. */
  async runLibraryTask(task) {
    this.root.classList.add("bac-busy");
    try {
      const res = await task();
      if (res) {
        let msg = this.S("opResult", { n: res.done });
        if (res.skipped) {
          msg += " " + this.S("opSkipped", { n: res.skipped });
        }
        this.notice = msg;
      }
    }
    catch (e) {
      this.SB.logError(e);
      this.notice = this.S("saveError", { msg: e.message });
    }
    finally {
      this.root.classList.remove("bac-busy");
    }
    await this.loadUsage();
    this.render();
  }

  /** Change all annotations of one color to another, after a preview and with a backup. */
  async manualRecolor() {
    const from = this.recolorFrom;
    const to = this.recolorTo;
    if (!from || !to || from === to) {
      this.alert(this.S("nothingToDo"));
      return;
    }
    const scope = this.recolorScope.resolve();
    const pairs = [[from, to]];
    // Labels from the editor, so unsaved changes are used for tags as well
    const profile = this.clone(this.draft);
    const only = this.filterValue("recolor");
    const changes = await this.Library.planRecolor(pairs, { scope, tags: this.recolorTags, profile, only });
    if (!changes.length) {
      this.alert(this.S("nothingToDo"));
      return;
    }
    const toEntry = this.draft.colors.find(c => c.color === to);
    const newTag = toEntry && this.SB.isVisible(toEntry) ? this.Library.tagForLabel(toEntry.label) : null;
    let tagLine = this.S("recolorTagsOff");
    if (this.recolorTags) {
      tagLine = newTag ? this.S("recolorTagsOn", { tag: newTag }) : this.S("recolorTagsRemove");
    }
    const text = this.S("dlgManualRecolorText", {
      n: changes.length,
      scope: scope.label + (only ? " · " + this.SB.Profiles.name(only) : ""),
      from: this.colorName(from) + " (" + from + ")",
      to: this.colorName(to) + " (" + to + ")",
      tags: tagLine,
    });
    if (!this.confirmAction(this.S("dlgManualRecolorTitle"), text, this.S("dlgRecolor"))) {
      return;
    }
    const where = scope.label + (only ? " · " + this.SB.Profiles.name(only) : "");
    const params = this.Library.recolorParams(pairs, [this.colorName(from) + " → " + this.colorName(to) + " · " + where]);
    await this.runLibraryTask(() => this.Library.run("recolor", params, changes));
  }

  async applyTags() {
    const changes = await this.Library.planApplyTags();
    if (!changes.length) {
      this.alert(this.S("nothingToDo"));
      return;
    }
    const text = this.S("dlgApplyTagsText", { n: changes.length });
    if (!this.confirmAction(this.S("dlgApplyTagsTitle"), text, this.S("dlgContinue"))) {
      return;
    }
    await this.runLibraryTask(() => this.Library.run("tagsApply", {}, changes));
  }

  async removeTags() {
    const changes = this.Library.planRemoveTags();
    if (!changes.length) {
      this.alert(this.S("nothingToDo"));
      return;
    }
    const text = this.S("dlgRemoveTagsText", { n: changes.length });
    if (!this.confirmAction(this.S("dlgRemoveTagsTitle"), text, this.S("dlgContinue"))) {
      return;
    }
    await this.runLibraryTask(() => this.Library.run("tagsRemove", {}, changes));
  }

  async createBackup() {
    try {
      await this.Library.createBackup("manual");
      this.notice = this.S("backupCreated");
    }
    catch (e) {
      this.SB.logError(e);
      this.notice = this.S("saveError", { msg: e.message });
    }
    this.render();
  }

  async restoreBackup(backup) {
    let plan;
    try {
      plan = await this.Library.planRestore(backup);
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("importError", { msg: e.message }));
      return;
    }
    if (!plan.changes.length) {
      this.alert(this.S("nothingToDo"));
      return;
    }
    const text = this.S("dlgRestoreText", { date: this.SB.formatDate(plan.created), n: plan.colorCount, m: plan.tagCount });
    if (!this.confirmAction(this.S("dlgRestoreTitle"), text, this.S("btnRestore").replace("…", ""))) {
      return;
    }
    await this.runLibraryTask(() => this.Library.run("restore", { created: plan.created }, plan.changes));
  }

  async undoEntry(entry) {
    const text = this.S("dlgUndoText", { desc: this.Library.describe(entry) });
    if (!this.confirmAction(this.S("dlgUndoTitle"), text, this.S("dlgUndo"))) {
      return;
    }
    await this.runLibraryTask(() => this.Library.undo(entry.id));
  }

  // -------------------------------------------------------------------
  // Apply palette
  // -------------------------------------------------------------------
  closePopover() {
    if (this.popover) {
      this.popover.cleanup();
      this.popover.el.remove();
      this.popover = null;
    }
  }

  /**
   * Menu “Apply Palette…”: an own menu in the look of Zotero's context menus
   * (design system, “Own menus: standard”). Each entry shows the colors of a
   * palette in 10 px swatches; the explanation is the tooltip of the button.
   * Closes on any action outside, on Esc and when the window loses focus.
   */
  openPaletteMenu(anchor) {
    if (this.popover) {
      this.closePopover();
      return;
    }
    this.closePicker(false);
    const S = (k, a) => this.S(k, a);
    const el = this.h("div", { class: "bac-menu bac-palmenu", role: "menu" });
    const mini = (colors) => {
      const box = this.h("span", { class: "bac-mini" });
      for (let i = 0; i < 12; i++) {
        const dot = this.h("span", { class: colors[i] ? "" : "bac-mini-free" });
        if (colors[i]) {
          dot.style.background = colors[i];
        }
        box.append(dot);
      }
      return box;
    };
    const item = (label, colors, onClick, disabled, tip) => {
      const b = this.h("button", {
        class: "bac-mi",
        role: "menuitem",
        title: tip || null,
        disabled: disabled || null,
        on: {
          click: () => {
            this.closePopover();
            onClick();
          },
        },
      }, this.h("span", { class: "bac-mi-label", text: label }), mini(colors));
      el.append(b);
      return b;
    };
    for (const pal of this.SB.PALETTES) {
      item(S(pal.key), pal.colors, () => this.applyPalette(pal));
    }
    const recent = this.SB.setting("recentColors") || [];
    el.append(this.h("div", { class: "bac-msep" }));
    item(S("palRecent"), recent, () => this.applyPalette({ colors: recent }), !recent.length, recent.length ? null : S("recentEmpty"));
    this.root.append(el);
    const rootRect = this.root.getBoundingClientRect();
    const a = anchor.getBoundingClientRect();
    el.style.left = Math.max(0, Math.min(a.left - rootRect.left, rootRect.width - el.offsetWidth)) + "px";
    el.style.top = (a.top - rootRect.top - el.offsetHeight - 4) + "px";
    const items = [...el.querySelectorAll(".bac-mi:not([disabled])")];
    items[0]?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.closePopover();
        anchor.focus();
      }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const i = items.indexOf(this.doc.activeElement);
        items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length]?.focus();
      }
    };
    this.popover = { el, cleanup: this.closeOnOutside(el, anchor, () => this.closePopover(), onKey) };
  }

  /**
   * Close a menu or popover on any action outside: a click elsewhere, a
   * menu opening, the focus moving to another window (design system, “Menus
   * and popovers”). Returns the function that removes the listeners.
   */
  closeOnOutside(el, anchor, close, onKey) {
    const doc = this.doc;
    const win = this.win;
    const onDown = (e) => {
      if (!el.contains(e.target) && !(anchor && anchor.contains(e.target))) {
        close();
      }
    };
    const onBlur = () => close();
    const key = onKey || ((e) => {
      if (e.key === "Escape") {
        close();
      }
    });
    doc.addEventListener("mousedown", onDown, true);
    doc.addEventListener("keydown", key, true);
    doc.addEventListener("popupshowing", onBlur, true);
    win.addEventListener("blur", onBlur);
    return () => {
      doc.removeEventListener("mousedown", onDown, true);
      doc.removeEventListener("keydown", key, true);
      doc.removeEventListener("popupshowing", onBlur, true);
      win.removeEventListener("blur", onBlur);
    };
  }

  /** Map colors onto another palette by their position in the Zotero+ order. */
  applyPalette(pal) {
    const slotOf = (color) => {
      for (const p of [...this.SB.PALETTES.map(x => x.colors), ...this.SB.LEGACY_PALETTES]) {
        const i = p.indexOf(color);
        if (i >= 0) {
          return i;
        }
      }
      return -1;
    };
    const used = new Set();
    const assigned = new Map();
    for (const entry of this.draft.colors) {
      const slot = slotOf(entry.color);
      if (slot >= 0 && pal.colors[slot] && !used.has(pal.colors[slot])) {
        assigned.set(entry, pal.colors[slot]);
        used.add(pal.colors[slot]);
      }
    }
    const spare = pal.colors.filter(c => !used.has(c));
    for (const entry of this.draft.colors) {
      if (!assigned.has(entry) && spare.length) {
        assigned.set(entry, spare.shift());
      }
    }
    const taken = new Set(this.draft.colors.filter(e => !assigned.has(e)).map(e => e.color));
    for (const [entry, color] of assigned) {
      if (!taken.has(color)) {
        entry.color = color;
      }
    }
    this.flip(() => this.renderList());
    this.updateDirty();
  }

  renderList() {
    this.listEl.replaceChildren();
    for (const entry of this.draft.colors) {
      const row = this.makeRow(entry);
      this.listEl.append(row);
      // Subcategories are rows of their own below the label (one flat list, design system “Lists with levels”)
      row._bacPlaceSubs?.();
    }
    this.renumber();
    this.updateUsage();
    this.layoutIndents();
  }

  /**
   * Indents of the levels (test.10): the frame of a level-2 row starts flush
   * with the text field of its label, the frame of a level-3 row flush with
   * the text field of its level-2 parent. Measured, so that font size and
   * checkbox of each system fit. --bac-l2/--bac-l3 hold the start of the
   * content of a row (its frame plus 7 px).
   */
  layoutIndents() {
    const list = this.listEl;
    if (!list || !list.getClientRects().length) {
      return;
    }
    const handle = list.querySelector(".bac-row .bac-handle");
    const field = list.querySelector(".bac-row .bac-label");
    if (!handle || !field) {
      return;
    }
    // The handle of a label stands at the content edge of the list
    const edge = handle.getBoundingClientRect().left;
    const l2 = Math.round(field.getBoundingClientRect().left - edge) + 7;
    list.style.setProperty("--bac-l2", l2 + "px");
    // Level 3: text field of a level-2 row, measured where one is shown
    const sub = list.querySelector('.bac-sub-row[data-level="2"]:not(.bac-drag-hidden)');
    const subField = sub && sub.querySelector(".bac-label");
    const inner = subField ? Math.round(subField.getBoundingClientRect().left - sub.getBoundingClientRect().left) : 39;
    list.style.setProperty("--bac-l3", (l2 - 7 + inner + 7) + "px");
  }


  /** One row of the color list: drag handle, swatch, label, description and actions. */
  makeRow(entry) {
    const S = (k, a) => this.S(k, a);
    if (!Array.isArray(entry.subs)) {
      entry.subs = [];
    }
    const row = this.h("div", { class: "bac-row", "data-id": entry.id, "data-level": "1", role: "listitem" });
    const subsOn = this.SB.Subs.enabled();
    const handle = this.h("span", { class: "bac-handle", title: S(subsOn ? "tipDragLevels" : "tipDrag"), text: "⠿", "aria-hidden": "true" });
    handle.addEventListener("pointerdown", e => this.startTreeDrag(e, { type: "entry", id: entry.id }));
    const visible = this.h("input", {
      class: "bac-visible",
      type: "checkbox",
      title: S("tipVisible"),
      "aria-label": S("tipVisible"),
      checked: entry.enabled !== false,
      on: {
        change: (e) => {
          entry.enabled = e.target.checked;
          this.renumber();
          this.updateDirty();
        },
      },
    });
    const pos = this.h("span", { class: "bac-pos" });
    const swatch = this.h("button", {
      class: "bac-swatch",
      title: S("tipSwatch", { color: entry.color }),
      "aria-label": S("tipSwatch", { color: entry.color }),
      on: { click: () => this.openPicker(entry, row) },
    }, this.h("span", { class: "bac-swatch-fill" }));
    // 16 px swatch inside a 24 px button (design system and WCAG 2.5.8)
    swatch.style.setProperty("--c", entry.color);
    const input = this.h("input", {
      class: "bac-label bac-textfield" + (entry.label === "" ? " bac-empty" : ""),
      type: "text",
      value: entry.label,
      placeholder: S("phEmpty"),
      maxlength: "200",
      on: {
        input: (e) => {
          const had = !!entry.label.trim();
          entry.label = e.target.value;
          e.target.classList.toggle("bac-empty", entry.label === "");
          this.renumber();
          this.updateDirty();
          // Subcategories need a label: their buttons follow it
          if (had !== !!entry.label.trim()) {
            row.querySelector(".bac-subs")?._bacRender?.();
          }
        },
        keydown: (e) => {
          if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
            e.preventDefault();
            this.moveEntry(entry.id, e.key === "ArrowUp" ? -1 : 1);
          }
          else if (subsOn && e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
            e.preventDefault();
            this.moveLevel(entry.id, this.levelKey(e.key));
          }
        },
      },
    });
    const labelCol = this.h("div", { class: "bac-labelcol" }, input, this.SB.descriptionsOn() ? this.descriptionEditor(entry) : null,
      subsOn ? this.subsEditor(entry, row) : null);
    const usage = this.h("span", { class: "bac-usage" });
    const shared = this.h("span", { class: "bac-shared", role: "img", hidden: true });
    const del = this.h("button", {
      class: "bac-row-btn bac-color-del",
      title: S("tipDelete"),
      "aria-label": S("tipDelete"),
      on: { click: () => this.removeColor(entry.id) },
    }, this.SB.Icons.make(this.doc, "close", 14, 1.5));
    // Other profiles with this color, then the annotations with it; + adds a subcategory (phase 6)
    const subsBox = labelCol.querySelector(".bac-subs");
    row.append(...[handle, visible, pos, swatch, labelCol, shared, usage, subsBox && subsBox._bacAdd, del].filter(Boolean));
    subsBox?._bacRender?.();
    return row;
  }

  /**
   * Description below the label: grey text that becomes a field when
   * clicked. Lines wrap as needed; plain text with line breaks.
   */
  descriptionEditor(entry) {
    const S = (k, a) => this.S(k, a);
    const area = this.h("textarea", {
      class: "bac-desc",
      rows: "1",
      maxlength: String(this.SB.MAX_DESCRIPTION),
      placeholder: S("btnAddDescription"),
      "aria-label": S("ariaDescription", { label: entry.label.trim() || entry.color }),
      spellcheck: "true",
    });
    area.value = entry.description || "";
    this.SB.autoGrow(area);
    let original = area.value;
    area.addEventListener("focus", () => {
      original = area.value;
    });
    area.addEventListener("input", () => {
      entry.description = area.value;
      this.updateDirty();
    });
    area.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        // Esc restores the text from before the field was entered
        e.preventDefault();
        e.stopPropagation();
        area.value = original;
        entry.description = original;
        this.updateDirty();
        area.blur();
      }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        area.blur();
      }
    });
    return area;
  }

  /**
   * Subcategories of a label (phase 6). Below the label field a toggle
   * “▸ Subcategories (n)”; open, every subcategory is a row of its own in
   * the list, right below the label (one flat list: + and × stand under
   * those of the label, design system “Lists with levels”). Level 2 starts
   * below the swatch of the label, level 3 below the swatch of level 2.
   * Enter adds the next one, Alt+↑/↓ moves it, Alt+←/→ changes its level,
   * + adds one below a level-2 subcategory, × deletes. Needs a label (it is
   * part of the tag). row: the row of the label.
   */
  subsEditor(entry, row) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const doc = this.doc;
    this.subsOpen = this.subsOpen || new Set();
    const box = this.h("div", { class: "bac-subs" });
    const max = SB.Subs.MAX_PER_LEVEL;
    const icon = (kind, size) => SB.Icons.make(doc, kind, size || 12);
    const rowIcon = kind => SB.Icons.make(doc, kind, 14, 1.5);
    let rows = [];
    const addNode = (list, level, after) => {
      if (list.length >= max) {
        return;
      }
      const node = { id: SB.uid("s"), label: "", description: "" };
      if (level === 2) {
        node.subs = [];
      }
      const i = after ? list.indexOf(after) + 1 : list.length;
      list.splice(i, 0, node);
      this.subsOpen.add(entry.id);
      this.updateDirty();
      render(node.id);
    };
    const nodeRow = (node, siblings, level, parent) => {
      const named = entry.label.trim();
      const input = this.h("input", {
        class: "bac-label bac-sub-label bac-textfield",
        type: "text",
        value: node.label,
        placeholder: S(level === 2 ? "phSub" : "phSub3"),
        maxlength: String(SB.Subs.MAX_LABEL),
        "aria-label": S(level === 2 ? "ariaSub" : "ariaSub3", { label: named }),
        "data-sub": node.id,
        on: {
          input: (e) => {
            node.label = e.target.value;
            this.updateDirty();
          },
          keydown: (e) => {
            if (e.key === "Enter" && !e.isComposing) {
              e.preventDefault();
              addNode(siblings, level, node);
            }
            else if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
              e.preventDefault();
              const i = siblings.indexOf(node);
              const j = i + (e.key === "ArrowUp" ? -1 : 1);
              if (j >= 0 && j < siblings.length) {
                siblings.splice(i, 1);
                siblings.splice(j, 0, node);
                this.updateDirty();
                render(node.id);
              }
            }
            else if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
              e.preventDefault();
              this.moveLevel(node.id, this.levelKey(e.key));
            }
          },
        },
      });
      const buttons = [];
      // + and × as the design system prescribes for list rows (kit class bac-row-btn); level 3 keeps the place of +
      if (level === 2) {
        buttons.push(this.h("button", {
          class: "bac-row-btn bac-sub-btn",
          title: S("btnAddSub3"),
          "aria-label": S("btnAddSub3") + ": " + (node.label.trim() || S("phSub")),
          disabled: node.subs.length >= max,
          on: { click: () => addNode(node.subs, 3, null) },
        }, rowIcon("plus")));
      }
      else {
        buttons.push(this.h("span", { class: "bac-row-gap", "aria-hidden": "true" }));
      }
      buttons.push(this.h("button", {
        class: "bac-row-btn",
        title: S("tipDeleteSub"),
        "aria-label": S("tipDeleteSub") + ": " + (node.label.trim() || S("phSub")),
        on: {
          click: () => {
            const i = siblings.indexOf(node);
            siblings.splice(i, 1);
            this.updateDirty();
            // Focus on the neighbour, else on the label
            const next = siblings[Math.min(i, siblings.length - 1)];
            render(next ? next.id : null);
          },
        },
      }, rowIcon("close")));
      const col = this.h("div", { class: "bac-sub-col" }, input,
        SB.descriptionsOn() ? this.descriptionEditor(node) : null);
      const subRow = this.h("div", {
        class: "bac-sub-row",
        "data-level": String(level),
        "data-sub-id": node.id,
        "data-entry": entry.id,
        "data-parent": level === 2 ? "e:" + entry.id : "n:" + parent.id,
        role: "listitem",
        "aria-level": String(level),
      });
      // Handle: drag to another place or level (also below another label, or out as a label of its own)
      const handle = this.h("span", { class: "bac-handle bac-sub-handle", title: S("tipDragLevels"), text: "⠿", "aria-hidden": "true" });
      handle.addEventListener("pointerdown", e => this.startTreeDrag(e, { type: "node", id: node.id }));
      // Its color: one shade per level of the label's color, computed (design system “Derived colors”)
      const shade = this.h("span", { class: "bac-sub-swatch", role: "img" });
      shade.style.background = SB.Subs.levelColor(entry.color, level);
      shade.setAttribute("title", S("subShadeTip", { label: entry.label.trim() || entry.color }));
      shade.setAttribute("aria-label", S("subShadeTip", { label: entry.label.trim() || entry.color }));
      subRow.append(handle, shade, col, ...buttons);
      return subRow;
    };
    // The rows of the subcategories stand right after the row of the label
    const place = () => {
      for (const r of rows) {
        r.remove();
      }
      if (row.parentNode && rows.length) {
        row.after(...rows);
      }
    };
    const render = (focusId) => {
      const subs = entry.subs;
      const count = subs.length + subs.reduce((n, s) => n + s.subs.length, 0);
      const open = count > 0 && this.subsOpen.has(entry.id);
      const parts = [];
      // “▸ Subcategories (n)” below the label; adding is the + in the row of the label
      if (count) {
        parts.push(this.h("button", {
          class: "bac-subs-btn bac-subs-toggle",
          "aria-expanded": open ? "true" : "false",
          on: {
            click: () => {
              if (open) {
                this.subsOpen.delete(entry.id);
              }
              else {
                this.subsOpen.add(entry.id);
              }
              render();
            },
          },
        }, icon("chevron", 8), this.h("span", { text: S("subsCount", { n: count }) })));
      }
      // The old rows go first: else every toggle adds them again
      for (const r of rows) {
        r.remove();
      }
      rows = [];
      if (open) {
        for (const s of subs) {
          rows.push(nodeRow(s, subs, 2, null));
          for (const t of s.subs) {
            rows.push(nodeRow(t, s.subs, 3, s));
          }
        }
      }
      place();
      box.replaceChildren(...parts);
      box.hidden = !parts.length;
      // + in the row of the label: needs a label and room
      const add = row.querySelector(".bac-sub-add") || box._bacAdd;
      if (add) {
        const named = !!entry.label.trim();
        add.disabled = !named || subs.length >= max;
        add.setAttribute("title", named ? S("btnAddSub") : S("subsNeedLabel"));
      }
      if (focusId) {
        this.listEl?.querySelector(`[data-sub="${focusId}"]`)?.focus();
      }
      else if (focusId === null) {
        row.querySelector(".bac-label")?.focus();
      }
    };
    // + beside the label (added to the row by makeRow): a new subcategory at the end, the list opens
    box._bacAdd = this.h("button", {
      class: "bac-row-btn bac-sub-btn bac-sub-add",
      "aria-label": S("btnAddSub") + ": " + (entry.label.trim() || entry.color),
      on: { click: () => addNode(entry.subs, 2, null) },
    }, rowIcon("plus"));
    render();
    // The label decides whether subcategories can be added
    box._bacRender = () => render();
    row._bacPlaceSubs = place;
    return box;
  }

  rowFor(id) {
    return Array.from(this.listEl.children).find(r => r.classList.contains("bac-row") && r.getAttribute("data-id") === id) || null;
  }

  entryFor(id) {
    return this.draft.colors.find(c => c.id === id);
  }

  /**
   * Show positions in the menus (hidden entries do not count)
   * and place the divider before the first color of the submenu.
   */
  renumber() {
    if (!this.listEl) {
      return;
    }
    const limit = this.SB.setting("menuLimit");
    let pos = 0;
    for (const row of this.listEl.querySelectorAll(":scope > .bac-row")) {
      const entry = this.entryFor(row.getAttribute("data-id"));
      const visible = !!entry && this.SB.isVisible(entry);
      const posEl = row.querySelector(".bac-pos");
      row.classList.toggle("bac-off", !visible);
      row.classList.remove("bac-sub-start");
      if (visible) {
        pos++;
        posEl.textContent = String(pos);
        posEl.removeAttribute("title");
        if (pos === limit + 1) {
          row.classList.add("bac-sub-start");
        }
      }
      else {
        posEl.textContent = "–";
        posEl.setAttribute("title", this.S("tipHiddenPos"));
      }
    }
  }

  /** Show in each row of the color list how often the color is used. */
  updateUsage() {
    if (!this.listEl) {
      return;
    }
    for (const row of this.listEl.querySelectorAll(":scope > .bac-row")) {
      const entry = this.entryFor(row.getAttribute("data-id"));
      const span = row.querySelector(".bac-usage");
      if (!entry || !span) {
        continue;
      }
      const n = this.usage.get(entry.color) || 0;
      span.replaceChildren();
      if (n) {
        // Marker icon and number, like the icon for other profiles next to it
        span.append(this.smallIcon("marker"), this.h("span", { text: String(n) }));
        span.setAttribute("title", this.S("tipUsage", { n }));
        span.setAttribute("role", "img");
        span.setAttribute("aria-label", this.S("tipUsage", { n }));
      }
      else {
        span.removeAttribute("title");
        span.removeAttribute("aria-label");
      }
      this.updateShared(row.querySelector(".bac-shared"), entry.color);
    }
  }

  /** Other own profiles with this color: icon with their number, names in the tooltip. */
  updateShared(el, color) {
    if (!el) {
      return;
    }
    const names = this.Store.getProfiles()
      .filter(p => p.id !== this.baseId && (p.colors || []).some(c => this.SB.normalize(c.color) === color))
      .map(p => p.name);
    el.hidden = !names.length;
    el.replaceChildren();
    if (!names.length) {
      el.removeAttribute("title");
      el.removeAttribute("aria-label");
      return;
    }
    const text = this.S("tipSharedColor", { n: names.length, list: this.SB.listText(names) });
    el.setAttribute("title", text);
    el.setAttribute("aria-label", text);
    el.append(this.smallIcon("profiles"), this.h("span", { text: String(names.length) }));
  }

  /** 12 px icons of the color list: “profiles” (two squares), “marker” (annotations). */
  smallIcon(kind) {
    return this.SB.Icons.make(this.doc, kind, 12);
  }

  /** Mark unsaved changes in the status line and the tab. */
  updateDirty() {
    if (!this.statusEl) {
      return;
    }
    const dirty = this.isDirty();
    this.statusEl.textContent = dirty ? this.S("unsavedProfile", { name: this.draft.name }) : "";
    if (this.actionsBar) {
      // While there are changes, the bar stays at the bottom of the visible area
      this.actionsBar.classList.toggle("bac-actions-dirty", dirty);
    }
    if (dirty) {
      this.saveBtn.setAttribute("default", "true");
    }
    else {
      this.saveBtn.removeAttribute("default");
    }
    if (this.tabButtons && this.tabButtons.get("profiles")) {
      this.tabButtons.get("profiles").classList.toggle("bac-tab-dirty", dirty);
    }
    this.setDisabled(this.saveBtn, !dirty);
    this.setDisabled(this.discardBtn, !dirty);
    this.setDisabled(this.addBtn, this.draft.colors.length >= this.SB.MAX_COLORS);
    for (const del of this.listEl.querySelectorAll(".bac-color-del")) {
      del.disabled = this.draft.colors.length <= 1;
    }
  }

  /** The color of an entry changed: update the row without losing focus. */
  refreshRow(entry) {
    const row = this.rowFor(entry.id);
    if (!row) {
      return;
    }
    const sw = row.querySelector(".bac-swatch");
    sw.style.setProperty("--c", entry.color);
    sw.setAttribute("title", this.S("tipSwatch", { color: entry.color }));
    const dup = this.draft.colors.some(c => c !== entry && c.color === entry.color);
    row.classList.toggle("bac-duplicate", dup);
    this.updateUsage();
    this.updateDirty();
  }

  // -------------------------------------------------------------------
  // Animations (FLIP: First, Last, Invert, Play)
  // -------------------------------------------------------------------
  flip(mutate, { added = null } = {}) {
    const before = new Map();
    const key = r => r.getAttribute("data-id") || r.getAttribute("data-sub-id");
    for (const r of this.listEl.children) {
      before.set(key(r), r.getBoundingClientRect().top);
    }
    mutate();
    for (const r of this.listEl.children) {
      const id = key(r);
      if (before.has(id)) {
        const delta = before.get(id) - r.getBoundingClientRect().top;
        if (Math.abs(delta) > 0.5) {
          this.animateFrom(r, delta);
        }
      }
      else if (id === added) {
        r.classList.add("bac-enter");
        r.getBoundingClientRect();
        this.SB.setTimeout(() => r.classList.remove("bac-enter"), 20);
      }
    }
  }

  animateFrom(el, deltaY) {
    el.style.transition = "none";
    el.style.transform = "translateY(" + deltaY + "px)";
    el.getBoundingClientRect();
    const ms = this.SB.animationMs(this.win);
    if (!ms) {
      el.style.transition = "";
      el.style.transform = "";
      return;
    }
    el.style.transition = "transform " + ms + "ms cubic-bezier(.2,.7,.3,1)";
    el.style.transform = "";
    this.SB.setTimeout(() => {
      if (!el.classList.contains("bac-dragging")) {
        el.style.transition = "";
      }
    }, ms + 20);
  }

  // -------------------------------------------------------------------
  // Drag and drop with pointer events
  // -------------------------------------------------------------------
  /** The element with this id in the draft: a label or a subcategory, with its level, label and parent. */
  findItem(id) {
    for (const c of this.draft.colors) {
      if (c.id === id) {
        return { type: "entry", node: c, entry: c, level: 1, parent: null };
      }
      for (const s2 of c.subs || []) {
        if (s2.id === id) {
          return { type: "node", node: s2, entry: c, level: 2, parent: null };
        }
        for (const t of s2.subs || []) {
          if (t.id === id) {
            return { type: "node", node: t, entry: c, level: 3, parent: s2 };
          }
        }
      }
    }
    return null;
  }

  /** Levels an element takes with it: 1 to 3 (named children only, as saving keeps). */
  itemHeight(found) {
    const named = x => !!String(x && x.label || "").trim();
    const kids = (found.node.subs || []).filter(named);
    if (found.level === 1) {
      return 1 + (kids.length ? 1 : 0) + (kids.some(k => (k.subs || []).some(named)) ? 1 : 0);
    }
    return found.level === 2 ? 1 + (kids.length ? 1 : 0) : 1;
  }

  /** Alt+← / Alt+→: one level up or down; mirrored in right-to-left languages. */
  levelKey(key) {
    const rtl = this.win.getComputedStyle(this.root).direction === "rtl";
    return (key === "ArrowRight") !== rtl ? 1 : -1;
  }

  /**
   * Keyboard way for levels (design system “Lists with levels”): dir 1 makes
   * the element the last child of its previous sibling, dir -1 the sibling
   * after its parent. Same limits as dragging; a voice line says the result.
   */
  moveLevel(id, dir) {
    const found = this.findItem(id);
    if (!found) {
      return;
    }
    const colors = this.draft.colors;
    const named = x => !!String(x && x.label || "").trim();
    const height = this.itemHeight(found);
    const S = (k, a) => this.S(k, a);
    let target = null;
    if (dir > 0) {
      if (found.level === 1) {
        const i = colors.indexOf(found.node);
        const prev = colors[i - 1];
        if (prev && named(prev) && named(found.node) && height <= 2) {
          target = { depth: 2, parent: { type: "entry", id: prev.id, entry: prev }, index: (prev.subs || []).length };
        }
      }
      else if (found.level === 2) {
        const subs = found.entry.subs;
        const prev = subs[subs.indexOf(found.node) - 1];
        if (prev && height <= 1) {
          target = { depth: 3, parent: { type: "node", id: prev.id, entry: found.entry }, index: (prev.subs || []).length };
        }
      }
    }
    else if (found.level === 2) {
      if (this.suggestColor() && colors.length < this.SB.MAX_COLORS) {
        target = { depth: 1, parent: null, index: colors.indexOf(found.entry) + 1 };
      }
    }
    else if (found.level === 3) {
      target = { depth: 2, parent: { type: "entry", id: found.entry.id, entry: found.entry }, index: found.entry.subs.indexOf(found.parent) + 1 };
    }
    if (!target) {
      this.announce(S("ariaMoveNot"));
      return;
    }
    this.applyTreeMove({ type: found.type, id }, found.node, found.level, target);
    this.announceItem(id);
  }

  /** Voice line after a move: “Interview, level 2 below Method”. */
  announceItem(id) {
    const f = this.findItem(id);
    if (!f) {
      return;
    }
    const name = String(f.node.label || "").trim() || this.S("phEmpty");
    const parent = f.level === 3 ? f.parent : f.level === 2 ? f.entry : null;
    this.announce(parent
      ? this.S("ariaMovedLevel", { name, level: f.level, parent: String(parent.label || "").trim() || parent.color || "" })
      : this.S("ariaMovedTop", { name }));
  }

  announce(text) {
    if (!this.listEl) {
      return;
    }
    let live = this.listEl.parentElement?.querySelector(":scope > .bac-live");
    if (!live) {
      live = this.h("div", { class: "bac-live", "aria-live": "polite", role: "status" });
      this.listEl.after(live);
    }
    live.textContent = "";
    this.SB.setTimeout(() => {
      live.textContent = text;
    }, 30);
  }

  /**
   * Drag in the color list (design system “Lists with levels”, rule of
   * 2026-12-04): one way for labels and subcategories. At the start all
   * levels fold, except the way to the element, and descriptions hide. The
   * element itself stands where it lands; the other rows give way (FLIP).
   * Its place decides its level; its width and swatch follow that level.
   * Resting on a label or a level-2 subcategory for the waiting time while
   * dragging (dragDelay) opens its list, also an empty one; a group the
   * pointer leaves folds again unless the element lies in it. Esc cancels.
   * Afterwards folding, descriptions and scroll position are as before.
   */
  startTreeDrag(e, item) {
    if (e.button !== 0) {
      return;
    }
    e.preventDefault();
    this.closePicker(false);
    const SB = this.SB;
    const doc = this.doc;
    const win = this.win;
    const list = this.listEl;
    const colors = this.draft.colors;
    const subsOn = SB.Subs.enabled();
    const named = x => !!String(x && x.label || "").trim();
    const found = this.findItem(item.id);
    if (!found) {
      return;
    }
    const dragged = found.node;
    const depth0 = found.level;
    const height = this.itemHeight(found);
    const startRow = e.currentTarget.closest(".bac-row, .bac-sub-row");
    const screenTop0 = startRow ? startRow.getBoundingClientRect().top : e.clientY;
    const grab = e.clientY - screenTop0;
    // Where the pointer holds the row, seen from the start of its content (its handle)
    const grabX = startRow ? e.clientX - startRow.querySelector(".bac-handle").getBoundingClientRect().left : 0;
    const scroller = this.findScroller(list);
    const scroll0 = scroller ? scroller.scrollTop : 0;
    const open0 = new Set(this.subsOpen || []);
    const free = this.suggestColor();
    const freeOk = !!free && colors.length < SB.MAX_COLORS;

    // Drag view: every group as rows, folded except the way to the element
    this.subsOpen = new Set(colors.filter(c => (c.subs || []).length).map(c => c.id));
    list.classList.add("bac-drag-on");
    this.root.classList.add("bac-grabbing");
    this.renderList();
    const keyOf = r => (r.classList.contains("bac-row") ? "e:" + r.getAttribute("data-id")
      : r.classList.contains("bac-sub-row") ? "n:" + r.getAttribute("data-sub-id") : "");
    const lv = r => parseInt(r.getAttribute("data-level"), 10) || 1;
    const expanded = new Set();
    if (depth0 >= 2) {
      expanded.add("e:" + found.entry.id);
    }
    if (depth0 === 3) {
      expanded.add("n:" + found.parent.id);
    }
    const el = depth0 === 1 ? this.rowFor(dragged.id) : list.querySelector(`.bac-sub-row[data-sub-id="${dragged.id}"]`);
    if (!el) {
      list.classList.remove("bac-drag-on");
      this.root.classList.remove("bac-grabbing");
      this.subsOpen = open0;
      this.renderList();
      return;
    }
    for (const r of list.children) {
      const parent = r.getAttribute("data-parent");
      r.classList.toggle("bac-drag-hidden", !!parent && !expanded.has(parent));
    }
    el.classList.remove("bac-drag-hidden");
    el.classList.add("bac-dragging");
    el.style.transition = "none";
    // Keep the element under the pointer although the rows above it folded
    if (scroller) {
      scroller.scrollTop += el.getBoundingClientRect().top - screenTop0;
    }
    // What scrolling could not make up (top of the page): a space above the list keeps the element under the pointer
    const shift = screenTop0 - el.getBoundingClientRect().top;
    const spacer = this.h("div", { class: "bac-drag-spacer", "aria-hidden": "true" });
    if (shift > 0.5) {
      spacer.style.height = shift + "px";
      list.prepend(spacer);
    }
    const skip = r => r.classList.contains("bac-drag-hidden") || r.classList.contains("bac-drop-target") || r === spacer;
    const visible = () => Array.from(list.children).filter(r => r !== el && !skip(r));
    const nextVisible = (r) => {
      let n = r.nextElementSibling;
      while (n && skip(n)) {
        n = n.nextElementSibling;
      }
      return n;
    };
    const prevVisible = (r) => {
      let n = r.previousElementSibling;
      while (n && skip(n)) {
        n = n.previousElementSibling;
      }
      return n;
    };
    // Rows move with FLIP; the element itself follows the pointer
    const flipRows = (mutate) => {
      const others = Array.from(list.children).filter(r => r !== el);
      const old = new Map(others.map(r => [r, r.getBoundingClientRect().top]));
      mutate();
      for (const r of others) {
        if (!r.isConnected || r.classList.contains("bac-drag-hidden")) {
          continue;
        }
        const delta = old.get(r) - r.getBoundingClientRect().top;
        if (Math.abs(delta) > 0.5 && old.get(r) !== 0) {
          this.animateFrom(r, delta);
        }
      }
    };
    const childrenOf = key => Array.from(list.children).filter(r => r.getAttribute("data-parent") === key);
    const collapse = (key) => {
      for (const r of childrenOf(key)) {
        if (r === el) {
          continue;
        }
        if (r.classList.contains("bac-drop-slot")) {
          r.remove();
          continue;
        }
        r.classList.add("bac-drag-hidden");
        if (expanded.has(keyOf(r))) {
          collapse(keyOf(r));
        }
      }
      expanded.delete(key);
      markHead(key, false);
    };
    // An opened group shows its head in the accent color while dragging
    const markHead = (key, on) => {
      const head = key.startsWith("e:") ? this.rowFor(key.slice(2)) : list.querySelector(`.bac-sub-row[data-sub-id="${key.slice(2)}"]`);
      head?.classList.toggle("bac-drop-open", on);
    };
    const expand = (head) => {
      const key = keyOf(head);
      expanded.add(key);
      markHead(key, true);
      const kids = childrenOf(key).filter(r => r !== el);
      if (kids.length) {
        for (const r of kids) {
          r.classList.remove("bac-drag-hidden");
        }
      }
      else {
        // An empty list: one empty row as the place to drop
        const slot = this.h("div", { class: "bac-drop-slot", "data-level": String(lv(head) + 1), "data-parent": key, "aria-hidden": "true" });
        head.after(slot);
      }
    };
    const headOf = (r) => {
      const p = r && r.getAttribute("data-parent");
      if (!p) {
        return null;
      }
      return p.startsWith("e:") ? this.rowFor(p.slice(2)) : list.querySelector(`.bac-sub-row[data-sub-id="${p.slice(2)}"]`);
    };
    const entryOfRow = r => this.entryFor(r.classList.contains("bac-row") ? r.getAttribute("data-id") : r.getAttribute("data-entry"));
    const paint = (d, parentRow) => {
      el.setAttribute("data-level", String(d));
      let color;
      if (d === 1) {
        color = found.type === "entry" ? dragged.color : free;
      }
      else {
        color = SB.Subs.levelColor(entryOfRow(parentRow).color, d);
      }
      const sw = el.querySelector(".bac-swatch");
      if (sw) {
        sw.style.setProperty("--c", color);
      }
      const shade = el.querySelector(".bac-sub-swatch");
      if (shade) {
        shade.style.background = color;
      }
    };
    let lastY = e.clientY;
    let lastX = e.clientX;
    // The place where the element will land: a frame in the accent color, indented like its level
    const mark = this.h("div", { class: "bac-drop-target", "aria-hidden": "true" });
    list.append(mark);
    for (const k of expanded) {
      markHead(k, true);
    }
    let target = null;
    let dwellRow = null;
    let dwellTimer = null;
    const place = () => {
      const listTop = list.getBoundingClientRect().top;
      const wantedTop = lastY - grab;
      const center = wantedTop + el.offsetHeight / 2;
      let before = null;
      for (const r of visible()) {
        const rr = r.getBoundingClientRect();
        if (center < rr.top + rr.height / 2) {
          before = r;
          break;
        }
      }
      if (before !== nextVisible(el)) {
        flipRows(() => list.insertBefore(el, before));
      }
      // Level from the place: between a group and the row after it, the height in the gap decides
      const prev = prevVisible(el);
      const next = nextVisible(el);
      let maxL = prev ? lv(prev) + (expanded.has(keyOf(prev)) ? 1 : 0) : 1;
      let minL = next ? lv(next) : 1;
      minL = Math.min(minL, maxL);
      maxL = Math.min(maxL, 4 - height, subsOn ? 3 : 1);
      if (found.type === "entry" && !named(dragged)) {
        maxL = Math.min(maxL, 1);
      }
      if (found.type === "node" && !freeOk) {
        minL = Math.max(minL, 2);
      }
      const slotTop = listTop + el.offsetTop;
      el.style.transform = "translateY(" + (wantedTop - slotTop) + "px)";
      let d = null;
      let parentRow = null;
      for (let tries = maxL - minL + 1, k = 0; k < tries && maxL >= minL; k++) {
        let want;
        if (k === 0) {
          // Between a group and the row after it, the side decides: further left is a higher level
          const cs = win.getComputedStyle(list);
          const l2 = parseFloat(cs.getPropertyValue("--bac-l2")) || 84;
          const l3 = parseFloat(cs.getPropertyValue("--bac-l3")) || 123;
          const x = lastX - grabX - (list.getBoundingClientRect().left + list.clientLeft + (parseFloat(cs.paddingLeft) || 0));
          const byX = x < l2 / 2 ? 1 : x < (l2 + l3) / 2 ? 2 : 3;
          want = Math.max(minL, Math.min(maxL, byX));
        }
        else {
          want = maxL - (k - 1);
        }
        // Its parent: the nearest row above with one level less
        let p = null;
        if (want > 1) {
          for (let r = prevVisible(el); r; r = prevVisible(r)) {
            if (r.classList.contains("bac-drop-slot")) {
              continue;
            }
            if (lv(r) === want - 1) {
              p = r;
              break;
            }
            if (lv(r) < want - 1) {
              break;
            }
          }
        }
        const ok = want === 1 || (p && (want !== 2 || named(entryOfRow(p))));
        if (ok) {
          d = want;
          parentRow = p;
          break;
        }
      }
      el.classList.toggle("bac-drag-invalid", d === null);
      mark.hidden = d === null;
      if (d === null) {
        target = null;
        return;
      }
      paint(d, parentRow);
      // The mark takes the place and the size of the element in the list (its transform aside)
      mark.setAttribute("data-mark-level", String(d));
      const lr = list.getBoundingClientRect();
      const er = el.getBoundingClientRect();
      mark.style.top = Math.round(er.top - lr.top - list.clientTop - (wantedTop - slotTop) + list.scrollTop) + "px";
      mark.style.left = Math.round(er.left - lr.left - list.clientLeft) + "px";
      mark.style.width = Math.round(er.width) + "px";
      mark.style.height = Math.round(er.height) + "px";
      let index = 0;
      for (let r = prevVisible(el); r; r = prevVisible(r)) {
        if (r.classList.contains("bac-drop-slot")) {
          continue;
        }
        if (lv(r) < d) {
          break;
        }
        if (lv(r) === d) {
          index++;
        }
      }
      target = {
        depth: d,
        index,
        parent: parentRow ? {
          type: parentRow.classList.contains("bac-row") ? "entry" : "node",
          id: parentRow.getAttribute("data-id") || parentRow.getAttribute("data-sub-id"),
          entry: entryOfRow(parentRow),
        } : null,
        parentKey: parentRow ? keyOf(parentRow) : null,
      };
      // The empty place of a list is taken while the element lies in that list
      for (const slot of list.querySelectorAll(":scope > .bac-drop-slot")) {
        slot.classList.toggle("bac-drag-hidden", slot.getAttribute("data-parent") === target.parentKey);
      }
    };
    // Is the pointer over a group (its head and the rows shown below it), or does the element lie in it?
    const under = (key) => {
      let chain = target && target.parentKey;
      while (chain) {
        if (chain === key) {
          return true;
        }
        const head = chain.startsWith("e:") ? null : list.querySelector(`.bac-sub-row[data-sub-id="${chain.slice(2)}"]`);
        chain = head ? head.getAttribute("data-parent") : null;
      }
      const head = key.startsWith("e:") ? this.rowFor(key.slice(2)) : list.querySelector(`.bac-sub-row[data-sub-id="${key.slice(2)}"]`);
      if (!head) {
        return false;
      }
      let last = head;
      for (let r = nextVisible(head); r && (r === el || lv(r) > lv(head)); r = nextVisible(r)) {
        if (r !== el) {
          last = r;
        }
      }
      const top = head.getBoundingClientRect().top;
      const bottom = last.getBoundingClientRect().bottom;
      return lastY >= top && lastY <= bottom;
    };
    const canHold = r => !!r && subsOn && !r.classList.contains("bac-drop-slot") && !expanded.has(keyOf(r))
      && lv(r) + height <= 3 && (lv(r) === 1 ? named(entryOfRow(r)) && (found.type === "node" || named(dragged)) : lv(r) === 2);
    // Opening a group: only while the pointer rests on the text field of its head, not just passing the row
    const dwell = () => {
      let over = null;
      for (const r of visible()) {
        const f = r.querySelector(":scope > .bac-labelcol > .bac-label, :scope > .bac-sub-col > .bac-label");
        const rr = f && f.getBoundingClientRect();
        if (rr && lastY >= rr.top && lastY < rr.bottom && lastX >= rr.left && lastX <= rr.right) {
          over = r;
          break;
        }
      }
      if (over === dwellRow) {
        return;
      }
      win.clearTimeout(dwellTimer);
      dwellTimer = null;
      dwellRow?.classList.remove("bac-drop-wait");
      dwellRow = over;
      if (canHold(over)) {
        over.classList.add("bac-drop-wait");
        dwellTimer = win.setTimeout(() => {
          dwellTimer = null;
          over.classList.remove("bac-drop-wait");
          if (dwellRow === over && over.isConnected) {
            flipRows(() => expand(over));
            place();
          }
        }, SB.setting("dragDelay"));
      }
    };
    const fold = () => {
      for (const key of Array.from(expanded)) {
        if (expanded.has(key) && !under(key)) {
          flipRows(() => collapse(key));
        }
      }
    };
    const autoScroll = () => {
      if (scroller) {
        const sr = scroller.getBoundingClientRect();
        if (lastY < sr.top + 30) {
          scroller.scrollTop -= 10;
        }
        else if (lastY > sr.bottom - 30) {
          scroller.scrollTop += 10;
        }
      }
    };
    const onMove = (ev) => {
      lastY = ev.clientY;
      lastX = ev.clientX;
      autoScroll();
      place();
      fold();
      dwell();
    };
    const finish = (apply) => {
      doc.removeEventListener("pointermove", onMove, true);
      doc.removeEventListener("pointerup", onUp, true);
      doc.removeEventListener("pointercancel", onCancel, true);
      doc.removeEventListener("keydown", onKey, true);
      win.clearTimeout(dwellTimer);
      mark.remove();
      spacer.remove();
      list.classList.remove("bac-drag-on");
      this.root.classList.remove("bac-grabbing");
      this.subsOpen = open0;
      if (apply && target) {
        this.applyTreeMove({ type: found.type, id: dragged.id }, dragged, depth0, target);
      }
      else {
        this.renderList();
      }
      if (scroller) {
        scroller.scrollTop = scroll0;
      }
      if (apply && target) {
        this.announceItem(dragged.id);
      }
    };
    const onUp = () => finish(true);
    const onCancel = () => finish(false);
    const onKey = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        finish(false);
      }
    };
    doc.addEventListener("pointermove", onMove, true);
    doc.addEventListener("pointerup", onUp, true);
    doc.addEventListener("pointercancel", onCancel, true);
    doc.addEventListener("keydown", onKey, true);
    place();
  }

  /** Put a dragged label or subcategory at its new place and level (startTreeDrag). */
  applyTreeMove(item, dragged, depth0, target) {
    const colors = this.draft.colors;
    const { depth, parent, index } = target;
    // Take it out of its place
    if (item.type === "entry") {
      colors.splice(colors.indexOf(dragged), 1);
    }
    else {
      for (const c of colors) {
        for (const lists of [c.subs || [], ...(c.subs || []).map(x => x.subs || [])]) {
          const k = lists.indexOf(dragged);
          if (k >= 0) {
            lists.splice(k, 1);
          }
        }
      }
    }
    const text = x => String(x.label || "");
    const desc = x => x.description || "";
    let moved;
    if (depth === 1) {
      moved = item.type === "entry" ? dragged : {
        id: dragged.id,
        color: this.suggestColor(),
        label: text(dragged),
        enabled: true,
        description: desc(dragged),
        // Its level 3 becomes level 2
        subs: (dragged.subs || []).map(t => ({ id: t.id, label: text(t), description: desc(t), subs: [] })),
      };
      colors.splice(Math.min(index, colors.length), 0, moved);
      this.subsOpen = this.subsOpen || new Set();
      if (item.type !== "entry") {
        this.subsOpen.add(moved.id);
      }
    }
    else {
      const kids = item.type === "entry" ? dragged.subs || [] : dragged.subs || [];
      moved = { id: dragged.id, label: text(dragged).trim(), description: desc(dragged) };
      if (depth === 2) {
        // Level 2 keeps (or gets) its children as level 3
        moved.subs = kids.map(k => ({ id: k.id, label: text(k), description: desc(k) }));
      }
      const parentEntry = parent.entry;
      const holder = depth === 2 ? parentEntry : (parentEntry.subs || []).find(x => x.id === parent.id);
      holder.subs = holder.subs || [];
      holder.subs.splice(Math.min(index, holder.subs.length), 0, moved);
      this.subsOpen = this.subsOpen || new Set();
      this.subsOpen.add(parentEntry.id);
    }
    this.renderList();
    this.updateDirty();
    // Focus on the moved element
    const sel = depth === 1 ? `.bac-row[data-id="${moved.id}"] .bac-labelcol > .bac-label` : `[data-sub="${moved.id}"]`;
    this.listEl.querySelector(sel)?.focus();
  }

  findScroller(el) {
    let node = el.parentElement;
    while (node) {
      try {
        const style = this.win.getComputedStyle(node);
        if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) {
          return node;
        }
      }
      catch (e) {}
      node = node.parentElement;
    }
    return null;
  }

  moveEntry(id, dir) {
    const i = this.draft.colors.findIndex(c => c.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= this.draft.colors.length) {
      return;
    }
    const [entry] = this.draft.colors.splice(i, 1);
    this.draft.colors.splice(j, 0, entry);
    this.flip(() => this.renderList());
    this.rowFor(id)?.querySelector(".bac-label")?.focus();
    this.updateDirty();
  }

  // -------------------------------------------------------------------
  // Add and remove colors
  // -------------------------------------------------------------------
  suggestColor() {
    const used = new Set(this.draft.colors.map(c => c.color));
    // First the palette the profile mostly uses (beta.4: a profile in Pastel Bold
    // gets Pastel Bold, not Zotero's yellow, which belongs to the profile “Zotero”)
    const share = pal => pal.colors.filter(c => used.has(c)).length;
    const pals = this.SB.PALETTES.map((pal, i) => ({ pal, i, n: share(pal) }))
      .sort((a, b) => (b.n - a.n) || (a.i - b.i)).map(x => x.pal);
    for (const pal of pals) {
      for (const c of pal.colors) {
        if (!used.has(c)) {
          return c;
        }
      }
    }
    let c;
    do {
      c = "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0");
    } while (used.has(c));
    return c;
  }

  addColor() {
    if (this.draft.colors.length >= this.SB.MAX_COLORS) {
      return;
    }
    // With the fields of a saved color: a missing list of subcategories stopped the list from being drawn (beta.4-test.6)
    const entry = { id: this.SB.uid("c"), color: this.suggestColor(), label: "", description: "", enabled: true, subs: [] };
    this.draft.colors.push(entry);
    this.flip(() => this.renderList(), { added: entry.id });
    this.updateDirty();
    const row = this.rowFor(entry.id);
    if (row) {
      row.scrollIntoView({ block: "nearest", behavior: this.SB.animationMs(this.win) ? "smooth" : "auto" });
      row.querySelector(".bac-label").focus();
    }
  }

  removeColor(id) {
    const entry = this.entryFor(id);
    if (!entry || this.draft.colors.length <= 1) {
      return;
    }
    const n = this.usage.get(entry.color) || 0;
    if (n && !Services.prompt.confirm(this.win, this.S("dlgRemoveUsedTitle"), this.S("dlgRemoveUsedText", { n }))) {
      return;
    }
    this.closePicker(false);
    const row = this.rowFor(id);
    const finish = () => {
      this.draft.colors = this.draft.colors.filter(c => c.id !== id);
      this.flip(() => this.renderList());
      this.updateDirty();
    };
    if (!row) {
      finish();
      return;
    }
    row.style.height = row.offsetHeight + "px";
    row.getBoundingClientRect();
    row.classList.add("bac-removing");
    this.SB.setTimeout(finish, this.SB.animationMs(this.win) + 10);
  }

  // -------------------------------------------------------------------
  // Color picker
  // -------------------------------------------------------------------
  openPicker(entry, row) {
    if (this.picker && this.picker.entry === entry) {
      this.closePicker(false);
      return;
    }
    this.closePicker(false);
    const picker = new BetterAnnotations.ColorPicker(this, entry, row.querySelector(".bac-swatch"));
    this.picker = picker;
    picker.open();
  }

  closePicker(revert) {
    if (this.picker) {
      const p = this.picker;
      this.picker = null;
      p.close(revert);
    }
  }

  // -------------------------------------------------------------------
  // Dialogs
  // -------------------------------------------------------------------

  /** Three buttons; button 1 is always “Cancel” (also triggered by Esc). */
  confirm3(title, text, b0, b2, defaultButton = 0) {
    const ps = Services.prompt;
    const flags = ps.BUTTON_POS_0 * ps.BUTTON_TITLE_IS_STRING
      + ps.BUTTON_POS_1 * ps.BUTTON_TITLE_IS_STRING
      + ps.BUTTON_POS_2 * ps.BUTTON_TITLE_IS_STRING
      + (defaultButton === 2 ? ps.BUTTON_POS_2_DEFAULT : ps.BUTTON_POS_0_DEFAULT);
    return ps.confirmEx(this.win, title, text, flags, b0, this.S("dlgCancel"), b2, null, {});
  }

  /** 0 = Save, 1 = Cancel, 2 = Don't Save */
  askUnsaved() {
    return this.confirm3(this.S("dlgUnsavedTitle"), this.S("dlgUnsavedText", { name: this.draft.name }),
      this.S("dlgSave"), this.S("dlgDontSave"));
  }

  /** Ask before leaving the draft. Returns false if cancelled. */
  async resolveUnsaved() {
    if (!this.isDirty()) {
      return true;
    }
    const choice = this.askUnsaved();
    if (choice === 1) {
      return false;
    }
    if (choice === 0) {
      return this.save({ rerender: false });
    }
    return true;
  }

  promptName(title, text, suggestion, exceptId) {
    let value = suggestion || "";
    for (;;) {
      const obj = { value };
      if (!Services.prompt.prompt(this.win, title, text, obj, null, { value: false })) {
        return null;
      }
      const name = String(obj.value || "").trim().slice(0, 100);
      if (!name) {
        return null;
      }
      if (this.Store.isNameTaken(name, exceptId)) {
        Services.prompt.alert(this.win, title, this.S("dlgNameTaken"));
        value = name;
        continue;
      }
      return name;
    }
  }

  suggestName() {
    const base = this.SB.lang === "de" ? "Mein Profil" : "My Profile";
    let name = base;
    let n = 2;
    while (this.Store.isNameTaken(name)) {
      name = base + " " + n++;
    }
    return name;
  }

  alert(text) {
    Services.prompt.alert(this.win, this.S("pluginName"), text);
  }

  validate() {
    if (!this.draft.colors.length) {
      this.alert(this.S("dlgEmpty"));
      return false;
    }
    // Subcategories: no “/” (it separates the levels in the tag), no name twice on one level
    const checkSubs = (list, label) => {
      const seen = new Set();
      for (const s of list || []) {
        const name = String(s.label || "").replace(/\s+/g, " ").trim();
        if (!name) {
          continue;
        }
        if (name.includes(this.SB.Subs.SEP)) {
          this.alert(this.S("dlgSubSlash", { name }));
          return false;
        }
        const key = name.toLocaleLowerCase();
        if (seen.has(key)) {
          this.alert(this.S("dlgSubDuplicate", { name, label }));
          return false;
        }
        seen.add(key);
        if (!checkSubs(s.subs, label + " \u203a " + name)) {
          return false;
        }
      }
      return true;
    };
    for (const c of this.draft.colors) {
      if (!checkSubs(c.subs, c.label.trim() || c.color)) {
        return false;
      }
    }
    const seen = new Set();
    for (const c of this.draft.colors) {
      if (seen.has(c.color)) {
        this.alert(this.S("dlgDuplicate", { color: c.color }));
        return false;
      }
      seen.add(c.color);
    }
    return true;
  }

  // -------------------------------------------------------------------
  // Profile actions
  // -------------------------------------------------------------------
  async onSelectProfile(id) {
    if (!id || id === this.baseId) {
      return;
    }
    if (!(await this.resolveUnsaved())) {
      this.selectMenu(this.profileMenu, this.baseId);
      return;
    }
    // With “Profile per Document” the menu only chooses the profile to edit.
    // Without it, it also activates the profile for all documents, as in the reader.
    if (!this.SB.Profiles.enabled()) {
      try {
        await this.own(() => this.Store.setDefault(id));
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
    this.loadDraft(id);
    this.render();
    if (this.SB.Profiles.enabled()) {
      this.loadUsage();
    }
  }

  async onLanguage(lang) {
    if (!lang || lang === this.SB.lang) {
      return;
    }
    await this.Store.setSetting("language", lang);
    // Presets have language-dependent labels: reload them as long as nothing was changed
    if (this.isPreset() && !this.isDirty()) {
      this.loadDraft(this.baseId);
    }
    this.notice = this.S("optRestartHint");
    this.render();
  }

  /** Saves the draft. Returns true if it was saved. */
  async save({ rerender = true } = {}) {
    this.closePicker(false);
    this.closePopover();
    if (!this.validate()) {
      return false;
    }
    const SB = this.SB;
    const Library = this.Library;
    const base = this.Store.getProfile(this.baseId);
    const baseEntry = c => base && base.colors.find(x => x.id === c.id);
    // Descriptions edited in the separate window meanwhile win over unchanged ones here
    try {
      const loaded = new Map(JSON.parse(this.snapshot).map(([id, , , , desc]) => [id, desc]));
      for (const c of this.draft.colors) {
        const o = baseEntry(c);
        if (o && loaded.has(c.id) && SB.cleanDescription(c.description) === loaded.get(c.id)
          && SB.cleanDescription(o.description) !== loaded.get(c.id)) {
          c.description = o.description || "";
        }
      }
    }
    catch (e) {
      SB.logError(e);
    }

    // 1. Changed colors that are already in use
    const used = [];
    for (const c of this.draft.colors) {
      const o = baseEntry(c);
      if (o && o.color !== c.color && (this.usage.get(o.color) || 0) > 0) {
        used.push({ from: o.color, to: c.color, label: c.label.trim() || o.label.trim() || this.S("unnamed"), n: this.usage.get(o.color) });
      }
    }
    // 2. Renamed labels whose tag BetterAnnotations has already added
    const renames = [];
    for (const c of this.draft.colors) {
      const o = baseEntry(c);
      if (!o || !o.label.trim() || !c.label.trim() || o.label.trim() === c.label.trim()) {
        continue;
      }
      const fromTag = Library.tagForLabel(o.label);
      const toTag = Library.tagForLabel(c.label);
      const n = Library.countTag(fromTag);
      if (n) {
        renames.push({ from: o.label.trim(), to: c.label.trim(), fromTag, toTag, n });
      }
    }

    // 2b. Subcategories: renamed and moved ones take their annotations along (a move to another
    // color after a question), deleted ones on request
    let subRenames = [];
    let subRemove = [];
    if (SB.Subs.enabled() && base && !this.isPreset()) {
      const diff = this.subsDiff(base, this.draft);
      try {
        if (diff.moves.length) {
          subRenames = await SB.Subs.planMoves(this.baseId, diff.moves);
          const recolored = subRenames.filter(ch => ch.a);
          if (recolored.length) {
            const list = [...new Set(diff.moves.filter(m => m.toColor !== m.fromColor).map(m => "• " + m.path))].slice(0, 12).join("\n");
            if (!this.confirmAction(this.S("dlgSubsMoveTitle"), this.S("dlgSubsMoveText", { list, n: recolored.length }), this.S("dlgSubsMove"))) {
              return false;
            }
          }
        }
        if (diff.removed.length) {
          const plan = await SB.Subs.planRemove(this.baseId, diff.removed);
          if (plan.length) {
            const list = [...new Set(diff.removed.map(r => "• " + r.path))].slice(0, 12).join("\n");
            const choice = this.confirm3(this.S("dlgSubsRemoveTitle"), this.S("dlgSubsRemoveText", { list, n: plan.length }),
              this.S("dlgSubsRemove"), this.S("dlgKeepTags"), 2);
            if (choice === 1) {
              return false;
            }
            if (choice === 0) {
              subRemove = plan;
            }
          }
        }
      }
      catch (e) {
        SB.logError(e);
      }
    }

    let recolor = false;
    // With “Profile per Document” only the annotations of this profile change
    const recolorOnly = SB.Profiles.enabled() ? this.baseId : null;
    if (used.length) {
      const list = used.map(u => "• " + u.label + ": " + u.from + " → " + u.to + " (" + u.n + "×)").join("\n");
      const choice = this.confirm3(this.S("dlgSaveRecolorTitle"),
        recolorOnly ? this.S("dlgSaveRecolorTextProfile", { list, profile: this.draft.name }) : this.S("dlgSaveRecolorText", { list }),
        this.S("dlgRecolor"), this.S("dlgSaveOnly"), 2);
      if (choice === 1) {
        return false;
      }
      recolor = choice === 0;
    }
    const doRenames = [];
    for (const r of renames) {
      const choice = this.confirm3(this.S("dlgRenameTagsTitle"), this.S("dlgRenameTagsText", r),
        this.S("dlgRenameTags"), this.S("dlgKeepTags"), 2);
      if (choice === 1) {
        return false;
      }
      if (choice === 0) {
        doRenames.push(r);
      }
    }

    try {
      let saved;
      if (this.isPreset()) {
        const name = this.promptName(this.S("dlgSavePresetTitle"), this.S("dlgSavePresetText"), this.suggestName());
        if (!name) {
          return false;
        }
        const colors = this.draft.colors.map(c => Object.assign({}, c, { id: SB.uid("c") }));
        const presetId = this.baseId;
        saved = await this.own(() => this.Store.saveProfile({ id: SB.uid("p"), name, colors }, { activate: this.Store.data.activeProfileId === presetId }));
        // The changed preset becomes the new profile in the documents that showed it
        await this.replaceInOpenDocuments(presetId, saved.id);
      }
      else {
        saved = await this.own(() => this.Store.saveProfile({
          id: this.baseId,
          name: base ? base.name : this.draft.name,
          colors: this.draft.colors,
        }));
      }
      this.loadDraft(saved.id);
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
      return false;
    }

    // 3. Change the library (after saving, so that tags get the new labels)
    if (recolor || doRenames.length || subRenames.length || subRemove.length) {
      await this.runLibraryTask(async () => {
        const total = { done: 0, skipped: 0 };
        const add = (r) => {
          total.done += r.done;
          total.skipped += r.skipped;
        };
        if (recolor) {
          const pairs = used.map(u => [u.from, u.to]);
          add(await Library.run("recolor", Library.recolorParams(pairs, used.map(u => u.label)), await Library.planRecolor(pairs, { only: recolorOnly })));
        }
        for (const r of doRenames) {
          add(await Library.run("tagsRename", { from: r.fromTag, to: r.toTag }, Library.planRenameTag(r.fromTag, r.toTag)));
        }
        if (subRenames.length) {
          add(await Library.run("subsRename", { profile: this.draft.name }, subRenames));
        }
        if (subRemove.length) {
          add(await Library.run("subsRemove", { profile: this.draft.name }, subRemove));
        }
        return total;
      });
      return true;
    }
    if (rerender) {
      this.render();
    }
    return true;
  }

  /** Open documents with profile `from` switch to profile `to` (after saving a changed preset). */
  /**
   * A new profile: without “Profile per Document” it becomes the active
   * profile (as before); the second own profile brings a one-time tip about
   * the function. With it, a notice says where to choose the profile.
   */
  async afterNewProfile(saved) {
    const SB = this.SB;
    if (SB.Profiles.enabled()) {
      this.notice = this.S("newProfileHint", { name: saved.name });
      return;
    }
    await this.own(() => this.Store.setDefault(saved.id));
    if (this.Store.getProfiles().length >= 2 && !SB.setting("tipProfilesShown")) {
      this.notice = this.S("tipProfilesPerDocument");
      await this.own(() => this.Store.setSetting("tipProfilesShown", true));
    }
  }

  async replaceInOpenDocuments(from, to) {
    const P = this.SB.Profiles;
    if (!P.enabled()) {
      return;
    }
    for (const reader of P.openReaders()) {
      try {
        if (P.forReader(reader) === from) {
          await P.setForReader(reader, to);
        }
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  }

  discard() {
    this.loadDraft(this.baseId);
    this.render();
  }

  /**
   * Subcategories that changed between the saved profile and the draft, by
   * the IDs of labels and subcategories (an ID keeps its owner when it
   * changes level). moves: [{ fromColor, fromKey, fromEntry, toColor, toKey }],
   * key null = the label itself (annotations of the color without a
   * subcategory); removed: [{ colors, key, path }]. A label left empty keeps
   * the tags as they are; a changed color of the same label is the recolor
   * of step 1, not a move.
   */
  subsDiff(base, draft) {
    const Subs = this.SB.Subs;
    const collect = (profile) => {
      const map = new Map();
      for (const e of profile.colors) {
        map.set(e.id, { type: "entry", entry: e, color: e.color, key: null });
        for (const n of Subs.list(e)) {
          map.set(n.id, { type: "node", entry: e, color: e.color, key: n.key, node: n });
        }
      }
      return map;
    };
    const before = collect(base);
    const after = collect(draft);
    const unnamed = new Set(draft.colors.filter(c => !String(c.label || "").trim()).map(c => c.id));
    const moves = [];
    const removed = [];
    for (const [id, o] of before) {
      const n = after.get(id);
      if (o.type === "entry") {
        if (n && n.type === "node") {
          moves.push({ fromColor: o.color, fromKey: null, fromEntry: o.entry, toColor: n.color, toKey: n.key, path: Subs.pathText(n.node, n.entry, true),
            fromLabel: o.entry.label, toLabel: n.entry.label });
        }
        continue;
      }
      if (!n) {
        if (!unnamed.has(o.entry.id)) {
          removed.push({ colors: [o.color], key: o.key, path: Subs.pathText(o.node, o.entry, true) });
        }
        continue;
      }
      if (n.type === "entry") {
        moves.push({ fromColor: o.color, fromKey: o.key, toColor: n.color, toKey: null, path: n.entry.label.trim(),
          fromLabel: o.entry.label, toLabel: n.entry.label });
        continue;
      }
      const toColor = n.entry.id === o.entry.id ? o.color : n.color;
      if (n.key !== o.key || toColor !== o.color) {
        moves.push({ fromColor: o.color, fromKey: o.key, toColor, toKey: n.key, path: Subs.pathText(n.node, n.entry, true),
          fromLabel: o.entry.label, toLabel: n.entry.label });
      }
    }
    return { moves, removed };
  }

  resetToPlus() {
    if (!Services.prompt.confirm(this.win, this.S("dlgResetTitle"), this.S("dlgResetText"))) {
      return;
    }
    const keep = new Map(this.draft.colors.map(c => [c.color, c.id]));
    this.draft.colors = this.Store.plusPreset().colors.map(c => Object.assign({}, c, { id: keep.get(c.color) || this.SB.uid("c") }));
    this.flip(() => this.renderList());
    this.updateDirty();
  }

  /**
   * Create a profile: empty (one unnamed color, the first of Pastel Bold),
   * Better Standard, Zotero+ or a copy of the current palette (beta.4: a
   * list instead of two buttons, empty first). The new profile is shown
   * afterwards.
   */
  async newProfile() {
    const S = (k, a) => this.S(k, a);
    const options = [S("dlgNewEmpty"), S("dlgNewFromBetter"), S("dlgNewFromPlus"), S("dlgNewFromCurrent")];
    const picked = { value: 0 };
    if (!Services.prompt.select(this.win, S("dlgNewTitle"), S("dlgNewSourceText"), options, picked)) {
      return;
    }
    let source;
    if (picked.value === 3) {
      // Current palette including unsaved changes; the old profile stays unchanged
      source = this.draft.colors;
    }
    else {
      if (!(await this.resolveUnsaved())) {
        return;
      }
      source = picked.value === 1 ? this.Store.betterPreset().colors
        : picked.value === 2 ? this.Store.plusPreset().colors
          : [{ color: this.SB.NEW_PROFILE_COLORS[0], label: "", enabled: true }];
    }
    const name = this.promptName(this.S("dlgNewTitle"), this.S("dlgNameText"), this.suggestName());
    if (!name) {
      return;
    }
    const colors = source.map(c => Object.assign({}, c, { id: this.SB.uid("c") }));
    try {
      const saved = await this.own(() => this.Store.saveProfile({ id: this.SB.uid("p"), name, colors }));
      await this.afterNewProfile(saved);
      this.loadDraft(saved.id);
      this.render();
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  async renameProfile() {
    const p = this.Store.getProfile(this.baseId);
    if (!p || this.isPreset()) {
      return;
    }
    const name = this.promptName(this.S("dlgRenameTitle"), this.S("dlgNameText"), p.name, p.id);
    if (!name || name === p.name) {
      return;
    }
    const P = this.SB.Profiles;
    const fromTag = P.tagForName(p.name);
    const toTag = P.tagForName(name);
    await this.own(() => this.Store.saveProfile(Object.assign({}, p, { name })));
    this.draft.name = name;
    // Profile tags follow the new name
    const changes = await this.Library.planRetag(fromTag, toTag);
    if (changes.length) {
      await this.runLibraryTask(() => this.Library.run("profileRename", { from: fromTag, to: toTag }, changes));
      return;
    }
    this.render();
  }

  /** Delete the current profile; asks what happens to its profile tags (remove, move, keep). */
  async deleteProfile() {
    const p = this.Store.getProfile(this.baseId);
    if (!p || this.isPreset()) {
      return;
    }
    const P = this.SB.Profiles;
    const tag = P.tagForName(p.name);
    const tagged = await this.Library.planRetag(tag, null);
    let retag = null; // null: keep the tags
    if (tagged.length) {
      // What happens to the profile tags: remove, give to another profile, keep
      const targets = this.Store.listForMenu().filter(x => x.id !== p.id);
      const options = [
        this.S("dlgDeleteTagsRemove"),
        ...targets.map(x => this.S("dlgDeleteTagsMove", { profile: x.name })),
        this.S("dlgDeleteTagsKeep"),
      ];
      const selected = {};
      const ok = Services.prompt.select(this.win, this.S("dlgDeleteTitle"),
        this.S("dlgDeleteTagsText", { name: p.name, n: tagged.length, tag }), options, selected);
      if (!ok) {
        return;
      }
      const i = selected.value;
      if (i === 0) {
        retag = { to: null, changes: tagged };
      }
      else if (i <= targets.length) {
        const to = P.tagForName(targets[i - 1].name);
        retag = { to, changes: await this.Library.planRetag(tag, to) };
      }
    }
    else if (!Services.prompt.confirm(this.win, this.S("dlgDeleteTitle"), this.S("dlgDeleteText", { name: p.name }))) {
      return;
    }
    await this.own(() => this.Store.deleteProfile(p.id));
    this.loadDraft(P.currentId());
    if (retag && retag.changes.length) {
      await this.runLibraryTask(() => retag.to
        ? this.Library.run("profileRename", { from: tag, to: retag.to }, retag.changes)
        : this.Library.run("profileRemove", { tag }, retag.changes));
      return;
    }
    this.render();
  }

  // -------------------------------------------------------------------
  // Files
  // -------------------------------------------------------------------
  /** Show a file in the system's file manager (folder opened, file selected). */
  revealFile(path) {
    try {
      if (Zotero.File.reveal) {
        Zotero.File.reveal(path);
        return;
      }
      const file = Zotero.File.pathToFile(path);
      file.reveal();
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  showFolder() {
    try {
      if (Zotero.File.reveal) {
        Zotero.File.reveal(this.Store.path);
        return;
      }
    }
    catch (e) {}
    try {
      Zotero.launchFile(this.Store.dir);
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /**
   * File picker. filters: [[name, pattern], …]; when saving, defaultName is suggested.
   */
  async pickFile(save, defaultName, { title = null, filters = [["JSON", "*.json"]] } = {}) {
    let FilePicker = null;
    try {
      FilePicker = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs").FilePicker;
    }
    catch (e) {
      this.SB.logError(e);
    }
    if (!FilePicker) {
      return null;
    }
    const fp = new FilePicker();
    fp.init(this.win, title || (save ? this.S("btnExport") : this.S("btnImport")), save ? fp.modeSave : fp.modeOpen);
    for (const [name, pattern] of filters) {
      fp.appendFilter(name, pattern);
    }
    if (save) {
      fp.defaultString = defaultName || "Better Annotations.json";
    }
    const rv = await fp.show();
    if (rv === fp.returnOK || rv === fp.returnReplace) {
      return fp.file;
    }
    return null;
  }

  /** Write a full backup of all plugin data to a file. */
  async saveFullBackup() {
    const SB = this.SB;
    try {
      const date = new Date().toISOString().slice(0, 10);
      const path = await this.pickFile(true, "Better Annotations - " + this.S("fileFullBackup") + " " + date + ".json",
        { title: this.S("btnFullBackup") });
      if (!path) {
        return;
      }
      const data = await this.Library.buildFullBackup();
      await Zotero.File.putContentsAsync(path, JSON.stringify(data));
      this.notice = this.S("fullBackupDone");
      this.render();
      return true;
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  /** Restore settings and profiles from a full backup file. */
  async loadFullBackup() {
    const SB = this.SB;
    let obj;
    let info;
    try {
      const path = await this.pickFile(false, null, { title: this.S("btnFullRestore") });
      if (!path) {
        return;
      }
      obj = JSON.parse(await Zotero.File.getContentsAsync(path));
      info = this.Library.inspectFullBackup(obj);
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("importError", { msg: e.message }));
      return;
    }
    const text = this.S("dlgFullRestoreText", {
      date: SB.formatDate(info.created),
      p: info.profiles,
      h: info.history,
      t: info.tags,
      b: info.backups,
    });
    if (!this.confirmAction(this.S("dlgFullRestoreTitle"), text, this.S("dlgFullRestore"))) {
      return;
    }
    try {
      await this.own(() => this.Library.restoreFullBackup(obj));
      this.loadDraft(this.SB.Profiles.currentId());
      await this.loadUsage();
      this.notice = this.S("fullRestoreDone");
      this.render();
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  /** Exports the profile shown as a single file; the file name contains the profile name. */
  async exportProfiles() {
    const SB = this.SB;
    const profile = this.clone(this.draft);
    const fileName = SB.safeFileName(profile.name) + " - Better Annotations.json";
    try {
      const path = await this.pickFile(true, fileName);
      if (!path) {
        return;
      }
      await Zotero.File.putContentsAsync(path, JSON.stringify(this.Store.exportProfile(profile), null, 2));
      this.notice = this.S("exportProfileDone", { name: profile.name });
      this.render();
    }
    catch (e) {
      SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  /**
   * Warning below the tabs while another plugin for annotation colors is
   * active (see Conflicts); closed with ×, back when such a plugin is
   * turned on again. Red like a warning, built like the blue notices.
   */
  renderConflictWarning() {
    const C = this.SB.Conflicts;
    const S = (k, a) => this.S(k, a);
    const old = this.conflictEl;
    this.conflictEl = null;
    if (!this.navEl || !C.warningVisible()) {
      old?.remove();
      return;
    }
    const plugins = C.activePlugins();
    const importable = C.importablePlugins();
    const close = this.h("button", {
      class: "bac-warning-close",
      title: S("btnCloseWarning"),
      "aria-label": S("btnCloseWarning"),
      on: { click: () => C.dismiss().catch(e => this.SB.logError(e)) },
    }, this.SB.Icons.make(this.doc, "close", 16));
    const actions = this.h("div", { class: "bac-bar bac-warning-actions" },
      this.button(S("btnManagePlugins"), () => C.openPluginManager()),
      ...importable.map(p => this.button(importable.length > 1 ? S("btnImportFrom", { name: p.name }) : S("btnImportNames"),
        () => this.importConflictNames(p.id))));
    const el = this.h("div", { class: "bac-warning", role: "note" },
      // What is active, then what happens and what to do: one paragraph each
      this.h("div", { class: "bac-warning-text" }, String(C.warningText(plugins)).split(/\n\n+/).map(t => this.h("p", { text: t }))),
      actions,
      close);
    if (old) {
      old.replaceWith(el);
    }
    else {
      this.navEl.after(el);
    }
    this.conflictEl = el;
  }

  /** Take over the labels of another plugin as a new profile and show it. */
  async importConflictNames(id) {
    try {
      const profile = await this.SB.Conflicts.importNames(id);
      if (!profile) {
        return;
      }
      this.notice = this.S("conflictImported", { name: profile.name });
      this.tab = "profiles";
      await this.onSelectProfile(profile.id); // asks if there are unsaved changes
      if (this.notice) {
        this.render();
      }
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("saveError", { msg: e.message }));
    }
  }

  /** Imports a profile from a file and shows it (older multi-profile files: all of them). */
  async importProfiles() {
    try {
      const path = await this.pickFile(false);
      if (!path) {
        return;
      }
      const raw = await Zotero.File.getContentsAsync(path);
      const imported = await this.Store.importProfiles(JSON.parse(raw));
      if (!imported.length) {
        this.alert(this.S("importError", { msg: this.S("importNoProfile") }));
        return;
      }
      this.notice = imported.length === 1
        ? this.S("importOne", { name: imported[0].name })
        : this.S("importResult", { n: imported.length });
      if (imported.length === 1) {
        await this.onSelectProfile(imported[0].id); // asks if there are unsaved changes
      }
      if (this.notice) {
        this.render(); // profile not switched: show the message anyway
      }
    }
    catch (e) {
      this.SB.logError(e);
      this.alert(this.S("importError", { msg: e.message }));
    }
  }

  // -------------------------------------------------------------------
  // Style
  // -------------------------------------------------------------------
  injectStyle() {
    // Styles of the page, Zotero's context menu (palette menu, preview) and the number of annotations
    // Frame and menus of the family UI kit, then this plugin's own parts
    const Kit = BetterAnnotations.Kit;
    const css = Kit.css() + BetterAnnotations.PREFS_CSS + Kit.menuCSS() + BetterAnnotations.COUNT_CSS;
    const style = this.h("style", {});
    style.textContent = css;
    this.root.append(style);
  }
};

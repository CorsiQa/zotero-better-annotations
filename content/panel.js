/* Better Annotations – labels of the active profile with counts
 *
 * Shown in two places with the same content:
 *  - a section “Better Annotations” in Zotero's item pane (library and
 *    reader), registered with Zotero.ItemPaneManager.registerSection
 *  - a separate window that follows the active reader tab, e.g. for a
 *    second screen
 *
 * Content: profile selection, one row per label with color, number of
 * annotations and (optionally) the description, which can be edited in
 * place. In the reader, a click on a row turns on an annotation tool with
 * this color; a second click switches back to the pointer. In the library,
 * the section counts the annotations of all files of the selected item.
 *
 * Header buttons: “Open in Separate Window” uses Zotero's own icon
 * (open-link.svg, AGPL-3.0, Corporation for Digital Scholarship), as other
 * plugins use it for the same action.
 */

/* global Zotero, BetterAnnotations */

BetterAnnotations.Panel = {
  _views: new Set(),
  _sectionKey: null,
  _popout: null,
  _popoutTarget: null,
  _observerID: null,
  _refreshTimer: null,
  _pollTimer: null,
  _pollWin: null,
  _lastTabID: null,
  _collapsedContextPane: false,
  POPOUT_MAX_WIDTH: 380,
  // Fallback when the bar cannot be measured; otherwise the least width follows the bar (beta.4, see barMinWidth)
  POPOUT_MIN_WIDTH: 200,
  POPOUT_MIN_HEIGHT: 320,

  get SB() {
    return BetterAnnotations;
  },

  // -------------------------------------------------------------------
  // Lifecycle
  // -------------------------------------------------------------------

  init() {
    const SB = this.SB;
    this._unlisten = SB.Store.onChange(what => this.onStoreChange(what));
    try {
      this._observerID = Zotero.Notifier.registerObserver({
        notify: (event, type, ids, extra) => this.onNotify(event, type, ids, extra),
      }, ["item", "tab"], "better-annotations-panel");
    }
    catch (e) {
      SB.logError(e);
    }
    for (const win of this.mainWindows()) {
      this.onMainWindowLoad(win);
    }
    this.updateSection();
    this.placeSidenav();
    // The reader reports no event when the tool color changes: check once per second
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    if (win) {
      this._pollWin = win;
      this._pollTimer = win.setInterval(() => this.poll(), 1000);
    }
  },

  shutdown() {
    this.stopOneShot();
    this._oneShot.clear();
    if (this._pollTimer && this._pollWin) {
      try {
        this._pollWin.clearInterval(this._pollTimer);
      }
      catch (e) {}
    }
    this._pollTimer = null;
    if (this._unlisten) {
      this._unlisten();
      this._unlisten = null;
    }
    if (this._observerID) {
      Zotero.Notifier.unregisterObserver(this._observerID);
      this._observerID = null;
    }
    this.unplaceSidenav();
    this.unregisterSection();
    this.closePopout();
    for (const win of this.mainWindows()) {
      this.onMainWindowUnload(win);
    }
  },

  mainWindows() {
    try {
      return Zotero.getMainWindows ? Zotero.getMainWindows() : [Zotero.getMainWindow()].filter(Boolean);
    }
    catch (e) {
      return [];
    }
  },

  /** The section header gets its text from a Fluent file (locale/en-US/better-annotations.ftl). */
  onMainWindowLoad(win) {
    try {
      win.MozXULElement?.insertFTLIfNeeded("better-annotations.ftl");
    }
    catch (e) {
      this.SB.logError(e);
    }
    this.placeSidenav();
  },

  onMainWindowUnload(win) {
    try {
      win.document.querySelector("link[href=\"better-annotations.ftl\"]")?.remove();
    }
    catch (e) {}
  },

  // -------------------------------------------------------------------
  // Section in the item pane
  // -------------------------------------------------------------------

  updateSection() {
    const want = this.SB.setting("showItemPaneSection") !== false;
    if (want && !this._sectionKey) {
      this.registerSection();
    }
    else if (!want && this._sectionKey) {
      this.unregisterSection();
    }
  },

  /** Register the section in Zotero's item pane (Zotero 7+). */
  registerSection() {
    const SB = this.SB;
    if (!Zotero.ItemPaneManager?.registerSection) {
      SB.log("item pane sections not available");
      return;
    }
    const args = JSON.stringify({ label: SB.S("pluginName") });
    // Small version of the logo (16 to 24 px); its light card works in dark mode as well
    const icon = SB.rootURI + "content/icons/icon-16.svg";
    const darkIcon = icon;
    try {
      this._sectionKey = Zotero.ItemPaneManager.registerSection({
        paneID: "labels",
        pluginID: SB.id,
        header: { l10nID: "better-annotations-section-header", l10nArgs: args, icon, darkIcon },
        sidenav: { l10nID: "better-annotations-section-sidenav", l10nArgs: args, icon, darkIcon },
        // Tooltips of header buttons come from Fluent only (locale/*/better-annotations.ftl)
        sectionButtons: [
          {
            type: "bac-popout",
            icon: "chrome://zotero/skin/16/universal/open-link.svg",
            l10nID: "better-annotations-popout",
            onClick: ({ tabType }) => this.openPopout({ collapse: String(tabType || "").startsWith("reader") }),
          },
          {
            type: "bac-top",
            icon: "chrome://better-annotations/content/icons/to-top.svg",
            l10nID: "better-annotations-top",
            onClick: ({ body }) => this.scrollToTop(body),
          },
        ],
        onInit: ({ body }) => {
          body.bacView = new BetterAnnotations.PanelView(body, "section");
          this._views.add(body.bacView);
          this.extendHeaderMenu(body);
        },
        onDestroy: ({ body }) => {
          if (body.bacView) {
            this._views.delete(body.bacView);
            body.bacView = null;
          }
        },
        onItemChange: ({ body, item, tabType, setEnabled }) => {
          const target = this.targetFor(body, item, tabType);
          setEnabled(!!target);
          if (body.bacView) {
            body.bacView.target = target;
          }
          this.syncSectionHost(body, target);
          return true;
        },
        onRender: ({ body, setSectionSummary }) => {
          const view = body.bacView;
          if (view) {
            view.setSummary = setSectionSummary;
            view.render();
          }
        },
      }) || null;
    }
    catch (e) {
      SB.logError(e);
      this._sectionKey = null;
    }
    this.placeSidenav();
  },

  // -------------------------------------------------------------------
  // Context menus of the section header and the side navigation button
  // -------------------------------------------------------------------

  /** Own entries for the context menu of the section header (below Zotero's). */
  extendHeaderMenu(body) {
    const SB = this.SB;
    const win = body.ownerDocument && body.ownerDocument.defaultView;
    if (!win) {
      return;
    }
    const tryAdd = (attempt) => {
      const section = body.closest && body.closest("collapsible-section");
      const menu = section && section._contextMenu;
      if (!menu) {
        if (attempt < 20) {
          win.setTimeout(() => tryAdd(attempt + 1), 100);
        }
        return;
      }
      if (menu.querySelector(".bac-menu-own")) {
        return;
      }
      const doc = menu.ownerDocument;
      const sep = doc.createXULElement("menuseparator");
      sep.className = "bac-menu-own";
      menu.append(sep);
      for (const entry of this.ownMenuEntries()) {
        const item = doc.createXULElement("menuitem");
        item.className = "bac-menu-own";
        item.dataset.bacEntry = entry.id;
        item.addEventListener("command", () => { try { entry.run(); } catch (err) { SB.logError(err); } });
        menu.append(item);
      }
      menu.addEventListener("popupshowing", (e) => {
        if (e.target !== menu) {
          return;
        }
        const separate = SB.setting("sidenavPlacement") === "separate";
        // Entries switched off under General → Menus disappear; the separator goes with the last of them
        let any = false;
        for (const item of menu.querySelectorAll("menuitem.bac-menu-own")) {
          const entry = this.ownMenuEntries().find(x => x.id === item.dataset.bacEntry);
          item.setAttribute("label", entry ? entry.label() : "");
          item.hidden = !entry || SB.setting(entry.key) === false;
          any = any || !item.hidden;
        }
        const sepEl = menu.querySelector("menuseparator.bac-menu-own");
        if (sepEl) {
          sepEl.hidden = !any;
        }
        if (separate) {
          // Zotero moves sections only within its own group of buttons
          for (const cls of ["zotero-menuitem-reorder-up", "zotero-menuitem-reorder-down"]) {
            const item = menu.querySelector("." + cls);
            if (item) {
              item.hidden = true;
            }
          }
        }
      });
    };
    tryAdd(0);
  },

  /** Entries shared by the header menu and the menu of the side navigation button; key: their setting under General → Menus. */
  ownMenuEntries() {
    const SB = this.SB;
    const S = k => SB.S(k);
    return [
      { id: "popout", key: "menuSectionPopout", label: () => S("menuOpenPopout"), run: () => this.openPopout({ collapse: this.inReaderTab() }) },
      {
        id: "placement",
        key: "menuSectionPlacement",
        label: () => S(SB.setting("sidenavPlacement") === "separate" ? "menuSidenavJoin" : "menuSidenavSeparate"),
        run: () => SB.Store.setSetting("sidenavPlacement", SB.setting("sidenavPlacement") === "separate" ? "group" : "separate"),
      },
      {
        id: "remove",
        key: "menuSectionRemove",
        label: () => S("menuRemoveSection"),
        run: () => {
          SB.Store.setSetting("showItemPaneSection", false);
          SB.notify(S("noticeSectionRemoved"));
        },
      },
    ];
  },

  inReaderTab() {
    try {
      const win = Zotero.getMainWindow();
      return String(win.Zotero_Tabs.selectedType || "").startsWith("reader");
    }
    catch (e) {
      return false;
    }
  },

  // -------------------------------------------------------------------
  // Own group in the side navigation (optional, setting “sidenavPlacement”)
  // -------------------------------------------------------------------

  _navWatch: new WeakMap(),
  _navs: new Set(),

  /**
   * “Own Area” in a reader tab: the list is in its own pane, so the section is
   * hidden in the section list. Back in the group, it is shown again at once
   * (also without a change of the item).
   */
  syncSectionHost(body, target) {
    const own = !!target && target.mode === "reader" && this.SB.setting("sidenavPlacement") === "separate";
    const host = body.closest("item-pane-custom-section") || body.parentElement;
    if (host && host.style.display !== (own ? "none" : "")) {
      host.style.display = own ? "none" : "";
    }
  },

  syncSectionHosts() {
    for (const view of this._views) {
      if (view.kind === "section" && view.root && view.root.isConnected) {
        try { this.syncSectionHost(view.root, view.target); } catch (e) { this.SB.logError(e); }
      }
    }
  },

  placeSidenav() {
    this.syncSectionHosts();
    for (const win of this.mainWindows()) {
      let navs = [];
      try {
        navs = Array.from(win.document.querySelectorAll("item-pane-sidenav"));
      }
      catch (e) {}
      for (const nav of navs) {
        try { this.prepareNav(nav); } catch (err) { this.SB.logError(err); }
        try { this.placeIn(nav); } catch (err) { this.SB.logError(err); }
      }
    }
  },

  /** The wrapper of the section's button in the side navigation, if the target is in it. */
  ownWrapper(target) {
    const key = this._sectionKey;
    const wrapper = target && target.closest ? target.closest(".pin-wrapper") : null;
    return key && wrapper && wrapper.querySelector(".btn[data-pane=\"" + key.replace(/["\\]/g, "\\$&") + "\"]") ? wrapper : null;
  },

  /**
   * Once per side navigation, in both places of the button:
   * - Zotero's context menu of the button gets the own entries (open in a
   *   window, own area or back to the sections, remove);
   * - the button can be dragged over the divider: below the other buttons it
   *   gets its own area, back into their group it is a section again. The
   *   context menu is the alternative without dragging (WCAG 2.5.7).
   */
  prepareNav(nav) {
    if (nav._bacNav) {
      return;
    }
    const SB = this.SB;
    const doc = nav.ownerDocument;
    const TYPE = "application/x-bac-sidenav";
    const h = {};
    // Context menu of Zotero (button among the sections)
    const menu = nav.querySelector("menupopup.context-menu");
    if (menu) {
      const sep = doc.createXULElement("menuseparator");
      sep.className = "bac-nav-own";
      menu.append(sep);
      for (const entry of this.ownMenuEntries()) {
        const item = doc.createXULElement("menuitem");
        item.className = "bac-nav-own";
        item.dataset.bacEntry = entry.id;
        item.addEventListener("command", () => { try { entry.run(); } catch (err) { SB.logError(err); } });
        menu.append(item);
      }
      h.menu = menu;
      h.popup = (e) => {
        if (e.target !== menu) {
          return;
        }
        const mine = !!this._sectionKey && nav._contextMenuTarget === this._sectionKey;
        let any = false;
        for (const item of menu.querySelectorAll("menuitem.bac-nav-own")) {
          const entry = this.ownMenuEntries().find(x => x.id === item.dataset.bacEntry);
          item.setAttribute("label", entry ? entry.label() : "");
          item.hidden = !mine || !entry || SB.setting(entry.key) === false;
          any = any || !item.hidden;
        }
        // Zotero's own entries above: a line only when one of them is visible
        const zoteroShown = Array.from(menu.children).some(c => !c.classList.contains("bac-nav-own") && c.localName === "menuitem" && !c.hidden);
        sep.hidden = !any || !zoteroShown;
      };
      menu.addEventListener("popupshowing", h.popup);
    }
    // Dragging the button: Zotero 7.0 does not make it draggable
    h.down = (e) => {
      const wrapper = this.ownWrapper(e.target);
      if (wrapper && !wrapper.draggable) {
        wrapper.draggable = true;
      }
    };
    h.start = (e) => {
      if (this.ownWrapper(e.target) && e.dataTransfer) {
        e.dataTransfer.setData(TYPE, "1");
        e.dataTransfer.effectAllowed = "move";
      }
    };
    const zone = (e) => {
      if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes(TYPE)) {
        return null;
      }
      const main = nav.querySelector(".inherit-flex");
      const inMain = !!main && main.contains(e.target);
      const separate = SB.setting("sidenavPlacement") === "separate";
      if (separate && inMain) {
        return "group";
      }
      if (!separate && !inMain) {
        return "separate";
      }
      return null;
    };
    h.over = (e) => {
      const z = zone(e);
      if (!z) {
        this.showNavDrop(nav, null);
        return;
      }
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      this.showNavDrop(nav, z);
    };
    h.drop = (e) => {
      const z = zone(e);
      this.showNavDrop(nav, null);
      if (!z) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      SB.Store.setSetting("sidenavPlacement", z === "separate" ? "separate" : "group").catch(err => SB.logError(err));
    };
    h.leave = (e) => {
      if (!e.relatedTarget || !nav.contains(e.relatedTarget)) {
        this.showNavDrop(nav, null);
      }
    };
    h.end = () => this.showNavDrop(nav, null);
    nav.addEventListener("mousedown", h.down, true);
    nav.addEventListener("dragstart", h.start, true);
    nav.addEventListener("dragover", h.over);
    nav.addEventListener("drop", h.drop, true);
    nav.addEventListener("dragleave", h.leave);
    nav.addEventListener("dragend", h.end, true);
    nav._bacNav = h;
    this._preparedNavs.add(nav);
  },

  _preparedNavs: new Set(),

  /**
   * Where the button lands: a line in the accent color below the other buttons
   * (own area) or a frame around their group (back to the sections).
   */
  showNavDrop(nav, where) {
    const main = nav.querySelector(".inherit-flex");
    let line = nav.querySelector(".bac-sidenav-drop");
    if (where === "separate" && main) {
      if (!line) {
        line = nav.ownerDocument.createElementNS("http://www.w3.org/1999/xhtml", "div");
        line.className = "bac-sidenav-drop";
        line.setAttribute("style", "flex:none;align-self:stretch;height:2px;min-height:2px;margin:4px 6px;border-radius:1px;"
          + "background:" + this.SB.accentFor(nav.ownerDocument.defaultView) + ";pointer-events:none;");
        main.after(line);
      }
    }
    else if (line) {
      line.remove();
    }
    if (main) {
      const frame = where === "group";
      if (frame !== main.hasAttribute("data-bac-drop")) {
        if (frame) {
          main.setAttribute("data-bac-drop", "1");
          main.style.outline = "2px solid " + this.SB.accentFor(nav.ownerDocument.defaultView);
          main.style.outlineOffset = "-1px";
          main.style.borderRadius = "5px";
        }
        else {
          main.removeAttribute("data-bac-drop");
          main.style.outline = "";
          main.style.outlineOffset = "";
          main.style.borderRadius = "";
        }
      }
    }
  },

  unprepareNavs() {
    for (const nav of [...this._preparedNavs]) {
      const h = nav._bacNav;
      if (h) {
        if (h.menu) {
          h.menu.removeEventListener("popupshowing", h.popup);
          for (const el of h.menu.querySelectorAll(".bac-nav-own")) {
            el.remove();
          }
        }
        nav.removeEventListener("mousedown", h.down, true);
        nav.removeEventListener("dragstart", h.start, true);
        nav.removeEventListener("dragover", h.over);
        nav.removeEventListener("drop", h.drop, true);
        nav.removeEventListener("dragleave", h.leave);
        nav.removeEventListener("dragend", h.end, true);
        this.showNavDrop(nav, null);
      }
      nav._bacNav = null;
      this._preparedNavs.delete(nav);
    }
  },

  /**
   * Moves the button of the section behind its own divider, like the notes
   * button of Zotero, or back into the group of the other sections.
   */
  placeIn(nav) {
    const SB = this.SB;
    const separate = !!this._sectionKey && SB.setting("sidenavPlacement") === "separate";
    const doc = nav.ownerDocument;
    const HTML = "http://www.w3.org/1999/xhtml";
    let group = nav.querySelector(".bac-sidenav-group");
    if (!separate) {
      this.removeOwnPanes();
      if (group) {
        const hadButton = !!group.querySelector(".btn");
        nav.querySelector(".bac-sidenav-divider")?.remove();
        group.remove();
        if (hadButton && this._sectionKey) {
          try {
            nav.render(); // Zotero creates the button again in its group
          }
          catch (e) {}
        }
      }
      this.unwatchNav(nav);
      return;
    }
    const main = nav.querySelector(".inherit-flex");
    const key = this._sectionKey;
    const btn = nav.querySelector(".btn[data-pane=\"" + key.replace(/["\\]/g, "\\$&") + "\"]");
    if (!main || !btn) {
      this.watchNav(nav);
      return;
    }
    if (!group) {
      const divider = doc.createElementNS(HTML, "div");
      divider.className = "divider bac-sidenav-divider";
      group = doc.createElementNS(HTML, "div");
      group.className = "bac-sidenav-group";
      group.setAttribute("style", "display:flex;flex-direction:inherit;align-items:inherit;justify-content:inherit;gap:inherit;border-radius:5px;");
      main.after(divider, group);
    }
    const wrapper = btn.parentElement;
    if (wrapper && wrapper.parentElement !== group) {
      // Draggable back into the group of the sections (prepareNav); Zotero's own reordering ends at its group
      wrapper.draggable = true;
      group.append(wrapper);
    }
    if (!btn.dataset.bacMenu) {
      btn.dataset.bacMenu = "1";
      // Own menu instead of Zotero's: it would move the button within the other group
      wrapper.addEventListener("contextmenu", e => this.openNavMenu(e), true);
      // In reader tabs the button shows an own area, like Zotero's notes
      wrapper.addEventListener("click", e => this.onOwnButton(e, nav), true);
      wrapper.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          this.onOwnButton(e, nav);
        }
      }, true);
    }
    if (!nav.dataset.bacOtherButtons) {
      nav.dataset.bacOtherButtons = "1";
      // Another button of the side navigation leaves the own area first
      nav.addEventListener("click", e => this.onOtherButton(e, nav), true);
    }
    this.ensureOwnPane(nav);
    this.syncNavGroup(nav);
    this.watchNav(nav);
  },

  /**
   * Own area in the context pane of reader tabs (“Own Area”): a panel next to
   * Zotero's item pane and notes pane in the same deck. The section itself is
   * hidden there, so the list exists once. In the library tab Zotero has no
   * such deck: the section stays in the list, its button behind a divider.
   */
  ensureOwnPane(nav) {
    const notes = nav.contextNotesPane;
    const deck = notes && notes.parentElement;
    if (!deck) {
      return null;
    }
    let pane = Array.from(deck.children).find(c => c.classList && c.classList.contains("bac-context-pane"));
    if (pane) {
      return pane;
    }
    const doc = nav.ownerDocument;
    const HTML = "http://www.w3.org/1999/xhtml";
    pane = doc.createXULElement("vbox");
    pane.className = "bac-context-pane";
    pane.setAttribute("flex", "1");
    // Placed like Zotero's own panes in this deck (scss/components/_contextPane.scss: the item deck and the notes
    // deck are absolute with the full height and width). Without that the area grew with its list and the
    // context pane cut it off at the bottom, so nothing could scroll (beta.3, beta.4-test.1).
    pane.setAttribute("style", "position:absolute;height:100%;width:100%;min-height:0;min-width:0;overflow:hidden;display:flex;flex-direction:column;");
    pane.setAttribute("role", "tabpanel");
    pane.setAttribute("aria-label", this.SB.S("pluginName"));
    const root = doc.createElementNS(HTML, "div");
    root.className = "bac-context-pane-root";
    // The bar stays at the top, only the list below it scrolls (.bac-p-scroll, see PanelView._build)
    root.setAttribute("style", "flex:1;min-width:0;min-height:0;height:100%;display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;");
    pane.append(root);
    deck.append(pane);
    const view = new BetterAnnotations.PanelView(root, "pane");
    view.target = this.currentReaderTarget();
    pane.bacView = view;
    this._views.add(view);
    this._panes.add(pane);
    view.render();
    return pane;
  },

  _panes: new Set(),

  ownPaneShown(nav) {
    const pane = this.ensureOwnPane(nav);
    return !!pane && pane.parentElement.selectedPanel === pane && !nav.container?._collapsed;
  },

  onOwnButton(e, nav) {
    if (this.SB.setting("sidenavPlacement") !== "separate") {
      return;
    }
    const pane = this.ensureOwnPane(nav);
    if (!pane || (e.type === "click" && e.button !== 0)) {
      return; // library tab: Zotero scrolls to the section
    }
    e.preventDefault();
    e.stopPropagation();
    const view = pane.bacView;
    if (view) {
      view.target = this.currentReaderTarget();
      view.render();
    }
    pane.parentElement.selectedPanel = pane;
    try {
      if (nav.container && nav.container._collapsed) {
        nav.container._collapsed = false;
      }
      nav.render();
    }
    catch (err) {
      this.SB.logError(err);
    }
    this.syncNavGroup(nav);
  },

  onOtherButton(e, nav) {
    const btn = e.target && e.target.closest ? e.target.closest(".btn[data-pane]") : null;
    if (!btn || btn.dataset.pane === this._sectionKey || btn.closest(".bac-sidenav-group")) {
      return;
    }
    if (!this.ownPaneShown(nav)) {
      return;
    }
    // Back to the item pane; Zotero then scrolls to the section or shows the notes
    const deck = nav.contextNotesPane.parentElement;
    deck.selectedPanel = Array.from(deck.children).find(c => nav.container && c.contains(nav.container)) || deck.children[0];
    this.SB.setTimeout(() => this.syncNavGroup(nav), 0);
  },

  removeOwnPanes() {
    for (const pane of [...this._panes]) {
      const deck = pane.parentElement;
      if (deck && deck.selectedPanel === pane) {
        deck.selectedIndex = 0;
      }
      try {
        const ctx = pane.ownerDocument.getElementById("zotero-context-pane");
        const inner = pane.ownerDocument.getElementById("zotero-context-pane-inner");
        if (ctx && ctx.__bacNarrow) {
          ctx.style.minWidth = ctx.__bacNarrow.minWidth || "";
          ctx.style.width = ctx.__bacNarrow.width || "";
          if (inner) {
            inner.style.minWidth = ctx.__bacNarrow.innerMin || "";
          }
          ctx.__bacNarrow = null;
        }
        if (ctx && ctx.__bacResize) {
          ctx.__bacResize.disconnect();
          ctx.__bacResize = null;
        }
      }
      catch (e) {}
      if (pane.bacView) {
        this._views.delete(pane.bacView);
      }
      pane.remove();
      this._panes.delete(pane);
    }
  },

  /** The own area follows the selected reader tab. */
  retargetPanes() {
    const target = this.currentReaderTarget();
    for (const pane of this._panes) {
      const view = pane.bacView;
      if (view && target && (!view.target || view.target.tabID !== target.tabID)) {
        view.target = target;
        view.render();
      }
    }
  },

  /** Divider and group follow the visibility of the button and the highlight of the main group. */
  syncNavGroup(nav) {
    this.fitContextWidth(nav);
    const group = nav.querySelector(".bac-sidenav-group");
    if (!group) {
      return;
    }
    const wrapper = group.querySelector(".pin-wrapper");
    const hidden = !wrapper || wrapper.hidden;
    if (group.hidden !== hidden) {
      group.hidden = hidden;
    }
    const divider = nav.querySelector(".bac-sidenav-divider");
    if (divider && divider.hidden !== hidden) {
      divider.hidden = hidden;
    }
    const main = nav.querySelector(".inherit-flex");
    const own = this.ownPaneShown(nav);
    if (own) {
      // The own area is shown: its group is the highlighted one
      if (main && main.classList.contains("highlight")) {
        main.classList.remove("highlight");
      }
      if (!group.classList.contains("highlight")) {
        group.classList.add("highlight");
      }
      return;
    }
    const lit = !!main && main.classList.contains("highlight");
    if (group.classList.contains("highlight") !== lit) {
      group.classList.toggle("highlight", lit);
    }
  },

  watchNav(nav) {
    if (this._navWatch.has(nav)) {
      return;
    }
    const win = nav.ownerDocument.defaultView;
    let pending = false;
    const observer = new win.MutationObserver(() => {
      if (pending) {
        return;
      }
      pending = true;
      win.setTimeout(() => {
        pending = false;
        if (this._navWatch.has(nav)) {
          this.placeIn(nav);
        }
      }, 0);
    });
    observer.observe(nav, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden", "class"] });
    this._navWatch.set(nav, observer);
    this._navs.add(nav);
  },

  unwatchNav(nav) {
    const observer = this._navWatch.get(nav);
    if (observer) {
      observer.disconnect();
      this._navWatch.delete(nav);
    }
    this._navs.delete(nav);
  },

  unplaceSidenav() {
    this.removeOwnPanes();
    this.unprepareNavs();
    for (const nav of [...this._navs]) {
      this.unwatchNav(nav);
      const group = nav.querySelector(".bac-sidenav-group");
      if (group) {
        nav.querySelector(".bac-sidenav-divider")?.remove();
        group.remove();
        try {
          nav.render();
        }
        catch (e) {}
      }
    }
  },

  /** Context menu of the button in its own group: pin like Zotero, plus the own entries. */
  openNavMenu(e) {
    e.preventDefault();
    e.stopPropagation();
    const nav = e.currentTarget.closest("item-pane-sidenav");
    const doc = e.currentTarget.ownerDocument;
    let menu = doc.getElementById("bac-sidenav-menu");
    if (!menu) {
      menu = doc.createXULElement("menupopup");
      menu.id = "bac-sidenav-menu";
      (doc.querySelector("popupset") || doc.documentElement).append(menu);
    }
    menu.replaceChildren();
    const key = this._sectionKey;
    if (nav && key) {
      try {
        if (nav.isPanePinnable(key)) {
          const pinned = nav.pinnedPane === key;
          const pin = doc.createXULElement("menuitem");
          pin.setAttribute("data-l10n-id", pinned ? "unpin-section" : "pin-section");
          pin.addEventListener("command", () => {
            if (pinned) {
              nav.pinnedPane = null;
            }
            else {
              nav.container.scrollToPane(key, "smooth");
              nav.pinnedPane = key;
            }
          });
          menu.append(pin);
        }
      }
      catch (err) {}
    }
    const entries = this.ownMenuEntries().filter(x => this.SB.setting(x.key) !== false);
    if (entries.length && menu.childElementCount) {
      menu.append(doc.createXULElement("menuseparator"));
    }
    for (const entry of entries) {
      const item = doc.createXULElement("menuitem");
      item.setAttribute("label", entry.label());
      item.addEventListener("command", () => entry.run());
      menu.append(item);
    }
    if (!menu.childElementCount) {
      return;
    }
    menu.openPopupAtScreen(e.screenX, e.screenY, true);
  },

  unregisterSection() {
    if (!this._sectionKey) {
      return;
    }
    try {
      Zotero.ItemPaneManager.unregisterSection(this._sectionKey);
    }
    catch (e) {
      this.SB.logError(e);
    }
    this._sectionKey = null;
    this.removeOwnPanes();
    for (const view of [...this._views]) {
      if (view.kind === "section") {
        this._views.delete(view);
      }
    }
  },

  /**
   * Show the section at the top of the item pane, opened, as a click on its
   * icon in the side navigation does. Unlike pinning, the next scroll or
   * section change works as usual.
   */
  scrollToTop(body) {
    try {
      const section = body.closest("collapsible-section");
      if (section && section.open === false) {
        section.open = true;
      }
      const details = body.closest("item-details");
      if (details && this._sectionKey) {
        details.scrollToPane(this._sectionKey, "smooth");
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Files of an item that the reader can open (PDF, EPUB, snapshot). */
  readableAttachments(item) {
    if (!item) {
      return [];
    }
    const readable = (att) => {
      try {
        return !!att && att.isAttachment() && (att.attachmentReaderType || (att.isPDFAttachment && att.isPDFAttachment()));
      }
      catch (e) {
        return false;
      }
    };
    try {
      if (item.isAttachment()) {
        return readable(item) ? [item] : [];
      }
      if (!item.isRegularItem()) {
        return [];
      }
      return Zotero.Items.get(item.getAttachments()).filter(readable);
    }
    catch (e) {
      return [];
    }
  },

  /**
   * What the section shows: the open document in a reader tab, else the
   * files of the selected item. null hides the section.
   */
  targetFor(body, item, tabType) {
    if (String(tabType || "").startsWith("reader")) {
      let tabID = null;
      try {
        tabID = body.closest("item-details")?.tabID || null;
      }
      catch (e) {}
      let reader = tabID ? Zotero.Reader.getByTabID(tabID) : null;
      if (!reader) {
        // Without the tab of the item pane: the selected reader tab, so the
        // section shows the reader's profile and not the one of the library
        const current = this.currentReaderTarget();
        reader = current ? Zotero.Reader.getByTabID(current.tabID) : null;
        tabID = current ? current.tabID : null;
      }
      if (reader) {
        return { mode: "reader", tabID, attachmentIDs: [reader.itemID] };
      }
    }
    const atts = this.readableAttachments(item);
    if (!atts.length) {
      return null;
    }
    return { mode: "library", itemID: item.id, attachmentIDs: atts.map(a => a.id) };
  },

  /** Reader of a target (only in reader tabs). */
  /**
   * Profile menu as a native Zotero menu, the same in the item pane, the
   * separate window and the reader's statistics: all profiles with their
   * number in the document, the chosen one marked like Zotero's radio items,
   * then “Manage Profiles…”. Opens at an element of `doc` (anchor) or at a
   * screen position (screen: { x, y }). Returns false without XUL.
   */
  openProfilePopup({ doc, anchor, screen, entries, active, choose, onHidden }) {
    const SB = BetterAnnotations;
    let popup = null;
    try {
      popup = doc.createXULElement ? doc.createXULElement("menupopup") : null;
    }
    catch (e) {}
    if (!popup || typeof popup.openPopup !== "function") {
      return false;
    }
    for (const p of entries) {
      const mi = doc.createXULElement("menuitem");
      mi.setAttribute("type", "radio");
      mi.setAttribute("label", p.name);
      if (p.n) {
        mi.setAttribute("acceltext", String(p.n));
      }
      if (p.id === active) {
        mi.setAttribute("checked", "true");
      }
      mi.addEventListener("command", () => choose(p.id));
      popup.append(mi);
    }
    popup.append(doc.createXULElement("menuseparator"));
    const manage = doc.createXULElement("menuitem");
    manage.setAttribute("label", SB.S("menuManageProfiles"));
    manage.addEventListener("command", () => SB.openPrefs());
    popup.append(manage);
    popup.addEventListener("popuphidden", (e) => {
      if (e.target === popup) {
        popup.remove();
        if (onHidden) {
          onHidden();
        }
      }
    });
    (doc.getElementById("mainPopupSet") || doc.documentElement).append(popup);
    if (screen) {
      popup.openPopupAtScreen(Math.round(screen.x), Math.round(screen.y), false);
    }
    else {
      popup.openPopup(anchor, "after_start", 0, 2, false, false);
    }
    return true;
  },

  readerOf(target) {
    if (!target || target.mode !== "reader") {
      return null;
    }
    try {
      return Zotero.Reader.getByTabID(target.tabID) || null;
    }
    catch (e) {
      return null;
    }
  },

  /** Profile ID of a target: of the reader, else of the (first) file in the library. */
  profileIdOf(target) {
    const P = this.SB.Profiles;
    const reader = this.readerOf(target);
    if (reader) {
      return P.forReader(reader);
    }
    return target && target.attachmentIDs && target.attachmentIDs.length ? P.forFile(target.attachmentIDs[0]) : P.defaultId();
  },

  /** Annotations of a target by profile (see Profiles.summarize). */
  summarizeTarget(target) {
    const P = this.SB.Profiles;
    if (!target) {
      return P.summarize([]);
    }
    const reader = this.readerOf(target);
    if (reader && BetterAnnotations.readerState(reader) && BetterAnnotations.readerState(reader).annotations) {
      return P.summarize(P.readerList(reader));
    }
    return P.summarize(P.fileList(target.attachmentIDs));
  },

  /** Annotations per subcategory of a profile in a target: Map node ID -> n (see Subs.countIn). */
  subCounts(target, profile) {
    const Subs = this.SB.Subs;
    const P = this.SB.Profiles;
    if (!Subs.enabled() || !target || profile.standard) {
      return new Map();
    }
    const reader = this.readerOf(target);
    if (reader && BetterAnnotations.readerState(reader)?.annotations) {
      const docId = P.forReader(reader);
      return Subs.countIn(reader, P.readerAnnotations(reader).filter(a => P.ofReaderAnnotation(a, docId) === profile.id), profile);
    }
    const list = [];
    for (const att of Zotero.Items.get(target.attachmentIDs || []).filter(Boolean)) {
      const docId = P.forFile(att.id);
      let annotations = [];
      try {
        annotations = att.getAnnotations();
      }
      catch (e) {}
      for (const a of annotations) {
        if (P.ofItem(a, docId) === profile.id) {
          list.push({ color: a.annotationColor, tags: a.getTags() });
        }
      }
    }
    return Subs.countIn(null, list, profile);
  },

  /** Title of the item a target belongs to. */
  targetTitle(target) {
    try {
      const att = Zotero.Items.get(target.attachmentIDs[0]);
      return this.SB.Library.itemTitle(att);
    }
    catch (e) {
      return "";
    }
  },

  // -------------------------------------------------------------------
  // Separate window
  // -------------------------------------------------------------------

  openPopout({ collapse = false } = {}) {
    const SB = this.SB;
    const main = Zotero.getMainWindow();
    if (collapse) {
      // The list now lives in its own window: make room for the document
      try {
        if (main.ZoteroContextPane && !main.ZoteroContextPane.collapsed) {
          main.ZoteroContextPane.collapsed = true;
          this._collapsedContextPane = true;
        }
      }
      catch (e) {
        SB.logError(e);
      }
    }
    if (this._popout && !this._popout.closed) {
      this._popout.focus();
      return;
    }
    if (!main) {
      return;
    }
    this._popoutTarget = this.currentReaderTarget() || this._popoutTarget;
    let win;
    try {
      win = main.openDialog("chrome://better-annotations/content/popout.xhtml", "better-annotations-labels",
        "chrome,dialog=no,resizable,centerscreen");
    }
    catch (e) {
      SB.logError(e);
      return;
    }
    this._popout = win;
    win.addEventListener("load", () => {
      try {
        this.limitPopoutSize(win);
        const root = win.document.getElementById("bac-popout-root");
        const view = new BetterAnnotations.PanelView(root, "popout");
        view.target = this._popoutTarget;
        win.bacView = view;
        this._views.add(view);
        view.render();
        this.fitPopoutMin(win);
      }
      catch (e) {
        SB.logError(e);
      }
    }, { once: true });
    const onUnload = () => {
      // Some engines unload the initial blank document first: ignore that
      try {
        if (win.location.href === "about:blank") {
          return;
        }
      }
      catch (e) {}
      win.removeEventListener("unload", onUnload);
      if (win.bacView) {
        this._views.delete(win.bacView);
        win.bacView = null;
      }
      if (this._popout === win) {
        this._popout = null;
        this.restoreContextPane();
      }
    };
    win.addEventListener("unload", onUnload);
  },

  /**
   * Least width of the separate window: the bar with all its buttons and a
   * profile name of about three characters and “…” (beta.4). Measured after
   * each drawing, since the bar can gain or lose buttons.
   */
  fitPopoutMin(win) {
    try {
      const view = win.bacView;
      const inner = view && view.barMinWidth();
      if (!inner) {
        return;
      }
      const chrome = Math.max(0, win.outerWidth - win.innerWidth);
      win.bacMinWidth = Math.ceil(inner + chrome);
      const root = win.document.documentElement;
      root.setAttribute("minwidth", String(Math.ceil(inner)));
      root.style.minWidth = Math.ceil(inner) + "px";
    }
    catch (e) {}
  },

  /**
   * Own area: Zotero gives the context pane a least width of 320 px plus
   * the side navigation (scss/components/_contextPane.scss). While the own
   * area is shown, the pane may get as narrow as the bar allows; its width
   * is kept for the own area (setting ownPaneWidth). Back on Zotero's item
   * pane or notes, Zotero's least width and the width from before return.
   * Not in the stacked layout, where the pane takes the whole width.
   */
  fitContextWidth(nav) {
    const SB = this.SB;
    try {
      const doc = nav.ownerDocument;
      const ctx = doc.getElementById("zotero-context-pane");
      const inner = doc.getElementById("zotero-context-pane-inner");
      if (!ctx || !inner || !ctx.contains(nav)) {
        return;
      }
      const win = doc.defaultView;
      const pane = this.ensureOwnPane(nav);
      const own = this.ownPaneShown(nav) && !ctx.classList.contains("stacked");
      if (own && pane && pane.bacView) {
        const bar = pane.bacView.barMinWidth();
        if (!bar) {
          return;
        }
        const side = Math.ceil(nav.getBoundingClientRect().width || 37);
        const least = Math.ceil(bar);
        if (!ctx.__bacNarrow) {
          ctx.__bacNarrow = { width: ctx.style.width, minWidth: ctx.style.minWidth, innerMin: inner.style.minWidth };
          const kept = parseInt(SB.setting("ownPaneWidth"), 10);
          if (kept > 0) {
            ctx.style.width = Math.max(kept, least + side) + "px";
          }
          // Keep the width the user gives the own area
          if (!ctx.__bacResize) {
            let timer = 0;
            ctx.__bacResize = new win.ResizeObserver(() => {
              if (!ctx.__bacNarrow) {
                return;
              }
              win.clearTimeout(timer);
              timer = win.setTimeout(() => {
                const w = Math.round(ctx.getBoundingClientRect().width);
                if (ctx.__bacNarrow && w > 0 && w !== SB.setting("ownPaneWidth")) {
                  SB.Store.setSetting("ownPaneWidth", w).catch(e => SB.logError(e));
                }
              }, 400);
            });
            ctx.__bacResize.observe(ctx);
          }
        }
        ctx.style.minWidth = (least + side) + "px";
        inner.style.minWidth = least + "px";
      }
      else if (ctx.__bacNarrow) {
        const before = ctx.__bacNarrow;
        ctx.__bacNarrow = null;
        ctx.style.minWidth = before.minWidth || "";
        inner.style.minWidth = before.innerMin || "";
        ctx.style.width = before.width || "";
      }
    }
    catch (e) {
      SB.logError(e);
    }
  },

  /** A narrow list: limited width, no maximizing (also not by double-clicking the title bar). */
  limitPopoutSize(win) {
    const max = this.POPOUT_MAX_WIDTH;
    const clamp = () => {
      try {
        if (win.windowState === win.STATE_MAXIMIZED || win.windowState === win.STATE_FULLSCREEN) {
          win.restore();
          return;
        }
        // Least size: as narrow as the bar allows (beta.4; before 260 px), 320 px high, also for a size kept from before
        const least = Math.max(160, win.bacMinWidth || this.POPOUT_MIN_WIDTH);
        const w = Math.min(Math.max(max, least), Math.max(least, win.outerWidth));
        const h = Math.max(this.POPOUT_MIN_HEIGHT, win.outerHeight);
        if (w !== win.outerWidth || h !== win.outerHeight) {
          win.resizeTo(w, h);
        }
      }
      catch (e) {}
    };
    win.addEventListener("resize", clamp);
    win.addEventListener("sizemodechange", clamp);
    clamp();
  },

  /** Open the right-hand pane of the reader again if the window had closed it. */
  restoreContextPane() {
    if (!this._collapsedContextPane) {
      return;
    }
    this._collapsedContextPane = false;
    try {
      const main = Zotero.getMainWindow();
      if (main && main.ZoteroContextPane && main.ZoteroContextPane.collapsed) {
        main.ZoteroContextPane.collapsed = false;
      }
    }
    catch (e) {}
  },

  closePopout() {
    if (this._popout && !this._popout.closed) {
      try {
        this._popout.close();
      }
      catch (e) {}
    }
    this._popout = null;
    this.restoreContextPane();
  },

  /** Target of the selected tab if it is a reader tab. */
  currentReaderTarget() {
    try {
      const tabs = Zotero.getMainWindow().Zotero_Tabs;
      if (!tabs || !String(tabs.selectedType || "").startsWith("reader")) {
        return null;
      }
      const reader = Zotero.Reader.getByTabID(tabs.selectedID);
      return reader ? { mode: "reader", tabID: tabs.selectedID, attachmentIDs: [reader.itemID] } : null;
    }
    catch (e) {
      return null;
    }
  },

  /** The window follows the active reader tab and keeps the last document in the library. */
  retargetPopout() {
    const view = this._popout && !this._popout.closed ? this._popout.bacView : null;
    if (!view) {
      return;
    }
    const target = this.currentReaderTarget();
    if (target) {
      this._popoutTarget = target;
    }
    else if (this._popoutTarget && this._popoutTarget.mode === "reader" && !this.readerOf(this._popoutTarget)) {
      // The tab was closed: keep the document, without the click action
      this._popoutTarget = Object.assign({}, this._popoutTarget, { mode: "library" });
    }
    const same = view.target && this._popoutTarget && view.target.tabID === this._popoutTarget.tabID
      && view.target.mode === this._popoutTarget.mode;
    view.target = this._popoutTarget;
    if (!same) {
      view.render();
    }
  },

  // -------------------------------------------------------------------
  // Updates
  // -------------------------------------------------------------------

  onStoreChange(what) {
    if (what === "settings") {
      this.updateSection();
      this.placeSidenav();
    }
    this.refreshAll();
  },

  /**
   * Readers in which a color was chosen in the panel while “keep color” is
   * off: after the next annotation the reader switches back to the pointer.
   */
  _oneShot: new Map(),

  armOneShot(reader, color) {
    if (this.SB.setting("keepToolColor") === false) {
      this._oneShot.set(reader, { color: this.SB.normalize(color), count: this.readerAnnotationCount(reader) });
      this.watchOneShot();
    }
    else {
      this._oneShot.delete(reader);
    }
  },

  readerAnnotationCount(reader) {
    try {
      return Array.from(BetterAnnotations.readerState(reader)?.annotations || []).length;
    }
    catch (e) {
      return -1;
    }
  },

  /**
   * The reader adds a new annotation to its own list right away, but saves it
   * to the database (and reports it through the notifier) only after a short
   * delay. Watching the list switches back to the pointer without that delay.
   */
  watchOneShot() {
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    if (!win || this._oneShotTimer) {
      return;
    }
    this._oneShotWin = win;
    this._oneShotTimer = win.setInterval(() => {
      for (const [reader, state] of [...this._oneShot]) {
        const active = this.SB.Reader.activeToolColor(reader);
        if (active !== state.color) {
          this._oneShot.delete(reader); // the user chose another tool meanwhile
          continue;
        }
        const n = this.readerAnnotationCount(reader);
        if (n > state.count) {
          this._oneShot.delete(reader);
          this.SB.Reader.pickToolColor(reader, state.color); // same color again = back to the pointer
          this.SB.Subs.setTool(reader, null, null);
          this.refreshAll();
        }
        else if (n < state.count) {
          state.count = n;
        }
      }
      if (!this._oneShot.size) {
        this.stopOneShot();
      }
    }, 80);
  },

  stopOneShot() {
    if (this._oneShotTimer && this._oneShotWin) {
      try {
        this._oneShotWin.clearInterval(this._oneShotTimer);
      }
      catch (e) {}
    }
    this._oneShotTimer = null;
  },

  onAnnotationsAdded(ids) {
    if (!this._oneShot.size) {
      return;
    }
    let parents = [];
    try {
      parents = Zotero.Items.get(ids).filter(i => i && i.isAnnotation && i.isAnnotation()).map(i => i.parentItemID);
    }
    catch (e) {
      return;
    }
    for (const [reader, state] of [...this._oneShot]) {
      if (!parents.includes(reader.itemID)) {
        continue;
      }
      this._oneShot.delete(reader);
      if (this.SB.Reader.activeToolColor(reader) === state.color) {
        this.SB.Reader.pickToolColor(reader, state.color); // same color again = back to the pointer
        this.SB.Subs.setTool(reader, null, null);
      }
    }
  },

  onNotify(event, type, ids) {
    if (type === "item" && event === "add") {
      this.onAnnotationsAdded(ids);
    }
    if (type === "tab") {
      if (event === "select" || event === "close" || event === "load") {
        this.SB.setTimeout(() => {
          this.retargetPopout();
          this.retargetPanes();
        }, 50);
      }
      return;
    }
    if (type === "item" && this._views.size) {
      this.refreshSoon();
    }
  },

  refreshSoon() {
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    if (!win) {
      return;
    }
    if (this._refreshTimer) {
      win.clearTimeout(this._refreshTimer);
    }
    this._refreshTimer = win.setTimeout(() => {
      this._refreshTimer = null;
      this.refreshAll();
    }, 250);
  },

  refreshAll() {
    for (const view of [...this._views]) {
      if (!view.root.isConnected) {
        this._views.delete(view);
        continue;
      }
      view.render();
    }
  },

  /** Update the marked tool color and the counts of open readers; follow tab changes. */
  poll() {
    try {
      const tabs = Zotero.getMainWindow()?.Zotero_Tabs;
      const id = tabs ? tabs.selectedID : null;
      if (id !== this._lastTabID) {
        this._lastTabID = id;
        this.retargetPopout();
        this.retargetPanes();
      }
    }
    catch (e) {}
    for (const view of [...this._views]) {
      if (!view.root.isConnected) {
        this._views.delete(view);
        continue;
      }
      if (view.signature() !== view.lastSignature) {
        view.render();
      }
    }
  },
};

/**
 * Content of the section and of the separate window.
 * kind: "section" | "popout"
 */
BetterAnnotations.PanelView = class {
  constructor(root, kind) {
    this.root = root;
    this.kind = kind;
    this.target = null;
    this.setSummary = null;
    this.lastSignature = null;
    this.doc = root.ownerDocument;
    this.editing = null; // id of the color entry whose description has the focus
    this.reveal = null; // id of an entry without description whose field is shown for adding one
  }

  get SB() {
    return BetterAnnotations;
  }

  get Panel() {
    return BetterAnnotations.Panel;
  }

  S(key, args) {
    return this.SB.S(key, args);
  }

  /** Create an HTML element with attributes, event handlers (on…) and children. */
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
      else if (k === "on") {
        for (const [type, fn] of Object.entries(v)) {
          el.addEventListener(type, fn);
        }
      }
      else {
        el.setAttribute(k, v === true ? "" : String(v));
      }
    }
    for (const c of children.flat()) {
      if (c !== null && c !== undefined && c !== false) {
        el.append(typeof c === "string" ? this.doc.createTextNode(c) : c);
      }
    }
    return el;
  }

  /** Line icons of the plugin (BetterAnnotations.Icons), in the current text color. */
  icon(kind) {
    const map = { "filter": "funnel", "view-Doc": "funnel", "view-All": "funnel-plus", "view-Every": "funnel-all", "view-Only": "funnel-one" };
    const name = map[kind] || (["keep", "describe", "edit", "chevron", "marker", "unfold-all", "fold-all"].includes(kind) ? kind : "tune");
    const size = name === "edit" ? 14 : name === "chevron" ? 8 : name === "marker" ? 12 : 16;
    return this.SB.Icons.make(this.doc, name, size);
  }

  iconButton(kind, label, onClick, pressed) {
    const b = this.h("button", {
      class: "bac-p-icon",
      "data-key": "btn-" + kind,
      title: label,
      "aria-label": label,
      on: {
        click: (e) => {
          e.preventDefault();
          onClick();
        },
      },
    }, this.icon(kind));
    if (pressed !== undefined) {
      b.setAttribute("aria-pressed", pressed ? "true" : "false");
    }
    return b;
  }

  /** Steps of the view button: “Only” needs Zotero's filter (profile per document, in the reader). */
  viewSteps(reader) {
    return reader && this.SB.Profiles.enabled() ? ["Doc", "All", "Every", "Only"] : ["Doc", "All", "Every"];
  }

  viewState(reader) {
    const SB = this.SB;
    if (reader && SB.Profiles.enabled() && SB.Profiles.filterActive(reader)) {
      return "Only";
    }
    const v = SB.setting("panelShowOthers");
    return v === "every" ? "Every" : v === true ? "All" : "Doc";
  }

  async setView(reader, next) {
    const SB = this.SB;
    try {
      const filtered = reader && SB.Profiles.enabled() && SB.Profiles.filterActive(reader);
      if ((next === "Only") !== !!filtered && reader) {
        SB.Profiles.toggleFilter(reader);
      }
      await SB.Store.setSetting("panelShowOthers", next === "Every" ? "every" : next === "All");
    }
    catch (e) {
      SB.logError(e);
    }
    this.render();
  }

  /** Give the annotations of the document without a profile tag the tag of its profile (in the history, can be undone). */
  async assignUntagged(reader, profile) {
    const SB = this.SB;
    try {
      const scope = { type: "doc", id: reader.itemID, label: this.Panel.targetTitle(this.target) || "" };
      const changes = await SB.Library.planProfileAssign(scope, profile.id);
      if (changes.length) {
        await SB.Library.run("profileAssign", { profile: profile.name, scope: scope.label }, changes);
      }
    }
    catch (e) {
      SB.logError(e);
    }
    this.render();
  }

  /** Changes when something visible changes (tool color, number of annotations). */
  signature() {
    const reader = this.Panel.readerOf(this.target);
    let tool = "";
    let n = "";
    let filter = "";
    try {
      tool = reader ? String(this.SB.Reader.activeToolColor(reader) || "") : "";
      // Number and colors (and tags): recoloring and assigning change the lists
      n = reader ? Array.from(BetterAnnotations.readerState(reader)?.annotations || [])
        .map(a => a.color + (a.tags ? Array.from(a.tags).map(t => t.name).join("|") : "")).join(",") : "";
      // The tool's subcategory marks its row
      const t = reader && this.SB.Subs.toolFor(reader);
      tool += t ? ":" + t.id : "";
      filter = reader && this.SB.Profiles.filterActive(reader) ? "f" : "";
      // Zotero's color filter: the hint below the totals
      filter += reader ? this.SB.Profiles.filterColors(reader).join(",") : "";
    }
    catch (e) {}
    return [this.Panel.profileIdOf(this.target), this.target ? this.target.tabID || this.target.attachmentIDs.join(",") : "", tool, n, filter].join("|");
  }

  render() {
    if (this.editing || this.SB.Reader.dragging()) {
      // Not while a description is edited or a color is dragged from this list
      // (removing the dragged row could end the drag)
      this.pendingRender = true;
      return;
    }
    try {
      this._render();
    }
    catch (e) {
      this.SB.logError(e);
    }
  }

  /**
   * Least width of the bar (beta.4): its padding, every button and gap, and
   * the profile button at its least width (a name of about three
   * characters with “…”). 0 when the bar is not laid out.
   */
  barMinWidth() {
    try {
      const bar = this.root.querySelector(":scope > .bac-p-bar");
      if (!bar || !bar.getBoundingClientRect().width) {
        return 0;
      }
      const win = this.doc.defaultView;
      const cs = win.getComputedStyle(bar);
      let w = parseFloat(cs.paddingLeft || 0) + parseFloat(cs.paddingRight || 0);
      const kids = Array.from(bar.children).filter(c => win.getComputedStyle(c).display !== "none");
      for (const c of kids) {
        const st = win.getComputedStyle(c);
        const own = c.classList.contains("bac-p-menu") ? parseFloat(st.minWidth) || 48 : c.getBoundingClientRect().width;
        w += own + parseFloat(st.marginLeft || 0) + parseFloat(st.marginRight || 0);
      }
      w += (parseFloat(cs.columnGap) || 0) * Math.max(0, kids.length - 1);
      return Math.ceil(w);
    }
    catch (e) {
      return 0;
    }
  }

  _render() {
    // Keep the keyboard focus on the same control after rebuilding
    let focusKey = null;
    try {
      const active = this.doc.activeElement;
      if (active && this.root.contains(active)) {
        focusKey = active.getAttribute("data-key");
      }
    }
    catch (e) {}
    this.pendingRender = false;
    this._build();
    if (focusKey) {
      this.focusKey(focusKey);
    }
  }

  focusKey(key) {
    const el = Array.from(this.root.querySelectorAll("[data-key]")).find(x => x.getAttribute("data-key") === key);
    if (el) {
      el.focus();
    }
    return el;
  }

  /** Profile selection: a flat button like the reader's profile button, with a native menu. */
  profileButton(profile, summary) {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const reader = this.Panel.readerOf(this.target);
    const source = reader ? SB.Reader.sourceText(reader) : "";
    // Annotations of this profile; all of them are in the line below the list
    const n = this.target ? summary.byProfile.get(profile.id) || 0 : null;
    // A div, not a button: Firefox keeps the content of a button at its full width, so a long
    // name would push the buttons out of a narrow pane instead of being shortened
    const b = this.h("div", {
      class: "bac-p-menu",
      role: "button",
      tabindex: "0",
      "data-key": "profile",
      title: S("panelProfile") + (source ? "\n" + source : ""),
      "aria-haspopup": "menu",
      "aria-label": S("panelProfile") + ": " + profile.name,
    },
    // Only the name and ⌄ (test.9): “Profile:” and the number stay in the accessible name and the tooltip
    this.h("span", { class: "bac-p-menu-name", text: profile.name }),
    this.h("span", { class: "bac-p-caret" }, this.icon("chevron")));
    if (n !== null) {
      b.setAttribute("title", S("panelProfile") + ": " + profile.name + " (" + n + ")" + (source ? "\n" + source : ""));
    }
    b.addEventListener("click", (e) => {
      e.preventDefault();
      this.openProfileMenu(b, profile.id, summary);
    });
    b.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
        e.preventDefault();
        this.openProfileMenu(b, profile.id, summary);
      }
    });
    return b;
  }

  /**
   * Empty drag image: the system draws drag images translucent, so the reader
   * draws its own opaque picture under the pointer (Reader.moveGhost).
   */
  dragGhost() {
    try {
      const canvas = this.doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
      canvas.width = 1;
      canvas.height = 1;
      canvas.className = "bac-p-ghost";
      this.doc.documentElement.append(canvas);
      return canvas;
    }
    catch (e) {
      return null;
    }
  }

  /** Profile menu: like the reader's: all profiles with their number in the document, “Manage Profiles…”. */
  openProfileMenu(anchor, active, summary) {
    const SB = this.SB;
    const P = SB.Profiles;
    const doc = this.doc;
    const target = this.target;
    const entries = P.menuEntries(summary);
    const reader = this.Panel.readerOf(target);
    const choose = (id) => {
      const task = reader ? P.setForReader(reader, id) : P.setForFiles(target ? target.attachmentIDs : [], id);
      Promise.resolve(task).catch(err => SB.logError(err));
    };
    if (this.Panel.openProfilePopup({ doc, anchor, entries, active, choose })) {
      return;
    }
    // Fallback without XUL (e.g. tests in a browser): a simple list below the button
    this.root.querySelector(".bac-p-fallback")?.remove();
    const menu = this.h("div", { class: "bac-p-fallback", role: "menu" });
    const add = (p) => {
      menu.append(this.h("button", {
        role: "menuitemradio",
        "aria-checked": p.id === active ? "true" : "false",
        on: {
          click: () => {
            menu.remove();
            choose(p.id);
          },
        },
      }, (p.id === active ? "✓ " : "") + p.name + (p.n ? " (" + p.n + ")" : "")));
    };
    entries.forEach(add);
    menu.append(this.h("button", {
      role: "menuitem",
      on: {
        click: () => {
          menu.remove();
          SB.openPrefs();
        },
      },
    }, SB.S("menuManageProfiles")));
    anchor.after(menu);
  }

  /** Build the content: profile bar, legend with counts, hints and other profiles. */
  _build() {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const Panel = this.Panel;
    const target = this.target;
    const reader = Panel.readerOf(target);
    const profile = SB.Profiles.profile(Panel.profileIdOf(target));
    const summary = Panel.summarizeTarget(target);
    const counts = summary.colors.get(profile.id) || new Map();
    const total = summary.byProfile.get(profile.id) || 0;
    const toolColor = reader ? SB.Reader.activeToolColor(reader) : null;
    this.lastSignature = this.signature();

    // Toolbar: profile, descriptions, settings
    const descKey = this.kind === "popout" ? "popoutDescriptions" : "sectionDescriptions";
    const descOn = SB.descriptionsOn();
    const showDesc = descOn && SB.setting(descKey) === true;
    const keep = SB.setting("keepToolColor") !== false;
    const bar = this.h("div", { class: "bac-p-bar" },
      this.profileButton(profile, summary),
      this.iconButton("keep", S("panelKeepColor"), () => {
        SB.Store.setSetting("keepToolColor", !keep).catch(err => SB.logError(err));
      }, keep));
    // View in steps, like the repeat button of a music player:
    // this profile → also the other profiles → only this profile (Zotero's
    // filter, also in the document) → back. Without the filter two steps.
    const view = this.viewState(reader);
    const steps = this.viewSteps(reader);
    const next = steps[(steps.indexOf(view) + 1) % steps.length];
    if (target) {
      const label = S("viewState" + view) + "\n" + S("viewNext", { action: S("viewAction" + next) });
      const btn = this.iconButton("view-" + view, label, () => this.setView(reader, next));
      // A button in steps, not a switch: the label names the state; a gray
      // background marks the steps after the first (no accent color)
      btn.classList.toggle("bac-p-step", view !== "Doc");
      btn.setAttribute("aria-label", S("viewState" + view) + ". " + S("viewNext", { action: S("viewAction" + next) }));
      bar.append(btn);
    }
    if (descOn) {
      bar.append(this.iconButton("describe", S("panelDescriptions"), () => {
        SB.Store.setSetting(descKey, !showDesc).catch(err => SB.logError(err));
      }, showDesc));
    }
    // Subcategories: open or fold all at once (with the function on; the same state as the statistics)
    if (SB.Subs.enabled() && !profile.standard) {
      const fold = SB.Subs.foldState(SB.visibleColors(profile));
      if (fold.any) {
        bar.append(this.iconButton(fold.allOpen ? "fold-all" : "unfold-all", S(fold.allOpen ? "subsFoldAll" : "subsUnfoldAll"), () => {
          SB.Subs.setOpen(fold.ids, !fold.allOpen).catch(err => SB.logError(err));
        }));
      }
    }
    bar.append(this.iconButton("settings", S("panelSettings"), () => SB.openPrefs()));

    const parts = [this.style()];
    if (this.kind === "popout") {
      const title = target ? Panel.targetTitle(target) : "";
      // The document is named in the window title; only its absence is said in the window
      if (!title) {
        parts.push(this.h("div", { class: "bac-p-hint bac-p-nodoc", text: S("panelNoDoc") }));
      }
      try {
        this.doc.title = S("pluginName") + (title ? " – " + title : "");
      }
      catch (e) {}
    }
    parts.push(bar);
    // Rows: visible labels of the profile. Annotations of this profile in
    // other colors (hidden labels, colors changed in Zotero) follow; colors of
    // other profiles count there (see Profiles.attribute).
    const rows = [];
    const seen = new Set();
    const entries = profile.standard ? profile.colors : SB.visibleColors(profile);
    for (const entry of entries) {
      seen.add(entry.color);
      rows.push({ color: entry.color, name: SB.listName(entry.color, profile), n: counts.get(entry.color) || 0, hidden: false, entry });
    }
    for (const [color, n] of counts) {
      if (!seen.has(color)) {
        const entry = profile.colors.find(c => c.color === color);
        rows.push({ color, name: SB.listName(color, profile), n, hidden: !!entry, entry, foreign: !entry });
      }
    }
    const clickable = !!reader && !BetterAnnotations.readerState(reader)?.readOnly;
    const ctx = { reader, clickable, showDesc, toolColor };
    const listEl = this.h("div", { class: "bac-p-list", role: "list" });
    const ownSubs = SB.Subs.enabled() && !profile.standard ? Panel.subCounts(target, profile) : new Map();
    for (const r of rows) {
      listEl.append(this.labelGroup(ctx, profile, r, { own: true, subCounts: ownSubs, every: true }));
    }
    const filtered = view === "Only";
    const others = [...summary.byProfile.keys()].filter(id => id !== profile.id && summary.byProfile.get(id));
    others.sort((a, b) => (a === null) - (b === null));
    if ((view === "All" || view === "Every") && others.length) {
      // Like the statistics: a heading per profile; step 2 the codes it uses, step 3 all its codes (test.9, T3)
      const every = view === "Every";
      parts.push(this.groupHeading(profile.name, summary.byProfile.get(profile.id) || 0));
      parts.push(listEl);
      const collapsed = new Set(SB.setting("panelCollapsedProfiles") || []);
      for (const id of others) {
        const other = SB.Profiles.profileOrNone(id);
        const key = id === null ? "none" : id;
        const closed = collapsed.has(key);
        parts.push(this.groupHeading(SB.Profiles.nameOrNone(id), summary.byProfile.get(id), { key, closed }));
        if (closed) {
          continue;
        }
        const list = this.h("div", { class: "bac-p-list", role: "list" });
        const counts = summary.colors.get(id) || new Map();
        const order = other.colors.map(c => c.color);
        let colors = [...counts.keys()];
        if (every && id !== null && !other.standard) {
          for (const e of SB.visibleColors(other)) {
            if (!colors.includes(e.color)) {
              colors.push(e.color);
            }
          }
        }
        colors = colors.sort((a, b) => {
          const ia = order.indexOf(a);
          const ib = order.indexOf(b);
          return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib) || (counts.get(b) || 0) - (counts.get(a) || 0);
        });
        const subs = SB.Subs.enabled() && id !== null && !other.standard ? Panel.subCounts(target, other) : new Map();
        for (const color of colors) {
          const entry = other.colors.find(c => c.color === color) || null;
          const r = { color, name: SB.listName(color, other), n: counts.get(color) || 0, hidden: false, entry, foreign: !entry };
          // Draggable like the rows of the document's profile (decision E11): the annotation gets color, code and profile
          list.append(this.labelGroup(ctx, other, r, { own: false, subCounts: subs, every }));
        }
        parts.push(list);
      }
    }
    else {
      parts.push(listEl);
    }
    if (target) {
      // Total as a row: its number in the column of the numbers above, a line above it
      const t = SB.Profiles.totals(summary, profile.id, filtered);
      parts.push(this.h("div", { class: "bac-p-row bac-p-total bac-p-line" },
        this.h("span", { class: "bac-p-name", text: SB.Profiles.totalLabel(filtered) }),
        this.h("span", { class: "bac-p-n", text: String(t.shown) })));
    }
    // Other profiles in one line below the total, as in the statistics
    // (not when their headings and colors are shown)
    const othersText = (view === "All" || view === "Every") && others.length ? "" : SB.Profiles.othersText(summary, profile.id);
    if (othersText) {
      parts.push(this.h("div", { class: "bac-p-hint bac-p-others", text: othersText }));
    }
    // Status of the list in a block of its own below a line (beta.4-test.5): Zotero's color filter,
    // hidden labels and subcategories (at the top the hint pushed the list down), annotations without a profile
    const status = [];
    if (reader && SB.Profiles.filterColors(reader).length) {
      status.push(this.h("div", { class: "bac-p-hint bac-p-filter-hint", role: "note", text: S("colorFilterHint") }));
    }
    const shownProfiles = [profile.id].concat(view === "All" || view === "Every"
      ? [...summary.byProfile.keys()].filter(id => id && id !== profile.id && summary.byProfile.get(id)) : []).filter(Boolean);
    const hiddenCount = shownProfiles.reduce((n, id) => n + SB.Visibility.hiddenIn(id).length, 0);
    if (hiddenCount) {
      status.push(this.h("div", { class: "bac-p-hint bac-p-vis-hint", title: S("visTip") },
        this.h("span", { text: S("visHint", { n: hiddenCount }) + " · " }),
        this.h("button", {
          class: "bac-p-link",
          "data-key": "vis-show-all",
          on: { click: () => SB.Visibility.showAll(shownProfiles).catch(err => SB.logError(err)) },
        }, S("visShowAll"))));
    }

    // Annotations without a profile tag (older ones, from Zotero's apps): offer to assign them
    const untagged = reader ? SB.Profiles.untaggedCount(reader) : 0;
    if (untagged) {
      status.push(this.h("div", { class: "bac-p-hint bac-p-untagged" },
        this.h("span", { text: S(filtered ? "untaggedHidden" : "untaggedHint", { n: untagged }) + " " }),
        this.h("button", {
          class: "bac-p-link",
          "data-key": "assign-untagged",
          title: S("assignTip", { profile: profile.name }),
          on: { click: () => this.assignUntagged(reader, profile) },
        }, S("btnAssignUntagged"))));
    }
    if (status.length) {
      parts.push(this.h("div", { class: "bac-p-status bac-p-line" }, ...status));
    }
    const shared = SB.setting("panelSharedHint") !== false ? SB.Profiles.sharedColorsText(summary) : "";
    if (shared) {
      parts.push(this.h("div", { class: "bac-p-hint bac-p-warn bac-p-line", role: "note", text: shared }));
    }
    if (showDesc && profile.preset) {
      parts.push(this.h("div", { class: "bac-p-hint", text: S("panelPresetDescHint") }));
    }
    if (target && target.mode === "library" && target.attachmentIDs.length > 1) {
      parts.push(this.h("div", { class: "bac-p-hint", text: S("panelLibraryHint", { n: target.attachmentIDs.length }) }));
    }
    // Separate window and own area: the bar stands fixed above a box that scrolls
    // (beta.4: the scroll bar runs beside the list only, not beside the bar)
    if (this.kind === "popout" || this.kind === "pane") {
      const at = parts.indexOf(bar);
      const scroll = this.h("div", { class: "bac-p-scroll" }, ...parts.slice(at + 1));
      const keepTop = this.scrollBox ? this.scrollBox.scrollTop : 0;
      parts.splice(at + 1, parts.length, scroll);
      this.scrollBox = scroll;
      this.root.replaceChildren(...parts);
      scroll.scrollTop = keepTop;
    }
    else {
      this.root.replaceChildren(...parts);
    }
    this.root.classList.add("bac-p-root", "bac-p-" + this.kind);
    // Spacing and text size of the list (Appearance → Section in the Item Pane)
    this.root.setAttribute("data-bac-spacing", SB.setting("panelSpacing") === "small" ? "small" : "normal");
    // With subcategories on, every row keeps a column for the triangles on the left
    this.root.classList.toggle("bac-p-twisties", SB.Subs.enabled());
    this.bleed();
    // Least width of the separate window and of the own area follow the bar (beta.4)
    if (this.kind === "popout" || this.kind === "pane") {
      const win = this.doc.defaultView;
      win.requestAnimationFrame(() => {
        try {
          if (this.kind === "popout") {
            SB.Panel.fitPopoutMin(win);
          }
          else {
            const nav = this.doc.querySelector("#zotero-context-pane item-pane-sidenav");
            if (nav) {
              SB.Panel.fitContextWidth(nav);
            }
          }
        }
        catch (e) {}
      });
    }
    if (this.setSummary) {
      try {
        this.setSummary(S("sectionSummary", { n: total, profile: profile.name }));
      }
      catch (e) {}
    }
  }

  /** Drag a row onto an annotation or selected text: color, subcategory and profile of the row (E11). */
  makeDraggable(el, reader, color, name, profileId, nodeId) {
    const SB = this.SB;
    el.setAttribute("draggable", "true");
    el.addEventListener("dragstart", (e) => {
      if (!SB.Reader.startColorDrag(reader, color, e, name, profileId, nodeId || undefined)) {
        e.preventDefault();
        return;
      }
      e.dataTransfer.setData(SB.Reader.DRAG_TYPE, color);
      e.dataTransfer.effectAllowed = "copy";
      const ghost = this.dragGhost();
      if (ghost) {
        e.dataTransfer.setDragImage(ghost, 0, 0);
        SB.Reader.moveGhostAt(e);
        SB.setTimeout(() => ghost.remove(), 0);
      }
    });
    el.addEventListener("dragend", () => SB.Reader.endColorDrag());
  }

  /**
   * Triangle before a row that folds its children (test.10, as in MAXQDA): labels and level-2 subcategories, only
   * with subcategories on. One state per element for the item pane, the window and the statistics (subsClosed).
   * The row keeps → and ← as in trees.
   */
  /**
   * The square or dot of a row as a button that hides or shows the label or
   * subcategory in every document of the profile (beta.4, design system
   * “Hiding entries of a list”). A transparent area of 20 px over the square
   * or dot, as high as the row; hidden, the square or dot is an outline.
   * A row hidden by its label or level above shows that one again.
   */
  visButton(item, profile, chain, label, entry) {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const Vis = SB.Visibility;
    const own = Vis.isHidden(profile.id, chain[chain.length - 1]);
    const by = Vis.hiddenBy(profile.id, chain);
    if (by) {
      item.classList.add("bac-p-off");
    }
    let text;
    if (own || !by) {
      text = S(own ? "visShow" : "visHide", { label });
    }
    else {
      const parent = by === entry.id ? SB.listName(entry.color, profile) : ((SB.Subs.node(entry, by) || {}).label || "");
      text = S("visHiddenBy", { parent });
    }
    item.prepend(this.h("button", {
      class: "bac-p-vis",
      "data-key": "vis-" + (profile.id || "none") + "-" + chain[chain.length - 1],
      "aria-pressed": by ? "true" : "false",
      "aria-label": text,
      title: text + "\n" + S("visTip"),
      on: {
        click: (e) => {
          e.preventDefault();
          e.stopPropagation();
          Vis.toggle(profile.id, chain).catch(err => SB.logError(err));
        },
        mousedown: e => e.stopPropagation(),
        dragstart: e => e.preventDefault(),
      },
    }));
  }

  addTwisty(item, row, id, closed, label, key) {
    const SB = this.SB;
    const toggle = () => SB.Subs.setOpen([id], closed).catch(err => SB.logError(err));
    item.classList.add("bac-p-hassubs");
    item.prepend(this.h("button", {
      class: "bac-p-twisty",
      "data-key": "toggle-" + key,
      "aria-expanded": closed ? "false" : "true",
      "aria-label": label,
      title: label,
      tabindex: "-1",
      on: { click: (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }, mousedown: e => e.stopPropagation(), dragstart: e => e.preventDefault() },
    }, SB.Icons.make(this.doc, "chevron", 8)));
    row.setAttribute("tabindex", "0");
    row.setAttribute("aria-expanded", closed ? "false" : "true");
    row.addEventListener("keydown", (e) => {
      if ((e.key === "ArrowRight" && closed) || (e.key === "ArrowLeft" && !closed)) {
        e.preventDefault();
        toggle();
      }
    });
  }

  /** Can the descriptions of this profile be edited here (own, stored, not a template)? */
  canEditProfile(profile) {
    return !!profile && !profile.preset && !profile.standard && !profile.none && !!this.SB.Store.getProfile(profile.id);
  }

  /**
   * A label with its subcategories as a small tree (test.9, T2 variant A):
   * a bar in the color of level 2 runs from below the middle of the label's
   * square down to its last subcategory; level 2 stands flush with the text
   * of the label, level 3 is indented and has a bar of its own below the
   * text of its parent. own: the profile of the document (rows choose the
   * tool); other profiles only drag. every: also codes with 0.
   */
  labelGroup(ctx, profile, r, { own, subCounts, every }) {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const Panel = this.Panel;
    const reader = ctx.reader;
    const group = this.h("div", { class: "bac-p-tree", role: "none" });
    const name = this.h("span", { class: "bac-p-name", text: r.name });
    if (r.hidden) {
      name.append(this.h("i", { text: " (" + S("statsHidden") + ")" }));
    }
    const content = [
      this.h("span", { class: "bac-p-dot", style: "background:" + r.color + ";--bac-dot:" + r.color }),
      name,
      this.h("span", { class: "bac-p-n" + (r.n ? "" : " bac-p-zero"), text: String(r.n) }),
    ];
    const description = r.entry ? SB.cleanDescription(r.entry.description) : "";
    let tip = S("panelRowTip", { label: r.name, n: r.n }) + (r.foreign ? " (" + r.color + ")" : "");
    if (description && !ctx.showDesc) {
      tip = SB.tooltipText(tip, description);
    }
    let row;
    if (ctx.clickable && own) {
      // With a subcategory of the tool, its row is marked instead of the color
      const toolSub = SB.Subs.toolFor(reader);
      const active = ctx.toolColor === r.color && !(toolSub && toolSub.color === r.color && SB.Subs.node(r.entry, toolSub.id));
      let snapshot = null;
      // A div, not a button: Firefox does not start drags on buttons
      row = this.h("div", {
        class: "bac-p-row bac-p-click" + (active ? " bac-p-active" : ""),
        role: "button",
        tabindex: "0",
        "data-key": "row-" + r.color,
        "aria-pressed": active ? "true" : "false",
        title: tip + "\n" + S(active ? "panelClickHintOff" : "panelClickHint"),
        on: {
          keydown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              row.click();
            }
          },
          // Selected annotations or selected text: take them before the reader loses the focus
          mousedown: () => {
            snapshot = SB.Reader.selectionSnapshot(reader);
          },
          click: () => {
            const once = snapshot || SB.Reader.selectionSnapshot(reader); // keyboard: no mousedown
            snapshot = null;
            if (once) {
              // Color the selection once; the tool is not changed
              SB.Reader.colorSnapshot(reader, once, r.color, profile.id);
            }
            else {
              // The color alone: a subcategory of the tool ends
              const hadSub = !!SB.Subs.toolFor(reader);
              SB.Subs.setTool(reader, null, null);
              if (!(hadSub && ctx.toolColor === r.color)) {
                SB.Reader.pickToolColor(reader, r.color);
              }
              if (SB.Reader.activeToolColor(reader)) {
                Panel.armOneShot(reader, r.color);
              }
            }
            SB.setTimeout(() => this.render(), 30);
          },
        },
      }, content);
      this.makeDraggable(row, reader, r.color, r.name, profile.id, null);
    }
    else {
      row = this.h("div", {
        class: "bac-p-row" + (own ? "" : " bac-p-other") + (ctx.clickable ? " bac-p-drag" : ""),
        "data-key": "row-" + (own ? "" : (profile.id || "none") + "-") + r.color,
        title: tip + (ctx.clickable ? "\n" + S("panelDragHint") : ""),
      }, content);
      if (ctx.clickable) {
        this.makeDraggable(row, reader, r.color, r.name, profile.id, null);
      }
    }
    const item = this.h("div", { role: "listitem", class: "bac-p-item" }, row);
    group.append(item);
    // Square: hide or show the label with its subcategories (beta.4)
    if (r.entry && !r.foreign && profile.id) {
      this.visButton(item, profile, [r.entry.id], r.name, r.entry);
    }
    const canEdit = ctx.showDesc && this.canEditProfile(profile) && !!r.entry && profile.colors.some(c => c.id === r.entry.id);
    if (canEdit) {
      item.classList.add("bac-p-editable");
      item.append(this.iconButtonEdit(r.entry, r.name));
    }
    if (ctx.showDesc && r.entry && (description || this.reveal === r.entry.id)) {
      // A click on the text selects the color like the rest of the row
      group.append(this.descriptionField(profile, r.entry, description, canEdit, ctx.clickable && own ? () => row.click() : null));
    }
    // Subcategories (phase 6): a tree below the label; the triangle hides them
    let nodes = SB.Subs.enabled() && r.entry && !profile.standard && !r.hidden ? SB.Subs.list(r.entry) : [];
    if (!every) {
      nodes = nodes.filter(n => SB.Subs.total(subCounts, n) > 0);
    }
    if (!nodes.length) {
      return group;
    }
    const closed = !SB.Subs.isOpen(r.entry);
    this.addTwisty(item, row, r.entry.id, closed, S("subToggle", { label: r.name }), (own ? "" : (profile.id || "none") + "-") + r.entry.id);
    if (closed) {
      return group;
    }
    // Level-3 rows of a folded level-2 subcategory stay hidden
    let hide = null;
    for (const node of nodes) {
      if (node.level === 2) {
        hide = node.children > 0 && !SB.Subs.isOpen(node) ? node.id : null;
      }
      else if (hide && node.parentId === hide) {
        continue;
      }
      group.append(...this.subItem(ctx, profile, r, node, subCounts, own));
    }
    return group;
  }

  /**
   * Row of a subcategory in the tree of its label: a click chooses the color
   * and the subcategory for the tool (or colors the selection once), dragging
   * puts both on an annotation or selected text. Rows of other profiles only
   * drag. Returns the row and, with descriptions shown, its description.
   */
  subItem(ctx, profile, r, node, counts, own) {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const Subs = SB.Subs;
    const reader = ctx.reader;
    const n = Subs.total(counts, node);
    const path = Subs.pathText(node, r.entry, true);
    let tip = S("panelRowTip", { label: path, n });
    if (node.description && SB.descriptionsOn() && !ctx.showDesc) {
      tip = SB.tooltipText(tip, node.description);
    }
    // A dot in the color of its level before the name (test.10, as in MAXQDA)
    const dot = this.h("span", { class: "bac-p-subdot" });
    dot.style.background = SB.Subs.levelColor(r.entry.color, node.level);
    dot.style.setProperty("--bac-dot", dot.style.background);
    const content = [
      dot,
      this.h("span", { class: "bac-p-name", text: node.label }),
      this.h("span", { class: "bac-p-n" + (n ? "" : " bac-p-zero"), text: String(n) }),
    ];
    const keyBase = (own ? "" : (profile.id || "none") + "-") + node.id;
    let row;
    if (ctx.clickable && own) {
      const tool = Subs.toolFor(reader);
      const active = !!tool && tool.id === node.id && SB.Reader.toolColor(reader) === r.color && !!SB.Reader.activeToolColor(reader);
      let snapshot = null;
      row = this.h("div", {
        class: "bac-p-row bac-p-sub bac-p-click" + (active ? " bac-p-active" : ""),
        role: "button",
        tabindex: "0",
        "data-level": String(node.level),
        "data-key": "sub-" + keyBase,
        "aria-pressed": active ? "true" : "false",
        title: tip + "\n" + S(active ? "panelClickHintOff" : "panelClickHint"),
        on: {
          keydown: (e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              row.click();
            }
          },
          mousedown: () => {
            snapshot = SB.Reader.selectionSnapshot(reader);
          },
          click: () => {
            const once = snapshot || SB.Reader.selectionSnapshot(reader);
            snapshot = null;
            if (once) {
              SB.Reader.colorSnapshot(reader, once, r.color, profile.id, node.id);
            }
            else if (active) {
              // Again: back to the pointer, without the subcategory
              Subs.setTool(reader, null, null);
              SB.Reader.pickToolColor(reader, r.color);
            }
            else {
              if (SB.Reader.activeToolColor(reader) !== r.color) {
                SB.Reader.pickToolColor(reader, r.color);
              }
              Subs.setTool(reader, r.color, node.id);
              if (SB.Reader.activeToolColor(reader)) {
                this.Panel.armOneShot(reader, r.color);
              }
            }
            SB.setTimeout(() => this.render(), 30);
          },
        },
      }, content);
    }
    else {
      row = this.h("div", {
        class: "bac-p-row bac-p-sub" + (own ? "" : " bac-p-other") + (ctx.clickable ? " bac-p-drag" : ""),
        "data-level": String(node.level),
        "data-key": "sub-" + keyBase,
        title: tip + (ctx.clickable ? "\n" + S("panelDragHint") : ""),
      }, content);
    }
    if (ctx.clickable) {
      this.makeDraggable(row, reader, r.color, path, profile.id, node.id);
    }
    const item = this.h("div", { role: "listitem", class: "bac-p-item", "data-level": String(node.level) }, row);
    // Dot: hide or show the subcategory (with its level-3 subcategories) (beta.4)
    if (profile.id) {
      this.visButton(item, profile, SB.Visibility.chain(r.entry, node), node.label, r.entry);
    }
    if (node.level === 2 && node.children > 0) {
      this.addTwisty(item, row, node.id, !SB.Subs.isOpen(node), S("subToggle", { label: node.label }), keyBase);
    }
    const out = [item];
    // With descriptions shown every row has the pencil (test.9, 2.3)
    const canEdit = ctx.showDesc && this.canEditProfile(profile);
    if (canEdit) {
      item.classList.add("bac-p-editable");
      item.append(this.iconButtonEdit(node, node.label));
    }
    const description = SB.cleanDescription(node.description);
    if (ctx.showDesc && (description || this.reveal === node.id)) {
      const desc = this.descriptionField(profile, node, description, canEdit, ctx.clickable && own ? () => row.click() : null);
      desc.classList.add("bac-p-desc-sub");
      desc.setAttribute("data-level", String(node.level));
      out.push(desc);
    }
    return out;
  }

  /** Heading of a profile in a list: “Name · n”; with key a triangle folds the profile (test.9, T11). */
  groupHeading(name, n, fold) {
    const SB = this.SB;
    const head = this.h("div", { class: "bac-p-group" },
      this.h("span", { class: "bac-p-group-name", text: name }),
      SB.countLabel(this.doc, n));
    if (!fold) {
      return head;
    }
    const label = this.S(fold.closed ? "panelProfileOpen" : "panelProfileClose", { name });
    const toggle = () => SB.Profiles.setCollapsed(fold.key, !fold.closed).catch(err => SB.logError(err));
    head.classList.add("bac-p-group-fold");
    head.setAttribute("role", "button");
    head.setAttribute("tabindex", "0");
    head.setAttribute("aria-expanded", fold.closed ? "false" : "true");
    head.setAttribute("title", label);
    head.setAttribute("data-key", "group-" + fold.key);
    head.append(this.h("span", { class: "bac-p-group-caret", "aria-hidden": "true" }, SB.Icons.make(this.doc, "chevron", 8)));
    head.addEventListener("click", toggle);
    head.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " " || (e.key === "ArrowRight" && fold.closed) || (e.key === "ArrowLeft" && !fold.closed)) {
        e.preventDefault();
        toggle();
      }
    });
    return head;
  }

  /**
   * Lines across the whole pane: how far the content is inset from the
   * edges of Zotero's section (or of the window). Measured, because Zotero
   * sets the padding of its sections.
   */
  bleed() {
    try {
      const root = this.root;
      // Separate window and own area: the rows stand in the box that scrolls; the lines reach its edges
      const box = (this.kind === "popout" || this.kind === "pane") && this.scrollBox && this.scrollBox.isConnected ? this.scrollBox : root;
      const r = box.getBoundingClientRect();
      if (!r.width) {
        // Not laid out yet (section closed or just added): try again a few frames later
        if ((this._bleedTries = (this._bleedTries || 0) + 1) <= 10) {
          root.ownerDocument.defaultView.requestAnimationFrame(() => this.bleed());
        }
        return;
      }
      this._bleedTries = 0;
      const win = root.ownerDocument.defaultView;
      const cs = win.getComputedStyle(box);
      const left = r.left + box.clientLeft + parseFloat(cs.paddingLeft || 0);
      const right = r.left + box.clientLeft + (box.clientWidth || r.width) - parseFloat(cs.paddingRight || 0);
      // Zotero pads the scrolling item pane (.zotero-view-item, 8 px), not
      // the section; the window and the own area pad the scrolling box.
      // Measured inside the border and without the scrollbar (clientLeft, clientWidth).
      const pane = root.closest(".zotero-view-item") || box;
      const p = pane.getBoundingClientRect();
      const paneLeft = p.left + pane.clientLeft;
      const paneRight = paneLeft + (pane.clientWidth || p.width);
      const clamp = v => Math.max(0, Math.min(32, Math.round(v)));
      root.style.setProperty("--bac-bleed-l", clamp(left - paneLeft) + "px");
      root.style.setProperty("--bac-bleed-r", clamp(paneRight - right) + "px");
      if (this.kind === "section") {
        // The bar sticks at the top of the item pane while the list scrolls below it:
        // it needs the color of what is behind it
        let bg = "";
        for (let el = root; el && el.nodeType === 1; el = el.parentElement) {
          const c = win.getComputedStyle(el).backgroundColor;
          if (c && c !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(c)) {
            bg = c;
            break;
          }
        }
        if (bg) {
          root.style.setProperty("--bac-p-bg", bg);
        }
        // Light and dark mode change that color: measure again (test.13)
        root.__bacBleed = () => this.bleed();
        if (!root.__bacScheme) {
          root.__bacScheme = win.matchMedia("(prefers-color-scheme: dark)");
          root.__bacScheme.addEventListener("change", () => win.requestAnimationFrame(() => root.__bacBleed && root.__bacBleed()));
          // In case the change of the mode reaches this window without that event: again when the pointer enters
          root.addEventListener("pointerenter", () => root.__bacBleed && root.__bacBleed());
        }
      }
    }
    catch (e) {}
  }

  /**
   * Keep the buttons of the bar visible when the pane is narrow. The profile
   * name shortens first (CSS, with “…”); if the profile button is still too
   * narrow, “Profile:” goes, then the number. Checked again on every resize.
   */
  /** Pencil next to a row: edit (or add) the description. Visible on hover and keyboard focus. */
  iconButtonEdit(el, name) {
    const label = this.S("panelEditDescriptionFor", { label: name });
    return this.h("button", {
      class: "bac-p-edit-btn",
      "data-key": "edit-" + el.id,
      title: label,
      "aria-label": label,
      on: {
        click: (e) => {
          e.preventDefault();
          // Only the pencil opens the field
          this.unlocked = el.id;
          if (!this.SB.cleanDescription(el.description)) {
            this.reveal = el.id;
          }
          this._render();
          const area = this.focusKey("desc-" + el.id);
          if (area && area.setSelectionRange) {
            area.setSelectionRange(area.value.length, area.value.length);
          }
        },
      },
    }, this.icon("edit"));
  }

  /**
   * Description as text; the pencil turns it into a field. Plain text with
   * line breaks, saved to the profile when the field loses the focus.
   * Esc restores the previous text, Enter finishes, Shift+Enter adds a line.
   */
  descriptionField(profile, entry, description, canEdit, onTextClick) {
    const SB = this.SB;
    const S = (k, a) => this.S(k, a);
    const open = canEdit && this.unlocked === entry.id;
    if (!open) {
      // Plain text like the label; only the pencil turns it into a field
      const text = this.h("div", {
        class: "bac-p-desc bac-p-desc-text" + (this.kind !== "popout" ? " bac-p-clamp" : ""),
        "data-key": "desc-" + entry.id,
        text: description,
      });
      if (onTextClick) {
        text.addEventListener("click", () => onTextClick());
      }
      return text;
    }
    const area = this.h("textarea", {
      class: "bac-p-desc bac-p-desc-field",
      "data-key": "desc-" + entry.id,
      rows: "1",
      maxlength: String(SB.MAX_DESCRIPTION),
      placeholder: S("btnAddDescription"),
      "aria-label": S("ariaDescription", { label: String(entry.label || "").trim() || entry.color || "" }),
      spellcheck: "true",
    });
    area.value = description;
    SB.autoGrow(area);
    let original = description;
    let cancelled = false;
    area.addEventListener("focus", () => {
      if (!canEdit) {
        return;
      }
      this.editing = entry.id;
      original = area.value;
    });
    area.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        cancelled = true;
        area.value = original;
        area.blur();
      }
      else if (e.key === "Enter" && !e.shiftKey) {
        // Enter finishes; Shift+Enter starts a new line
        e.preventDefault();
        area.blur();
      }
    });
    area.addEventListener("blur", async () => {
      if (!canEdit) {
        return;
      }
      const value = SB.cleanDescription(area.value);
      const changed = !cancelled && value !== SB.cleanDescription(original);
      cancelled = false;
      this.editing = null;
      this.reveal = null;
      this.unlocked = null;
      if (changed) {
        try {
          const stored = SB.Store.getProfile(profile.id);
          const copy = stored && !SB.Store.isPreset(profile.id) ? JSON.parse(JSON.stringify(stored)) : null;
          // A label or a subcategory of level 2 or 3, found by its ID
          let target = copy && copy.colors.find(c => c.id === entry.id);
          for (const c of (copy && !target ? copy.colors : [])) {
            for (const s2 of c.subs || []) {
              target = target || (s2.id === entry.id ? s2 : (s2.subs || []).find(t => t.id === entry.id));
            }
          }
          if (target) {
            target.description = value;
            await SB.Store.saveProfile(copy); // all views update through the store
            return;
          }
        }
        catch (e) {
          SB.logError(e);
        }
      }
      this._render();
    });
    return area;
  }

  style() {
    const st = this.h("style");
    // Accent color and swatch line: values of the design system (content/design-tokens.js)
    const UI = this.SB.Design.UI;
    // Font sizes follow the font of the pane (A32): Zotero's font size scales the item pane
    const base = this.SB.Kit.fontScale(this.root.parentElement || this.root);
    // Text size of the list (beta.4, design system “Density and text size of lists”): 12, 13 or 15 px at Zotero's default size
    const size = this.SB.setting("panelTextSize");
    const k = size === "small" ? 12 / 13 : size === "large" ? 15 / 13 : 1;
    const fs = Math.round(base * k * 1000) / 1000;
    st.textContent = `${this.SB.COUNT_CSS}
${this.SB.accentCSS(".bac-p-root")}
.bac-p-root { --bac-fs: ${fs}; }
${k === 1 ? "" : "/* After “font: inherit” below: twice the class */ .bac-p-root.bac-p-root { font-size: calc(13px * var(--bac-fs)); }"}
/* Spacing of the rows: Normal 3 px above and below the text, Small none (row 20 instead of 26 px at the default size) */
.bac-p-root { --bac-p-pad: 3px; --bac-p-gap: 1px; }
.bac-p-root[data-bac-spacing="small"] { --bac-p-pad: 0px; --bac-p-gap: 0px; }
.bac-p-root { font: inherit; color: var(--fill-primary, CanvasText); }
/* The section takes the width Zotero gives it and adds nothing to the least
   width of the pane: otherwise a long profile name keeps the pane from getting
   narrower, and the buttons slip under the side navigation */
.bac-p-root { contain: inline-size; min-width: 0; }
/* Bar with profile and buttons, a line below it (as in the statistics); the buttons stand flush like
   Zotero's in the reader's sidebar (design system 1.18) */
.bac-p-bar { display: flex; align-items: center; gap: 0; margin: 0 0 6px; padding-bottom: 5px; }
/* Separate window and own area (beta.4): the bar stands fixed, only the box below it scrolls,
   with its scroll bar beside the list */
.bac-p-popout, .bac-p-pane { display: flex; flex-direction: column; overflow: hidden; }
.bac-p-popout > .bac-p-bar, .bac-p-pane > .bac-p-bar { flex: none; margin: 0; padding: 8px 8px 5px; }
.bac-p-popout > .bac-p-bar::after, .bac-p-pane > .bac-p-bar::after { left: 0; right: 0; }
.bac-p-popout > .bac-p-nodoc, .bac-p-pane > .bac-p-nodoc { flex: none; margin: 8px 8px 0; }
.bac-p-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 6px 8px 12px; box-sizing: border-box; }
/* Section in Zotero's item pane, which scrolls as a whole: the bar sticks to the top while the section is in view */
.bac-p-section > .bac-p-bar { position: sticky; top: 0; z-index: 3; background: var(--bac-p-bg, var(--material-sidepane, Canvas));
  box-shadow: calc(-1 * var(--bac-bleed-l, 0px)) 0 0 var(--bac-p-bg, var(--material-sidepane, Canvas)),
    var(--bac-bleed-r, 0px) 0 0 var(--bac-p-bg, var(--material-sidepane, Canvas)); }
.bac-p-bar > .bac-p-icon { flex: none; }
.bac-p-bar { min-width: 0; }
/* The name is shortened with “…” down to about 3 em; the buttons always stay */
/* Least width (beta.4): about three characters of the name and “…”, with padding, gap and caret;
   narrowed, the menu reaches up to the first button (no margin, beta.4-test.7) */
.bac-p-menu { appearance: none; flex: 1 1 auto; min-width: calc(4.5ch + 34px); box-sizing: border-box; cursor: default; user-select: none; display: flex; align-items: center; gap: 4px; height: 24px; margin: 0;
  padding: 0 7px; border: 0; border-radius: 5px; background: transparent; color: inherit; font: inherit; text-align: start; overflow: hidden; }

.bac-p-menu-name { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bac-p-caret { flex: none; display: flex; align-items: center; color: var(--fill-secondary, GrayText); }
.bac-p-menu:hover, .bac-p-icon:hover, .bac-p-edit-btn:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
.bac-p-menu:active, .bac-p-icon:active, .bac-p-edit-btn:active, .bac-p-menu[open] { background: var(--fill-quarternary, rgba(127,127,127,.25)); }
.bac-p-icon { appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 24px;
  margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary, GrayText); }
.bac-p-icon[aria-pressed="true"], .bac-p-icon.bac-p-step { background: var(--fill-quinary, rgba(127,127,127,.2)); }
.bac-p-menu:focus-visible, .bac-p-icon:focus-visible, .bac-p-row:focus-visible, .bac-p-edit-btn:focus-visible {
  outline: var(--width-focus-border, 2px) solid ${UI.accent}; outline-offset: -1px; }
.bac-p-fallback { display: flex; flex-direction: column; margin: 0 0 6px; padding: 4px 0; border: 1px solid var(--fill-quinary, #ccc); border-radius: 6px; }
.bac-p-fallback button { appearance: none; border: 0; background: none; text-align: start; padding: 3px 10px; font: inherit; color: inherit; }
.bac-p-list { display: flex; flex-direction: column; gap: var(--bac-p-gap, 1px); }
.bac-p-item { position: relative; }
.bac-p-row { appearance: none; display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; column-gap: 8px; align-items: center;
  width: 100%; box-sizing: border-box; margin: 0; padding: var(--bac-p-pad, 3px) 6px; border: 1px solid transparent; border-radius: 5px;
  background: transparent; color: inherit; font: inherit; text-align: start; }
.bac-p-click:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
.bac-p-click { cursor: default; user-select: none; -moz-user-select: none; }
.bac-p-ghost { position: fixed; top: -10px; left: -10px; width: 1px; height: 1px; pointer-events: none; }
.bac-p-row.bac-p-active { background: color-mix(in srgb, var(--bac-hl) 14%, transparent); border-color: color-mix(in srgb, var(--bac-hl) 45%, transparent); }
/* Subcategories (test.10, as in MAXQDA): a triangle before a label or level-2 subcategory folds its children; a dot in
   the color of the level before each subcategory; level 2 stands like the labels, only level 3 is 18 px further in.
   Without subcategories no triangles. */
.bac-p-root { --bac-p-lh: calc(18px * var(--bac-fs, 1)); }
.bac-p-row { line-height: var(--bac-p-lh); }
.bac-p-tree { display: flex; flex-direction: column; gap: var(--bac-p-gap, 1px); }
.bac-p-twisties .bac-p-row { padding-inline-start: 22px; }
.bac-p-twisty { appearance: none; position: absolute; z-index: 1; top: calc(var(--bac-p-pad, 3px) + 1px + (var(--bac-p-lh) - 16px) / 2); inset-inline-start: 3px;
  display: inline-flex; align-items: center; justify-content: center; width: 16px; height: 16px; margin: 0; padding: 0; border: 0;
  border-radius: 4px; background: transparent; color: var(--fill-secondary, GrayText); }
.bac-p-twisty:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
.bac-p-twisty > svg { transition: transform .12s; }
.bac-p-twisty[aria-expanded="false"] > svg { transform: rotate(-90deg); }
.bac-p-root:dir(rtl) .bac-p-twisty[aria-expanded="false"] > svg { transform: rotate(90deg); }
/* Square and dot as a button (beta.4): the hit area is 20 px wide and as high as the row (also with Small spacing and
   text), in front of the row. Hover and focus show a square of 20 px (less in a lower row) centered on the square or
   dot. Hidden: no fill, a thin gray ring (3:1 against the pane) instead of the color */
.bac-p-vis { appearance: none; position: absolute; z-index: 1; top: 1px; inset-inline-start: 3px; width: 20px;
  height: calc(var(--bac-p-lh) + 2 * var(--bac-p-pad, 3px)); margin: 0; padding: 0; border: 0; background: transparent; outline: none; }
.bac-p-vis::before { content: ""; position: absolute; top: 50%; left: 50%; height: min(20px, 100%); aspect-ratio: 1;
  transform: translate(-50%, -50%); border-radius: 4px; box-sizing: border-box; }
.bac-p-twisties .bac-p-vis { inset-inline-start: 19px; }
.bac-p-item[data-level="3"] > .bac-p-vis { inset-inline-start: 37px; }
.bac-p-vis:hover::before { background: var(--fill-quinary, rgba(127,127,127,.15)); }
.bac-p-vis:focus-visible::before { outline: var(--width-focus-border, 2px) solid ${UI.accent}; outline-offset: -1px; }
.bac-p-off > .bac-p-row .bac-p-dot, .bac-p-off > .bac-p-row .bac-p-subdot { background: transparent !important;
  box-shadow: inset 0 0 0 1px var(--fill-secondary, GrayText) !important; }
.bac-p-subdot { width: 8px; height: 8px; border-radius: 50%; box-sizing: border-box; box-shadow: inset 0 0 0 1px ${UI.swatchLine}; justify-self: center; }
.bac-p-sub { grid-template-columns: 12px minmax(0, 1fr) auto; column-gap: 8px; padding-inline-start: 22px; font-size: calc(12px * var(--bac-fs, 1)); }
.bac-p-sub[data-level="3"] { padding-inline-start: 40px; }
.bac-p-twisties .bac-p-desc:not(.bac-p-desc-sub) { width: calc(100% - 43px); margin-inline-start: 43px; }
.bac-p-desc.bac-p-desc-sub { width: calc(100% - 43px); margin-inline-start: 43px; }
.bac-p-desc.bac-p-desc-sub[data-level="3"] { width: calc(100% - 61px); margin-inline-start: 61px; }
/* Heading of another profile with a triangle: folds its labels (Enter, Space, ←, →) */
.bac-p-group-fold { cursor: default; user-select: none; border-radius: 5px; }
.bac-p-group-fold:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
.bac-p-group-fold:focus-visible { outline: var(--width-focus-border, 2px) solid ${UI.accent}; outline-offset: -1px; }
.bac-p-group-caret { display: inline-flex; align-items: center; margin-inline-start: auto; padding-inline-start: 6px; }
.bac-p-group-caret > svg { transition: transform .12s; }
.bac-p-group-fold[aria-expanded="false"] .bac-p-group-caret > svg { transform: rotate(-90deg); }
.bac-p-root:dir(rtl) .bac-p-group-fold[aria-expanded="false"] .bac-p-group-caret > svg { transform: rotate(90deg); }
.bac-p-dot { width: 12px; height: 12px; border-radius: 3px; box-sizing: border-box; box-shadow: inset 0 0 0 1px ${UI.swatchLine}; }
.bac-p-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bac-p-name i { color: var(--fill-secondary, GrayText); }
.bac-p-n { font-variant-numeric: tabular-nums; color: var(--fill-secondary, GrayText); }
.bac-p-zero { opacity: .55; }
/* The pencil sits where the number is and covers it on hover or keyboard focus */
.bac-p-edit-btn { appearance: none; position: absolute; top: 1px; right: 1px; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: calc(var(--bac-p-lh) + 2 * var(--bac-p-pad, 3px)); margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent;
  color: var(--fill-secondary, GrayText); opacity: 0; }
/* Only on hover or keyboard focus: a click on the row keeps the focus there,
   and the pencil must not stay after the pointer has left */
.bac-p-item:hover .bac-p-edit-btn, .bac-p-row:focus-visible ~ .bac-p-edit-btn, .bac-p-edit-btn:focus-visible { opacity: 1; }
.bac-p-editable:hover .bac-p-n, .bac-p-editable .bac-p-row:focus-visible .bac-p-n { visibility: hidden; }
.bac-p-edit-btn:focus-visible { background: var(--material-sidepane, Canvas); }
.bac-p-desc { display: block; box-sizing: border-box; width: calc(100% - 20px); min-height: 0; margin: 0 0 4px 20px;
  padding: 0 7px; color: var(--fill-secondary, GrayText); font: inherit; font-size: calc(12px * var(--bac-fs, 1)); line-height: 1.4; }
/* Text: no field look, not selectable; a click selects the color like the row */
.bac-p-desc-text { white-space: pre-line; overflow-wrap: anywhere; user-select: none; -moz-user-select: none; cursor: default; }
.bac-p-clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
/* Field after a click on the pencil */
textarea.bac-p-desc-field { -moz-appearance: none; appearance: none; padding: 3px 7px; margin-top: 1px; resize: none; overflow: hidden;
  color: var(--fill-primary, FieldText); background: var(--material-background, Field);
  border: 1px solid var(--fill-quinary, rgba(127,127,127,.3)); border-radius: 5px;
  outline: 2px solid color-mix(in srgb, ${UI.accent} 55%, transparent); outline-offset: 0; }
textarea.bac-p-desc-field::placeholder { color: var(--fill-secondary, GrayText); font-style: italic; opacity: .75; }
/* Below the lists: total (line above), hints 4 px apart, warning (line above) */
.bac-p-hint { margin-top: 4px; padding-inline: 7px; color: var(--fill-secondary, GrayText); font-size: .92em; line-height: 1.4; }
.bac-p-total + .bac-p-hint { margin-top: 2px; }
/* Heading per profile: the size of the rows, bold and muted. As high as a row (3 px + 1 px border above and below
   the line), so that the hover surface of a heading that folds has the same room above and below the text (test.13) */
.bac-p-group { display: flex; align-items: center; min-width: 0; margin: 4px 0 0; padding: calc(var(--bac-p-pad, 3px) + 1px) 7px; line-height: var(--bac-p-lh);
  font-weight: 600; color: var(--fill-secondary, GrayText); }
.bac-p-group-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bac-p-group:first-of-type { margin-top: 0; }
.bac-p-other { color: var(--fill-secondary, GrayText); }
.bac-p-total { margin-top: 6px; padding-top: 6px; border-radius: 0;
  font-size: .92em; color: var(--fill-secondary, GrayText); }
.bac-p-total .bac-p-name { grid-column: 1 / 3; }
/* The total starts where the hints below it start, also with triangles (beta.4) */
.bac-p-twisties .bac-p-total { padding-inline-start: 6px; }
/* Blocks below the list, each below a line across the full width (total, status, warning); the same room
   above and below every line (beta.4-test.5, measured in the simulation) */
.bac-p-warn { margin-top: var(--bac-p-gap-above, 8px); padding: var(--bac-p-gap-below, 8px) 7px 0; }
.bac-p-status { margin-top: var(--bac-p-gap-above, 8px); padding-top: var(--bac-p-gap-below, 8px); }
.bac-p-status > .bac-p-hint:first-child { margin-top: 0; }
/* Right after the total row: its padding and taller line already give room below its text */
.bac-p-total + .bac-p-status, .bac-p-total + .bac-p-warn { margin-top: calc(var(--bac-p-gap-above, 8px) - var(--bac-p-pad, 3px) - 1px); }
.bac-p-filter-hint::before { content: "⚠ "; color: var(--accent-orange, #d97706); }
/* Lines from edge to edge of the pane: past the padding of Zotero's section
   (measured in bleed(): --bac-bleed-l, --bac-bleed-r) */
.bac-p-line, .bac-p-bar { position: relative; }
.bac-p-line::after, .bac-p-bar::after { content: ""; position: absolute; left: calc(-1 * var(--bac-bleed-l, 0px)); right: calc(-1 * var(--bac-bleed-r, 0px));
  border-top: 1px solid var(--fill-quinary, rgba(127,127,127,.3)); pointer-events: none; }
.bac-p-line::after { top: -1px; }
.bac-p-bar::after { bottom: 0; }
.bac-p-warn::before { content: "⚠ "; color: var(--accent-orange, #d97706); }
.bac-p-link { -moz-appearance: none; appearance: none; border: none; background: none; padding: 0; margin: 0; color: var(--bac-hl); font: inherit;
  line-height: inherit; vertical-align: baseline; cursor: pointer; text-decoration: underline; }
/* Firefox draws an inner focus border in buttons; it would make the line taller */
.bac-p-link::-moz-focus-inner { border: 0; padding: 0; }
.bac-p-link:focus-visible { outline: 2px solid ${UI.accent}; outline-offset: 1px; border-radius: 2px; }
`;
    return st;
  }
};

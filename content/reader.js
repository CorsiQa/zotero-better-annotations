/* Better Annotations – integration into the Zotero reader
 *
 * Uses the interface Zotero.Reader.registerEventListener:
 *   - createAnnotationContextMenu   right-click on an existing annotation
 *   - createColorContextMenu        color menu in the toolbar
 *   - renderTextSelectionPopup      popup after selecting text
 *   - renderSidebarAnnotationHeader tooltips for the color filter in the sidebar;
 *                                   profile of the annotation in its head
 *
 * Approach for the menus: the plugin appends its entries via `append`
 * (Zotero renders them and handles click and close). It then places
 * visible proxy rows where the default colors are,
 * hides the originals and forwards clicks to the hidden rows.
 * If this step fails (e.g. after a Zotero update), the appended
 * entries stay visible at the end of the menu and keep working.
 *
 * Creating annotations in arbitrary colors is adapted from
 * “Just Enough Color” by MCXCC303 (AGPL-3.0-or-later), see createAnnotation().
 */

/* global Zotero, Components, BetterAnnotations */

BetterAnnotations.Reader = {
  _handlers: null,
  _tip: null,
  _popupState: new WeakMap(),
  _lastPopup: new WeakMap(), // reader -> selection popup shown last
  _tagWatch: new WeakMap(), // reader document -> MutationObserver (profile tags)
  _drag: null, // color drag from the item pane
  _menuSeq: 0,

  get SB() {
    return BetterAnnotations;
  },

  register() {
    this._handlers = {
      createAnnotationContextMenu: e => this._safe(() => this.onAnnotationMenu(e)),
      createColorContextMenu: e => this._safe(() => this.onToolColorMenu(e)),
      renderTextSelectionPopup: e => this._safe(() => this.onSelectionPopup(e)),
      renderSidebarAnnotationHeader: e => this._safe(() => this.onSidebarHeader(e)),
      renderToolbar: e => this._safe(() => this.onToolbar(e)),
    };
    // Each part on its own: an error in one must not keep the others from updating (beta.4)
    this._unlisten = this.SB.Store.onChange(() => {
      this._safe(() => this.refreshAccent());
      this._safe(() => this.SB.Sidebar.refresh());
      this._safe(() => this.SB.Visibility.refresh());
      this._safe(() => this.refreshToolbars());
      this._safe(() => this.refreshTagMarks());
    });
    this.startScan();
    // Zotero's font size (View → Font Size): factor of the plugin's text in the reader and the item pane
    try {
      this._fontObserver = Zotero.Prefs.registerObserver("fontSize", () => this._safe(() => {
        this.refreshAccent();
        this.SB.Panel.refreshAll();
      }));
    }
    catch (e) {}
    for (const [type, fn] of Object.entries(this._handlers)) {
      try {
        Zotero.Reader.registerEventListener(type, fn, this.SB.id);
      }
      catch (e) {
        this.SB.log("reader event not available: " + type);
      }
    }
  },

  /** Remove the reader hooks, toolbars and styles (plugin shutdown). */
  unregister() {
    if (!this._handlers) {
      return;
    }
    for (const [type, fn] of Object.entries(this._handlers)) {
      try {
        Zotero.Reader.unregisterEventListener(type, fn);
      }
      catch (e) {}
    }
    this._handlers = null;
    if (this._fontObserver) {
      try {
        Zotero.Prefs.unregisterObserver(this._fontObserver);
      }
      catch (e) {}
      this._fontObserver = null;
    }
    for (const obs of this._centerObservers || []) {
      try {
        obs.disconnect();
      }
      catch (e) {}
    }
    this._centerObservers = [];
    this.endColorDrag();
    this.hideTip();
    this.stopScan();
    this._safe(() => this.SB.Sidebar.shutdown());
    this._safe(() => this.SB.Visibility.shutdown());
    this._safe(() => this.SB.UndoKeys.shutdown());
    if (this._unlisten) {
      this._unlisten();
      this._unlisten = null;
    }
    // Remove inserted elements from open readers
    try {
      for (const r of Zotero.Reader._readers || []) {
        const doc = r._iframeWindow && r._iframeWindow.document;
        if (doc) {
          for (const el of doc.querySelectorAll("[data-bac-toolbar], [data-bac-panel], #bac-reader-style, #bac-accent-style, .bac-chip")) {
            el.remove();
          }
          this._tagWatch.get(doc)?.observer?.disconnect();
          this._tagWatch.delete(doc);
          doc.querySelector(".toolbar")?.style.removeProperty("--bac-center-shift");
          for (const el of doc.querySelectorAll("[data-bac-hidden], [data-bac-last], [data-bac-only], [data-bac-chip], [data-bac-centered]")) {
            for (const a of ["data-bac-hidden", "data-bac-last", "data-bac-only", "data-bac-chip", "data-bac-centered"]) {
              el.removeAttribute(a);
            }
          }
        }
      }
    }
    catch (e) {}
  },

  shutdown() {
    this.unregister();
  },

  _safe(fn) {
    try {
      fn();
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  // -------------------------------------------------------------------
  // DOM helpers
  // -------------------------------------------------------------------

  /** Get the color of a menu row or button from its color icon (SVG). */
  colorOf(el) {
    if (!el) {
      return null;
    }
    const own = el.getAttribute && el.getAttribute("data-bac-color");
    if (own) {
      return own;
    }
    try {
      for (const node of el.querySelectorAll("[fill]")) {
        const c = this.SB.normalize(node.getAttribute("fill"));
        if (c) {
          return c;
        }
      }
    }
    catch (e) {}
    return null;
  },

  textOf(el) {
    return (el.textContent || "").replace(/\s+/g, " ").trim();
  },

  /** Replace the text of a cloned row without changing its structure. */
  replaceText(el, newText) {
    const doc = el.ownerDocument;
    const walker = doc.createTreeWalker(el, 4 /* SHOW_TEXT */);
    let node;
    let done = false;
    while ((node = walker.nextNode())) {
      if (!node.nodeValue.trim()) {
        continue;
      }
      if (!done) {
        node.nodeValue = newText;
        done = true;
      }
      else {
        node.nodeValue = "";
      }
    }
    if (!done) {
      el.append(doc.createTextNode(newText));
    }
  },

  /**
   * “Customize” icon (sliders): the same as the settings button of the item
   * pane, 16 px in the secondary text color, in the popup and in menus alike.
   */
  makeTuneIcon(doc) {
    const icon = this.SB.Icons.make(doc, "tune", 16);
    icon.style.color = "var(--fill-secondary, GrayText)";
    return icon;
  },

  /** “More Colors” icon: up to four swatches in a square. */
  makeStackIcon(doc, size, colors) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("width", String(size || 16));
    svg.setAttribute("height", String(size || 16));
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    const cells = [[1, 1], [9, 1], [1, 9], [9, 9]];
    cells.forEach(([x, y], i) => {
      const r = doc.createElementNS(NS, "rect");
      r.setAttribute("x", String(x));
      r.setAttribute("y", String(y));
      r.setAttribute("width", "6");
      r.setAttribute("height", "6");
      r.setAttribute("rx", "1.5");
      // color via style instead of the fill attribute, so the row is not taken for a color row
      // A free place: the gray of Zotero's lines
      r.setAttribute("style", "fill:" + (colors[i] || "var(--fill-quinary, GrayText)"));
      svg.append(r);
    });
    return svg;
  },

  /** Replace the icon (SVG) of a cloned element and keep its size. */
  /** A dot of 8 px in a box of the size of the menu icons (subcategories, test.10). */
  dotIcon(doc, size, color) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 16 16");
    const c = doc.createElementNS(NS, "circle");
    c.setAttribute("cx", "8");
    c.setAttribute("cy", "8");
    c.setAttribute("r", "4");
    c.setAttribute("fill", color);
    c.setAttribute("stroke", this.SB.Design.UI.swatchLine);
    c.setAttribute("stroke-width", "1");
    svg.append(c);
    return svg;
  },

  swapIcon(el, makeIcon) {
    const old = el.querySelector("svg");
    let size = 16;
    if (old) {
      size = parseInt(old.getAttribute("width"), 10) || 16;
    }
    const icon = makeIcon(el.ownerDocument, size);
    if (old) {
      old.replaceWith(icon);
    }
    else {
      el.prepend(icon);
    }
    return icon;
  },

  /**
   * Copy a value into the reader iframe so that the reader's own code can use it.
   * Adapted from “Just Enough Color” (MCXCC303, AGPL-3.0-or-later).
   */
  cloneIntoFrame(reader, value) {
    const win = reader && reader._iframeWindow;
    if (!win) {
      return value;
    }
    try {
      return Components.utils.cloneInto(value, win, { wrapReflectors: true });
    }
    catch (e) {
      return value;
    }
  },

  // -------------------------------------------------------------------
  // Context menu of an annotation and color menu of the toolbar
  // -------------------------------------------------------------------

  onAnnotationMenu({ reader, params, append }) {
    if (!reader || !params || typeof append !== "function") {
      return;
    }
    const ids = Array.from(params.ids || []);
    let annotations = [];
    try {
      annotations = Array.from(BetterAnnotations.readerState(reader)?.annotations || []).filter(a => ids.includes(a.id));
    }
    catch (e) {}
    const current = annotations.length === 1 ? this.SB.normalize(annotations[0].color) : null;
    let readOnly = false;
    try {
      readOnly = !!BetterAnnotations.readerState(reader)?.readOnly || annotations.some(a => a.readOnly);
    }
    catch (e) {}
    // Comment and tags while they are hidden in the sidebar: before the colors
    this._safe(() => this.SB.Sidebar.extendMenu(reader, params, append));
    // Subcategories fan out from each color; the color of the annotations starts with “No Subcategory”
    const subGroups = [];
    const Subs = this.SB.Subs;
    if (Subs.enabled() && !readOnly && annotations.length) {
      const norm = c => this.SB.normalize(c);
      const own = annotations.every(a => norm(a.color) === norm(annotations[0].color)) ? norm(annotations[0].color) : null;
      for (const entry of this.SB.visibleColors(this.SB.Profiles.profileForReader(reader))) {
        const nodes = Subs.list(entry);
        if (!nodes.length) {
          continue;
        }
        let current;
        if (entry.color === own) {
          const hits = annotations.map(a => Subs.find(a.tags, entry));
          const same = hits.every(h => (h && h.node.id) === (hits[0] && hits[0].node.id));
          current = same ? (hits[0] ? hits[0].node.id : "") : undefined;
        }
        subGroups.push({
          entry,
          nodes,
          none: entry.color === own,
          current,
          pick: subId => this.setAnnotationColor(reader, ids, entry.color, undefined, subId),
        });
      }
    }
    this.buildColorMenu(reader, append, {
      current,
      readOnly,
      entryKey: "menuAnnotationCustomize",
      command: color => this.setAnnotationColor(reader, ids, color),
      subGroups,
    });
  },

  onToolColorMenu({ reader, append }) {
    if (!reader || typeof append !== "function") {
      return;
    }
    let current = null;
    try {
      current = this.SB.normalize(BetterAnnotations.readerState(reader)?.tool?.color);
    }
    catch (e) {}
    // Subcategories of the tool: they fan out from each color that has some (hover)
    const subGroups = [];
    const Subs = this.SB.Subs;
    const profile = this.SB.Profiles.profileForReader(reader);
    if (Subs.enabled() && !profile.standard) {
      const tool = Subs.toolFor(reader);
      for (const entry of this.SB.visibleColors(profile)) {
        const nodes = Subs.list(entry);
        if (nodes.length) {
          subGroups.push({
            entry,
            nodes,
            current: tool && tool.color === entry.color ? tool.id : null,
            pick: (subId) => {
              this.setToolColor(reader, entry.color);
              Subs.setTool(reader, entry.color, subId);
            },
          });
        }
      }
    }
    this.buildColorMenu(reader, append, {
      current,
      readOnly: false,
      entryKey: "menuColorCustomize",
      command: (color) => {
        this.setToolColor(reader, color);
        // A color without a subcategory: the tool's subcategory ends
        Subs.setTool(reader, null, null);
      },
      subGroups,
    });
  },

  /** Entries of the color menu for the selection popup and the context menu. */
  buildColorMenu(reader, append, opts) {
    const SB = this.SB;
    const profile = SB.Profiles.profileForReader(reader);
    this._menuSeq++;
    const spec = {
      seq: String(this._menuSeq),
      standard: !!profile.standard,
      colors: [],
      settingsLabel: SB.S("menuCustomize"),
      limit: SB.setting("menuLimit"),
      // “Customize Annotations…” per menu (General → Menus)
      showEntry: SB.setting(opts.entryKey) !== false,
    };
    const items = [];
    if (!profile.standard) {
      for (const entry of SB.visibleColors(profile)) {
        spec.colors.push({ color: entry.color, label: entry.label, description: entry.description || "" });
        items.push({
          label: entry.label,
          color: entry.color,
          checked: !!opts.current && entry.color === opts.current,
          disabled: !!opts.readOnly,
          onCommand: () => opts.command(entry.color),
        });
      }
    }
    // Always appended: also serves as a marker for rebuilding the menu
    items.push({
      label: spec.settingsLabel,
      onCommand: () => SB.openPrefs(),
    });
    // Subcategories after the marker; fixMenu() moves them into submenus of their color.
    // With “none” the group starts with “No Subcategory” (the color of the annotation).
    spec.subGroups = [];
    if (!profile.standard) {
      for (const g of opts.subGroups || []) {
        const rows = [];
        if (g.none) {
          rows.push({ label: SB.S("subNone"), level: 2, checked: g.current === "", id: null, color: g.entry.color });
        }
        for (const n of g.nodes) {
          rows.push({ label: n.label, level: n.level, checked: g.current === n.id, id: n.id, parentId: n.parentId,
            description: n.description, color: SB.Subs.colorOf(g.entry, n) });
        }
        spec.subGroups.push({ color: g.entry.color, rows });
        for (const r of rows) {
          items.push({
            label: r.label,
            color: r.color,
            checked: r.checked,
            disabled: !!opts.readOnly,
            onCommand: () => g.pick(r.id),
          });
        }
      }
    }
    append(...items);
    this.scheduleMenuFix(reader, spec);
  },

  scheduleMenuFix(reader, spec) {
    let tries = 0;
    const tick = () => {
      let doc = null;
      try {
        doc = reader._iframeWindow && reader._iframeWindow.document;
      }
      catch (e) {}
      let ok = false;
      try {
        ok = !!doc && this.fixMenu(doc, spec);
      }
      catch (e) {
        this.SB.logError(e);
        return;
      }
      if (!ok && ++tries < 30) {
        this.SB.setTimeout(tick, 15);
      }
    };
    this.SB.setTimeout(tick, 0);
  },

  /**
   * Rebuild the menu: hide the default colors, put the own colors in their place,
   * then the “More Colors” submenu and “Customize Annotation Colors…”.
   * Returns true once the menu was found and changed.
   */
  fixMenu(doc, spec) {
    const SB = this.SB;
    for (const menu of doc.querySelectorAll(".context-menu")) {
      if (menu.hasAttribute("data-bac-flyout") || menu.getAttribute("data-bac-done") === spec.seq) {
        continue;
      }
      const rows = Array.from(menu.querySelectorAll(".row")).filter(r => !r.hasAttribute("data-bac-proxy"));
      const settingsIndex = this.findLastIndex(rows, r => this.textOf(r) === spec.settingsLabel);
      if (settingsIndex < 0) {
        continue;
      }
      this.resetMenu(menu); // in case Zotero reuses the menu element
      menu.setAttribute("data-bac-done", spec.seq);
      const settingsRow = rows[settingsIndex];

      // The own color rows rendered by Zotero come right before it
      const n = spec.colors.length;
      const ownRows = rows.slice(settingsIndex - n, settingsIndex);
      if (ownRows.length !== n || ownRows.some((r, i) => this.colorOf(r) !== spec.colors[i].color)) {
        SB.log("unknown menu structure – appended items stay visible");
        return true;
      }
      const ownSet = new Set([...ownRows, settingsRow]);
      const stockRows = this.findStockBlock(rows.filter(r => !ownSet.has(r)));
      const stockByColor = new Map(stockRows.map(r => [this.colorOf(r), r]));
      const iconTemplate = [...ownRows, ...stockRows].find(r => !r.classList.contains("checked")) || ownRows[0] || stockRows[0] || null;

      const makeSettings = () => {
        const proxy = iconTemplate
          ? this.makeIconRow(iconTemplate, spec.settingsLabel, d => this.makeTuneIcon(d))
          : this.makeProxy(settingsRow, null);
        this.attachForward(proxy, settingsRow);
        return proxy;
      };

      if (spec.standard) {
        this.hideRows([settingsRow]);
        if (spec.showEntry && stockRows.length) {
          const last = stockRows[stockRows.length - 1];
          last.parentNode.insertBefore(makeSettings(), last.nextSibling);
        }
        return true;
      }

      const anchor = stockRows[0] || ownRows[0] || settingsRow;
      const parent = anchor.parentNode;
      const limit = Math.max(1, spec.limit || 8);
      const mainCount = n > limit ? limit : n;
      const inserts = [];
      let flyout = null;
      // Subcategories: rows after the marker, in the order of the groups; they fan out from their color,
      // level 3 from its level 2 (nested submenus)
      const flyouts = [];
      const subRows = [];
      const subFor = new Map();
      {
        let at = settingsIndex + 1;
        for (const g of spec.subGroups || []) {
          const own = rows.slice(at, at + g.rows.length);
          at += g.rows.length;
          if (own.length !== g.rows.length || own.some((r, i) => this.textOf(r) !== g.rows[i].label)) {
            SB.log("unknown menu structure – subcategories stay in the menu");
            subFor.clear();
            break;
          }
          subRows.push(...own);
          const top = [];
          const kids = new Map();
          const ids = new Map();
          own.forEach((r, i) => {
            const meta = g.rows[i];
            const p = this.makeProxy(r, r);
            // Subcategories: a dot in the color of their level instead of a square (test.10, as in the item pane)
            if (meta.id) {
              this.swapIcon(p, (d, size) => this.dotIcon(d, size, meta.color));
            }
            if (meta.description) {
              this.describeRow(p, { label: meta.label, description: meta.description });
            }
            if (meta.level === 3) {
              if (!kids.has(meta.parentId)) {
                kids.set(meta.parentId, []);
              }
              kids.get(meta.parentId).push(p);
            }
            else {
              top.push(p);
              ids.set(p, meta.id);
            }
          });
          subFor.set(g.color, { top, kids, ids, sample: own[0] });
        }
      }
      // A color row with subcategories: hovering opens them, a click still chooses the color alone (U2)
      const attachSubs = (row, color, parentApi) => {
        const g = subFor.get(color);
        if (!g) {
          return null;
        }
        this.addSubmenuArrow(row);
        const f = this.makeFlyout(menu, row, g.top, g.sample, { click: false, parent: parentApi });
        for (const p of g.top) {
          const kids = g.kids.get(g.ids.get(p));
          if (kids && kids.length) {
            this.addSubmenuArrow(p);
            const nf = this.makeFlyout(menu, p, kids, g.sample, { click: false, parent: f });
            f.children.push(nf);
            p.addEventListener("mouseenter", () => f.children.forEach(x => x !== nf && x.hide(true)));
          }
          else {
            p.addEventListener("mouseenter", () => f.children.forEach(x => x.hide(true)));
          }
        }
        return f;
      };
      const closeFlyout = (keep) => {
        if (flyout && flyout !== keep) {
          flyout.hide(true);
        }
        for (const f of flyouts) {
          if (f !== keep) {
            f.hide(true);
          }
        }
      };

      // The label is set again: another plugin may have renamed the rows already
      for (let i = 0; i < mainCount; i++) {
        const target = stockByColor.get(spec.colors[i].color) || ownRows[i];
        const p = this.makeProxy(ownRows[i], target);
        this.replaceText(p, spec.colors[i].label);
        this.describeRow(p, spec.colors[i]);
        const f = attachSubs(p, spec.colors[i].color, null);
        if (f) {
          flyouts.push(f);
          p.addEventListener("mouseenter", () => closeFlyout(f));
        }
        else {
          p.addEventListener("mouseenter", () => closeFlyout(null));
        }
        inserts.push(p);
      }
      if (n > limit) {
        const extraColors = spec.colors.slice(limit).map(c => c.color);
        const more = iconTemplate
          ? this.makeIconRow(iconTemplate, SB.S("menuMore"), (d, s) => this.makeStackIcon(d, s, extraColors))
          : this.makeProxy(settingsRow, null);
        if (!iconTemplate) {
          this.replaceText(more, SB.S("menuMore"));
        }
        this.addSubmenuArrow(more);
        const extra = [];
        for (let i = limit; i < n; i++) {
          const target = stockByColor.get(spec.colors[i].color) || ownRows[i];
          const p = this.makeProxy(ownRows[i], target);
          this.replaceText(p, spec.colors[i].label);
          this.describeRow(p, spec.colors[i]);
          extra.push(p);
        }
        flyout = this.makeFlyout(menu, more, extra, iconTemplate);
        const moreFly = flyout;
        // Colors under “More Colors” fan out as well
        extra.forEach((p, k) => {
          const f = attachSubs(p, spec.colors[limit + k].color, moreFly);
          if (f) {
            moreFly.children.push(f);
          }
          p.addEventListener("mouseenter", () => moreFly.children.forEach(x => x !== f && x.hide(true)));
        });
        more.addEventListener("mouseenter", () => {
          for (const f of flyouts) {
            if (f !== moreFly) {
              f.hide(true);
            }
          }
        });
        inserts.push(more);
      }
      if (spec.showEntry) {
        const s = makeSettings();
        s.addEventListener("mouseenter", () => closeFlyout(null));
        inserts.push(s);
      }
      for (const p of inserts) {
        parent.insertBefore(p, anchor);
      }
      for (const r of stockRows) {
        this.hide(r);
      }
      this.hideRows([...ownRows, settingsRow, ...subRows]);
      return true;
    }
    return false;
  },

  /** Tooltip with the label's description (shortened). */
  describeRow(row, entry) {
    const text = this.SB.tooltipText(entry && entry.label, entry && entry.description);
    if (text && entry.description) {
      row.setAttribute("title", text);
    }
  },

  findLastIndex(arr, fn) {
    for (let i = arr.length - 1; i >= 0; i--) {
      if (fn(arr[i])) {
        return i;
      }
    }
    return -1;
  },

  /** Contiguous block of rows with Zotero's default colors. */
  findStockBlock(rows) {
    const stock = new Set(this.SB.STOCK_COLORS);
    let best = [];
    let run = [];
    for (const r of rows) {
      const c = this.colorOf(r);
      const isStock = !!c && stock.has(c);
      if (isStock && (!run.length || run[run.length - 1].parentNode === r.parentNode)) {
        run.push(r);
        continue;
      }
      if (run.length > best.length) {
        best = run;
      }
      run = isStock ? [r] : [];
    }
    if (run.length > best.length) {
      best = run;
    }
    return best.length >= 2 ? best : [];
  },

  hide(el) {
    el.setAttribute("data-bac-hidden", "1");
    el.style.display = "none";
  },

  resetMenu(menu) {
    const doc = menu.ownerDocument;
    for (const el of doc.querySelectorAll("[data-bac-flyout]")) {
      el.remove();
    }
    for (const el of menu.querySelectorAll("[data-bac-proxy]")) {
      el.remove();
    }
    for (const el of menu.querySelectorAll("[data-bac-hidden]")) {
      el.removeAttribute("data-bac-hidden");
      el.style.removeProperty("display");
    }
  },

  /** Hide the appended original rows (with their group and divider). */
  hideRows(rows) {
    if (!rows.length) {
      return;
    }
    const group = rows[0].parentNode;
    const onlyOurs = group
      && !group.classList.contains("context-menu")
      && Array.from(group.children).every(ch => rows.includes(ch));
    if (onlyOurs) {
      this.hide(group);
      const prev = group.previousElementSibling;
      const next = group.nextElementSibling;
      if (prev && /separator/.test(prev.className)) {
        this.hide(prev);
      }
      else if (!prev && next && /separator/.test(next.className)) {
        this.hide(next);
      }
      this.fixGroupLines(group.parentNode);
      return;
    }
    for (const r of rows) {
      this.hide(r);
    }
    // A group of the reader that now shows nothing goes with its line
    if (group && group.classList.contains("group")
      && Array.from(group.children).every(ch => ch.style.display === "none")) {
      this.hide(group);
      this.fixGroupLines(group.parentNode);
    }
  },

  /**
   * The reader draws the line between groups of a menu on every group that is
   * not the last one (`.group:not(:last-child)`). A hidden last group would
   * leave that line under the group before it, e.g. after “Delete”: the
   * last and the first visible group lose line and spacing.
   */
  fixGroupLines(container) {
    if (!container) {
      return;
    }
    const groups = Array.from(container.children).filter(g => g.classList && g.classList.contains("group"));
    const visible = groups.filter(g => g.style.display !== "none");
    for (const g of groups) {
      if (g.dataset.bacLine) {
        g.style.removeProperty("box-shadow");
        g.style.removeProperty("padding-bottom");
        g.style.removeProperty("padding-top");
        delete g.dataset.bacLine;
      }
    }
    const last = visible[visible.length - 1];
    if (last && last !== groups[groups.length - 1]) {
      last.dataset.bacLine = "1";
      last.style.setProperty("box-shadow", "none");
      last.style.setProperty("padding-bottom", "0");
    }
    const first = visible[0];
    if (first && first !== groups[0]) {
      first.dataset.bacLine = "1";
      first.style.setProperty("padding-top", "0");
    }
  },

  cleanClone(source) {
    const p = source.cloneNode(true);
    p.setAttribute("data-bac-proxy", "1");
    p.removeAttribute("id");
    p.removeAttribute("aria-checked");
    p.style.removeProperty("display");
    this.shield(p);
    return p;
  },

  /**
   * Keep other plugins away from the plugin's own rows and buttons. Plugins such
   * as “Highlight Color Descriptions” find color rows by `path[fill]` and rename,
   * move or rebuild them. The color moves from the attribute into the style (same
   * look); `data-bac-color` keeps it for the plugin.
   */
  shield(el) {
    const color = this.colorOf(el);
    for (const node of el.querySelectorAll("[fill]")) {
      const value = node.getAttribute("fill");
      if (this.SB.normalize(value)) {
        node.style.fill = value;
        node.removeAttribute("fill");
      }
    }
    if (color) {
      el.setAttribute("data-bac-color", color);
    }
    return el;
  },

  /**
   * Template for an own button cloned from Zotero's: only the icon, no inline
   * style and no class that other plugins look for (`color-button`).
   */
  pristine(button) {
    const svg = button.querySelector("svg");
    button.textContent = "";
    if (svg) {
      button.append(svg);
    }
    button.removeAttribute("style");
    button.classList.remove("color-button", "active");
    button.classList.add("bac-color-button");
    return button;
  },

  /** Visible copy of a row whose click is forwarded to `target`. */
  makeProxy(source, target) {
    const p = this.cleanClone(source);
    if (target) {
      this.attachForward(p, target);
    }
    return p;
  },

  /** Row in the style of a color row with its own icon and text. */
  makeIconRow(template, label, makeIcon) {
    const row = this.cleanClone(template);
    row.removeAttribute("data-bac-color");
    row.classList.remove("checked", "active", "focused", "selected");
    const icon = this.swapIcon(row, makeIcon);
    // not in the color of the template row: the icon sets its own color
    for (let el = icon.parentElement; el && el !== row.parentElement; el = el.parentElement) {
      el.style.removeProperty("color");
      el.style.removeProperty("fill");
    }
    if (!icon.style.color) {
      icon.style.color = "var(--fill-secondary, GrayText)";
    }
    this.replaceText(row, label);
    return row;
  },

  addSubmenuArrow(row) {
    const arrow = row.ownerDocument.createElement("span");
    arrow.textContent = "›";
    arrow.setAttribute("aria-hidden", "true");
    arrow.style.cssText = "margin-inline-start:auto;padding-inline-start:18px;opacity:.75;font-size:1.15em;line-height:1;";
    row.append(arrow);
    const display = row.ownerDocument.defaultView.getComputedStyle(row).display;
    if (!/flex|grid/.test(display)) {
      row.style.display = "flex";
      row.style.alignItems = "center";
    }
  },

  attachForward(el, target) {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.forwardClick(target);
    });
  },

  forwardClick(target) {
    const doc = target.ownerDocument;
    const win = doc.defaultView;
    const menu = target.closest(".context-menu");
    const fire = (type) => {
      try {
        target.dispatchEvent(new win.MouseEvent(type, { bubbles: true, cancelable: true, view: win, button: 0, detail: 1 }));
      }
      catch (e) {
        this.SB.logError(e);
      }
    };
    fire("click");
    // fallback in case Zotero triggers rows on mouseup instead of click
    this.SB.setTimeout(() => {
      if (menu && menu.isConnected && !target.hasAttribute("disabled") && !target.classList.contains("disabled")) {
        fire("mouseup");
      }
    }, 80);
  },

  /**
   * Submenu that opens to the side. Entries are arranged in columns of
   * at most eight rows, so the submenu does not grow out of the window.
   * Height and position are adapted to the window.
   */
  makeFlyout(menu, moreRow, entries, sampleRow, options = {}) {
    const doc = menu.ownerDocument;
    const win = doc.defaultView;
    const fly = menu.cloneNode(false);
    fly.removeAttribute("id");
    fly.removeAttribute("data-bac-done");
    fly.setAttribute("data-bac-flyout", "1");
    fly.style.cssText = "position:fixed;display:none;margin:0;right:auto;bottom:auto;transform:none;"
      + "z-index:2147483647;overflow:auto;width:auto;height:auto;";
    let holder = fly;
    const sampleGroup = sampleRow && sampleRow.parentNode;
    if (sampleGroup && sampleGroup !== menu) {
      holder = sampleGroup.cloneNode(false);
      holder.removeAttribute("id");
      holder.removeAttribute("data-bac-hidden");
      holder.style.removeProperty("display");
      fly.append(holder);
    }
    holder.style.display = "grid";
    holder.style.gridAutoFlow = "column";
    holder.style.columnGap = "2px";
    for (const e of entries) {
      e.style.minWidth = "0";
      holder.append(e);
    }
    menu.append(fly);

    let hideTimer = null;
    let movedOut = false;
    const cancelHide = () => {
      if (hideTimer) {
        win.clearTimeout(hideTimer);
        hideTimer = null;
      }
    };
    const parentApi = options.parent || null;
    const api = {
      el: fly,
      children: [],
      keep: () => {
        cancelHide();
        parentApi?.keep();
      },
      show: () => {
        cancelHide();
        fly.style.display = "";
        const rowH = Math.max(18, moreRow.getBoundingClientRect().height || 24);
        const fit = Math.max(1, Math.floor((win.innerHeight - 24) / rowH));
        const perColumn = Math.max(1, Math.min(8, fit, entries.length));
        holder.style.gridTemplateRows = "repeat(" + perColumn + ", auto)";
        fly.style.maxHeight = Math.max(80, win.innerHeight - 8) + "px";
        fly.style.maxWidth = Math.max(160, win.innerWidth - 8) + "px";
        // Next to the menu, or next to the submenu the row belongs to
        const mr = (parentApi ? parentApi.el : menu).getBoundingClientRect();
        const rr = moreRow.getBoundingClientRect();
        const fr = fly.getBoundingClientRect();
        let left = mr.right - 3;
        if (left + fr.width > win.innerWidth - 4) {
          left = Math.max(4, mr.left - fr.width + 3);
        }
        let top = rr.top - 4;
        if (top + fr.height > win.innerHeight - 4) {
          top = Math.max(4, win.innerHeight - fr.height - 4);
        }
        fly.style.left = left + "px";
        fly.style.top = top + "px";
        // correction if a parent element forms its own containing block
        const actual = fly.getBoundingClientRect();
        const dx = actual.left - left;
        const dy = actual.top - top;
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          fly.style.left = (left - dx) + "px";
          fly.style.top = (top - dy) + "px";
        }
        // if the menu clips the submenu, attach it one level higher
        if (!movedOut) {
          const check = fly.getBoundingClientRect();
          const hit = doc.elementFromPoint(check.left + check.width / 2, check.top + Math.min(10, check.height / 2));
          if (hit && !fly.contains(hit) && menu.parentNode) {
            movedOut = true;
            menu.parentNode.append(fly);
            api.show();
          }
        }
      },
      hide: (now) => {
        cancelHide();
        if (now) {
          fly.style.display = "none";
          api.children.forEach(c => c.hide(true));
          return;
        }
        hideTimer = win.setTimeout(() => {
          fly.style.display = "none";
          api.children.forEach(c => c.hide(true));
        }, this.SB.setting("hideDelay"));
      },
    };
    moreRow.addEventListener("mouseenter", api.show);
    moreRow.addEventListener("mouseleave", () => api.hide(false));
    // A row with its own action (a color with subcategories) keeps its click
    if (options.click !== false) {
      moreRow.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (fly.style.display === "none") {
          api.show();
        }
        else {
          api.hide(true);
        }
      });
    }
    // Keyboard: → opens the submenu, ← closes it (as in menus of the system)
    moreRow.addEventListener("keydown", (e) => {
      if (e.key === (win.getComputedStyle(moreRow).direction === "rtl" ? "ArrowLeft" : "ArrowRight")) {
        e.preventDefault();
        e.stopPropagation();
        api.show();
        entries[0]?.focus?.();
      }
    });
    fly.addEventListener("keydown", (e) => {
      if (e.key === (win.getComputedStyle(moreRow).direction === "rtl" ? "ArrowRight" : "ArrowLeft") || e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        api.hide(true);
        moreRow.focus?.();
      }
    });
    // A nested submenu keeps the one it belongs to open
    fly.addEventListener("mouseenter", () => api.keep());
    fly.addEventListener("mouseleave", () => {
      api.hide(false);
      parentApi?.hide(false);
    });
    for (const type of ["mousedown", "pointerdown"]) {
      fly.addEventListener(type, e => e.stopPropagation());
    }
    return api;
  },

  // -------------------------------------------------------------------
  // Actions in the reader
  // -------------------------------------------------------------------

  /**
   * New color for annotations. With “Profile per Document” the profile tag
   * follows the color (Profiles.recolor); preferred: the profile whose
   * color list the color came from.
   */
  setAnnotationColor(reader, ids, color, preferred, subId) {
    try {
      this.SB.Profiles.recolor(reader, ids, color, preferred, subId);
    }
    catch (e) {
      this.SB.logError(e);
      this.SB.notify(this.SB.S("errorAnnotation"));
    }
  },

  /** Tool types that use a color. */
  COLOR_TOOLS: ["highlight", "underline", "note", "text", "image", "ink"],

  /** Tool color of a reader if an annotation tool is active, else null. */
  activeToolColor(reader) {
    try {
      const tool = BetterAnnotations.readerState(reader)?.tool;
      return tool && this.COLOR_TOOLS.includes(tool.type) ? this.SB.normalize(tool.color) : null;
    }
    catch (e) {
      return null;
    }
  },

  /** Color of the reader's annotation tool, also while the pointer is active (it keeps its color). */
  toolColor(reader) {
    try {
      return this.SB.normalize(BetterAnnotations.readerState(reader)?.tool?.color) || null;
    }
    catch (e) {
      return null;
    }
  },

  /**
   * Select a color in the reader: turn on an annotation tool with this color
   * (highlight, or underline if that is the text selection mode). If the color
   * is already active, switch back to the pointer.
   */
  pickToolColor(reader, color) {
    const SB = this.SB;
    try {
      const internal = reader._internalReader;
      const set = (params) => {
        const arg = this.cloneIntoFrame(reader, params);
        if (internal && typeof internal.setTool === "function") {
          internal.setTool(arg);
        }
        else {
          reader.setTool(arg);
        }
      };
      if (this.activeToolColor(reader) === SB.normalize(color)) {
        set({ type: "pointer" });
        return;
      }
      const current = BetterAnnotations.readerState(reader)?.tool?.type;
      let type = current;
      if (!this.COLOR_TOOLS.includes(current)) {
        type = BetterAnnotations.readerState(reader)?.textSelectionAnnotationMode === "underline" ? "underline" : "highlight";
      }
      set({ type, color });
    }
    catch (e) {
      SB.logError(e);
    }
  },

  /**
   * What a click on a color in the item pane would color once: the selected
   * annotations, else the selected text (while its popup is shown), else null.
   * Taken on mousedown, before the reader loses the focus.
   */
  selectionSnapshot(reader) {
    try {
      const state = BetterAnnotations.readerState(reader);
      if (!state || state.readOnly) {
        return null;
      }
      const selected = Array.from(state.selectedAnnotationIDs || []);
      if (selected.length) {
        const ids = Array.from(state.annotations || [])
          .filter(a => selected.includes(a.id) && !a.readOnly)
          .map(a => String(a.id));
        return ids.length ? { ids } : null;
      }
      const popup = this._lastPopup.get(reader);
      const params = popup && popup.isConnected ? this._popupState.get(popup)?.params : null;
      if (params && params.annotation) {
        return { annotation: JSON.parse(JSON.stringify(params.annotation)) };
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
    return null;
  },

  /** Color a snapshot from selectionSnapshot() once; the tool stays as it is. */
  colorSnapshot(reader, snapshot, color, profileId, subId) {
    if (snapshot.ids) {
      this.setAnnotationColor(reader, snapshot.ids, color, profileId, subId);
    }
    else if (snapshot.annotation) {
      this.createAnnotation(reader, snapshot.annotation, color, profileId, subId);
    }
  },

  setToolColor(reader, color) {
    try {
      const arg = this.cloneIntoFrame(reader, { color });
      const internal = reader._internalReader;
      if (internal && typeof internal.setTool === "function") {
        internal.setTool(arg);
      }
      else if (typeof reader.setTool === "function") {
        reader.setTool(arg);
      }
      else {
        throw new Error("setTool not available");
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /**
   * Create an annotation in any color (like Zotero's color buttons).
   * Uses the reader's internal annotation manager, as “Just Enough Color”
   * (MCXCC303, AGPL-3.0-or-later) does; this approach is adapted from there.
   * Internal API: check after Zotero updates.
   */
  createAnnotation(reader, annotation, color, profileId, subId) {
    const SB = this.SB;
    try {
      if (BetterAnnotations.readerState(reader)?.readOnly) {
        return;
      }
      const type = BetterAnnotations.readerState(reader)?.textSelectionAnnotationMode === "underline" ? "underline" : "highlight";
      const payload = Object.assign(JSON.parse(JSON.stringify(annotation)), { type, color });
      // Directly, with the profile tag; not through the wrapper (see Profiles.addAnnotation)
      const result = SB.Profiles.addAnnotation(reader, payload, profileId, subId);
      if (!result) {
        throw new Error("addAnnotation returned nothing (read-only?)");
      }
      try {
        reader.setSelectedAnnotations?.(this.cloneIntoFrame(reader, []));
      }
      catch (e) {}
    }
    catch (e) {
      SB.logError(e);
      SB.notify(SB.S("errorAnnotation"));
    }
  },

  // -------------------------------------------------------------------
  // Popup after selecting text
  // -------------------------------------------------------------------

  onSelectionPopup({ reader, doc, params, append }) {
    if (!reader || !doc || typeof append !== "function") {
      return;
    }
    const anchor = doc.createElement("span");
    anchor.setAttribute("data-bac-anchor", "1");
    anchor.style.display = "none";
    append(anchor);
    const place = (attempt) => {
      const popup = anchor.isConnected ? anchor.closest(".selection-popup") : null;
      if (!popup) {
        if (attempt < 20) {
          this.SB.setTimeout(() => place(attempt + 1), 15);
        }
        return;
      }
      this._popupState.set(popup, { reader, params });
      this._lastPopup.set(reader, popup);
      if (popup.hasAttribute("data-bac-done")) {
        return;
      }
      popup.setAttribute("data-bac-done", "1");
      this._safe(() => this.enhancePopup(doc, popup, reader));
    };
    place(0);
  },

  /**
   * Color grid in the selection popup: N colors per row (left-aligned),
   * followed by the “Customize Annotation Colors…” button.
   */
  enhancePopup(doc, popup, reader) {
    const SB = this.SB;
    const profile = SB.Profiles.profileForReader(reader);
    const fixedLayout = SB.setting("popupLayout") === "fixed";
    const columns = Math.max(1, (fixedLayout ? SB.setting("popupFixedColumns") : SB.setting("popupColumns")) || 8);
    const showButton = SB.setting("showPopupButton") !== false;
    const stockWrap = popup.querySelector(".colors");
    const stockButtons = stockWrap ? Array.from(stockWrap.querySelectorAll("button")) : [];
    const stockByColor = new Map();
    for (const b of stockButtons) {
      const c = this.colorOf(b);
      if (c) {
        stockByColor.set(c, b);
      }
    }

    let entries;
    if (profile.standard) {
      entries = stockButtons.filter(b => this.colorOf(b)).map(b => {
        const color = this.colorOf(b);
        return { color, label: b.getAttribute("title") || SB.stockName(color) || color };
      });
      if (!entries.length) {
        entries = profile.colors;
      }
    }
    else {
      entries = SB.visibleColors(profile);
    }

    const grid = stockWrap ? stockWrap.cloneNode(false) : doc.createElement("div");
    grid.removeAttribute("id");
    grid.removeAttribute("data-tabstop");
    if (!stockWrap) {
      grid.className = "colors";
    }
    grid.classList.add("bac-colors");
    let gap = "4px";
    try {
      if (stockWrap) {
        const cs = doc.defaultView.getComputedStyle(stockWrap);
        gap = cs.columnGap && cs.columnGap !== "normal" ? cs.columnGap : gap;
      }
    }
    catch (e) {}
    const template = stockButtons.find(b => this.colorOf(b)) || null;
    const gapPx = parseFloat(gap) || 4;
    const fixed = SB.setting("popupLayout") === "fixed";
    this.ensureReaderStyle(doc);
    grid.style.display = "grid";
    grid.style.justifyContent = "start";
    grid.style.alignItems = "center";
    grid.style.gap = gap;

    const buttons = entries.map(entry => this.makePopupButton(doc, popup, template, entry, stockByColor.get(entry.color)));
    const gear = showButton ? this.makeSettingsButton(doc, template) : null;
    grid.append(...buttons);
    if (gear) {
      grid.append(gear);
    }
    if (stockWrap && stockWrap.parentNode) {
      stockWrap.parentNode.insertBefore(grid, stockWrap.nextSibling);
      this.hide(stockWrap);
    }
    else {
      popup.insertBefore(grid, popup.firstChild);
    }
    // Width of an own button, measured in place: Zotero's buttons may already
    // have been changed by another plugin (e.g. with a label beside the color)
    let buttonWidth = 20;
    try {
      buttonWidth = Math.round((buttons[0] || gear)?.getBoundingClientRect().width || 0) || 20;
    }
    catch (e) {}
    if (fixed) {
      // Fixed number of columns; the button comes last, after the last color
      const items = entries.length + (gear ? 1 : 0);
      grid.style.gridTemplateColumns = "repeat(" + Math.max(1, Math.min(columns, items)) + ", " + buttonWidth + "px)";
    }
    else {
      // Colors fill the available width, the button follows the last color.
      // The minimum width equals `columns` colors plus the button.
      const minCols = Math.min(columns, Math.max(1, entries.length)) + (gear ? 1 : 0);
      grid.style.gridTemplateColumns = "repeat(auto-fill, " + buttonWidth + "px)";
      grid.style.minWidth = (minCols * buttonWidth + (minCols - 1) * gapPx) + "px";
    }
    popup.style.maxWidth = "none";
    popup.setAttribute("data-bac-popup", "1");
    if (fixed) {
      popup.setAttribute("data-bac-fixed", "1");
      try {
        const cs = doc.defaultView.getComputedStyle(popup);
        let width = grid.getBoundingClientRect().width;
        if (cs.boxSizing === "border-box") {
          width += ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"]
            .reduce((sum, k) => sum + (parseFloat(cs[k]) || 0), 0);
        }
        // as a variable: the style sheet keeps the width even if another plugin sets one
        popup.style.setProperty("--bac-popup-width", Math.ceil(width) + "px");
      }
      catch (e) {}
    }
  },

  /** One color button in the popup, styled like Zotero's own. */
  makePopupButton(doc, popup, template, entry, stockButton) {
    const label = entry.label;
    const shown = label && label.trim() ? label : "";
    let b;
    if (template) {
      b = this.pristine(template.cloneNode(true));
      const tColor = this.colorOf(template);
      let replaced = false;
      for (const node of b.querySelectorAll("[fill]")) {
        if (this.SB.normalize(node.getAttribute("fill")) === tColor) {
          node.setAttribute("fill", entry.color);
          replaced = true;
        }
      }
      if (!replaced) {
        b.textContent = "";
        b.append(this.makeSwatch(doc, entry.color));
      }
      this.shield(b);
    }
    else {
      b = doc.createElement("button");
      b.className = "toolbar-button bac-color-button";
      b.append(this.makeSwatch(doc, entry.color));
    }
    b.removeAttribute("id");
    b.removeAttribute("title");
    b.style.removeProperty("display");
    b.setAttribute("tabindex", "-1");
    const desc = this.SB.shortDescription(entry.description);
    b.setAttribute("aria-label", shown || entry.color);
    if (desc) {
      b.setAttribute("aria-description", desc);
    }
    b.setAttribute("data-bac-color", entry.color);
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.hideTip();
      this.closeSubList();
      if (stockButton && stockButton.isConnected) {
        // Zotero's own handling for default colors; the tool's subcategory does not apply here
        this.SB.Subs.popupAdd(() => stockButton.click());
        return;
      }
      const state = this._popupState.get(popup);
      if (state && state.params && state.params.annotation) {
        this.createAnnotation(state.reader, state.params.annotation, entry.color);
      }
    });
    // Subcategories (U2): hovering the color opens their list, ↓ too
    const Subs = this.SB.Subs;
    const hasSubs = Subs.enabled() && !entry.standard && Subs.has(entry);
    if (hasSubs) {
      b.setAttribute("aria-haspopup", "menu");
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          e.stopPropagation();
          this.openSubList(doc, popup, b, entry, true);
        }
      });
    }
    // Own tooltip after the delay of “Timing and Animations” (General)
    b.addEventListener("mouseenter", () => {
      if (hasSubs) {
        this.scheduleSubList(doc, popup, b, entry);
      }
      else {
        this.closeSubListSoon();
      }
      if (shown && !hasSubs) {
        this.showTip(doc, b, shown, entry.color, desc);
      }
    });
    b.addEventListener("mouseleave", () => {
      this.hideTip();
      this.closeSubListSoon();
    });
    return b;
  },

  // -------------------------------------------------------------------
  // List of subcategories at a color of the selection popup (U2)
  // -------------------------------------------------------------------

  /** Open the list after the hover delay (the same as for the tooltips). */
  scheduleSubList(doc, popup, button, entry) {
    const win = doc.defaultView;
    const cur = this._subList;
    if (cur && cur.button === button) {
      win.clearTimeout(cur.closeTimer);
      return;
    }
    win.clearTimeout(this._subOpenTimer);
    this._subOpenTimer = win.setTimeout(() => {
      if (button.isConnected && button.matches(":hover")) {
        this.openSubList(doc, popup, button, entry, false);
      }
    }, cur ? 0 : this.SB.delay("tooltip"));
  },

  openSubList(doc, popup, button, entry, focus) {
    const SB = this.SB;
    const Subs = SB.Subs;
    this.closeSubList();
    this.hideTip();
    const win = doc.defaultView;
    this.ensureReaderStyle(doc);
    // A transparent frame around the list bridges the gap to the popup, so the pointer never leaves both
    const wrap = doc.createElement("div");
    wrap.className = "bac-sublist-wrap";
    const list = doc.createElement("div");
    list.className = "bac-sublist";
    list.setAttribute("role", "menu");
    list.setAttribute("aria-label", SB.S("subListLabel", { label: entry.label.trim() }));
    wrap.append(list);
    // Surface, frame, radius and shadow exactly as the popup itself draws them (Zotero's reader stylesheet)
    try {
      const cs = win.getComputedStyle(popup);
      for (const p of ["background-color", "background-image", "border-top-width", "border-top-style", "border-top-color",
        "border-right-width", "border-right-style", "border-right-color", "border-bottom-width", "border-bottom-style",
        "border-bottom-color", "border-left-width", "border-left-style", "border-left-color", "border-radius", "box-shadow", "color"]) {
        const v = cs.getPropertyValue(p);
        if (v) {
          list.style.setProperty(p, v);
        }
      }
    }
    catch (e) {}
    const current = () => {
      // Zotero may draw the popup again: then the button of the same color is a new element
      if (!button.isConnected && popup.isConnected) {
        button = popup.querySelector(`[data-bac-color="${entry.color}"]`) || button;
      }
      return button;
    };
    const choose = (nodeId) => {
      const state = this._popupState.get(popup);
      if (nodeId === null) {
        const b = current();
        this.closeSubList();
        b.click();
        return;
      }
      this.closeSubList();
      if (state && state.params && state.params.annotation) {
        this.createAnnotation(state.reader, state.params.annotation, entry.color, undefined, nodeId);
      }
    };
    // The heading chooses the color without a subcategory; its square looks like the color buttons of the popup
    const head = doc.createElement("button");
    head.className = "bac-sublist-head";
    head.setAttribute("role", "menuitem");
    head.setAttribute("tabindex", "-1");
    const swatch = current().querySelector("svg");
    const dot = swatch ? swatch.cloneNode(true) : doc.createElement("span");
    if (!swatch) {
      dot.className = "bac-tip-dot";
      dot.style.background = entry.color;
    }
    dot.classList.add("bac-sublist-swatch");
    const name = doc.createElement("span");
    name.textContent = entry.label.trim();
    head.append(dot, name);
    head.setAttribute("title", SB.tooltipText(entry.label + "\n" + SB.S("subListHeadTip"), SB.descriptionsOn() ? entry.description : ""));
    list.append(head);
    const rows = [head];
    const nodes = Subs.list(entry);
    for (const node of nodes) {
      const row = doc.createElement("button");
      row.className = "bac-sublist-row";
      row.setAttribute("role", "menuitem");
      row.setAttribute("tabindex", "-1");
      row.setAttribute("data-level", String(node.level));
      row.setAttribute("data-id", node.id);
      // A dot in the color of the level before the name (test.10)
      const nodeDot = doc.createElement("span");
      nodeDot.className = "bac-sublist-dot";
      nodeDot.style.background = Subs.levelColor(entry.color, node.level);
      const text = doc.createElement("span");
      text.textContent = node.label;
      row.append(nodeDot, text);
      row.setAttribute("title", SB.tooltipText(Subs.pathText(node, entry, true), node.description));
      rows.push(row);
      list.append(row);
    }
    // Choose on pointerup (Zotero may draw the popup again before a click arrives), Enter and Space by click
    let handled = false;
    const pick = r => (r === head ? null : r.getAttribute("data-id"));
    for (const r of rows) {
      r.addEventListener("pointerup", (e) => {
        if (e.button !== 0) {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        handled = true;
        choose(pick(r));
      });
      r.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!handled) {
          choose(pick(r));
        }
        handled = false;
      });
    }
    // Keyboard: ↑ ↓ move, Enter chooses, Esc back to the color
    list.addEventListener("keydown", (e) => {
      const i = rows.indexOf(doc.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        e.stopPropagation();
        rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))].focus();
      }
      else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.closeSubList();
        current().focus();
      }
    });
    // The text stays selected in the document: no selection, no focus change on a press
    for (const type of ["mousedown", "pointerdown"]) {
      wrap.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === "mousedown") {
          e.preventDefault();
        }
      });
    }
    wrap.addEventListener("mouseenter", () => win.clearTimeout(this._subList?.closeTimer));
    wrap.addEventListener("mouseleave", () => this.closeSubListSoon());
    wrap.style.left = "0px";
    wrap.style.top = "0px";
    doc.body.append(wrap);
    // Dots of level 2 centered below the square of the heading, level 3 at the start of its text
    const sq = Math.round(dot.getBoundingClientRect().width) || 16;
    list.style.setProperty("--bac-sl-sq", sq + "px");
    // Above the popup, at the color (the popup sits below the selected text); below only without room
    const br = current().getBoundingClientRect();
    const pr = popup.getBoundingClientRect();
    const lr = wrap.getBoundingClientRect();
    const left = Math.max(4, Math.min(br.left - 4, win.innerWidth - lr.width - 4));
    let top = pr.top - lr.height;
    if (top < 4) {
      wrap.classList.add("bac-sublist-below");
      top = Math.min(win.innerHeight - lr.height - 4, pr.bottom);
    }
    wrap.style.left = left + "px";
    wrap.style.top = top + "px";
    current().setAttribute("aria-expanded", "true");
    const watch = win.setInterval(() => {
      if (!popup.isConnected) {
        this.closeSubList();
      }
      else {
        current();
      }
    }, 200);
    this._subList = { list: wrap, get button() {
      return current();
    }, win, watch, closeTimer: null };
    if (focus && rows[1]) {
      rows[1].focus();
    }
  },

  closeSubListSoon() {
    const cur = this._subList;
    if (cur) {
      cur.win.clearTimeout(cur.closeTimer);
      cur.closeTimer = cur.win.setTimeout(() => {
        if (this._subList === cur && !cur.list.matches(":hover") && !cur.button.matches(":hover") && !cur.list.contains(cur.list.ownerDocument.activeElement)) {
          this.closeSubList();
        }
      }, this.SB.setting("hideDelay"));
    }
    try {
      cur?.win.clearTimeout(this._subOpenTimer);
    }
    catch (e) {}
  },

  closeSubList() {
    const cur = this._subList;
    this._subList = null;
    if (!cur) {
      return;
    }
    try {
      cur.win.clearTimeout(cur.closeTimer);
      cur.win.clearInterval(cur.watch);
      cur.button.removeAttribute("aria-expanded");
      cur.list.remove();
    }
    catch (e) {}
  },

  makeSwatch(doc, color) {
    const s = doc.createElement("span");
    s.style.cssText = "display:inline-block;width:16px;height:16px;border-radius:3px;"
      + "box-shadow:inset 0 0 0 1px " + this.SB.Design.UI.swatchLine + ";box-sizing:border-box;background:" + color + ";";
    return s;
  },

  /** Button the size of a color button with the “Customize” icon. */
  makeSettingsButton(doc, template) {
    const SB = this.SB;
    const label = SB.S("menuCustomize");
    let b;
    if (template) {
      b = this.pristine(template.cloneNode(true));
      this.swapIcon(b, d => this.makeTuneIcon(d));
    }
    else {
      b = doc.createElement("button");
      b.className = "toolbar-button";
      b.append(this.makeTuneIcon(doc));
    }
    b.removeAttribute("id");
    b.removeAttribute("title");
    b.style.removeProperty("display");
    b.setAttribute("tabindex", "-1");
    b.setAttribute("aria-label", label);
    b.setAttribute("data-bac-settings", "1");
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.hideTip();
      SB.openPrefs();
    });
    b.addEventListener("mouseenter", () => this.showTip(doc, b, label, null));
    b.addEventListener("mouseleave", () => this.hideTip());
    return b;
  },

  // -------------------------------------------------------------------
  // Own tooltip (labels in the selection popup)
  // -------------------------------------------------------------------

  /** Show the tooltip after the delay set under General → Timing and Animations. */
  showTip(doc, el, text, color, description) {
    this.hideTip();
    const win = doc.defaultView;
    if (!win || !doc.body) {
      return;
    }
    const delay = this.SB.delay("tooltip");
    if (delay > 0) {
      const wait = win.setTimeout(() => {
        if (this._tip && this._tip.wait === wait) {
          this._tip = null;
          if (el.isConnected && el.matches(":hover")) {
            this.placeTip(doc, el, text, color, description);
          }
        }
      }, delay);
      this._tip = { wait, win };
      return;
    }
    this.placeTip(doc, el, text, color, description);
  },

  placeTip(doc, el, text, color, description) {
    const win = doc.defaultView;
    const tip = doc.createElement("div");
    tip.setAttribute("data-bac-tip", "1");
    this.ensureReaderStyle(doc);
    tip.className = "bac-tip";
    tip.style.cssText = "left:0;top:0;";
    if (color) {
      const dot = doc.createElement("span");
      dot.className = "bac-tip-dot";
      dot.style.background = color;
      tip.append(dot);
    }
    const t = doc.createElement("span");
    t.className = "bac-tip-label";
    t.textContent = text;
    tip.append(t);
    if (description) {
      // Label in bold on the first line, the description below in a secondary tone
      tip.classList.add("bac-tip-desc");
      const d = doc.createElement("span");
      d.className = "bac-tip-text";
      d.textContent = description;
      tip.append(d);
    }
    doc.body.append(tip);
    const r = el.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    let left = r.left + r.width / 2 - tr.width / 2;
    left = Math.max(4, Math.min(left, win.innerWidth - tr.width - 4));
    let top = r.top - tr.height - 6;
    if (top < 4) {
      top = r.bottom + 6;
    }
    tip.style.left = left + "px";
    tip.style.top = top + "px";
    const timer = win.setInterval(() => {
      if (!el.isConnected) {
        this.hideTip();
      }
    }, 200);
    this._tip = { tip, win, timer };
  },

  hideTip() {
    const t = this._tip;
    this._tip = null;
    if (!t) {
      return;
    }
    try {
      t.win.clearTimeout(t.wait);
      t.win.clearInterval(t.timer);
    }
    catch (e) {}
    try {
      t.tip.remove();
    }
    catch (e) {}
  },

  // -------------------------------------------------------------------
  // Styles in the reader (toolbar, menus, fixed popup width)
  // -------------------------------------------------------------------

  /** Accent color of the plugin in a reader document; updated when the setting changes. */
  ensureAccentStyle(doc) {
    // Font sizes follow Zotero's font size, as the reader's own interface does (A32)
    let fs = 1;
    try {
      fs = parseFloat(Zotero.Prefs.get("fontSize")) || 1;
    }
    catch (e) {}
    const css = this.SB.accentCSS(":root") + `\n:root { --bac-fs: ${Math.round(fs * 1000) / 1000}; }`;
    let el = doc.getElementById("bac-accent-style");
    if (!el) {
      el = doc.createElement("style");
      el.id = "bac-accent-style";
      (doc.head || doc.documentElement).append(el);
    }
    if (el.textContent !== css) {
      el.textContent = css;
    }
  },

  refreshAccent() {
    for (const r of Zotero.Reader._readers || []) {
      try {
        const doc = r._iframeWindow && r._iframeWindow.document;
        if (doc && doc.getElementById("bac-accent-style")) {
          this.ensureAccentStyle(doc);
        }
      }
      catch (e) {}
    }
  },

  ensureReaderStyle(doc) {
    this.ensureAccentStyle(doc);
    if (doc.getElementById("bac-reader-style")) {
      return;
    }
    const style = doc.createElement("style");
    style.id = "bac-reader-style";
    // Values of the design system (content/design-tokens.js): accent, swatch line, shadows, brand violet of the profile label
    const D = this.SB.Design;
    const UI = D.UI;
    style.textContent = `${this.SB.COUNT_CSS}
/* Profile label in the card head: page left, label and icons right */
header[data-bac-chip] > .start { flex: 0 1 auto; }
header[data-bac-chip] > .end { flex: 1 1 0; min-width: 0; }
header[data-bac-chip] .custom-sections { flex: 0 1 auto; min-width: 0; }
.bac-chip { display: inline-flex; flex: 0 1 auto; min-width: 2.5em; max-width: 100%; overflow: hidden; white-space: pre; box-sizing: border-box;
  font-size: calc(10.5px * var(--bac-fs, 1)); line-height: calc(16px * var(--bac-fs, 1)); padding: 0 6px; border-radius: 9px;
  color: color-mix(in srgb, var(--bac-hl) 70%, CanvasText); background: color-mix(in srgb, var(--bac-hl) 14%, transparent);
  margin-inline-end: 4px; /* with the gap of the container: as far from the next icon as the icons from each other */ }
.bac-chip-h { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.bac-chip-t { flex: none; }
/* Accent color of the plugin (General → Accent Color, variable --bac-hl in #bac-accent-style) */
@media (prefers-color-scheme: dark) { .bac-chip { color: color-mix(in srgb, var(--bac-hl) 80%, CanvasText);
  background: color-mix(in srgb, var(--bac-hl) 20%, transparent); } }
/* Path of the subcategory in the card head (U3): secondary text with the tag icon, shortened at the end */
header[data-bac-chip] .custom-sections > :not(.bac-chip):not(.bac-subchip) { flex: none; }
.bac-subchip { display: inline-flex; align-items: center; gap: 3px; flex: 0 1 auto; min-width: 2.5em; max-width: 100%; overflow: hidden;
  white-space: nowrap; box-sizing: border-box; font-size: calc(11px * var(--bac-fs, 1)); line-height: calc(16px * var(--bac-fs, 1));
  color: var(--fill-secondary, GrayText); margin-inline-end: 6px; }
.bac-subchip > svg { flex: none; color: var(--bac-hl, ${UI.accent}); }
.bac-subchip > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* List of subcategories (selection popup, U2): a menu next to the color. Surface, frame and shadow are copied
   from the popup (openSubList); the transparent frame bridges the gap of 4 px to the popup. */
.bac-sublist-wrap { position: fixed; z-index: 2147483647; padding-bottom: 4px; user-select: none; -moz-user-select: none; }
.bac-sublist-wrap.bac-sublist-below { padding-bottom: 0; padding-top: 4px; }
.bac-sublist { position: relative; box-sizing: border-box; min-width: 160px; max-width: 300px; max-height: calc(100vh - 16px);
  overflow: auto; padding: 4px; border-radius: 6px; font: calc(13px * var(--bac-fs, 1))/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  background-color: var(--material-background, Canvas); color: var(--fill-primary, CanvasText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: ${D.shared.shadow["shadow-float"]}; }
.bac-sublist * { user-select: none; -moz-user-select: none; }
.bac-sublist-head, .bac-sublist-row { -moz-appearance: none; appearance: none; display: flex; align-items: center; gap: 6px; box-sizing: border-box;
  width: 100%; margin: 0; padding: 3px 8px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit;
  text-align: start; white-space: nowrap; cursor: default; }
.bac-sublist-head { font-weight: 600; font-size: calc(12px * var(--bac-fs, 1)); }
.bac-sublist-swatch { flex: none; }
.bac-sublist-head > span:last-child, .bac-sublist-row > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
/* Dots of level 2 centered below the square of the heading, their text flush with it; level 3 starts at that text (test.12) */
.bac-sublist-row { padding-inline-start: calc(8px + (var(--bac-sl-sq, 16px) - 8px) / 2); }
.bac-sublist-row[data-level="3"] { padding-inline-start: calc(8px + var(--bac-sl-sq, 16px) + 6px); }
.bac-sublist-dot { flex: none; width: 8px; height: 8px; border-radius: 50%; box-shadow: inset 0 0 0 1px ${UI.swatchLine};
  margin-inline-end: calc((var(--bac-sl-sq, 16px) - 8px) / 2); }
.bac-sublist-row[data-level="3"] > .bac-sublist-dot { margin-inline-end: 0; }
.bac-sublist-head:hover, .bac-sublist-row:hover, .bac-sublist-head:focus-visible, .bac-sublist-row:focus-visible { background: var(--fill-quinary, rgba(127,127,127,.15)); }
/* The chosen entry in the accent of the plugin (design system, color rules); hover stays gray */
.bac-sublist-row[data-active] { background: color-mix(in srgb, var(--bac-hl, ${UI.accent}) 14%, transparent); }
.bac-sublist-head:focus-visible, .bac-sublist-row:focus-visible { outline: none; box-shadow: inset 0 0 0 2px var(--bac-hl, ${UI.accent}) !important; }
/* Subcategory of the tool next to the toolbar button (click removes it) */
.bac-tb-sub { display: flex; align-items: center; gap: 4px; width: auto !important; max-width: 180px; padding-inline: 6px !important; font: inherit; }
.bac-tb-sub > svg { flex: none; }
.bac-tb-sub > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.bac-tb-sub[hidden] { display: none; }
/* Statistics: subcategories below their label */
[data-bac-panel] .bac-subcols .bac-stat { grid-template-columns: 12px minmax(0, 1fr) auto 12px; }
[data-bac-panel] .bac-subcols .bac-bar, [data-bac-panel] .bac-subcols .bac-stat-desc { grid-column: 2 / 4; }
[data-bac-panel] .bac-stat-toggle { all: unset; display: inline-flex; align-items: center; justify-content: center; width: 12px; height: 12px;
  border-radius: 3px; color: var(--fill-secondary, GrayText); }
[data-bac-panel] .bac-stat-toggle > svg { transition: transform .12s; }
[data-bac-panel] .bac-stat-toggle[aria-expanded="false"] > svg { transform: rotate(-90deg); }
[data-bac-panel] .bac-stat-toggle:focus-visible { box-shadow: 0 0 0 2px var(--bac-hl, ${UI.accent}); }
[data-bac-panel] .bac-stat-sub { padding-top: 1px; padding-bottom: 1px; font-size: calc(12px * var(--bac-fs, 1)); }
[data-bac-panel] .bac-stat-sub .bac-stat-name { padding-inline-start: 0; color: var(--fill-secondary, GrayText); }
/* Subcategories (test.10): a dot in the color of the level before the name, level 3 indented by 14 px */
[data-bac-panel] .bac-stat-subdot { display: inline-block; width: 8px; height: 8px; margin-inline-end: 6px; border-radius: 50%;
  vertical-align: 0; box-shadow: inset 0 0 0 1px ${UI.swatchLine}; }
[data-bac-panel] .bac-stat-subcol { display: flex; align-items: center; justify-content: center; }
[data-bac-panel] .bac-stat-subcol > .bac-stat-subdot { margin: 0; }
[data-bac-panel] .bac-stat-sub[data-level="3"] .bac-stat-name { padding-inline-start: 0; }
[data-bac-panel] .bac-group-fold { cursor: default; user-select: none; }
[data-bac-panel] .bac-group-fold:hover { background: var(--bac-menu-hover); }
[data-bac-panel] .bac-group-fold:focus-visible { outline: 2px solid ${UI.accent}; outline-offset: -2px; }
[data-bac-panel] .bac-group-caret { display: inline-flex; align-items: center; margin-inline-start: auto; padding-inline-start: 6px; }
[data-bac-panel] .bac-group-caret > svg { transition: transform .12s; }
[data-bac-panel] .bac-group-fold[aria-expanded="false"] .bac-group-caret > svg { transform: rotate(-90deg); }
.tags .tag[data-bac-hidden] { display: none; }
.tags .tag[data-bac-last]::after { content: none; }
.tags[data-bac-only]::before { content: attr(data-bac-placeholder); }
.preview.expanded0 .tags[data-bac-only], .preview.read-only .tags[data-bac-only], .preview:not([class*="expanded"]) .tags[data-bac-only] { display: none !important; }
[data-bac-drop] { outline: 2px solid var(--bac-drop-color, var(--bac-hl, ${UI.accent})) !important; outline-offset: -2px; }
/* Own buttons in the selection popup: the size of Zotero's color buttons */
.selection-popup .bac-color-button { width: 20px; height: 20px; padding: 0; display: flex; align-items: center; justify-content: center; }
.selection-popup .bac-color-button > svg { flex: none; }
.selection-popup[data-bac-popup] { max-width: none !important; }
.selection-popup[data-bac-fixed] { width: var(--bac-popup-width) !important; }
.selection-popup[data-bac-fixed] > :not(.bac-colors) { max-width: 100%; min-width: 0; box-sizing: border-box; overflow-wrap: anywhere; }
.selection-popup[data-bac-fixed] textarea, .selection-popup[data-bac-fixed] input[type="text"] { width: 100% !important; max-width: 100% !important; box-sizing: border-box; }
.selection-popup[data-bac-fixed] pre, .selection-popup[data-bac-fixed] table, .selection-popup[data-bac-fixed] img { max-width: 100%; overflow: auto; }
/* One button like Zotero's dropdown buttons: icon (20 px), profile · number (13 px like the toolbar), arrow (8 px) */
.bac-tb-split { display: flex; align-items: center; gap: 0; }
.bac-tb-main { display: flex; align-items: center; gap: 4px; width: auto !important; padding-inline: 4px !important; font: inherit; }
.bac-tb-main > svg { flex: none; }
.bac-tb-caret { display: flex; align-items: center; flex: none; }
/* Flexible: the name as long as before beta.4-test.7 next to a number of annotations (130 px); the button
   is narrower by the number. Fixed: the name fills the width set in px. Compact: icon and arrow. */
.bac-tb-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; max-width: 130px; }
.bac-tb-fixed .bac-tb-main { box-sizing: border-box; }
.bac-tb-fixed .bac-tb-name { flex: 1 1 auto; max-width: none; }
.bac-tb-compact .bac-tb-name { display: none; }
/* Grip at the left edge: dragging sets the width (the button grows to the left) */
.bac-tb-split { position: relative; }
.bac-tb-grip { position: absolute; top: 0; bottom: 0; inset-inline-start: -3px; width: 7px; cursor: ew-resize; z-index: 2; }
.bac-tb-split[style*="display: none"] .bac-tb-grip, .bac-tb-main[style*="display: none"] ~ .bac-tb-grip { display: none; }
.bac-tb-resizing .bac-tb-main { pointer-events: none; }

/* Zotero places its tools in the middle of the free space between the left and
   the right group, so every button on the right pushed them aside. The plugin
   moves them above the middle of the document (centerTools); they give way
   only when the groups beside them need the space. */
.toolbar[data-bac-centered] > .center { transform: translateX(var(--bac-center-shift, 0px)); }
[data-bac-panel] { position: fixed; z-index: 2147483646; min-width: 200px; max-width: 360px; max-height: calc(100vh - 16px); overflow: auto;
  padding: 4px 0; border-radius: 6px; box-sizing: border-box;
  font: calc(13px * var(--bac-fs, 1))/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  background: var(--bac-menu-bg); color: var(--fill-primary, CanvasText);
  border: 1px solid var(--bac-menu-border); box-shadow: ${D.shared.shadow["shadow-float"]}; }
/* Colors of Zotero's context menus (design system “Own menus: standard”; statistics since beta.4-test.7):
   gray surface, its separators and its hover */
[data-bac-panel] { --bac-menu-bg: #ededed; --bac-menu-border: rgba(0,0,0,.28); --bac-menu-sep: #dbdbdb; /* design-allow: values of Zotero's context menu (design system) */
  --bac-menu-hover: rgba(0,0,0,.06); --bac-menu-pressed: rgba(0,0,0,.1); } /* design-allow: values of Zotero's context menu (design system) */
@media (prefers-color-scheme: dark) {
  [data-bac-panel] { --bac-menu-bg: #2c2c2c; --bac-menu-border: rgba(255,255,255,.16); --bac-menu-sep: rgba(255,255,255,.14); /* design-allow: values of Zotero's context menu (design system) */
    --bac-menu-hover: rgba(255,255,255,.08); --bac-menu-pressed: rgba(255,255,255,.13); } /* design-allow: values of Zotero's context menu (design system) */
}
/* Statistics: 260 to 340 px by default; the left, right and bottom edges change the size (saved, edgeResize).
   The head stays at the top, only the rows scroll. */
[data-bac-panel="stats"] { min-width: 260px; max-width: 340px; min-height: 120px; display: flex; flex-direction: column; overflow: hidden;
  padding-bottom: 0; resize: none; }
[data-bac-panel="stats"][style*="width"] { max-width: calc(100vw - 12px); }
[data-bac-panel="stats"] > .bac-head { flex: none; margin-bottom: 0; }
[data-bac-panel="stats"] > .bac-body { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 4px 0 8px; }
/* Head with title and buttons, a line below it (as in the item pane) */
[data-bac-panel] .bac-head { display: flex; align-items: center; justify-content: flex-start; gap: 0; padding: 0 8px 4px 12px; margin-bottom: 4px;
  font-weight: 600; min-height: 28px; border-bottom: 1px solid var(--bac-menu-sep); }
[data-bac-panel] .bac-head-title { flex: 1; min-width: 0; }
[data-bac-panel] .bac-head-btn { appearance: none; display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 24px;
  margin: 0; padding: 0; border: 0; border-radius: 5px; background: transparent; color: var(--fill-secondary, GrayText); cursor: default; }
[data-bac-panel] .bac-head-btn:hover { background: var(--bac-menu-hover); }
[data-bac-panel] .bac-head-btn[aria-pressed="true"] { background: var(--bac-menu-pressed); }
[data-bac-panel] .bac-head-btn:focus-visible { outline: 2px solid ${UI.accent}; outline-offset: -1px; }
/* Heading per profile: the size of the rows, bold and muted */
[data-bac-panel] .bac-group { display: flex; align-items: baseline; min-width: 0; padding: 8px 12px 2px; font-weight: 600; color: var(--fill-secondary, GrayText); }
[data-bac-panel] .bac-group-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
/* Hints wrap at the width of the panel and do not widen it */
[data-bac-panel] .bac-menu-hint, [data-bac-panel] .bac-others { box-sizing: border-box; width: 0; min-width: 100%; }
[data-bac-panel] .bac-menu-hint { padding: 2px 12px; line-height: 1.4; white-space: normal; font-size: calc(12px * var(--bac-fs, 1)); color: var(--fill-secondary, GrayText); }
[data-bac-panel] .bac-menu-warn { margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--bac-menu-sep); }
[data-bac-panel] .bac-menu-warn::before { content: "⚠ "; color: var(--accent-orange, #d97706); }
[data-bac-panel] .bac-stat { display: grid; grid-template-columns: 12px minmax(0, 1fr) auto; column-gap: 8px; align-items: center; padding: 3px 12px; }
[data-bac-panel] .bac-dot { width: 12px; height: 12px; border-radius: 3px; box-sizing: border-box; box-shadow: inset 0 0 0 1px ${UI.swatchLine}; }
[data-bac-panel] .bac-stat-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
[data-bac-panel] .bac-stat-name i { opacity: .6; }
[data-bac-panel] .bac-stat-n { font-variant-numeric: tabular-nums; opacity: .8; }
[data-bac-panel] .bac-stat-zero .bac-stat-n, [data-bac-panel] .bac-stat-zero .bac-stat-name { opacity: .55; }
/* Below the lists: total (line above), hints 4 px apart, warning (line above) */
[data-bac-panel] .bac-total { padding-top: 6px; margin-top: 6px; border-top: 1px solid var(--bac-menu-sep); font-size: calc(12px * var(--bac-fs, 1)); }
[data-bac-panel] .bac-total + .bac-menu-hint { margin-top: 2px; }
[data-bac-panel] .bac-total .bac-stat-name { grid-column: 1 / 3; color: var(--fill-secondary, GrayText); }
[data-bac-panel] .bac-bar { grid-column: 2 / 4; height: 3px; border-radius: 1.5px; margin-top: 2px; }
[data-bac-panel] .bac-stat-desc { grid-column: 2 / 4; margin: 1px 0 3px; font-size: calc(12px * var(--bac-fs, 1)); line-height: 1.3; white-space: pre-line;
  color: var(--fill-secondary, GrayText); }
.bac-tip { position: fixed; z-index: 2147483647; pointer-events: none; display: flex; flex-wrap: wrap; align-items: center; gap: 2px 6px;
  box-sizing: border-box; width: max-content; max-width: 340px; padding: 4px 8px; border-radius: 5px;
  font: calc(12px * var(--bac-fs, 1))/1.35 system-ui, -apple-system, "Segoe UI", sans-serif;
  /* Opaque: the menu colour of Zotero over a solid ground (menus may be translucent) */
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  color: var(--fill-primary, CanvasText);
  border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: ${UI.tip}; }
.bac-tip-dot { flex: none; width: 10px; height: 10px; border-radius: 3.5px; box-sizing: border-box; box-shadow: inset 0 0 0 1px ${UI.swatchLine}; }
.bac-tip-label { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 310px; }
.bac-tip-desc .bac-tip-label { font-weight: 600; }
.bac-tip-text { flex-basis: 100%; white-space: pre-line; color: var(--fill-secondary, GrayText); padding-bottom: 1px; }
`;
    (doc.head || doc.documentElement).append(style);
  },

  // -------------------------------------------------------------------
  // Toolbar: profile switcher and statistics
  // -------------------------------------------------------------------

  _toolbars: new Set(),
  _statsBlur: new WeakMap(),

  /** An icon of the plugin's shared set (UI guidelines 7.6) in the size used in the reader. */
  makeIcon(doc, kind) {
    const sizes = { chevron: 8, bars: 20, marker: 12 };
    return this.SB.Icons.make(doc, kind, sizes[kind] || 16);
  },

  onToolbar({ reader, doc, append }) {
    if (!reader || !doc || typeof append !== "function") {
      return;
    }
    // Replace an element inserted by the fallback with the officially appended one
    for (const el of doc.querySelectorAll("[data-bac-toolbar]")) {
      el.remove();
    }
    append(this.buildToolbar(reader, doc));
  },

  /**
   * Fallback for readers whose toolbar was rendered before the plugin started
   * (e.g. when tabs are restored after a restart).
   */
  scanReaders() {
    const SB = this.SB;
    // Also with the button hidden: its place keeps Zotero's tools centered
    let readers = [];
    try {
      readers = Zotero.Reader._readers || [];
    }
    catch (e) {}
    for (const reader of readers) {
      try {
        const doc = reader._iframeWindow && reader._iframeWindow.document;
        if (!doc) {
          continue;
        }
        const existing = doc.querySelector("[data-bac-toolbar]");
        if (existing) {
          // A button no record knows (left by an earlier start of the plugin)
          // would show a stale profile: it is built again
          if ([...this._toolbars].some(rec => rec.reader === reader && rec.wrap.isSameNode(existing))) {
            continue;
          }
          existing.remove();
        }
        const end = doc.querySelector(".toolbar .end") || doc.querySelector(".toolbar > :last-child");
        if (!end) {
          continue;
        }
        end.insertBefore(this.buildToolbar(reader, doc), end.firstChild);
      }
      catch (e) {
        SB.logError(e);
      }
    }
  },

  startScan() {
    this.stopScan();
    const win = Zotero.getMainWindow && Zotero.getMainWindow();
    this._safe(() => this.scanReaders());
    this._safe(() => this.SB.UndoKeys.scan());
    if (win) {
      this._scanWin = win;
      this._scanTimer = win.setInterval(() => {
        // Choose the profile of new readers and prepare their profile tag
        this._safe(() => this.SB.Profiles.openReaders().forEach(r => this.SB.Profiles.forReader(r)));
        // Subcategories: the wrapper of the reader adds the tool's subcategory to new annotations;
        // another tool color ends the tool's subcategory
        if (this.SB.Subs.enabled()) {
          this._safe(() => this.SB.Profiles.openReaders().forEach((r) => {
            this.SB.Profiles.wrap(r);
            if (this.SB.Subs.checkTool(r, this.toolColor(r))) {
              this.refreshToolbars();
            }
          }));
        }
        // Profile labels, paths of subcategories and hidden tags in new readers
        if (this.SB.Profiles.enabled() || this.SB.Subs.enabled()) {
          this._safe(() => this.SB.Profiles.openReaders().forEach((r) => {
            const d = r._iframeWindow && r._iframeWindow.document;
            if (d && d.body) {
              this.watchTags(d, r);
            }
          }));
        }
        this._safe(() => this.scanReaders());
        this._safe(() => this.refreshCounts());
        // Annotations in the sidebar: style, buttons, scrolling (phase 4)
        this._safe(() => this.SB.Sidebar.scan());
        // Hidden labels and subcategories (beta.4)
        this._safe(() => this.SB.Visibility.scan());
        // Ctrl+Z and Ctrl+Y wherever the focus is (beta.4, content/undo.js)
        this._safe(() => this.SB.UndoKeys.scan());
      }, 1000);
    }
  },

  stopScan() {
    if (this._scanTimer && this._scanWin) {
      try {
        this._scanWin.clearInterval(this._scanTimer);
      }
      catch (e) {}
    }
    this._scanTimer = null;
    this._scanWin = null;
  },

  /** The toolbar button: profile, number of annotations, menu on click, statistics on hover. */
  buildToolbar(reader, doc) {
    this.ensureReaderStyle(doc);
    const wrap = doc.createElement("div");
    wrap.setAttribute("data-bac-toolbar", "1");

    // One button, like Zotero's dropdown buttons (icon, text, arrow): profile
    // and number of annotations. A click opens the profile menu (as in the
    // item pane); hovering or keyboard focus shows the statistics.
    const statsBtn = doc.createElement("button");
    statsBtn.className = "toolbar-button bac-tb-main";
    statsBtn.setAttribute("tabindex", "-1");
    statsBtn.setAttribute("aria-haspopup", "menu");
    const name = doc.createElement("span");
    name.className = "bac-tb-name";
    const caret = doc.createElement("span");
    caret.className = "bac-tb-caret";
    caret.append(this.makeIcon(doc, "chevron"));
    // Icon, profile name, arrow (beta.4-test.7: the number of annotations stands in the statistics only)
    statsBtn.append(this.makeIcon(doc, "bars"), name, caret);

    // Statistics on hover (and keyboard focus): the pointer can move onto
    // them; a click inside (funnel) keeps them open until a click outside or Esc.
    const win = doc.defaultView;
    let openTimer = null;
    let closeTimer = null;
    let pinned = false;
    let menuOpen = false;
    const isOpen = () => !!doc.querySelector("[data-bac-panel=\"stats\"]");
    const unpin = () => {
      pinned = false;
    };
    const open = () => {
      if (menuOpen) {
        return;
      }
      const panel = this.showStats(reader, doc, statsBtn, unpin);
      panel.addEventListener("mouseenter", () => win.clearTimeout(closeTimer));
      panel.addEventListener("mouseleave", () => closeSoon());
      panel.addEventListener("mousedown", () => {
        pinned = true;
      });
    };
    const closeSoon = () => {
      win.clearTimeout(closeTimer);
      closeTimer = win.setTimeout(() => {
        const panel = doc.querySelector("[data-bac-panel=\"stats\"]");
        if (pinned || !panel || panel.matches(":hover") || statsBtn.matches(":hover") || statsBtn.matches(":focus-visible")) {
          return;
        }
        this.closePanel(doc, "stats");
      }, this.SB.setting("hideDelay"));
    };
    statsBtn.addEventListener("mouseenter", () => {
      win.clearTimeout(closeTimer);
      if (!isOpen()) {
        openTimer = win.setTimeout(open, this.SB.delay("stats"));
      }
    });
    statsBtn.addEventListener("mouseleave", () => {
      win.clearTimeout(openTimer);
      if (!pinned) {
        closeSoon();
      }
    });
    statsBtn.addEventListener("focus", () => {
      if (statsBtn.matches(":focus-visible") && !isOpen()) {
        open();
      }
    });
    statsBtn.addEventListener("blur", () => {
      if (!pinned) {
        closeSoon();
      }
    });
    // Focus moves to another document or window: the statistics close, also when pinned (design system, “Menus and popovers”)
    // One handler per reader window: the toolbar can be built again
    const onBlur = () => {
      win.clearTimeout(openTimer);
      if (isOpen()) {
        pinned = false;
        this.closePanel(doc, "stats");
      }
    };
    const previous = this._statsBlur.get(win);
    if (previous) {
      win.removeEventListener("blur", previous);
    }
    this._statsBlur.set(win, onBlur);
    win.addEventListener("blur", onBlur);
    statsBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      win.clearTimeout(openTimer);
      this.closePanel(doc, "stats");
      pinned = false;
      // Pressed look while the menu is open, as Zotero's dropdown buttons
      const opened = this.openReaderProfileMenu(reader, statsBtn, () => this.refreshToolbars(), () => {
        menuOpen = false;
        statsBtn.classList.remove("active");
      });
      menuOpen = !!opened;
      statsBtn.classList.toggle("active", menuOpen);
    });

    // Right click: hide the button (like toolbars of the operating systems)
    statsBtn.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      e.stopPropagation();
      win.clearTimeout(openTimer);
      this.closePanel(doc, "stats");
      pinned = false;
      this._safe(() => this.openToolbarMenu(e));
    });

    // Subcategory of the tool (phase 6): shown while it applies, a click ends it
    const subBtn = doc.createElement("button");
    subBtn.className = "toolbar-button bac-tb-sub";
    subBtn.setAttribute("tabindex", "-1");
    subBtn.hidden = true;
    subBtn.append(this.SB.Icons.make(doc, "tag", 16), doc.createElement("span"));
    subBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.SB.Subs.setTool(reader, null, null);
    });

    wrap.className = "bac-tb-split";
    const record = { wrap, name, caret, statsBtn, reader, subBtn };
    wrap.append(statsBtn, subBtn, this.toolbarGrip(record));
    this._toolbars.add(record);
    this.updateToolbar(record);
    return wrap;
  },

  /** Context menu of the toolbar button: hide it, open the settings. */
  openToolbarMenu(e) {
    const SB = this.SB;
    const main = Zotero.getMainWindow();
    const mdoc = main && main.document;
    if (!mdoc) {
      return;
    }
    let menu = mdoc.getElementById("bac-toolbar-menu");
    if (!menu) {
      menu = mdoc.createXULElement("menupopup");
      menu.id = "bac-toolbar-menu";
      (mdoc.querySelector("popupset") || mdoc.documentElement).append(menu);
    }
    menu.replaceChildren();
    const item = (label, run) => {
      const mi = mdoc.createXULElement("menuitem");
      mi.setAttribute("label", label);
      mi.addEventListener("command", () => this._safe(run));
      return mi;
    };
    menu.append(
      item(SB.S("menuHideToolbarButton"), () => {
        SB.Store.setSetting("showToolbarButton", false);
        SB.notify(SB.S("noticeToolbarHidden"));
      }),
      mdoc.createXULElement("menuseparator"),
      item(SB.S("menuSettings"), () => SB.openPrefs()));
    menu.openPopupAtScreen(e.screenX, e.screenY, true);
  },

  /** Number next to the statistics icon: the annotations shown (only the document's profile while filtered). */
  annotationCount(reader) {
    try {
      if (!BetterAnnotations.readerState(reader) || !BetterAnnotations.readerState(reader).annotations) {
        return null;
      }
      // Annotations of the document's profile (“Name · n”); all of them are in the statistics
      const P = this.SB.Profiles;
      const id = P.forReader(reader);
      return P.readerList(reader).filter(a => a.profile === id).length;
    }
    catch (e) {
      return null;
    }
  },

  /** Update the number of annotations next to the statistics icon. */
  refreshCounts() {
    for (const rec of [...this._toolbars]) {
      if (!this.SB.alive(rec.wrap)) {
        this._toolbars.delete(rec);
        continue;
      }
      const name = this.SB.Profiles.profileForReader(rec.reader).name;
      if (rec.name.textContent !== name) {
        rec.name.textContent = name;
      }
      // The button is appended before the toolbar is in the document; the
      // check also catches changes no observer reports
      this.centerTools(rec);
    }
  },

  /**
   * Zotero's tools above the middle of the document (the view between the
   * sidebar and the right edge), not in the middle of the free space of the
   * toolbar. They move only as far as the groups beside them allow, with a
   * gap of 12 px. Setting “centerReaderTools” (on by default) turns it off.
   */
  centerTools(rec) {
    const bar = rec.wrap.closest(".toolbar");
    if (!bar) {
      return;
    }
    const on = this.SB.setting("centerReaderTools") !== false;
    if (!on) {
      if (bar.hasAttribute("data-bac-centered")) {
        bar.removeAttribute("data-bac-centered");
        bar.style.removeProperty("--bac-center-shift");
      }
      return;
    }
    bar.setAttribute("data-bac-centered", "true");
    const doc = bar.ownerDocument;
    const start = bar.querySelector(":scope > .start");
    const center = bar.querySelector(":scope > .center");
    const end = bar.querySelector(":scope > .end");
    const view = doc.querySelector(".split-view");
    if (!start || !center || !end) {
      return;
    }
    this.watchCentering(rec, [bar, start, end, view].filter(Boolean));
    const current = parseFloat(bar.style.getPropertyValue("--bac-center-shift")) || 0;
    const c = center.getBoundingClientRect();
    const left = c.left - current;
    const right = c.right - current;
    const v = (view || bar).getBoundingClientRect();
    if (!c.width || !v.width) {
      return;
    }
    const want = (v.left + v.right) / 2 - (left + right) / 2;
    const GAP = 12;
    const lo = start.getBoundingClientRect().right + GAP - left;
    const hi = end.getBoundingClientRect().left - GAP - right;
    // No room on either side: as Zotero places them
    const shift = lo > hi ? 0 : Math.round(Math.max(lo, Math.min(want, hi)));
    if (shift !== current) {
      bar.style.setProperty("--bac-center-shift", shift + "px");
    }
  },

  /** Recenter at once when the toolbar, its groups or the document view change size. */
  watchCentering(rec, els) {
    if (rec.centerObserver) {
      return;
    }
    this._centerObservers = this._centerObservers || [];
    try {
      // Observer of the main window, as for the tag lines (the reader's own
      // constructor would call back into a content compartment)
      const win = Zotero.getMainWindow?.() || rec.wrap.ownerDocument.defaultView;
      const RO = win.ResizeObserver || rec.wrap.ownerDocument.defaultView.ResizeObserver;
      if (!RO) {
        return;
      }
      const obs = new RO(() => {
        if (!this.SB.alive(rec.wrap)) {
          obs.disconnect();
          return;
        }
        this._safe(() => this.centerTools(rec));
      });
      for (const el of els) {
        obs.observe(el);
      }
      rec.centerObserver = obs;
      this._centerObservers.push(obs);
    }
    catch (e) {
      this.SB.log("could not watch the toolbar: " + e);
    }
  },

  updateToolbar(rec) {
    const SB = this.SB;
    const profileName = SB.Profiles.profileForReader(rec.reader).name;
    rec.name.textContent = profileName;
    const source = this.sourceText(rec.reader);
    const n = this.annotationCount(rec.reader);
    this.applyToolbarSize(rec);
    let total = "";
    try {
      const P = SB.Profiles;
      const id = P.forReader(rec.reader);
      total = n === null ? "" : P.totalText(P.summarize(P.readerList(rec.reader)), id, P.enabled() && P.filterActive(rec.reader));
    }
    catch (e) {}
    // No tooltip: hovering shows the statistics. Screen readers hear the
    // action first (change the profile), the statistics as a description.
    rec.statsBtn.setAttribute("aria-label", SB.S("tbProfileMenu") + ": " + profileName + (n === null ? "" : ", " + n));
    rec.statsBtn.setAttribute("aria-description", [SB.S("tbStatsTip"), total, source].filter(Boolean).join(". "));
    const tool = SB.Subs.toolNode(rec.reader);
    if (rec.subBtn) {
      rec.subBtn.hidden = !tool;
      if (tool) {
        const full = SB.Subs.pathText(tool.node, tool.entry, true);
        rec.subBtn.lastChild.textContent = SB.Subs.pathText(tool.node);
        rec.subBtn.setAttribute("title", SB.S("toolSubTip", { path: full }));
        rec.subBtn.setAttribute("aria-label", SB.S("toolSubTip", { path: full }));
      }
    }
    // The subcategory of the tool stays visible with the button hidden
    const shown = !!SB.setting("showToolbarButton");
    rec.statsBtn.style.display = shown ? "" : "none";
    rec.wrap.style.display = shown || tool ? "" : "none";
    this.centerTools(rec);
  },

  /**
   * Form and width of the toolbar button from the settings (beta.4-test.7):
   * a button with the name, flexible (the name up to its largest width) or
   * fixed (the width in px); compact: icon and arrow only.
   */
  applyToolbarSize(rec) {
    const SB = this.SB;
    const compact = SB.setting("toolbarForm") === "compact";
    const fixed = !compact && SB.setting("toolbarWidthMode") === "fixed";
    rec.wrap.classList.toggle("bac-tb-compact", compact);
    rec.wrap.classList.toggle("bac-tb-fixed", fixed);
    if (fixed) {
      rec.statsBtn.style.setProperty("width", SB.setting("toolbarWidth") + "px", "important");
    }
    else {
      rec.statsBtn.style.removeProperty("width");
    }
    rec.grip.title = SB.S("tbGripTip");
  },

  /** Width of the compact button: padding, icon, gap and arrow, measured (every font size). */
  compactWidth(rec) {
    try {
      const win = rec.statsBtn.ownerDocument.defaultView;
      const cs = win.getComputedStyle(rec.statsBtn);
      const icon = rec.statsBtn.querySelector(":scope > svg");
      const parts = (icon ? icon.getBoundingClientRect().width : 20) + rec.caret.getBoundingClientRect().width;
      const edges = ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((t, k) => t + (parseFloat(cs[k]) || 0), 0);
      return Math.ceil(parts + edges + (parseFloat(cs.columnGap) || 4));
    }
    catch (e) {
      return 40;
    }
  },

  /** Current width of a toolbar button in px, for “Fixed” in the settings (none open: the default). */
  currentToolbarWidth() {
    // The reader of the selected tab first, then any shown button
    let selected = null;
    try {
      const tabs = Zotero.getMainWindow().Zotero_Tabs;
      selected = tabs && tabs.selectedType === "reader" ? Zotero.Reader.getByTabID(tabs.selectedID) : null;
    }
    catch (e) {}
    const recs = [...this._toolbars].sort((a, b) => (b.reader === selected) - (a.reader === selected));
    for (const rec of recs) {
      try {
        if (this.SB.alive(rec.wrap) && !rec.wrap.classList.contains("bac-tb-compact")) {
          const w = Math.round(rec.statsBtn.getBoundingClientRect().width);
          if (w > 0) {
            return w;
          }
        }
      }
      catch (e) {}
    }
    return null;
  },

  /**
   * Grip at the left edge of the toolbar button (the button grows to the
   * left): dragging sets a fixed width. Narrower than the smallest width the
   * button snaps to its compact form; a compact button dragged wider snaps
   * back to a button with a fixed width (as the library tab of Better Tabs).
   * While dragging only the button is redrawn; the settings are saved once
   * at the end and draw the same width, so nothing flickers.
   */
  toolbarGrip(rec) {
    const doc = rec.wrap.ownerDocument;
    const grip = doc.createElement("div");
    grip.className = "bac-tb-grip";
    grip.setAttribute("aria-hidden", "true");
    rec.grip = grip;
    grip.addEventListener("click", e => e.stopPropagation());
    grip.addEventListener("mousedown", (e) => {
      if (e.button !== 0) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      this._safe(() => this.startToolbarResize(e, rec));
    });
    return grip;
  },

  startToolbarResize(e, rec) {
    const SB = this.SB;
    const doc = rec.wrap.ownerDocument;
    const win = doc.defaultView;
    this.closePanel(doc, "stats");
    const rule = SB.SCHEMA.toolbarWidth;
    const rtl = win.getComputedStyle(rec.wrap).direction === "rtl";
    const btn = rec.statsBtn;
    const wasCompact = rec.wrap.classList.contains("bac-tb-compact");
    const compactW = this.compactWidth(rec);
    // Smallest width of a button with a name: the compact form and a few letters
    const minW = Math.max(rule.min, compactW + 24);
    const SNAP = 16;
    const startW = btn.getBoundingClientRect().width;
    let compact = wasCompact;
    let w = Math.round(Math.max(minW, startW));
    const show = () => {
      rec.wrap.classList.toggle("bac-tb-compact", compact);
      rec.wrap.classList.toggle("bac-tb-fixed", !compact);
      if (compact) {
        btn.style.removeProperty("width");
      }
      else {
        btn.style.setProperty("width", w + "px", "important");
      }
      this.centerTools(rec);
    };
    rec.wrap.classList.add("bac-tb-resizing");
    const layer = doc.createElement("div");
    layer.setAttribute("style", "position:fixed;inset:0;z-index:2147483647;cursor:ew-resize;background:transparent");
    doc.documentElement.append(layer);
    const startX = e.clientX;
    let x = startX;
    let frame = null;
    const apply = () => {
      const dx = x - startX;
      // The button grows to the left: dragging left widens it (in right-to-left, dragging right)
      const raw = startW + (rtl ? dx : -dx);
      if (compact && raw > compactW + SNAP) {
        compact = false;
      }
      else if (!compact && raw < minW - SNAP) {
        compact = true;
      }
      w = Math.round(Math.max(minW, Math.min(rule.max, raw)));
      show();
    };
    const move = (ev) => {
      x = ev.clientX;
      ev.preventDefault();
      ev.stopPropagation();
      if (frame === null) {
        frame = win.requestAnimationFrame(() => {
          frame = null;
          apply();
        });
      }
    };
    const up = (ev) => {
      ev.stopPropagation();
      doc.removeEventListener("mousemove", move, true);
      doc.removeEventListener("mouseup", up, true);
      if (frame !== null) {
        win.cancelAnimationFrame(frame);
        frame = null;
      }
      layer.remove();
      rec.wrap.classList.remove("bac-tb-resizing");
      if (x === startX) {
        this.applyToolbarSize(rec);
        return;
      }
      apply();
      const change = compact ? { toolbarForm: "compact" } : { toolbarForm: "button", toolbarWidthMode: "fixed", toolbarWidth: w };
      SB.Store.setSettings(change).catch(err => SB.logError(err));
    };
    doc.addEventListener("mousemove", move, true);
    doc.addEventListener("mouseup", up, true);
  },

  refreshToolbars() {
    for (const rec of [...this._toolbars]) {
      if (!this.SB.alive(rec.wrap)) {
        this._toolbars.delete(rec);
        continue;
      }
      this.updateToolbar(rec);
    }
  },

  _panels: [],

  closePanel(doc, kind) {
    const keep = [];
    for (const rec of this._panels) {
      if (rec.doc === doc && (!kind || rec.kind === kind)) {
        try {
          rec.cleanup();
        }
        catch (e) {}
        try {
          rec.panel.remove();
        }
        catch (e) {}
      }
      else if (this.SB.alive(rec.panel)) {
        keep.push(rec);
      }
    }
    this._panels = keep;
  },

  /** The reader document, its inner frames and the main window: where a click closes a panel. */
  outsideDocs(doc) {
    const docs = [doc];
    const addFrames = (d, depth) => {
      if (depth > 3) {
        return;
      }
      for (const frame of d.querySelectorAll("iframe, browser")) {
        try {
          const inner = frame.contentDocument;
          if (inner && !docs.includes(inner)) {
            docs.push(inner);
            addFrames(inner, depth + 1);
          }
        }
        catch (e) {}
      }
    };
    addFrames(doc, 0);
    try {
      const main = Zotero.getMainWindow && Zotero.getMainWindow();
      if (main && main.document && !docs.includes(main.document)) {
        docs.push(main.document);
      }
    }
    catch (e) {}
    return docs;
  },

  /** Open a panel below a button; closes on a click outside or Esc. */
  openPanel(doc, anchor, kind, onClose) {
    this.closePanel(doc);
    const win = doc.defaultView;
    const panel = doc.createElement("div");
    panel.setAttribute("data-bac-panel", kind);
    doc.body.append(panel);
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const pr = panel.getBoundingClientRect();
      let left = Math.min(r.left, win.innerWidth - pr.width - 6);
      left = Math.max(6, left);
      // Always below the button, so it never covers the button; a long panel
      // scrolls inside the space down to the window edge
      const top = r.bottom + 4;
      panel.style.maxHeight = Math.max(80, win.innerHeight - top - 6) + "px";
      panel.style.left = left + "px";
      panel.style.top = top + "px";
    };
    const onDown = (e) => {
      // Menus opened from the panel (profile menu) are part of it
      const inMenu = e.target && e.target.closest && e.target.closest("menupopup");
      if (!inMenu && !panel.contains(e.target) && !anchor.contains(e.target)) {
        this.closePanel(doc, kind);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        this.closePanel(doc, kind);
      }
    };
    // Clicks in the document itself happen in inner frames (the view) and do
    // not reach `doc`; clicks in the item pane happen in the main window.
    const docs = this.outsideDocs(doc);
    for (const d of docs) {
      d.addEventListener("mousedown", onDown, true);
      d.addEventListener("keydown", onKey, true);
    }
    this._panels.push({
      doc,
      kind,
      panel,
      cleanup: () => {
        for (const d of docs) {
          try {
            d.removeEventListener("mousedown", onDown, true);
            d.removeEventListener("keydown", onKey, true);
          }
          catch (e) {}
        }
        if (onClose) {
          onClose();
        }
      },
    });
    return { panel, place };
  },

  /** Why the document uses its profile (tooltip of the profile buttons), "" without “Profile per Document”. */
  sourceText(reader) {
    const SB = this.SB;
    if (!SB.Profiles.enabled()) {
      return "";
    }
    const key = {
      explicit: "srcExplicit",
      annotations: "srcAnnotations",
      rule: "srcRule",
    }[SB.Profiles.sourceForReader(reader)] || "srcDefault";
    return SB.S(key);
  },

  /**
   * Profile menu of a reader (statistics): the native menu of the item pane,
   * opened in the main window below `anchor`. `after` runs once the profile
   * changed.
   */
  openReaderProfileMenu(reader, anchor, after, onHidden) {
    const SB = this.SB;
    const P = SB.Profiles;
    const main = Zotero.getMainWindow && Zotero.getMainWindow();
    if (!main) {
      return false;
    }
    const win = anchor.ownerDocument.defaultView;
    const r = anchor.getBoundingClientRect();
    const summary = P.summarize(P.readerList(reader));
    return SB.Panel.openProfilePopup({
      doc: main.document,
      screen: { x: win.mozInnerScreenX + r.left, y: win.mozInnerScreenY + r.bottom + 2 },
      entries: P.menuEntries(summary),
      active: P.forReader(reader),
      choose: (id) => {
        Promise.resolve(P.setForReader(reader, id))
          .then(() => after && after())
          .catch(e => SB.logError(e));
      },
      onHidden,
    });
  },


  showStats(reader, doc, anchor, onClose) {
    const { panel, place } = this.openPanel(doc, anchor, "stats", onClose);
    this.fillStats(reader, doc, panel);
    // Size chosen by dragging the corner: kept for all readers (0: automatic)
    const w = this.SB.setting("statsWidth");
    const h = this.SB.setting("statsHeight");
    if (w > 0) {
      panel.style.width = w + "px";
    }
    if (h > 0) {
      panel.style.height = h + "px";
    }
    place();
    this.watchStatsSize(doc, panel);
    this.edgeResize(doc, panel);
    return panel;
  },

  /**
   * Resizable popover (design system, rule of 2026-12-04): the left, right
   * and bottom edges change the size, the lower corners both ways; the
   * pointer changes at the edge. Dragging the left edge widens to the left,
   * the right edge stays. No grip. The size is saved by watchStatsSize().
   */
  edgeResize(doc, panel) {
    const win = doc.defaultView;
    const EDGE = 5;
    const MIN_W = 260;
    const MIN_H = 120;
    const zone = (e) => {
      const r = panel.getBoundingClientRect();
      const left = e.clientX - r.left <= EDGE;
      const right = r.right - e.clientX <= EDGE;
      const bottom = r.bottom - e.clientY <= EDGE;
      return { left: left && !right, right, bottom, any: left || right || bottom };
    };
    const cursorOf = z => (z.bottom && z.left ? "nesw-resize" : z.bottom && z.right ? "nwse-resize"
      : z.bottom ? "ns-resize" : z.left || z.right ? "ew-resize" : "");
    let drag = null;
    const onHover = (e) => {
      if (!drag) {
        panel.style.cursor = cursorOf(zone(e));
      }
    };
    const onDown = (e) => {
      if (e.button !== 0) {
        return;
      }
      const z = zone(e);
      if (!z.any) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const r = panel.getBoundingClientRect();
      drag = { z, x: e.clientX, y: e.clientY, w: r.width, h: r.height, left: r.left, right: r.right };
      try {
        panel.setPointerCapture(e.pointerId);
      }
      catch (_) {}
    };
    const onMove = (e) => {
      if (!drag) {
        return;
      }
      const maxW = win.innerWidth - 12;
      const maxH = win.innerHeight - 16;
      const { z } = drag;
      if (z.right || z.left) {
        let w = drag.w + (z.right ? e.clientX - drag.x : drag.x - e.clientX);
        w = Math.max(MIN_W, Math.min(maxW, w));
        if (z.left) {
          w = Math.min(w, drag.right - 6);
          panel.style.left = Math.round(drag.right - w) + "px";
        }
        panel.style.width = Math.round(w) + "px";
      }
      if (z.bottom) {
        const top = panel.getBoundingClientRect().top;
        const h = Math.max(MIN_H, Math.min(maxH - top + 8, drag.h + e.clientY - drag.y));
        panel.style.height = Math.round(h) + "px";
      }
    };
    const onUp = (e) => {
      if (!drag) {
        return;
      }
      drag = null;
      try {
        panel.releasePointerCapture(e.pointerId);
      }
      catch (_) {}
    };
    panel.addEventListener("pointermove", onHover);
    panel.addEventListener("pointerdown", onDown, true);
    panel.addEventListener("pointermove", onMove);
    panel.addEventListener("pointerup", onUp);
    panel.addEventListener("pointercancel", onUp);
    panel.addEventListener("pointerleave", () => {
      if (!drag) {
        panel.style.cursor = "";
      }
    });
  },

  /**
   * The edges of the statistics resize them (edgeResize writes the new size
   * into the inline style). It is saved once the drag ends.
   */
  watchStatsSize(doc, panel) {
    const win = doc.defaultView;
    const SB = this.SB;
    let last = [panel.style.width, panel.style.height].join("|");
    let timer = null;
    const save = () => {
      const now = [panel.style.width, panel.style.height].join("|");
      if (now === last || !panel.isConnected) {
        return;
      }
      last = now;
      const w = Math.round(parseFloat(panel.style.width) || 0);
      const h = Math.round(parseFloat(panel.style.height) || 0);
      SB.Store.setSetting("statsWidth", w).then(() => SB.Store.setSetting("statsHeight", h)).catch(e => SB.logError(e));
    };
    const observer = new win.MutationObserver(() => {
      win.clearTimeout(timer);
      timer = win.setTimeout(save, 400);
    });
    observer.observe(panel, { attributes: true, attributeFilter: ["style"] });
    const rec = this._panels.find(r => r.panel === panel);
    if (rec) {
      const cleanup = rec.cleanup;
      rec.cleanup = () => {
        observer.disconnect();
        win.clearTimeout(timer);
        save();
        cleanup();
      };
    }
  },

  /**
   * Content of the statistics. With “Profile per Document” the funnel in the
   * head is the same switch as in the item pane: “only this profile” in the
   * document, the sidebar and here.
   */
  fillStats(reader, doc, panel) {
    const SB = this.SB;
    const P = SB.Profiles;
    const scrolled = panel.querySelector(".bac-body")?.scrollTop || 0;
    panel.replaceChildren();
    const activeId = P.forReader(reader);
    const summary = P.summarize(P.readerList(reader));
    const filtered = P.enabled() && P.filterActive(reader);
    const totals = P.totals(summary, activeId, filtered);
    const others = [...summary.byProfile.keys()].filter(id => id !== activeId);
    others.sort((a, b) => (a === null) - (b === null));
    const head = doc.createElement("div");
    head.className = "bac-head";
    const title = doc.createElement("span");
    title.className = "bac-head-title";
    title.textContent = SB.S("statsTitle");
    head.append(title);
    const headButton = (icon, label, pressed, run) => {
      const btn = doc.createElement("button");
      btn.className = "bac-head-btn";
      btn.setAttribute("aria-pressed", pressed ? "true" : "false");
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.append(this.makeIcon(doc, icon));
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        Promise.resolve(run())
          .then(() => this.fillStats(reader, doc, panel))
          .catch(err => SB.logError(err));
      });
      head.append(btn);
    };
    // Filter “only this profile”: always there with the function, as in the
    // item pane; the same funnel, with “1” and a gray background when on
    if (P.enabled()) {
      headButton(filtered ? "funnel-one" : "funnel", SB.S(filtered ? "panelFilterOff" : "panelFilterOn"), filtered,
        () => P.toggleFilter(reader));
    }
    // Descriptions: its own setting, independent of the item pane
    if (SB.descriptionsOn()) {
      const shown = SB.setting("statsDescriptions") === true;
      headButton("describe", SB.S("panelDescriptions"), shown,
        () => SB.Store.setSetting("statsDescriptions", !shown));
    }
    // Subcategories: open or fold all at once (with the function on)
    if (SB.Subs.enabled()) {
      const shownIds = filtered ? [activeId] : [activeId, ...others.filter(id => summary.byProfile.get(id))];
      const fold = SB.Subs.foldState(shownIds.flatMap(id => P.profileOrNone(id).colors));
      if (fold.any && SB.setting("statsSubs") === true) {
        headButton(fold.allOpen ? "fold-all" : "unfold-all", SB.S(fold.allOpen ? "subsFoldAll" : "subsUnfoldAll"), false,
          () => SB.Subs.setOpen(fold.ids, !fold.allOpen));
      }
    }
    // The head with its buttons stays at the top; only the rows scroll
    const body = doc.createElement("div");
    body.className = "bac-body";
    panel.append(head, body);
    const source = this.sourceText(reader);
    // The document's profile with all its labels (as in the item pane), then
    // the other profiles with the colors they use, then “No profile”
    const ids = filtered ? [activeId] : [activeId, ...others.filter(id => summary.byProfile.get(id))];
    const max = Math.max(1, ...ids.map(id => Math.max(0, ...(summary.colors.get(id) || new Map()).values())));
    // Subcategories per profile (phase 6): counted from the tags of the annotations;
    // a column for their triangles keeps all numbers in line
    const docId = P.forReader(reader);
    // Subcategories in the statistics only with their own option (test.10, off by default)
    const withSubs = SB.Subs.enabled() && SB.setting("statsSubs") === true;
    const annotations = withSubs ? P.readerAnnotations(reader) : [];
    body.classList.toggle("bac-subcols", ids.some(id => P.profileOrNone(id).colors.some(c => SB.Subs.has(c))) && withSubs);
    for (const id of ids) {
      const profile = P.profileOrNone(id);
      const subCounts = withSubs ? SB.Subs.countIn(reader, annotations.filter(a => P.ofReaderAnnotation(a, docId) === id), profile) : null;
      if (ids.length > 1) {
        const g = doc.createElement("div");
        g.className = "bac-group";
        const gName = doc.createElement("span");
        gName.className = "bac-group-name";
        gName.textContent = P.nameOrNone(id);
        g.append(gName, SB.countLabel(doc, summary.byProfile.get(id) || 0));
        if (id === activeId && source) {
          g.setAttribute("title", source);
        }
        body.append(g);
        // Other profiles fold with a triangle; one state with the item pane and the window (test.9, T11)
        if (id !== activeId) {
          const closed = P.isCollapsed(id);
          const name = P.nameOrNone(id);
          const label = SB.S(closed ? "panelProfileOpen" : "panelProfileClose", { name });
          const toggle = () => P.setCollapsed(id, !closed).then(() => this.fillStats(reader, doc, panel)).catch(err => SB.logError(err));
          g.classList.add("bac-group-fold");
          g.setAttribute("role", "button");
          g.setAttribute("tabindex", "0");
          g.setAttribute("aria-expanded", closed ? "false" : "true");
          g.setAttribute("title", label);
          const caret = doc.createElement("span");
          caret.className = "bac-group-caret";
          caret.append(SB.Icons.make(doc, "chevron", 8));
          g.append(caret);
          g.addEventListener("click", toggle);
          g.addEventListener("keydown", (e) => {
            if (e.key === "Enter" || e.key === " " || (e.key === "ArrowRight" && closed) || (e.key === "ArrowLeft" && !closed)) {
              e.preventDefault();
              toggle();
            }
          });
          if (closed) {
            continue;
          }
        }
      }
      this.appendStatRows(doc, body, profile, summary.colors.get(id) || new Map(), max, id === activeId,
        () => this.fillStats(reader, doc, panel), subCounts);
    }
    // All annotations, or with the filter the shown ones (as in the item pane)
    // As a row: the number stands in the column of the numbers above
    const total = doc.createElement("div");
    total.className = "bac-stat bac-total";
    const totalName = doc.createElement("span");
    totalName.className = "bac-stat-name";
    totalName.textContent = P.totalLabel(filtered);
    const totalN = doc.createElement("span");
    totalN.className = "bac-stat-n";
    totalN.textContent = String(totals.shown);
    total.append(totalName, totalN);
    body.append(total);
    if (filtered) {
      const line = P.othersText(summary, activeId);
      if (line) {
        const el = doc.createElement("div");
        el.className = "bac-menu-hint bac-others";
        el.textContent = line;
        body.append(el);
      }
    }
    const hint = SB.setting("statsSharedHint") !== false ? P.sharedColorsText(summary) : "";
    if (hint) {
      const h = doc.createElement("div");
      h.className = "bac-menu-hint bac-menu-warn";
      h.textContent = hint;
      body.append(h);
    }
    body.scrollTop = scrolled;
  },

  /**
   * Rows of the statistics for one profile: color, name, number, bar.
   * all: also labels without annotations (the document's profile).
   */
  appendStatRows(doc, panel, profile, counts, max, all, refill, subCounts) {
    const SB = this.SB;
    const showDesc = SB.descriptionsOn() && SB.setting("statsDescriptions") !== false;
    const order = profile.colors.map(c => c.color);
    const list = new Map(counts);
    if (all) {
      for (const entry of profile.standard ? profile.colors : SB.visibleColors(profile)) {
        if (!list.has(entry.color)) {
          list.set(entry.color, 0);
        }
      }
    }
    const rows = [...list.entries()].sort((a, b) => {
      const ia = order.indexOf(a[0]);
      const ib = order.indexOf(b[0]);
      if (ia >= 0 && ib >= 0) {
        return ia - ib;
      }
      if (ia >= 0 || ib >= 0) {
        return ia >= 0 ? -1 : 1;
      }
      return b[1] - a[1];
    });
    for (const [color, n] of rows) {
      const entry = profile.colors.find(c => c.color === color);
      const row = doc.createElement("div");
      row.className = "bac-stat" + (n ? "" : " bac-stat-zero");
      const dot = doc.createElement("span");
      dot.className = "bac-dot";
      dot.style.background = color;
      const name = doc.createElement("span");
      name.className = "bac-stat-name";
      const label = SB.listName(color, profile);
      name.textContent = label;
      if (entry && !SB.isVisible(entry)) {
        const hidden = doc.createElement("i");
        hidden.textContent = " (" + SB.S("statsHidden") + ")";
        name.append(hidden);
      }
      const count = doc.createElement("span");
      count.className = "bac-stat-n";
      count.textContent = String(n);
      const bar = doc.createElement("span");
      bar.className = "bac-bar";
      bar.style.background = color;
      bar.style.width = (n ? Math.max(4, Math.round(n / max * 100)) : 0) + "%";
      // Whole device pixels: with display scaling (e.g. 125 %) all bars keep the same height
      const dpr = doc.defaultView.devicePixelRatio || 1;
      bar.style.height = Math.max(2, Math.round(3 * dpr)) / dpr + "px";
      row.append(dot, name, count, bar);
      // A label and its subcategories (test.10: a dot in the color of the level before each subcategory)
      const tree = doc.createElement("div");
      tree.className = "bac-stat-tree";
      tree.append(row);
      // Subcategories: a triangle before the name opens them below the label
      const nodes = subCounts && entry ? SB.Subs.list(entry) : [];
      const open = nodes.length > 0 && SB.Subs.isOpen(entry);
      if (nodes.length) {
        const toggle = doc.createElement("button");
        toggle.className = "bac-stat-toggle";
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.setAttribute("aria-label", SB.S("subToggle", { label }));
        toggle.setAttribute("title", SB.S("subToggle", { label }));
        toggle.append(SB.Icons.make(doc, "chevron", 8));
        toggle.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          SB.Subs.setOpen([entry.id], !open).then(() => refill?.()).catch(err => SB.logError(err));
        });
        // Own column after the number (the color stays in front, the numbers stay in line)
        row.insertBefore(toggle, bar);
      }
      const desc = entry && SB.isVisible(entry) && SB.descriptionsOn() ? SB.shortDescription(entry.description) : "";
      if (desc && showDesc) {
        const d = doc.createElement("span");
        d.className = "bac-stat-desc";
        d.textContent = desc;
        row.insertBefore(d, bar);
      }
      else if (desc) {
        row.setAttribute("title", SB.tooltipText(label, entry.description));
      }
      else if (!entry && !SB.stockName(color)) {
        // Color code only here, not in the list
        row.setAttribute("title", label + " (" + color + ")");
      }
      panel.append(tree);
      if (open) {
        let hide = null;
        for (const node of nodes) {
          // Level 3 of a folded level-2 subcategory stays hidden (one state with the item pane)
          if (node.level === 2) {
            hide = node.children > 0 && !SB.Subs.isOpen(node) ? node.id : null;
          }
          else if (hide && node.parentId === hide) {
            continue;
          }
          const n2 = SB.Subs.total(subCounts, node);
          const sub = doc.createElement("div");
          sub.className = "bac-stat bac-stat-sub" + (n2 ? "" : " bac-stat-zero");
          sub.setAttribute("data-level", String(node.level));
          const subName = doc.createElement("span");
          subName.className = "bac-stat-name";
          const subDot = doc.createElement("span");
          subDot.className = "bac-stat-subdot";
          subDot.style.background = SB.Subs.levelColor(entry.color, node.level);
          // Level 2: the dot in the column of the label's square, the name flush with the label; level 3 indented
          const first = doc.createElement("span");
          first.className = "bac-stat-subcol";
          if (node.level === 2) {
            first.append(subDot);
            subName.append(doc.createTextNode(node.label));
          }
          else {
            subName.append(subDot, doc.createTextNode(node.label));
          }
          const subN = doc.createElement("span");
          subN.className = "bac-stat-n";
          subN.textContent = String(n2);
          sub.append(first, subName, subN);
          // Level 2 with children folds on the right, like the labels
          if (node.level === 2 && node.children > 0) {
            const nodeOpen = SB.Subs.isOpen(node);
            const t = doc.createElement("button");
            t.className = "bac-stat-toggle";
            t.setAttribute("aria-expanded", nodeOpen ? "true" : "false");
            t.setAttribute("aria-label", SB.S("subToggle", { label: node.label }));
            t.setAttribute("title", SB.S("subToggle", { label: node.label }));
            t.append(SB.Icons.make(doc, "chevron", 8));
            t.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              SB.Subs.setOpen([node.id], !nodeOpen).then(() => refill?.()).catch(err => SB.logError(err));
            });
            sub.append(t);
          }
          sub.setAttribute("title", SB.tooltipText(SB.Subs.pathText(node, entry, true) + " · " + n2, node.description));
          tree.append(sub);
        }
        // Annotations of the label without a subcategory
        const rest = n - nodes.filter(x => x.level === 2).reduce((sum, x) => sum + SB.Subs.total(subCounts, x), 0);
        const none = doc.createElement("div");
        none.className = "bac-stat bac-stat-sub" + (rest > 0 ? "" : " bac-stat-zero");
        none.setAttribute("data-level", "2");
        const noneName = doc.createElement("span");
        noneName.className = "bac-stat-name";
        const noneText = doc.createElement("i");
        noneText.textContent = SB.S("subNoneCount");
        noneName.append(noneText);
        const noneN = doc.createElement("span");
        noneN.className = "bac-stat-n";
        noneN.textContent = String(Math.max(0, rest));
        none.append(doc.createElement("span"), noneName, noneN);
        tree.append(none);
      }
    }
  },


  // -------------------------------------------------------------------
  // Sidebar: tooltips for the color filter
  // -------------------------------------------------------------------

  onSidebarHeader({ doc, params, append }) {
    if (!doc) {
      return;
    }
    this._safe(() => this.appendProfileChip(doc, params, append));
    if (this._sidebarPending) {
      return;
    }
    this._sidebarPending = true;
    this.SB.setTimeout(() => {
      this._sidebarPending = false;
      this._safe(() => this.labelSidebar(doc));
    }, 60);
  },

  // -------------------------------------------------------------------
  // Profile in the head of an annotation; profile tags hidden in its tags
  // -------------------------------------------------------------------

  /** Profile name for a list of tags ({ name } objects), or "" without a profile tag. */
  profileNameOfTags(tags) {
    const P = this.SB.Profiles;
    const tag = Array.from(tags || []).map(t => String(t && (t.name ?? t))).find(t => P.isProfileTag(t));
    if (!tag) {
      return "";
    }
    const id = P.idForTag(tag);
    return (id && P.name(id)) || tag.slice(P.prefix().length).trim();
  },

  /**
   * Label with the profile name. Full length while there is room; when the
   * sidebar is narrow it is shortened in the middle (“Literature Re…TCCM”):
   * the head shrinks with an ellipsis, the tail keeps its width.
   */
  makeChip(doc, name) {
    const chip = doc.createElement("span");
    chip.className = "bac-chip";
    this.setChipName(chip, name);
    return chip;
  },

  setChipName(chip, name) {
    const doc = chip.ownerDocument;
    const cut = name.length > 8 ? name.length - Math.min(6, Math.ceil(name.length / 3)) : name.length;
    const head = doc.createElement("span");
    head.className = "bac-chip-h";
    head.textContent = name.slice(0, cut);
    const tail = doc.createElement("span");
    tail.className = "bac-chip-t";
    tail.textContent = name.slice(cut);
    chip.replaceChildren(head, tail);
    chip.setAttribute("data-name", name);
    chip.setAttribute("title", this.SB.S("chipTip", { profile: name }));
    chip.setAttribute("aria-label", this.SB.S("chipTip", { profile: name }));
  },

  /** Path of the subcategory in the card head: tag icon and “Interview › Guide”, the whole path in the tooltip. */
  makeSubChip(doc, path) {
    const chip = doc.createElement("span");
    chip.className = "bac-subchip";
    chip.append(this.SB.Icons.make(doc, "tag", 12));
    chip.append(doc.createElement("span"));
    this.setSubChip(chip, path);
    return chip;
  },

  setSubChip(chip, path) {
    chip.lastChild.textContent = path.text;
    chip.setAttribute("data-path", path.full);
    const tip = this.SB.S("subChipTip", { path: path.full });
    chip.setAttribute("title", tip);
    chip.setAttribute("aria-label", tip);
  },

  /**
   * Small label with the profile name in the head of an annotation, through
   * the official interface. The sidebar cards also get it from markTags(),
   * in case the interface does not reach the plugin.
   */
  appendProfileChip() {
    // The sidebar cards get their label from markTags(), placed before the
    // icons of other plugins; the official event would put it after them.
  },

  /**
   * Watch the reader's document: profile label in the head of each sidebar
   * card and profile tags hidden in the tag lines (sidebar and annotation
   * popups). Only the display changes: the tags stay on the annotations, in
   * the tag filter and in the export. Zotero renders each tag as
   * <span class="tag">; the plugin marks these spans and puts its label into
   * the container for plugin content in the card head (.custom-sections).
   */
  watchTags(doc, reader) {
    const known = this._tagWatch.get(doc);
    if (known) {
      known.reader = reader || known.reader;
      return;
    }
    const main = Zotero.getMainWindow && Zotero.getMainWindow();
    if (!main || !doc.body) {
      return;
    }
    const rec = { reader, pending: false, observer: null };
    rec.observer = new main.MutationObserver(() => {
      // Zotero renders the card head anew on every change of an annotation
      // (each key typed in a comment) and drops the label: it is put back at
      // once, before the next paint, so it does not flicker. The own changes
      // are not reported back to the observer.
      this._safe(() => this.markChips(doc));
      rec.observer.takeRecords();
      if (rec.pending) {
        return;
      }
      rec.pending = true;
      this.SB.setTimeout(() => {
        rec.pending = false;
        this._safe(() => this.markTags(doc));
      }, 40);
    });
    rec.observer.observe(doc.body, { childList: true, subtree: true, characterData: true });
    this._tagWatch.set(doc, rec);
    this.ensureReaderStyle(doc);
    this.markTags(doc);
  },

  /** Show profile labels in the annotation heads and hide the profile tags (if set). */
  markTags(doc) {
    const P = this.SB.Profiles;
    const hide = P.enabled() && this.SB.setting("hideProfileTags") !== false;
    this.markChips(doc);
    this.markTagLines(doc, hide, this.subTagsOf(doc));
  },

  /** Tags of subcategories in a reader: they stand in the card head instead (U3). */
  subTagsOf(doc) {
    const out = new Set();
    const rec = this._tagWatch.get(doc);
    if (!this.SB.Subs.enabled() || !rec || !rec.reader) {
      return out;
    }
    for (const a of Array.from(BetterAnnotations.readerState(rec.reader)?.annotations || [])) {
      const hit = this.SB.Subs.ofAnnotation(rec.reader, a);
      if (hit) {
        out.add(hit.tag);
      }
    }
    return out;
  },

  /** Profile labels in the card heads (only changes what differs). */
  markChips(doc) {
    const P = this.SB.Profiles;
    const Subs = this.SB.Subs;
    const rec = this._tagWatch.get(doc);
    const enabled = P.enabled();
    const subsOn = Subs.enabled();
    const names = new Map();
    const paths = new Map();
    if ((enabled || subsOn) && rec && rec.reader) {
      for (const a of Array.from(BetterAnnotations.readerState(rec.reader)?.annotations || [])) {
        if (enabled) {
          names.set(String(a.id), this.profileNameOfTags(a.tags));
        }
        const hit = subsOn ? Subs.ofAnnotation(rec.reader, a) : null;
        if (hit) {
          paths.set(String(a.id), { text: Subs.pathText(hit.node), full: Subs.pathText(hit.node, hit.entry, true) });
        }
      }
    }
    for (const card of doc.querySelectorAll("[data-sidebar-annotation-id]")) {
      const box = card.querySelector("header .custom-sections");
      if (!box) {
        continue;
      }
      const id = card.getAttribute("data-sidebar-annotation-id");
      const name = names.get(id) || "";
      const path = paths.get(id) || null;
      const chips = Array.from(box.querySelectorAll(".bac-chip"));
      const header = box.closest("header");
      // Subcategory: its path before the profile label (U3)
      const subChips = Array.from(box.querySelectorAll(".bac-subchip"));
      let subChip = subChips[0] || null;
      subChips.slice(1).forEach(c => c.remove());
      if (!path) {
        subChip?.remove();
        subChip = null;
      }
      else if (!subChip) {
        subChip = this.makeSubChip(doc, path);
      }
      else if (subChip.getAttribute("data-path") !== path.full) {
        this.setSubChip(subChip, path);
      }
      if (subChip && box.firstChild !== subChip) {
        box.prepend(subChip);
      }
      if (!name) {
        chips.forEach(c => c.remove());
        if (subChip) {
          if (header && !header.hasAttribute("data-bac-chip")) {
            header.setAttribute("data-bac-chip", "");
          }
        }
        else {
          header?.removeAttribute("data-bac-chip");
        }
        continue;
      }
      // The head of the card gives the space between page and icons to the label
      if (header && !header.hasAttribute("data-bac-chip")) {
        header.setAttribute("data-bac-chip", "");
      }
      let chip = chips[0];
      chips.slice(1).forEach(c => c.remove());
      if (!chip) {
        chip = this.makeChip(doc, name);
      }
      else if (chip.getAttribute("data-name") !== name) {
        this.setChipName(chip, name);
      }
      // Left of the icons of other plugins, after the path of the subcategory
      const before = subChip ? subChip.nextSibling : box.firstChild;
      if (before !== chip) {
        box.insertBefore(chip, before);
      }
    }
  },

  /** Profile tags hidden in the tag lines. */
  markTagLines(doc, hide, subTags) {
    const P = this.SB.Profiles;
    const placeholder = this.SB.S("readerAddTags");
    for (const box of doc.querySelectorAll(".tags")) {
      if (box.closest(".selector")) {
        continue; // the tag filter at the bottom of the sidebar stays as it is
      }
      const spans = Array.from(box.querySelectorAll(":scope > span.tag"));
      let lastVisible = null;
      let hidden = 0;
      for (const span of spans) {
        const text = (span.textContent || "").trim();
        const off = (hide && P.isProfileTag(text)) || (!!subTags && subTags.has(text));
        span.toggleAttribute("data-bac-hidden", off);
        if (off) {
          hidden++;
        }
        else {
          lastVisible = span;
        }
      }
      // No comma after the last visible tag; attributes change only where they
      // differ, so the observer is not woken up again by the plugin itself
      for (const span of spans) {
        span.toggleAttribute("data-bac-last", !!hidden && span === lastVisible);
      }
      // Only profile tags: like an annotation without tags. The line appears
      // with Zotero's prompt only while the annotation is selected (CSS).
      box.toggleAttribute("data-bac-only", !!hidden && !lastVisible);
      if (hidden && !lastVisible && box.getAttribute("data-bac-placeholder") !== placeholder) {
        box.setAttribute("data-bac-placeholder", placeholder);
      }
    }
  },

  /** After a setting changed: mark the tags in all watched readers again. */
  refreshTagMarks() {
    for (const reader of this.SB.Profiles.openReaders()) {
      try {
        const doc = reader._iframeWindow && reader._iframeWindow.document;
        if (!doc || !doc.body) {
          continue;
        }
        if (this.SB.Profiles.enabled() || this.SB.Subs.enabled()) {
          this.watchTags(doc, reader);
        }
        if (this._tagWatch.has(doc)) {
          this.markTags(doc);
          if (!this.SB.Profiles.enabled()) {
            doc.querySelectorAll(".bac-chip").forEach(el => el.remove());
          }
          if (!this.SB.Subs.enabled()) {
            doc.querySelectorAll(".bac-subchip").forEach(el => el.remove());
          }
        }
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  // -------------------------------------------------------------------
  // Drag a color from the item pane onto annotations
  // -------------------------------------------------------------------

  DRAG_TYPE: "application/x-better-annotations-color",

  /**
   * Start of a drag in the item pane or the separate window. While it lasts,
   * the reader's documents (sidebar and view frames) accept the color:
   * dropped on an annotation (card in the sidebar or highlight in a PDF) it
   * recolors the annotation, or all selected annotations if it is one of
   * them; dropped on selected text it creates an annotation in this color.
   */
  startColorDrag(reader, color, event, label, profileId, subId) {
    this.endColorDrag();
    const doc = reader._iframeWindow && reader._iframeWindow.document;
    if (!doc) {
      return false;
    }
    const source = event.target.ownerDocument;
    const drag = { reader, color, profileId: profileId || null, subId: subId || undefined, label: label || color, docs: [], seen: new Set(), source,
      target: null, overlay: null, listeners: [], ghosts: new Map(), last: Date.now() };
    const on = (d, type, fn) => {
      d.addEventListener(type, fn, true);
      drag.listeners.push(() => d.removeEventListener(type, fn, true));
    };
    drag.on = on;
    // Own picture under the pointer, opaque, in whichever document the pointer is
    this.watchDragDoc(drag, source, false);
    this.attachDragDocs(drag);
    this._drag = drag;
    this.ensureReaderStyle(doc);
    return true;
  },

  /**
   * Documents of the reader that accept the color. Collected again whenever
   * the pointer enters a document: a view that the reader created or loaded
   * again after the drag began (another page mode, a second view, a reload)
   * would otherwise not react to the drag at all.
   */
  attachDragDocs(drag) {
    const doc = drag.reader._iframeWindow && drag.reader._iframeWindow.document;
    if (!doc) {
      this.SB.log("drag: reader document missing");
      return;
    }
    for (const d of this.outsideDocs(doc)) {
      if (d !== drag.source && !drag.seen.has(d)) {
        drag.docs.push(d);
        this.watchDragDoc(drag, d, true);
      }
    }
  },

  watchDragDoc(drag, d, target) {
    if (drag.seen.has(d)) {
      return;
    }
    drag.seen.add(d);
    const on = drag.on;
    on(d, "dragenter", () => this._safe(() => this.attachDragDocs(drag)));
    on(d, "dragover", e => this._safe(() => {
      drag.last = Date.now();
      this.moveGhost(drag, d, e.clientX, e.clientY);
    }));
    // Ends the drag even if the dragged row was rebuilt meanwhile
    on(d, "dragend", () => this.SB.setTimeout(() => this._drag === drag && this.endColorDrag(), 0));
    if (!target) {
      return;
    }
    on(d, "dragover", e => this._safe(() => this.onColorDragOver(drag, e)));
    on(d, "dragleave", e => this._safe(() => {
      if (!e.relatedTarget || e.relatedTarget.ownerDocument !== d) {
        this.setDropTarget(drag, null);
      }
    }));
    on(d, "drop", e => this._safe(() => this.onColorDrop(drag, e)));
  },

  /** Picture of the dragged color: color and label, opaque (system drag images are translucent). */
  moveGhost(drag, doc, x, y) {
    let ghost = drag.ghosts.get(doc);
    if (!ghost) {
      ghost = doc.createElementNS("http://www.w3.org/1999/xhtml", "div");
      ghost.style.cssText = "position:fixed;z-index:2147483647;pointer-events:none;display:flex;align-items:center;gap:6px;"
        + "padding:3px 8px;border-radius:5px;font:calc(12px * var(--bac-fs, 1)) system-ui,-apple-system,'Segoe UI',sans-serif;white-space:nowrap;"
        + "background:Canvas;color:CanvasText;border:1px solid var(--fill-quinary, GrayText);box-shadow:" + this.SB.Design.UI.tip + ";";
      const dot = doc.createElementNS("http://www.w3.org/1999/xhtml", "span");
      dot.style.cssText = "width:10px;height:10px;border-radius:3.5px;flex:none;box-shadow:inset 0 0 0 1px " + this.SB.Design.UI.swatchLine + ";background:" + drag.color;
      const text = doc.createElementNS("http://www.w3.org/1999/xhtml", "span");
      text.textContent = drag.label;
      ghost.append(dot, text);
      (doc.body || doc.documentElement).append(ghost);
      drag.ghosts.set(doc, ghost);
    }
    for (const [d, g] of drag.ghosts) {
      g.style.display = d === doc ? "flex" : "none";
    }
    ghost.style.left = (x + 14) + "px";
    ghost.style.top = (y + 10) + "px";
  },

  /** Draws the picture at once at the start of a drag (before the first dragover). */
  moveGhostAt(e) {
    const drag = this._drag;
    if (drag && e && e.target && e.target.ownerDocument) {
      this._safe(() => this.moveGhost(drag, e.target.ownerDocument, e.clientX, e.clientY));
    }
  },

  /** Is a color being dragged right now? (Ends by itself if the drag got lost.) */
  dragging() {
    return !!this._drag && Date.now() - this._drag.last < 4000;
  },

  endColorDrag() {
    const drag = this._drag;
    this._drag = null;
    if (!drag) {
      return;
    }
    // The lists skipped rebuilding during the drag
    this.SB.setTimeout(() => this.SB.Panel?.refreshAll?.(), 50);
    for (const g of drag.ghosts.values()) {
      try {
        g.remove();
      }
      catch (e) {}
    }
    this.setDropTarget(drag, null);
    for (const off of drag.listeners) {
      try {
        off();
      }
      catch (e) {}
    }
  },

  isColorDrag(e) {
    try {
      return !!this._drag && Array.from(e.dataTransfer.types || []).includes(this.DRAG_TYPE);
    }
    catch (ex) {
      return false;
    }
  },

  onColorDragOver(drag, e) {
    if (!this.isColorDrag(e)) {
      return;
    }
    const target = this.dropTargetAt(drag.reader, e);
    this.setDropTarget(drag, target);
    if (target) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    }
    else {
      e.dataTransfer.dropEffect = "none";
    }
  },

  onColorDrop(drag, e) {
    if (!this.isColorDrag(e)) {
      return;
    }
    // What was marked during the drag: the PDF view handles “drop” before
    // the plugin and may clear the text selection or change the state
    const target = drag.target || this.dropTargetAt(drag.reader, e);
    this.setDropTarget(drag, null);
    this.SB.log("drop: " + (target ? (target.ids ? "annotations " + target.ids.join(",") : "selected text") : "no target"));
    this.SB.setTimeout(() => this._drag === drag && this.endColorDrag(), 0);
    if (!target) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    if (target.annotation) {
      this.createAnnotation(drag.reader, target.annotation, drag.color, drag.profileId, drag.subId);
    }
    else if (target.ids) {
      // A subcategory sets it; a color keeps the subcategory with the same name (U4)
      this.setAnnotationColor(drag.reader, target.ids, drag.color, drag.profileId, drag.subId);
    }
  },

  /**
   * What is under the pointer: { ids, el } for annotations (sidebar card or
   * PDF highlight), { annotation, rects } for selected text, or null.
   */
  dropTargetAt(reader, e) {
    const state = BetterAnnotations.readerState(reader);
    if (!state || state.readOnly) {
      return null;
    }
    const annotations = Array.from(state.annotations || []);
    const editable = id => annotations.some(a => String(a.id) === id && !a.readOnly);
    const withSelection = (id) => {
      const selected = Array.from(state.selectedAnnotationIDs || []).map(String);
      return selected.includes(id) ? selected.filter(editable) : [id];
    };
    // Card in the sidebar (or an annotation popup)
    const card = e.target && e.target.closest ? e.target.closest("[data-sidebar-annotation-id]") : null;
    if (card) {
      const id = card.getAttribute("data-sidebar-annotation-id");
      return editable(id) ? { ids: withSelection(id), el: card } : null;
    }
    const doc = e.target && e.target.ownerDocument;
    if (!doc) {
      return null;
    }
    // Annotation in a PDF page: the view's own hit test, else the plugin's
    const hit = this.viewAnnotationAt(reader, doc, e) || this.pdfAnnotationAt(doc, annotations, e.clientX, e.clientY);
    if (hit) {
      const id = String(hit.annotation.id);
      return editable(id) ? { ids: withSelection(id), rects: hit.rects, doc } : null;
    }
    // Selected text (its popup is shown)
    const sel = doc.defaultView && doc.defaultView.getSelection && doc.defaultView.getSelection();
    if (sel && !sel.isCollapsed && sel.rangeCount) {
      const rects = Array.from(sel.getRangeAt(0).getClientRects());
      const inside = rects.some(r => e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2);
      const snap = inside ? this.selectionSnapshot(reader) : null;
      if (snap && snap.annotation) {
        // Mark it like a highlight: the rectangles the reader would save (the
        // rectangles of the text layer do not match the glyphs)
        const pos = snap.annotation.position || {};
        let marks = [];
        if (Array.isArray(pos.rects) && Number.isInteger(pos.pageIndex)) {
          marks = this.pdfScreenRects(doc, pos.pageIndex, pos.rects);
          if (Array.isArray(pos.nextPageRects)) {
            marks = marks.concat(this.pdfScreenRects(doc, pos.pageIndex + 1, pos.nextPageRects));
          }
        }
        return { annotation: snap.annotation, rects: marks.length ? marks : rects.map(r => [r.left, r.top, r.right, r.bottom]), doc };
      }
    }
    return null;
  },

  /** The reader's view (PDF, EPUB, snapshot) that shows `doc`. */
  viewForDoc(reader, doc) {
    const internal = reader._internalReader;
    for (const view of [internal && internal._primaryView, internal && internal._secondaryView]) {
      try {
        const vdoc = view && view._iframeWindow && view._iframeWindow.document;
        if (vdoc && Components.utils.unwaiveXrays(vdoc) === Components.utils.unwaiveXrays(doc)) {
          return view;
        }
      }
      catch (e) {}
    }
    return null;
  },

  /**
   * Annotation under the pointer through the PDF view itself, as it selects
   * annotations on a click (pointerEventToPosition, getSelectableAnnotations).
   */
  viewAnnotationAt(reader, doc, e) {
    const view = this.viewForDoc(reader, doc);
    if (!view || typeof view.pointerEventToPosition !== "function" || typeof view.getSelectableAnnotations !== "function") {
      return null;
    }
    const position = view.pointerEventToPosition(e);
    const list = position ? view.getSelectableAnnotations(position) : null;
    const annotation = list && list[0];
    if (!annotation) {
      return null;
    }
    const pos = annotation.position || {};
    const rects = Array.from(pos.rects || []).map(r => Array.from(r));
    let marks = this.pdfScreenRects(doc, pos.pageIndex, rects);
    if (pos.nextPageRects) {
      marks = marks.concat(this.pdfScreenRects(doc, pos.pageIndex + 1, Array.from(pos.nextPageRects).map(r => Array.from(r))));
    }
    if (!marks.length && pos.paths) {
      // Ink: frame of the paths
      const pts = Array.from(pos.paths).flatMap(p => Array.from(p));
      const xs = pts.filter((v, i) => i % 2 === 0);
      const ys = pts.filter((v, i) => i % 2 === 1);
      if (xs.length) {
        marks = this.pdfScreenRects(doc, pos.pageIndex, [[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]]);
      }
    }
    return { annotation, rects: marks };
  },

  /** Page of pdf.js: its view and the rectangle of its div on screen. */
  pdfPage(doc, pageIndex) {
    const win = doc.defaultView;
    const app = win && (win.wrappedJSObject || win).PDFViewerApplication;
    const page = app && app.pdfViewer && app.pdfViewer._pages && app.pdfViewer._pages[pageIndex];
    return page && page.div && page.viewport ? { page, box: page.div.getBoundingClientRect() } : null;
  },

  pdfScreenRects(doc, pageIndex, rects) {
    const p = this.pdfPage(doc, pageIndex);
    if (!p) {
      return [];
    }
    return rects.map(r => this.toScreenRect(p.page.viewport, p.box, r));
  },

  /**
   * PDF rectangle → rectangle on screen. Computed here with the matrix of the
   * viewport: pdf.js may not read arrays of the plugin (“Permission denied to
   * access property 0” in convertToViewportRectangle).
   */
  toScreenRect(viewport, box, r) {
    const [a, b, c, d, e, f] = Array.from(viewport.transform).map(Number);
    const pt = (x, y) => [a * x + c * y + e, b * x + d * y + f];
    const p1 = pt(Number(r[0]), Number(r[1]));
    const p2 = pt(Number(r[2]), Number(r[3]));
    return [box.left + Math.min(p1[0], p2[0]), box.top + Math.min(p1[1], p2[1]),
      box.left + Math.max(p1[0], p2[0]), box.top + Math.max(p1[1], p2[1])];
  },

  /** Annotation of a PDF page under a point of the view (pdf.js), with its rectangles on screen. */
  pdfAnnotationAt(doc, annotations, x, y) {
    const win = doc.defaultView;
    const app = win && (win.wrappedJSObject || win).PDFViewerApplication;
    // Like the reader: any element under the point that belongs to a page
    const pageEl = Array.from(doc.elementsFromPoint(x, y)).map(el => el.closest && el.closest(".page")).find(Boolean);
    if (!app || !app.pdfViewer || !pageEl) {
      return null;
    }
    const pages = Array.from(app.pdfViewer._pages || []);
    const pageIndex = pages.findIndex(pv => pv.div && Components.utils.unwaiveXrays(pv.div) === Components.utils.unwaiveXrays(pageEl));
    const pageView = pages[pageIndex];
    if (!pageView || !pageView.viewport) {
      return null;
    }
    const box = pageView.div.getBoundingClientRect();
    const viewport = pageView.viewport;
    // Inverse of the viewport matrix (no call into pdf.js with values of the plugin)
    const [ta, tb, tc, td, te, tf] = Array.from(viewport.transform).map(Number);
    const det = ta * td - tb * tc;
    const vx = x - box.left - te;
    const vy = y - box.top - tf;
    const px = (td * vx - tc * vy) / det;
    const py = (-tb * vx + ta * vy) / det;
    let best = null;
    for (const a of annotations) {
      const pos = a.position || {};
      let rects = null;
      if (pos.pageIndex === pageIndex) {
        rects = pos.rects;
      }
      else if (pos.pageIndex === pageIndex - 1 && pos.nextPageRects) {
        rects = pos.nextPageRects;
      }
      if (!rects && pos.pageIndex === pageIndex && pos.paths) {
        // Ink: bounding box of the paths
        const pts = Array.from(pos.paths).flatMap(p => Array.from(p));
        const xs = pts.filter((v, i) => i % 2 === 0);
        const ys = pts.filter((v, i) => i % 2 === 1);
        if (xs.length) {
          rects = [[Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]];
        }
      }
      if (!rects) {
        continue;
      }
      rects = Array.from(rects).map(r => Array.from(r));
      const tol = 2;
      const inside = rects.some(r => px >= Math.min(r[0], r[2]) - tol && px <= Math.max(r[0], r[2]) + tol
        && py >= Math.min(r[1], r[3]) - tol && py <= Math.max(r[1], r[3]) + tol);
      if (!inside) {
        continue;
      }
      // The smallest annotation wins (a note on top of a large image area)
      const area = rects.reduce((s, r) => s + Math.abs((r[2] - r[0]) * (r[3] - r[1])), 0);
      if (!best || area < best.area) {
        best = { annotation: a, area, rects };
      }
    }
    if (!best) {
      return null;
    }
    const screen = best.rects.map(r => this.toScreenRect(viewport, box, r));
    return { annotation: best.annotation, rects: screen };
  },

  /** Mark the target under the pointer: outline of the card or of the highlight. */
  setDropTarget(drag, target) {
    const key = target ? (target.el ? "el" : "") + JSON.stringify(target.ids || target.rects) : null;
    if (key === drag.key) {
      return;
    }
    drag.key = key;
    if (drag.target && drag.target.el) {
      drag.target.el.removeAttribute("data-bac-drop");
    }
    if (drag.overlay) {
      drag.overlay.remove();
      drag.overlay = null;
    }
    drag.target = target;
    if (!target) {
      return;
    }
    if (target.el) {
      target.el.setAttribute("data-bac-drop", "");
      target.el.style.setProperty("--bac-drop-color", drag.color);
      return;
    }
    const doc = target.doc;
    const layer = doc.createElement("div");
    layer.setAttribute("data-bac-drop-layer", "");
    layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647;";
    for (const r of target.rects || []) {
      const box = doc.createElement("div");
      box.style.cssText = "position:fixed;box-sizing:border-box;border-radius:2px;pointer-events:none;"
        + "left:" + (r[0] - 2) + "px;top:" + (r[1] - 2) + "px;width:" + (r[2] - r[0] + 4) + "px;height:" + (r[3] - r[1] + 4) + "px;"
        + "outline:2px solid " + drag.color + ";background:" + drag.color + "40;";
      layer.append(box);
    }
    (doc.body || doc.documentElement).append(layer);
    drag.overlay = layer;
  },

  labelSidebar(doc) {
    const reader = this.SB.Profiles.openReaders().find((r) => {
      try {
        return r._iframeWindow && r._iframeWindow.document === doc;
      }
      catch (e) {
        return false;
      }
    });
    const profile = reader ? this.SB.Profiles.profileForReader(reader) : this.SB.Store.getActive();
    if (profile.standard) {
      return;
    }
    const map = new Map(profile.colors.filter(c => c.label && c.label.trim()).map((c) => {
      return [c.color, this.SB.tooltipText(c.label.trim(), c.description)];
    }));
    for (const el of doc.querySelectorAll(".selector button, .selector .color")) {
      const c = this.colorOf(el);
      if (c && map.has(c)) {
        el.setAttribute("title", map.get(c));
      }
    }
  },
};

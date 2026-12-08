/* Better Annotations – annotations in the reader's sidebar
 *
 * Phase 4 of beta.3 (decisions E8, E10 of 2026-12-02):
 * - number of lines of text and comment (1 to 5, Zotero shows 3), full text of
 *   the selected annotation;
 * - comments and tags hidden in all annotations but the selected one, with two
 *   buttons next to Zotero's search and entries in the context menu;
 * - a preview of the whole annotation after the pointer rests on it
 *   (“dwell” of the design system, 1000 ms), when something is cut or hidden;
 * - a click on an annotation scrolls only when it is not in view, and then
 *   only in the reading direction (vertical, or horizontal in Zotero's
 *   horizontal scrolling).
 * All settings are global (Appearance → Annotations).
 */

/* global Zotero, BetterAnnotations */

BetterAnnotations.Sidebar = {
  DWELL: 1000, // design system: “dwell”, the wait of large previews (E8); General → Timing (advanced)
  _docs: new Set(),
  _views: new Set(),
  // Marks the views this load wrapped; a wrapper of an earlier load is replaced
  _navToken: "n" + Date.now().toString(36),
  _preview: null,

  get SB() {
    return BetterAnnotations;
  },

  _safe(fn) {
    try {
      return fn();
    }
    catch (e) {
      this.SB.logError(e);
      return undefined;
    }
  },

  /** Wait before the preview appears, in ms. */
  dwell() {
    const v = parseInt(this.SB.setting("previewDelay"), 10);
    return Number.isFinite(v) ? v : this.DWELL;
  },

  /** Called with the reader scan (every second): new readers, new views. */
  scan() {
    for (const reader of this.SB.Profiles.openReaders()) {
      this._safe(() => {
        const doc = reader._iframeWindow && reader._iframeWindow.document;
        if (doc && doc.body) {
          this.prepare(reader, doc);
          // Also here (only writes when the style differs): a change that reached no reader shows within a second
          this.updateStyle(doc);
        }
        this.patchNavigate(reader);
      });
    }
  },

  /**
   * A setting changed: style and buttons of all readers, at once.
   * Fixed in beta.4: the documents of closed reader tabs are “dead objects”
   * that throw on every access; the old test threw outside the try, so after
   * one closed tab no reader got the new style until a document was opened
   * again. Dead documents are now dropped first, and the open readers are
   * asked anew, so that none is missed.
   */
  refresh() {
    for (const doc of [...this._docs]) {
      if (!this.SB.alive(doc)) {
        this._docs.delete(doc);
      }
    }
    for (const reader of this.SB.Profiles.openReaders()) {
      this._safe(() => {
        const doc = reader._iframeWindow && reader._iframeWindow.document;
        if (doc && doc.body) {
          this.prepare(reader, doc);
          this.updateStyle(doc);
        }
      });
    }
    for (const doc of [...this._docs]) {
      this._safe(() => {
        this.updateStyle(doc);
        this.updateButtons(doc);
      });
    }
  },

  shutdown() {
    this.hidePreview();
    for (const doc of this._docs) {
      if (!this.SB.alive(doc)) {
        continue;
      }
      this._safe(() => {
        const rec = doc._bacSidebar;
        if (rec) {
          rec.observer && rec.observer.disconnect();
          doc.removeEventListener("mouseover", rec.over, true);
          doc.removeEventListener("mousedown", rec.down, true);
          doc.removeEventListener("scroll", rec.scroll, true);
          doc.removeEventListener("keydown", rec.down, true);
          rec.scheme && rec.scheme.removeEventListener("change", rec.onScheme);
        }
        doc._bacSidebar?.follow?.stop();
        doc._bacSidebar?.selectorObserver?.disconnect();
        doc.querySelector(".bac-selector-strip")?.remove();
        doc.querySelector(".selector[data-bac-folded]")?.removeAttribute("data-bac-folded");
        doc._bacSidebar = null;
        for (const el of doc.querySelectorAll("#bac-sidebar-style, .bac-side-tools, .bac-preview")) {
          el.remove();
        }
      });
    }
    this._docs.clear();
    for (const view of [...this._views]) {
      if (view.__bacNavigate) {
        view.navigate = view.__bacNavigate;
        view.__bacNavigate = null;
        view.__bacNavigateToken = null;
      }
    }
    this._views.clear();
  },

  // -------------------------------------------------------------------
  // Style and buttons in a reader document
  // -------------------------------------------------------------------

  prepare(reader, doc) {
    if (!doc._bacSidebar) {
      const rec = {
        reader,
        over: e => this._safe(() => this.onOver(doc, e)),
        down: () => this.hidePreview(),
        scroll: () => this.hidePreview(),
        observer: null,
      };
      doc._bacSidebar = rec;
      // Light and dark mode: the strip above colors and tags takes the new surface of that area
      try {
        rec.scheme = doc.defaultView.matchMedia("(prefers-color-scheme: dark)");
        rec.onScheme = () => doc.defaultView.requestAnimationFrame(() => this._safe(() => this.updateSelectorFold(doc)));
        rec.scheme.addEventListener("change", rec.onScheme);
      }
      catch (e) {}
      doc.addEventListener("mouseover", rec.over, true);
      doc.addEventListener("mousedown", rec.down, true);
      doc.addEventListener("keydown", rec.down, true);
      doc.addEventListener("scroll", rec.scroll, true);
      this._docs.add(doc);
      this.updateStyle(doc);
    }
    doc._bacSidebar.reader = reader;
    this.updateButtons(doc);
  },

  updateStyle(doc) {
    const SB = this.SB;
    const clampOf = key => Math.max(1, Math.min(5, parseInt(SB.setting(key), 10) || 3));
    const lines = clampOf("sidebarLines");
    const commentLines = clampOf("sidebarCommentLines");
    const UI = SB.Design.UI;
    // Own numbers of lines only with “Custom”; otherwise Zotero's 3 lines stay untouched
    const custom = SB.setting("sidebarLinesCustom") === true;
    let css = custom ? `
/* Lines of the text and of the comment of an annotation that is not expanded (Zotero: 3 each) */
#annotationsView .annotation .preview > .text .expandable-editor:not(.expanded) .content { -webkit-line-clamp: ${lines}; }
#annotationsView .annotation .preview > .comment .expandable-editor:not(.expanded) .content { -webkit-line-clamp: ${commentLines}; }` : "";
    css += `
/* Buttons before Zotero's search: Zotero's own .toolbar-button (size, colors, hover, pressed, focus ring);
   no gap, as between the view buttons on the left, and none before the search (it has its own padding) */
.sidebar-toolbar .bac-side-tools { display: flex; margin-inline-start: auto; }
.sidebar-toolbar .bac-side-tools[hidden] { display: none; }
.sidebar-toolbar .bac-side-tools > [hidden] { display: none !important; }
/* Colors and tags at the bottom: a strip above them folds them (test.9, 3.4; test.12: 16 px, the surface of the area of colors and tags) */
.bac-selector-strip { -moz-appearance: none; appearance: none; display: flex; align-items: center; justify-content: center;
  width: 100%; height: 16px; margin: 0; padding: 0; border: 0; border-top: 1px solid var(--fill-quinary, rgba(127,127,127,.3));
  background: transparent; color: var(--fill-secondary, GrayText); cursor: default; flex: none; }
.bac-selector-strip:hover { background-image: linear-gradient(var(--fill-quinary, rgba(127,127,127,.15)), var(--fill-quinary, rgba(127,127,127,.15))); }
.bac-selector-strip[data-bac-folded] { color: var(--fill-primary, CanvasText); }
.bac-selector-strip:focus-visible { outline: 2px solid ${UI.accent}; outline-offset: -2px; }
.bac-selector-strip > svg { transition: transform .12s; }
.bac-selector-strip[data-bac-folded] > svg { transform: rotate(180deg); }
.selector[data-bac-folded] { display: none !important; }
/* Folded with an active color filter: a warning sign before the arrow, as in the hints of the item pane */
.bac-selector-strip > .bac-strip-warn { margin-inline-end: 4px; font-size: 11px; line-height: 1; color: var(--accent-orange, #d97706); }
#sidebarContainer .sidebar-toolbar > .bac-side-tools + .end { margin-left: 0; margin-right: 0; }
/* Preview of a whole annotation (dwell on an annotation in the sidebar) */
.bac-preview { position: fixed; z-index: 2147483647; pointer-events: none; box-sizing: border-box; width: max-content; max-width: min(440px, calc(100vw - 16px));
  padding: 6px 10px 8px; border-radius: 6px; font: calc(12px * var(--bac-fs, 1))/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
  background-color: Canvas; background-image: linear-gradient(var(--material-menu, Canvas), var(--material-menu, Canvas));
  color: var(--fill-primary, CanvasText); border: var(--material-border-quarternary, 1px solid rgba(127,127,127,.35)); box-shadow: ${UI.tip}; }
/* Head (beta.4): square, label with path, page. The path wraps only between levels, the page never wraps */
.bac-preview-head { display: flex; align-items: flex-start; gap: 6px; margin-bottom: 4px; }
.bac-preview-dot { flex: none; width: 10px; height: 10px; margin-top: calc((1.4em - 10px) / 2); border-radius: 3.5px; box-sizing: border-box; box-shadow: inset 0 0 0 1px ${UI.swatchLine}; }
.bac-preview-title { flex: 1 1 auto; min-width: 0; }
.bac-preview-name, .bac-preview-seg { white-space: nowrap; }
.bac-preview-name { font-weight: 600; }
.bac-preview-long { white-space: normal; overflow-wrap: anywhere; }
.bac-preview-page { flex: none; margin-inline-start: auto; padding-inline-start: 8px; white-space: nowrap; color: var(--fill-secondary, GrayText); }
/* Text, comment and tags flush with the text of the head (10 px square + 6 px); the color bar starts below the
   middle of the square and runs down along the text (test.9, 3.1) */
.bac-preview-text { white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 14; overflow: hidden;
  margin-inline-start: 16px; }
.bac-preview-bar { position: absolute; inset-inline-start: 14px; width: 2px; border-radius: 1px; background: var(--bac-preview-color, GrayText); }
/* Comment and tags: each below a line, with the icon of the sidebar buttons in front (as in Zotero's card: text, line, comment) */
/* beta.4: the icon stands flush left like the square of the head; comment and tags start where the text starts
   (12 px icon + 4 px = the 10 px square + 6 px of the head) */
.bac-preview-row { display: flex; align-items: flex-start; gap: 4px; margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--fill-quinary, rgba(127,127,127,.3)); }
.bac-preview-row > svg { flex: none; width: 12px; height: 12px; margin-top: calc((1.4em - 12px) / 2); color: var(--fill-secondary, GrayText); }
.bac-preview-row > div { min-width: 0; }
.bac-preview-comment { white-space: pre-wrap; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 8; overflow: hidden; }
.bac-preview-tags { color: var(--fill-secondary, GrayText); overflow-wrap: anywhere; }
`;
    // The frame of the selected annotation in the accent color of the plugin (design system 1.2),
    // as strong as Zotero's (its blue at 50 %)
    css += `#annotationsView .annotation.selected { outline-color: color-mix(in srgb, var(--bac-hl, ${UI.accent}) 50%, transparent) !important; }
`;
    if (SB.setting("sidebarOutlineSelected") !== false) {
      css += `/* The selected annotation keeps its background; the frame marks it */
#annotationsView .annotation.selected { background: var(--material-background) !important; }
`;
    }
    if (SB.setting("sidebarExpandSelected") !== false) {
      // Stronger than the own numbers of lines above (beta.4): those rules are more specific, and a clamp on a block
      // left a gap of the hidden lines in the selected annotation
      css += `/* The selected annotation shows its whole text and comment */
#annotationsView .annotation.selected .preview > .text .expandable-editor .content,
#annotationsView .annotation.selected .preview > .comment .expandable-editor .content,
#annotationsView .annotation.selected .expandable-editor .content { display: block !important; -webkit-line-clamp: unset !important; -webkit-box-orient: unset !important; max-height: none !important; }
`;
    }
    // A text or comment that Zotero opens (editing, a comment of the selected annotation) is never clamped by the plugin
    css += `#annotationsView .annotation .expandable-editor.expanded .content { -webkit-line-clamp: unset !important; }
`;
    if (SB.setting("sidebarHideComments") === true) {
      css += "#annotationsView .annotation:not(.selected) .preview > .comment { display: none; }\n";
    }
    if (SB.setting("sidebarHideTags") === true) {
      css += "#annotationsView .annotation:not(.selected) .preview > .tags { display: none; }\n";
    }
    SB.Reader.ensureAccentStyle(doc);
    let style = doc.getElementById("bac-sidebar-style");
    if (!style) {
      style = doc.createElement("style");
      style.id = "bac-sidebar-style";
      (doc.head || doc.documentElement).append(style);
    }
    if (style.textContent !== css) {
      style.textContent = css;
    }
  },

  /**
   * Two buttons before Zotero's search in the sidebar: hide comments, hide
   * tags. Only with the list of annotations; Zotero renders the bar anew,
   * so the buttons are placed again when they are lost.
   */
  updateButtons(doc) {
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const bar = doc.querySelector(".sidebar-toolbar");
    const end = bar && bar.querySelector(":scope > .end");
    if (!bar || !end) {
      return;
    }
    let box = bar.querySelector(":scope > .bac-side-tools");
    if (!box) {
      box = doc.createElement("div");
      box.className = "bac-side-tools";
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", S("pluginName"));
      const make = (key, icon, label) => {
        const btn = doc.createElement("button");
        // Zotero's class for the buttons of the reader's toolbars
        btn.className = "toolbar-button bac-side-btn";
        btn.dataset.bacKey = key;
        btn.setAttribute("aria-label", label);
        btn.setAttribute("title", label);
        btn.append(SB.Icons.make(doc, icon, 20, 1.25));
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          const done = SB.Store.setSetting(key, SB.setting(key) !== true).catch(err => SB.logError(err));
          // The value is in memory at once; the file is written afterwards. Show the change now, not after saving.
          this.refresh();
          done.then(() => this.refresh());
        });
        return btn;
      };
      box.append(
        make("sidebarHideComments", "comment-off", S("sideHideComments")),
        make("sidebarHideTags", "tag-off", S("sideHideTags")),
        make("sidebarFollow", "follow", S("sideFollow")),
      );
      bar.insertBefore(box, end);
      const rec = doc._bacSidebar;
      if (rec && !rec.observer) {
        // The list of annotations or another view (thumbnails, outline)
        const view = doc.getElementById("annotationsView");
        if (view) {
          rec.observer = new doc.defaultView.MutationObserver(() => this._safe(() => this.updateButtons(doc)));
          rec.observer.observe(view, { attributes: true, attributeFilter: ["class"] });
        }
      }
    }
    else if (box.nextElementSibling !== end) {
      bar.insertBefore(box, end);
    }
    const view = doc.getElementById("annotationsView");
    const shown = SB.setting("sidebarButtons") !== false && !!view && !view.classList.contains("hidden");
    if (box.hidden === shown) {
      box.hidden = !shown;
    }
    this.updateSelectorFold(doc);
    // Follow the PDF: only with its option (Appearance → Annotations); EPUB and snapshots have no pages to follow
    const follow = box.querySelector('button[data-bac-key="sidebarFollow"]');
    if (follow) {
      follow.hidden = SB.setting("sidebarFollowButton") !== true;
      const pdf = this.isPDF(doc._bacSidebar && doc._bacSidebar.reader);
      follow.disabled = !pdf;
      const tip = pdf ? S("sideFollow") : S("sideFollow") + "\n" + S("sideFollowNoPDF");
      if (follow.getAttribute("title") !== tip) {
        follow.setAttribute("title", tip);
      }
      if (pdf && !follow.hidden) {
        this.attachFollow(doc);
        const on = SB.setting("sidebarFollow") === true;
        const rec = doc._bacSidebar;
        if (rec && on && !rec.followOn && rec.follow) {
          rec.follow.kick();
        }
        if (rec) {
          rec.followOn = on;
        }
      }
    }
    for (const btn of box.querySelectorAll("button[data-bac-key]")) {
      const on = SB.setting(btn.dataset.bacKey) === true;
      if (btn.getAttribute("aria-pressed") !== String(on)) {
        btn.setAttribute("aria-pressed", String(on));
      }
      // Zotero marks a pressed toolbar button with .active
      btn.classList.toggle("active", on);
    }
  },

  /**
   * The area with colors and tags at the bottom of the sidebar (Zotero's
   * .selector) folds to a strip (test.9, 3.4): a button above it folds it;
   * folded, the strip keeps the surface of the area, an arrow and the tooltip
   * “Show Colors and Tags”. The state is
   * kept for all documents.
   */
  updateSelectorFold(doc) {
    const SB = this.SB;
    const S = (k, a) => SB.S(k, a);
    const selector = doc.querySelector("#sidebarContainer .selector, .sidebar .selector");
    let strip = doc.querySelector(".bac-selector-strip");
    if (!selector) {
      strip?.remove();
      return;
    }
    if (!strip) {
      strip = doc.createElement("button");
      strip.className = "bac-selector-strip";
      strip.append(SB.Icons.make(doc, "chevron", 12));
      strip.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        SB.Store.setSetting("sidebarTagsFolded", SB.setting("sidebarTagsFolded") !== true).catch(err => SB.logError(err));
      });
    }
    if (strip.nextElementSibling !== selector) {
      selector.before(strip);
    }
    // The same surface as the area of colors and tags (or the first colored surface around it)
    const win = doc.defaultView;
    let bg = "";
    for (let n = selector; n && n.nodeType === 1; n = n.parentElement) {
      const c = win.getComputedStyle(n).backgroundColor;
      if (c && c !== "transparent" && !/rgba\(.*,\s*0\)$/.test(c)) {
        bg = c;
        break;
      }
    }
    strip.style.backgroundColor = bg;
    const folded = SB.setting("sidebarTagsFolded") === true;
    selector.toggleAttribute("data-bac-folded", folded);
    strip.toggleAttribute("data-bac-folded", folded);
    // Folded with a color chosen in Zotero's color filter: a warning sign in the strip (beta.4-test.5)
    const filtered = folded && !!selector.querySelector(".colors .color.selected");
    let warn = strip.querySelector(".bac-strip-warn");
    if (filtered && !warn) {
      warn = doc.createElement("span");
      warn.className = "bac-strip-warn";
      warn.setAttribute("aria-hidden", "true");
      warn.textContent = "\u26A0";
      strip.prepend(warn);
    }
    else if (!filtered && warn) {
      warn.remove();
    }
    strip.toggleAttribute("data-bac-filtered", filtered);
    const label = S(folded ? (filtered ? "sideTagsShowFiltered" : "sideTagsShow") : "sideTagsHide");
    if (strip.getAttribute("title") !== label) {
      strip.setAttribute("title", label);
      strip.setAttribute("aria-label", label);
    }
    strip.setAttribute("aria-expanded", folded ? "false" : "true");
    const rec = doc._bacSidebar;
    if (rec && !rec.selectorObserver) {
      let frame = 0;
      rec.selectorObserver = new doc.defaultView.MutationObserver(() => {
        if (!frame) {
          frame = doc.defaultView.requestAnimationFrame(() => {
            frame = 0;
            this._safe(() => this.updateSelectorFold(doc));
          });
        }
      });
      const root = doc.getElementById("sidebarContainer") || doc.body;
      rec.selectorObserver.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "aria-pressed"] });
    }
  },

  /** Is the reader showing a PDF (not an EPUB or a snapshot)? */
  isPDF(reader) {
    try {
      const type = reader && (reader.type || reader._type || (reader._internalReader && reader._internalReader._type));
      if (type) {
        return type === "pdf";
      }
      const view = reader && reader._internalReader && reader._internalReader._primaryView;
      return !!(view && view._iframeWindow && view._iframeWindow.PDFViewerApplication);
    }
    catch (e) {
      return false;
    }
  },

  /**
   * The list of annotations follows the PDF (test.9, T7; new in beta.4).
   * Target: the first annotation in reading order (Zotero's sortIndex: page,
   * then position in the text) that is in view in both directions. In two
   * columns the left column comes first, and with horizontal scrolling the
   * horizontal position counts as well, so the target does not alternate.
   * The list moves only when the target changes: its card then glides to
   * the top of the list. Nothing in view: the list stays where it is.
   * Paused while the pointer is over the list; a click on an annotation
   * therefore never makes the list jump.
   * Before beta.4 the list followed the annotation nearest to a line in
   * the upper third on every scroll frame, which jumped in two columns and
   * with horizontal scrolling.
   */
  attachFollow(doc) {
    const rec = doc._bacSidebar;
    const reader = rec && rec.reader;
    const view = reader && reader._internalReader && reader._internalReader._primaryView;
    const pwin = view && view._iframeWindow;
    const container = pwin && pwin.document && pwin.document.getElementById("viewerContainer");
    if (!container || (rec.follow && rec.follow.container === container)) {
      return;
    }
    if (rec.follow) {
      rec.follow.stop();
    }
    const SB = this.SB;
    const win = doc.defaultView;
    let frame = 0;
    let hovering = false;
    let lastId = null;
    const list = () => doc.getElementById("annotationsView");
    const scrollerOf = (el) => {
      for (let n = el && el.parentElement; n; n = n.parentElement) {
        const st = win.getComputedStyle(n);
        if (/(auto|scroll)/.test(st.overflowY) && n.scrollHeight > n.clientHeight) {
          return n;
        }
      }
      return null;
    };
    const target = () => {
      const box = this.viewBox(container);
      const T = box.y;
      const L = box.x;
      const H = box.h;
      const W = box.w;
      let best = null;
      for (const a of Array.from(view._annotations || [])) {
        if (!a || !a.position) {
          continue;
        }
        let r;
        try {
          r = view.getPositionBoundingViewRect(a.position);
        }
        catch (e) {
          continue;
        }
        if (!r || !(r[3] > T && r[1] < T + H && r[2] > L && r[0] < L + W)) {
          continue;
        }
        const key = String(a.sortIndex || "");
        if (!best || key < best.key) {
          best = { id: a.id, key };
        }
      }
      return best;
    };
    const update = () => {
      frame = 0;
      if (SB.setting("sidebarFollow") !== true || SB.setting("sidebarFollowButton") !== true || hovering) {
        return;
      }
      const v = list();
      if (!v || v.classList.contains("hidden")) {
        return;
      }
      const best = target();
      if (!best || best.id === lastId) {
        return;
      }
      const card = doc.querySelector(`[data-sidebar-annotation-id="${win.CSS.escape(best.id)}"]`);
      const scroller = scrollerOf(card);
      if (!card || !scroller) {
        return;
      }
      lastId = best.id;
      // The card at the top of the list, 8 px below its edge (as far as the list can scroll)
      const delta = card.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 8;
      if (Math.abs(delta) > 1) {
        const top = Math.max(0, Math.min(scroller.scrollHeight - scroller.clientHeight, scroller.scrollTop + delta));
        scroller.scrollTo({ top, behavior: SB.motionAllowed(win) ? "smooth" : "instant" });
      }
    };
    const onScroll = () => {
      if (!frame) {
        frame = win.requestAnimationFrame(() => this._safe(update));
      }
    };
    const enter = () => {
      hovering = true;
    };
    const leave = () => {
      hovering = false;
    };
    const sidebar = doc.getElementById("sidebarContainer") || doc.body;
    container.addEventListener("scroll", onScroll, { passive: true });
    sidebar.addEventListener("mouseenter", enter);
    sidebar.addEventListener("mouseleave", leave);
    rec.follow = {
      container,
      // Turned on: go to the current target once
      kick: () => {
        lastId = null;
        onScroll();
      },
      stop: () => {
        try {
          container.removeEventListener("scroll", onScroll);
          sidebar.removeEventListener("mouseenter", enter);
          sidebar.removeEventListener("mouseleave", leave);
        }
        catch (e) {}
      },
    };
  },

  // -------------------------------------------------------------------
  // Context menu of an annotation: comment and tags while they are hidden
  // -------------------------------------------------------------------

  /** Entries “Add Comment” and “Add Tags…” while comments or tags are hidden in the sidebar. */
  extendMenu(reader, params, append) {
    const SB = this.SB;
    const ids = Array.from(params.ids || []);
    const state = SB.readerState(reader);
    if (ids.length !== 1 || !state || state.readOnly) {
      return;
    }
    const a = Array.from(state.annotations || []).find(x => x.id === ids[0]);
    if (!a || a.readOnly) {
      return;
    }
    const items = [];
    if (SB.setting("sidebarHideComments") === true && a.type !== "ink") {
      items.push({ label: SB.S(a.comment ? "sideEditComment" : "sideAddComment"), onCommand: () => this.editComment(reader, a.id) });
    }
    if (SB.setting("sidebarHideTags") === true) {
      items.push({ label: SB.S(a.tags && a.tags.length ? "sideEditTags" : "sideAddTags"), onCommand: () => this.editTags(reader, a.id) });
    }
    if (items.length) {
      append(...items);
    }
  },

  /** Select the annotation (its comment appears) and put the cursor into the comment. */
  editComment(reader, id) {
    const internal = reader._internalReader;
    const doc = reader._iframeWindow && reader._iframeWindow.document;
    if (!internal || !doc) {
      return;
    }
    this._safe(() => internal.setSelectedAnnotations([id]));
    doc.defaultView.setTimeout(() => this._safe(() => {
      const el = doc.querySelector(`[data-sidebar-annotation-id="${doc.defaultView.CSS.escape(id)}"] .comment .content`)
        || doc.querySelector(".annotation-popup .comment .content");
      if (el) {
        el.focus();
      }
    }), 120);
  },

  /** Zotero's tags popup of the annotation, at its place in the sidebar. */
  editTags(reader, id) {
    const internal = reader._internalReader;
    const doc = reader._iframeWindow && reader._iframeWindow.document;
    if (!internal || !doc || typeof internal._onOpenTagsPopup !== "function") {
      return;
    }
    const el = doc.querySelector(`[data-sidebar-annotation-id="${doc.defaultView.CSS.escape(id)}"]`);
    const r = el ? el.getBoundingClientRect() : { left: 40, bottom: 80 };
    this._safe(() => internal._onOpenTagsPopup(id, r.left, el ? r.bottom - 8 : r.bottom));
  },

  // -------------------------------------------------------------------
  // Preview of an annotation after a dwell
  // -------------------------------------------------------------------

  onOver(doc, e) {
    const SB = this.SB;
    const el = e.target && e.target.closest && e.target.closest("#annotationsView .annotation[data-sidebar-annotation-id]");
    const current = this._preview;
    if (current && current.el === el) {
      return;
    }
    this.hidePreview();
    if (!el || SB.setting("sidebarPreview") === false || el.classList.contains("selected")) {
      return;
    }
    const win = doc.defaultView;
    const wait = win.setTimeout(() => this._safe(() => {
      if (this._preview && this._preview.wait === wait) {
        this._preview.wait = null;
        if (el.isConnected && el.matches(":hover")) {
          this.showPreview(doc, el);
        }
      }
    }), this.dwell());
    const leave = () => this.hidePreview();
    el.addEventListener("mouseleave", leave, { once: true });
    this._preview = { el, win, wait, leave, tip: null };
  },

  /** Is something of the annotation cut or hidden in the sidebar? */
  hasHidden(el, a) {
    const SB = this.SB;
    for (const c of el.querySelectorAll(".expandable-editor .content")) {
      if (c.scrollHeight > c.clientHeight + 1) {
        return true;
      }
    }
    return (SB.setting("sidebarHideComments") === true && !!a.comment)
      || (SB.setting("sidebarHideTags") === true && !!(a.tags && a.tags.length));
  },

  showPreview(doc, el) {
    const SB = this.SB;
    const rec = doc._bacSidebar;
    const reader = rec && rec.reader;
    const state = SB.readerState(reader);
    const id = el.getAttribute("data-sidebar-annotation-id");
    const a = state && Array.from(state.annotations || []).find(x => x.id === id);
    if (!a || !this.hasHidden(el, a)) {
      return;
    }
    const color = SB.normalize(a.color);
    const P = SB.Profiles;
    const tagNames = (a.tags || []).map(t => t.name || t.tag || "").filter(Boolean);
    let profile = P.profileForReader(reader);
    if (P.enabled()) {
      profile = P.profileOrNone(P.attribute(color, P.idForTags(tagNames), P.cachedId(reader)));
    }
    const tip = doc.createElement("div");
    tip.className = "bac-preview";
    tip.setAttribute("role", "tooltip");
    if (color) {
      tip.style.setProperty("--bac-preview-color", color);
    }
    const head = doc.createElement("div");
    head.className = "bac-preview-head";
    const dot = doc.createElement("span");
    dot.className = "bac-preview-dot";
    dot.style.background = color || "transparent";
    // Label and path in one block that wraps only between levels (beta.4): “Method › Interview › Guide”,
    // each “› level” kept together; a very long name may still break inside
    const title = doc.createElement("span");
    title.className = "bac-preview-title";
    const unit = (text, cls) => {
      const el = doc.createElement("span");
      el.className = cls + (text.length > 32 ? " bac-preview-long" : "");
      el.textContent = text;
      return el;
    };
    const name = unit(color ? SB.listName(color, profile) : "", "bac-preview-name");
    title.append(name);
    // Subcategory after the label (its tag is not repeated below)
    const sub = SB.Subs.ofAnnotation(reader, a);
    if (sub) {
      for (const part of sub.node.path) {
        title.append(" ", unit("\u203a " + part, "bac-preview-seg"));
      }
    }
    head.append(dot, title);
    if (a.pageLabel) {
      const page = doc.createElement("span");
      page.className = "bac-preview-page";
      page.textContent = SB.S("sidePreviewPage", { page: a.pageLabel });
      head.append(page);
    }
    tip.append(head);
    const plain = (html) => {
      const d = doc.createElement("div");
      d.innerHTML = String(html || "").replace(/<br\s*\/?>/gi, "\n");
      return d.textContent;
    };
    if (a.text) {
      const t = doc.createElement("div");
      t.className = "bac-preview-text";
      t.textContent = plain(a.text);
      tip.append(t);
    }
    // A row below a line, with an icon: comment and tags stand apart from the text
    const row = (icon, cls, text, label) => {
      const r = doc.createElement("div");
      r.className = "bac-preview-row";
      const svg = SB.Icons.make(doc, icon, 12);
      const body = doc.createElement("div");
      body.className = cls;
      body.textContent = text;
      body.setAttribute("aria-label", label + ": " + text);
      r.append(svg, body);
      tip.append(r);
    };
    if (a.comment) {
      row("comment", "bac-preview-comment", plain(a.comment), SB.S("sidePreviewComment"));
    }
    // Not repeated: the label of the head (label tag) and, if hidden, the profile tag
    const labelTag = color && SB.Library && SB.Library.tagForColor ? SB.Library.tagForColor(color, profile) : null;
    const labelName = name.textContent.trim().toLowerCase();
    const shown = tagNames.filter(n => n !== labelTag && n.trim().toLowerCase() !== labelName && !(sub && n === sub.tag)
      && !(P.enabled() && SB.setting("hideProfileTags") !== false && P.idForTag(n)));
    if (shown.length) {
      row("tag", "bac-preview-tags", shown.join(", "), SB.S("sidePreviewTags"));
    }
    doc.body.append(tip);
    // The color bar: from below the square of the head to the end of the text
    const textEl = tip.querySelector(".bac-preview-text");
    if (textEl && color) {
      const tr0 = tip.getBoundingClientRect();
      const top0 = dot.getBoundingClientRect().bottom - tr0.top - (tip.clientTop || 0) + 2;
      const bottom0 = textEl.getBoundingClientRect().bottom - tr0.top - (tip.clientTop || 0);
      if (bottom0 > top0) {
        const bar = doc.createElement("span");
        bar.className = "bac-preview-bar";
        bar.style.top = Math.round(top0) + "px";
        bar.style.height = Math.round(bottom0 - top0) + "px";
        tip.append(bar);
      }
    }
    // Beside the sidebar, at the height of the annotation, inside the window
    const win = doc.defaultView;
    const r = el.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    let left = r.right + 8;
    if (left + tr.width > win.innerWidth - 4) {
      left = Math.max(4, r.left - tr.width - 8);
    }
    let top = Math.max(4, Math.min(r.top, win.innerHeight - tr.height - 4));
    tip.style.left = left + "px";
    tip.style.top = top + "px";
    if (this._preview) {
      this._preview.tip = tip;
    }
  },

  hidePreview() {
    const p = this._preview;
    this._preview = null;
    if (!p) {
      return;
    }
    try {
      if (p.wait) {
        p.win.clearTimeout(p.wait);
      }
      p.el.removeEventListener("mouseleave", p.leave);
    }
    catch (e) {}
    try {
      if (p.tip) {
        p.tip.remove();
      }
    }
    catch (e) {}
  },

  // -------------------------------------------------------------------
  // Scrolling to an annotation
  // -------------------------------------------------------------------

  /**
   * Zotero centers an annotation in both directions when it is chosen in the
   * sidebar, also when it is already in view. With “Scroll only when needed”
   * the view stays where it is if the annotation is visible; otherwise it
   * scrolls along the reading direction only. Only PDF views; EPUB and
   * snapshots keep Zotero's behavior.
   */
  patchNavigate(reader) {
    const internal = reader && reader._internalReader;
    if (!internal) {
      return;
    }
    const win = reader._iframeWindow;
    if (!win) {
      return;
    }
    const self = this;
    for (const view of [internal._primaryView, internal._secondaryView]) {
      if (!view || typeof view.navigate !== "function" || view.__bacNavigateToken === this._navToken) {
        continue;
      }
      // The reader's own function, never a wrapper of an earlier version
      const original = typeof view.__bacNavigate === "function" ? view.__bacNavigate : view.navigate;
      view.__bacNavigate = original;
      // beta.4-test.5: The view lives in the reader's window. A plain function
      // from here passed Zotero's location on with original.apply(this,
      // arguments): apply was the reader's own, which cannot read our
      // arguments, so Zotero got no location and nothing happened. Exported
      // function, arguments named.
      view.navigate = Components.utils.exportFunction(function (location, options) {
        if (location && location.annotationID && !options && self.SB.setting("scrollIfNeeded") !== false) {
          let handled = false;
          try {
            handled = self.scrollToAnnotation(view, location.annotationID);
          }
          catch (e) {
            self.SB.logError(e);
          }
          if (handled) {
            return undefined;
          }
        }
        return options === undefined ? original.call(view, location) : original.call(view, location, options);
      }, win);
      view.__bacNavigateToken = this._navToken;
      this._views.add(view);
    }
  },

  /**
   * Returns true when the annotation was handled (in view, or scrolled to);
   * false: Zotero navigates as usual.
   * beta.4: scrolls only as far as needed, so that the annotation appears at
   * the nearer edge of the view (20 px inside); measures the view in the same
   * coordinates as Zotero's rectangle (page in the window plus scrolling);
   * after scrolling it checks that the view moved, otherwise Zotero takes
   * over. Debug lines “navigate: …” help with reports.
   */
  scrollToAnnotation(view, id) {
    const SB = this.SB;
    const win = view._iframeWindow;
    const app = win && win.PDFViewerApplication;
    const viewer = app && app.pdfViewer;
    if (!viewer || typeof view.getPositionBoundingViewRect !== "function") {
      SB.log("navigate: no PDF view, Zotero navigates");
      return false;
    }
    const a = Array.from(view._annotations || []).find(x => x.id === id);
    const container = win.document.getElementById("viewerContainer");
    if (!a || !a.position || !container) {
      SB.log("navigate: annotation " + id + " not in the view, Zotero navigates");
      return false;
    }
    const rect = view.getPositionBoundingViewRect(a.position);
    if (!rect || Array.from(rect).some(v => typeof v !== "number" || !isFinite(v))) {
      SB.log("navigate: no rectangle for " + id + ", Zotero navigates");
      return false;
    }
    const box = this.viewBox(container);
    const MARGIN = 20;
    // Visible along an axis: inside, or larger than the view and overlapping it
    const inAxis = (a1, a2, start, size) => (a1 >= start && a2 <= start + size)
      || (a2 - a1 > size && a1 < start + size && a2 > start);
    // Shift that brings [a1, a2] into [start, start + size] at the nearer edge; 0 when it is in view
    const shift = (a1, a2, start, size) => {
      if (inAxis(a1, a2, start, size)) {
        return 0;
      }
      if (a2 - a1 > size - 2 * MARGIN || a1 < start) {
        return a1 - start - MARGIN;
      }
      return a2 - (start + size) + MARGIN;
    };
    const dx = shift(rect[0], rect[2], box.x, box.w);
    const dy = shift(rect[1], rect[3], box.y, box.h);
    if (!dx && !dy) {
      // Cross-check with PDF.js: is the page of the annotation visible at all? If not, the measurement is wrong
      // and Zotero navigates
      try {
        const visible = typeof viewer._getVisiblePages === "function" ? viewer._getVisiblePages() : null;
        const pageIndex = a.position.pageIndex;
        if (visible && visible.ids && typeof pageIndex === "number" && !visible.ids.has(pageIndex + 1)) {
          SB.log("navigate: " + id + " measured in view, but its page " + (pageIndex + 1) + " is not visible: Zotero navigates");
          return false;
        }
      }
      catch (e) {}
      SB.log("navigate: " + id + " in view, no scrolling");
      return true;
    }
    const from = [container.scrollLeft, container.scrollTop];
    const left = Math.max(0, Math.min(from[0] + dx, container.scrollWidth - container.clientWidth));
    const top = Math.max(0, Math.min(from[1] + dy, container.scrollHeight - container.clientHeight));
    try {
      view._onManualNavigation && view._onManualNavigation();
    }
    catch (e) {}
    // Numbers, not an options object: the container belongs to the reader's
    // window, which cannot read an object from here (scrollTo({ … }) arrived
    // empty and the view did not move)
    container.scrollLeft = left;
    container.scrollTop = top;
    const moved = Math.abs(container.scrollLeft - from[0]) > 1 || Math.abs(container.scrollTop - from[1]) > 1;
    SB.log("navigate: " + id + " rect " + Array.from(rect).map(Math.round).join(",") + " view " + [box.x, box.y, box.w, box.h].map(Math.round).join(",")
      + " scroll " + from.map(Math.round).join(",") + " → " + [left, top].map(Math.round).join(",") + (moved ? "" : " (did not move, Zotero navigates)"));
    if (!moved) {
      return false;
    }
    try {
      // Zotero's back button returns to where the click happened
      view._pushHistoryPoint && view._pushHistoryPoint();
    }
    catch (e) {}
    return true;
  },

  /**
   * The visible part of the PDF in the coordinates of
   * getPositionBoundingViewRect (position of the page in the window plus
   * scrolling): the view starts where the container starts in the window.
   */
  viewBox(container) {
    const r = container.getBoundingClientRect();
    return { x: container.scrollLeft + r.left, y: container.scrollTop + r.top, w: container.clientWidth, h: container.clientHeight };
  },
};

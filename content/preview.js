/* Better Annotations – live preview on the pages “Appearance” and “General”
 *
 * Design system “Better for Zotero”, “Preview pattern”: the preview shows
 * the result with the current settings and the colors of the profile being
 * edited: the selection popup, the context menu of an annotation and the
 * button in the reader toolbar. Pointing at a part names the cards that set
 * it; a click goes to the first of them, which lights up once.
 *
 * Built from the same rules as the elements in the reader (reader.js): the
 * number of colors per row, the colors in the menu before “More Colors”, the
 * entry “Customize Annotations…”, the label of a color after the hover
 * delay. Pattern taken from Better Tabs (content/preview.js, commit 6f3538e);
 * the parts are new.
 */

/* global BetterAnnotations */

BetterAnnotations.Preview = class {
  constructor(pane) {
    this.pane = pane;
    this.el = pane.h("div", { class: "bac-pv" });
    this._tipTimer = null;
  }

  get SB() {
    return BetterAnnotations;
  }

  /** Visible colors of the profile being edited (unsaved changes included). */
  colors() {
    const draft = this.pane.draft;
    return draft ? draft.colors.filter(c => this.SB.isVisible(c)) : [];
  }

  label(entry) {
    return (entry.label || "").trim() || this.SB.stockName(entry.color) || entry.color;
  }

  update() {
    const colors = this.colors();
    this.el.replaceChildren(this.popupPart(colors), this.menuPart(colors), this.toolbarPart());
  }

  /** A part of the preview: tooltip with the cards that set it, click goes to the first of them. */
  part(el, nameKey, targets) {
    const pane = this.pane;
    el.classList.add("bac-pv-target");
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", pane.S(nameKey));
    const show = () => pane.showPvTip(el, pane.S(nameKey), targets);
    const go = () => {
      const target = targets.find(t => t.startsWith(pane.tab + ":")) || targets[0];
      const [tab, key] = target.split(":");
      pane.goToCard(tab, key);
    };
    el.addEventListener("mouseenter", show);
    el.addEventListener("focus", show);
    el.addEventListener("mouseleave", () => pane.hidePvTip());
    el.addEventListener("blur", () => pane.hidePvTip());
    el.addEventListener("click", go);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        go();
      }
    });
    return el;
  }

  swatch(color) {
    const sw = this.pane.h("span", { class: "bac-pv-sw" });
    sw.style.background = color;
    return sw;
  }

  /** Selection popup: colors in rows as set, then the customize button; the label appears after the hover delay. */
  popupPart(colors) {
    const pane = this.pane;
    const SB = this.SB;
    const h = (...a) => pane.h(...a);
    const fixed = SB.setting("popupLayout") === "fixed";
    const withButton = SB.setting("showPopupButton") !== false;
    const columns = fixed ? SB.setting("popupFixedColumns") : SB.setting("popupColumns");
    const grid = h("div", { class: "bac-pv-colors" });
    grid.style.gridTemplateColumns = "repeat(" + columns + ", 20px)";
    for (const entry of colors) {
      const b = h("span", { class: "bac-pv-cbtn" }, this.swatch(entry.color));
      b.addEventListener("mouseenter", () => this.showColorTip(b, entry));
      b.addEventListener("mouseleave", () => this.hideColorTip());
      grid.append(b);
    }
    if (withButton) {
      grid.append(h("span", { class: "bac-pv-cbtn bac-pv-tune" }, SB.Icons.make(pane.doc, "tune", 16)));
    }
    const popup = h("div", { class: "bac-pv-popup" }, grid,
      h("div", { class: "bac-pv-sample" }, h("span"), h("span"), h("span")));
    return this.part(h("div", { class: "bac-pv-part" }, h("div", { class: "bac-pv-cap", text: pane.S("secPopup") }), popup),
      "secPopup", ["display:secPopup", "general:secTiming"]);
  }

  showColorTip(anchor, entry) {
    this.hideColorTip();
    const pane = this.pane;
    this._tipTimer = pane.win.setTimeout(() => {
      const tip = pane.h("span", { class: "bac-pv-ctip" }, this.swatch(entry.color), this.label(entry));
      anchor.append(tip);
      this._tip = tip;
    }, this.SB.delay("tooltip"));
  }

  hideColorTip() {
    this.pane.win.clearTimeout(this._tipTimer);
    this._tip?.remove();
    this._tip = null;
  }

  /** Context menu of an annotation: the first colors, “More Colors” and “Customize Annotations…”. */
  menuPart(colors) {
    const pane = this.pane;
    const SB = this.SB;
    const h = (...a) => pane.h(...a);
    const limit = SB.setting("menuLimit");
    const menu = h("div", { class: "bac-menu bac-pv-menu" });
    for (const entry of colors.slice(0, limit)) {
      menu.append(h("div", { class: "bac-mi" }, h("span", { class: "bac-mi-icon" }, this.swatch(entry.color)),
        h("span", { class: "bac-mi-label", text: this.label(entry) })));
    }
    if (colors.length > limit) {
      menu.append(h("div", { class: "bac-mi" }, h("span", { class: "bac-mi-icon" }),
        h("span", { class: "bac-mi-label", text: pane.S("menuMore") }), h("span", { class: "bac-mi-accel", text: "›" })));
    }
    if (SB.setting("menuAnnotationCustomize") !== false) {
      menu.append(h("div", { class: "bac-msep" }), h("div", { class: "bac-mi" }, h("span", { class: "bac-mi-icon" }),
        h("span", { class: "bac-mi-label", text: pane.S("menuCustomize") })));
    }
    return this.part(h("div", { class: "bac-pv-part" }, h("div", { class: "bac-pv-cap", text: pane.S("secContextMenu") }), menu),
      "secContextMenu", ["display:secContextMenu", "general:secMenus"]);
  }

  /** Reader toolbar: Zotero's tools and, while it is on, the button with the profile and its number of annotations. */
  toolbarPart() {
    const pane = this.pane;
    const SB = this.SB;
    const h = (...a) => pane.h(...a);
    const bar = h("div", { class: "bac-pv-toolbar" }, h("span", { class: "bac-pv-tool" }), h("span", { class: "bac-pv-tool" }),
      h("span", { class: "bac-pv-tool" }), h("span", { class: "bac-spacer" }));
    if (SB.setting("showToolbarButton") !== false) {
      let n = 0;
      for (const v of (pane.usage || new Map()).values()) {
        n += v;
      }
      bar.append(h("span", { class: "bac-pv-tbtn" }, SB.Icons.make(pane.doc, "bars", 20),
        h("span", { class: "bac-pv-tname", text: pane.draft ? pane.draft.name : "" }),
        SB.countLabel(pane.doc, n), SB.Icons.make(pane.doc, "chevron", 8)));
    }
    return this.part(h("div", { class: "bac-pv-part" }, h("div", { class: "bac-pv-cap", text: pane.S("secToolbar") }), bar),
      "secToolbar", ["display:secToolbar"]);
  }
};

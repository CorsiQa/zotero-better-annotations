/* Better Annotations – Zotero's context menus, rebuilt for the plugin's own menus
 *
 * Taken from Better Tabs (content/menu-style.js, commit 6f3538e); prefix
 * btabs → bac. Used by the palette menu of the settings and the preview.
 *
 * Values of Zotero 10 on Windows 11, measured on Zotero's context menus
 * (item tree, 24.11.2026) together with scss/win/components/_menupopup.scss:
 * background #ededed, border 1 px rgba(0,0,0,.28), popup padding 4 px,
 * items 21 px high with 9 px to the side and radius 4 px in the menu font,
 * hover in the system's menu hover color, icons 16 px with 8 px to the text,
 * a thin check mark (1.1 px line, Windows' menu check) and the radio dot in
 * the text color, separators 1 px #dbdbdb with 4 px above and below, inset
 * like the check mark, disabled items in GrayText, shortcuts 11 px in
 * --fill-secondary. Design system “Better for Zotero”,
 * section “Menus and popovers”, standard variant.
 */

/* global BetterAnnotations */

BetterAnnotations.MenuStyle = {
  /** The thin check mark of Windows' menus (a line, not filled) and Zotero's radio dot (win/menu-radio.svg), both in the text color. */
  CHECK: "M3.5 8.25l3 3 6-6.5",

  icon(doc, kind) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = doc.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("fill", "currentColor");
    if (kind === "radio") {
      const c = doc.createElementNS(NS, "circle");
      c.setAttribute("cx", "8");
      c.setAttribute("cy", "8");
      c.setAttribute("r", "2");
      svg.append(c);
    }
    else {
      const p = doc.createElementNS(NS, "path");
      p.setAttribute("d", this.CHECK);
      p.setAttribute("fill", "none");
      p.setAttribute("stroke", "currentColor");
      p.setAttribute("stroke-width", "1.1");
      p.setAttribute("stroke-linecap", "round");
      p.setAttribute("stroke-linejoin", "round");
      svg.append(p);
    }
    return svg;
  },

  /**
   * Classes: .bac-menu (popup), .bac-mi (item), .bac-mi-icon (16 px slot
   * for a check mark, dot or icon), .bac-mi-label, .bac-mi-accel (shortcut
   * or number), .bac-msep (separator), .bac-mcaption (heading).
   */
  get CSS() {
    return `
.bac-menu { box-sizing: border-box; padding: 4px; border-radius: 8px; font: menu; color: MenuText; color: var(--fill-primary, MenuText);
  background: #ededed; border: 1px solid rgba(0,0,0,.28); box-shadow: 0 8px 16px rgba(0,0,0,.14), 0 1px 3px rgba(0,0,0,.08); /* design-allow: values of Zotero's context menu (design system) */
  -moz-window-dragging: no-drag; }
@media (prefers-color-scheme: dark) {
  .bac-menu { background: #2c2c2c; border-color: rgba(255,255,255,.16); } /* design-allow: values of Zotero's context menu (design system) */
}
.bac-mi { appearance: none; -moz-appearance: none; display: flex; align-items: center; gap: 8px; width: 100%; box-sizing: border-box;
  min-height: 21px; margin: 0; padding: 2px 9px; border: 0; border-radius: 4px; background: transparent; color: inherit; font: inherit;
  line-height: 17px; text-align: start; white-space: nowrap; cursor: default; }
.bac-mi:hover:not(:disabled), .bac-mi:focus-visible { background-color: rgba(0,0,0,.06); background-color: -moz-menuhover; color: -moz-menuhovertext; outline: none; } /* design-allow: values of Zotero's context menu (design system) */
@media (prefers-color-scheme: dark) {
  .bac-mi:hover:not(:disabled), .bac-mi:focus-visible { background-color: rgba(255,255,255,.08); background-color: -moz-menuhover; } /* design-allow: values of Zotero's context menu (design system) */
}
.bac-mi:disabled { color: GrayText; }
.bac-mi-icon { flex: none; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px; color: inherit; }
.bac-mi-icon > svg { display: block; }
/* The check mark is lighter than the text, as in Windows' menus */
.bac-mi-icon > svg > path[stroke] { opacity: .75; }
.bac-mi-label { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.bac-mi-accel { flex: none; margin-inline-start: 16px; color: var(--fill-secondary, GrayText); font-size: 11px; font-variant-numeric: tabular-nums; }
.bac-msep { height: 1px; margin: 4px 10px; background: #dbdbdb; } /* design-allow: values of Zotero's context menu (design system) */
@media (prefers-color-scheme: dark) {
  .bac-msep { background: rgba(255,255,255,.14); } /* design-allow: values of Zotero's context menu (design system) */
}
.bac-mcaption { padding: 2px 9px; line-height: 17px; font-weight: 600; white-space: nowrap; }
`;
  },
};

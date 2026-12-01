/* Better Annotations – styles of the settings page
 *
 * Injected by PaneController.injectStyle(). Colors use Zotero's theme
 * variables, so light and dark mode follow Zotero; everything else comes from
 * content/design-tokens.js (design system “Better for Zotero”). The only
 * color values written here are those of the color picker's own field
 * (black, white and the hues), which are part of the color model.
 *
 * Sizes follow the design system (“Settings and controls”): card head 7 px,
 * rows 6 px, groups of checkboxes 2 px, segments 2 × 8 px at 12.5 px,
 * swatches 16 px with a 24 px target, pills with radius 9. Parts taken from
 * Better Tabs (content/prefs-style.js, commit 6f3538e): sticky tabs, block
 * “Advanced”, reset buttons, slider, preview, “More plugins”.
 */

/* global BetterAnnotations */

BetterAnnotations.PREFS_CSS = `
${BetterAnnotations.Design.cssVariables("#bac-root")}
#bac-root { position: relative; max-width: 820px;
  --bac-border: var(--fill-quinary, rgba(127,127,127,.28));
  /* Lines of cards and rows: visible in light and dark mode */
  --bac-line: color-mix(in srgb, var(--fill-primary, #000) 15%, transparent);
  /* Head of a card: a lighter gray than the window, darker than the body */
  --bac-head: color-mix(in srgb, var(--fill-primary, #000) 2.5%, var(--material-background, #fff));
  --bac-pad: 14px;
  --bac-muted: var(--fill-secondary, #777);
  --bac-bg: var(--material-background, #fff);
  --bac-raise: var(--material-sidepane, #f6f6f6);
  --bac-danger: var(--accent-red, #db2c3a);
  /* Line at the start of advanced settings */
  --bac-adv-line: color-mix(in srgb, var(--bac-accent) 55%, transparent);
  /* Zotero's orange for “unsaved”, mixed with the text color so that text and dot keep their contrast in light mode */
  --bac-unsaved: color-mix(in srgb, var(--accent-orange, #ff8c19) 62%, var(--fill-primary, CanvasText));
  /* Duration of the animations (“Timing and Animations”); 0 when they are off */
  --bac-dur: var(--bac-anim, 120ms); }
#bac-root.bac-nomotion *, #bac-root.bac-nomotion *::before, #bac-root.bac-nomotion *::after { transition: none !important; }

/* ---- General ---------------------------------------------------------------- */
#bac-root .bac-section { margin-bottom: 12px; }
#bac-root .bac-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin: 4px 0 8px; }
#bac-root .bac-bar > button, #bac-root .bac-bar > menulist, #bac-root .bac-logrow > button { margin: 0; }
#bac-root .bac-end { justify-content: flex-end; }
#bac-root .bac-spacer { flex: 1; }
#bac-root .bac-grow { flex: 1; margin: 0; }
#bac-root.bac-busy, #bac-root.bac-busy * { cursor: progress !important; }
#bac-root .bac-hint { color: var(--bac-muted); font-size: 12px; margin: 0 0 6px; line-height: 1.45; }
#bac-root .bac-path { user-select: text; font-size: 11px; word-break: break-all; }
#bac-root .bac-warn { color: var(--bac-danger); font-size: 11px; }
/* XUL buttons (Zotero's style) a little lower, text closer to the edges */
#bac-root .bac-xbtn { min-height: 22px; margin: 0; padding-block: 0; padding-inline: 6px; }
#bac-root .bac-xbtn .button-box { padding-block: 0; padding-inline: 2px; }
/* Free text (tag prefix): Zotero's field, right-aligned like the menus */
#bac-root .bac-text { width: var(--bac-ctl, 220px); max-width: 100%; justify-self: end; font: inherit; padding: 2px 6px; margin: 0; box-sizing: border-box;
  border-radius: 5px; border: 1px solid var(--bac-border); background: var(--bac-bg); color: inherit; }
#bac-root .bac-text:focus { outline: 2px solid color-mix(in srgb, var(--bac-accent) 55%, transparent); outline-offset: 0; }
#bac-root .bac-logrow { display: flex; align-items: center; gap: 8px; }
#bac-root .bac-logtext { flex: 1; min-width: 0; line-height: 1.4; }
#bac-root .bac-undone .bac-logtext { opacity: .55; text-decoration: line-through; }
#bac-root .bac-undone-label { margin: 0; }
#bac-root .bac-export-count { margin: 0; }

/* ---- Header: gradient, logo, name, version, update status ------------------- */
#bac-root .bac-header { display: flex; align-items: center; gap: 14px; padding: 14px; margin-bottom: 12px; border-radius: 6px;
  border: 1px solid var(--bac-line);
  background: ${BetterAnnotations.Design.headerGradient("var(--bac-bg)")}; }
#bac-root .bac-logo { width: 46px; height: 46px; flex: none; }
#bac-root .bac-head-main { flex: 1; min-width: 0; }
#bac-root .bac-head-title { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
#bac-root .bac-name { font-size: 16px; font-weight: 700; }
#bac-root .bac-version { font-size: 11px; padding: 0 7px; line-height: 16px; border-radius: var(--bac-radius-pill); background: var(--bac-raise);
  border: 1px solid var(--bac-border); font-variant-numeric: tabular-nums; }
#bac-root .bac-badge { font-size: 11px; padding: 0 7px; line-height: 16px; border-radius: var(--bac-radius-pill); font-weight: 600; white-space: nowrap; }
#bac-root .bac-badge[hidden] { display: none; }
/* Status colors are Zotero's; the text mixes them with the text color, so it stays readable in light and dark mode */
#bac-root .bac-badge-ok, #bac-root .bac-fam-badge.bac-fam-on { --bac-st: var(--accent-green, #39bf68); }
#bac-root .bac-badge-warn { --bac-st: var(--accent-orange, #ff8c19); }
#bac-root .bac-badge-err { --bac-st: var(--bac-danger); }
#bac-root .bac-badge-ok, #bac-root .bac-badge-warn, #bac-root .bac-badge-err, #bac-root .bac-fam-badge.bac-fam-on {
  background: color-mix(in srgb, var(--bac-st) 18%, transparent); border-color: transparent;
  color: color-mix(in srgb, var(--bac-st) 55%, var(--fill-primary, CanvasText)); }
#bac-root .bac-badge-busy { background: color-mix(in srgb, var(--bac-accent) 16%, transparent); color: var(--bac-accent); }
#bac-root .bac-tagline { color: var(--bac-muted); margin-top: 2px; }
#bac-root .bac-head-side { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
#bac-root .bac-head-side > button { margin: 0; }
#bac-root .bac-lang-row { display: flex; align-items: center; gap: 4px; color: var(--bac-muted); }
#bac-root .bac-globe { flex: none; }
#bac-root .bac-lang { margin: 0; min-width: 0; }
#bac-root .bac-update-hint .bac-bar { margin: 6px 0 0; padding: 0; }
#bac-root .bac-update-hint { margin-top: 6px; padding: 6px 8px; border-radius: 6px; font-size: 12px; line-height: 1.4;
  background: color-mix(in srgb, var(--bac-accent) 10%, var(--bac-bg)); border: 1px solid color-mix(in srgb, var(--bac-accent) 30%, transparent); }

/* ---- Switch “Show advanced settings” and what it hides ---------------------- */
#bac-root .bac-adv-toggle { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--bac-muted); }
#bac-root .bac-adv-toggle > .bac-switch { margin: 0; }
#bac-root .bac-adv-hidden { display: none !important; }
/* Basic mode: a dot at the switch (and in the head of a card) while hidden advanced values differ from their defaults */
#bac-root .bac-adv-dot { width: 6px; height: 6px; margin-inline-start: -4px; border-radius: 50%; background: var(--bac-accent); flex: none; }
#bac-root .bac-card-title > .bac-card-dot { margin-inline-start: 0; cursor: default; }
/* Advanced settings shown: a line in the accent color at the edge of the card (blocks “Advanced”, single advanced
   rows, cards of advanced functions) */
#bac-root .bac-card-body > .bac-adv, #bac-root .bac-card-body > .bac-adv-row,
#bac-root .bac-box > .bac-adv, #bac-root .bac-box > .bac-adv-row { box-shadow: inset 2px 0 0 var(--bac-adv-line); }
#bac-root .bac-subsec .bac-adv-row, #bac-root .bac-checks > .bac-adv-row { margin-inline-start: -8px; padding-inline-start: 8px;
  box-shadow: inset 2px 0 0 var(--bac-adv-line); }
#bac-root .bac-adv-card > .bac-card-head, #bac-root .bac-adv-card > .bac-card-body { box-shadow: inset 2px 0 0 var(--bac-adv-line); }
/* Block “Advanced” at the end of a card or a part: small muted heading, line across the width, rows 6 px apart without lines */
#bac-root .bac-subsec .bac-adv { margin: 0 calc(-1 * var(--bac-pad)) -6px; padding: 6px var(--bac-pad); border-top: 1px solid var(--bac-line);
  box-shadow: inset 2px 0 0 var(--bac-adv-line); box-sizing: border-box; }
#bac-root .bac-adv > .bac-subhead-row .bac-subhead { margin: 0; font-size: .92em; font-weight: 600; color: var(--bac-muted); letter-spacing: .01em; }

/* ---- Tabs of the settings: sticky, the gap below in the color of the page ---- */
#bac-root .bac-tabs { display: flex; gap: 4px; padding: 4px; margin-bottom: 12px; border-radius: 6px; background: var(--bac-head);
  border: 1px solid var(--bac-line); position: sticky; top: 0; z-index: 7;
  box-shadow: 0 -12px 0 0 var(--bac-page, var(--bac-bg)), 0 12px 0 0 var(--bac-page, var(--bac-bg)); }
#bac-root .bac-tab { -moz-appearance: none; appearance: none; flex: 1; margin: 0; min-width: 0; padding: 6px 8px; border: none; border-radius: 4px;
  background: transparent; color: inherit; font: inherit; cursor: pointer; }
#bac-root .bac-tab-label { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#bac-root .bac-tab:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
#bac-root .bac-tab:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -2px; }
#bac-root .bac-tab-on { background: var(--bac-bg); font-weight: 600; box-shadow: var(--bac-shadow-raise); }
#bac-root .bac-tab-dirty .bac-tab-label::after { content: " ●"; color: var(--bac-unsaved); }
#bac-root .bac-panel[hidden] { display: none; }
#bac-root .bac-tab-intro { margin: 0 4px 10px; }
#bac-root .bac-page-reset { display: flex; justify-content: flex-end; margin: 4px 2px 10px; }

/* ---- Notices and the warning below the tabs --------------------------------- */
#bac-root .bac-notice { margin: 4px 0 8px; padding: 6px 8px; border-radius: 6px; line-height: 1.4;
  background: color-mix(in srgb, var(--bac-accent) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--bac-accent) 30%, transparent); }
#bac-root .bac-notice-top { margin: 0 0 12px; }
#bac-root .bac-notice .bac-notice-check, #bac-root .bac-notice-check { margin-top: 6px; }
#bac-root .bac-warning { position: relative; margin: 0 0 12px; padding: 8px 36px 8px 12px; border-radius: 6px; line-height: 1.4;
  background: color-mix(in srgb, var(--bac-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--bac-danger) 35%, transparent); }
#bac-root .bac-warning-text > p { margin: 0 0 6px; }
#bac-root .bac-warning-text > p:last-child { margin-bottom: 0; }
#bac-root .bac-warning-actions { margin: 6px 0 0; }
/* Close or clear: a flat × (icon 14–16 px, muted, tinted on hover) */
#bac-root .bac-warning-close { -moz-appearance: none; appearance: none; position: absolute; top: 6px; right: 6px; display: inline-flex;
  align-items: center; justify-content: center; width: 24px; height: 24px; margin: 0; padding: 0; border: 0; border-radius: 5px;
  background: transparent; color: var(--bac-muted); cursor: default; }
#bac-root .bac-warning-close:hover { background: color-mix(in srgb, var(--bac-danger) 14%, transparent); color: inherit; }
#bac-root .bac-warning-close:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -1px; }

/* ---- Cards ------------------------------------------------------------------ */
/* Framed all around, radius 6 (sections in Zotero's settings); head in a light gray with title, “i”, ↺ and switch
   and one line of description; rows with lines across the width */
#bac-root .bac-card { position: relative; margin-bottom: 12px; border-radius: 6px; border: 1px solid var(--bac-line);
  background: var(--bac-bg); overflow: hidden; }
#bac-root .bac-card-head { padding: 7px var(--bac-pad); background: var(--bac-head); }
#bac-root .bac-card-title { display: flex; align-items: center; gap: 6px; height: 20px; }
#bac-root .bac-card-title h3 { margin: 0; font-size: 13px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#bac-root .bac-card-title .bac-title-gap { flex: 1; }
#bac-root .bac-card-title .bac-switch { margin-inline-start: 0; }
#bac-root .bac-card-desc { margin-top: 0; color: var(--bac-muted); font-size: 12px; line-height: 1.3; }
#bac-root .bac-card-body { padding: 0 var(--bac-pad) 2px; }
#bac-root .bac-card-body[hidden] { display: none; }
/* A card that is off: only head and description, the title muted */
#bac-root .bac-card-off .bac-card-title h3 { color: var(--bac-muted); }
/* Rows: every element of the body (and of boxes) except hints */
#bac-root .bac-card-body > :not(.bac-hint):not(.bac-box):not(.bac-notice):not(.bac-library),
#bac-root .bac-box > :not(.bac-hint):not(.bac-notice),
#bac-root .bac-hint-row {
  margin: 0 calc(-1 * var(--bac-pad)); padding: 6px var(--bac-pad); border-top: 1px solid var(--bac-line); box-sizing: border-box; }
#bac-root .bac-box { display: block; margin: 0; padding: 0; }
#bac-root .bac-optrow { display: block; }
#bac-root .bac-optrow > checkbox, #bac-root .bac-optrow > button, #bac-root .bac-optrow > menulist { margin: 0; }
/* A hint explains the row above it */
#bac-root .bac-card-body > .bac-hint:not(.bac-hint-row), #bac-root .bac-box > .bac-hint:not(.bac-hint-row) { margin: -3px 0 0; padding-bottom: 6px; }
#bac-root .bac-card .bac-bar { flex-wrap: wrap; }
#bac-root .bac-card-body .bac-notice { margin: 6px 0; }
#bac-root .bac-card-body .bac-library { margin: 6px 0; }
/* Same left edge for everything in a card: text, checkboxes, menus, buttons */
#bac-root .bac-card checkbox { margin-inline: 0; }
/* Several bars that belong together: one row, no line between them */
#bac-root .bac-stack { display: flex; flex-direction: column; gap: 6px; }
#bac-root .bac-stack > .bac-bar { margin: 0; padding: 0; border: 0; }
/* Options that belong together: one row, 2 px apart, no lines between them */
#bac-root .bac-checks { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; }
#bac-root .bac-checks > * { margin: 0; }
#bac-root .bac-checks > .bac-hint { margin: -2px 0 2px; padding-inline-start: 22px; }
#bac-root .bac-check-info { display: inline-flex; align-items: center; gap: 4px; }
#bac-root .bac-check-info > checkbox { margin: 0; }
/* A part of a card: rows separated by space, not by lines */
#bac-root .bac-subsec { display: flex; flex-direction: column; gap: 6px; }
#bac-root .bac-subhead-row { display: flex; align-items: center; gap: 6px; }
#bac-root .bac-subhead { margin: 0; font-size: 1em; font-weight: 600; }
#bac-root .bac-subsec > .bac-hint { margin: -3px 0 0; }
/* A text of several paragraphs: one row */
#bac-root .bac-prose > p { margin: 0 0 6px; }
#bac-root .bac-prose > :last-child { margin-bottom: 0; }
#bac-root .bac-about-text { margin: 0 0 6px; line-height: 1.5; }
#bac-root .bac-card-body > .bac-hint.bac-about-meta:not(.bac-hint-row) { margin-top: 2px; }
#bac-root .bac-credits { margin: 4px 0 0; padding-inline-start: 20px; line-height: 1.6; list-style: none; }
#bac-root .bac-credits > li { margin: 2px 0; }
#bac-root .bac-credits a { color: var(--bac-accent); cursor: pointer; }

/* ↺ of a card: 20 × 20, only visible while a setting of the card differs from its default */
#bac-root .bac-card-reset { -moz-appearance: none; appearance: none; flex: none; display: inline-flex; align-items: center; justify-content: center;
  width: 20px; height: 20px; margin: 0; padding: 0; border: 1px solid transparent; border-radius: 5px; background: transparent;
  color: var(--bac-muted); cursor: pointer; }
#bac-root .bac-card-reset:hover { color: var(--bac-accent); border-color: var(--bac-border); background: var(--bac-bg); }
#bac-root .bac-card-reset:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -2px; }
#bac-root .bac-card-reset[hidden] { display: inline-flex; visibility: hidden; }

/* ---- Controls ---------------------------------------------------------------- */
/* Label left, control right-aligned with one width for all menus (settings of the operating systems) */
#bac-root .bac-field { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 4px 12px; --bac-ctl: 220px; }
#bac-root .bac-field-label { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
#bac-root .bac-field > menulist, #bac-root .bac-field > .bac-slot { justify-self: end; width: var(--bac-ctl); max-width: 100%; margin: 0; min-width: 0; }
#bac-root .bac-field > .bac-slot > menulist { width: 100%; margin: 0; min-width: 0; }
#bac-root .bac-field > .bac-stepper, #bac-root .bac-field > input, #bac-root .bac-field > .bac-segs { justify-self: end; margin: 0; }
#bac-root .bac-inline { display: flex; align-items: center; justify-content: flex-end; gap: 6px; min-width: 0; }
#bac-root .bac-inline > menulist { width: var(--bac-ctl); min-width: 0; margin: 0; }
#bac-root .bac-inline > button { margin: 0; }
#bac-root .bac-scope > checkbox { justify-self: end; margin: 0; }
#bac-root .bac-scope .bac-bar { flex-wrap: nowrap; }
#bac-root .bac-scope-menu { flex: 1; min-width: 0; }
#bac-root .bac-profile-menu { min-width: 240px; margin-inline-start: 0; }
#bac-root .bac-profile-row { justify-content: space-between; }
#bac-root .bac-profile-row > .bac-profile-menu { flex: 1 1 240px; max-width: 360px; }
#bac-root .bac-group { display: inline-flex; flex: none; flex-wrap: nowrap; align-items: center; gap: 6px; }
#bac-root .bac-group > button { margin: 0; }
/* Segments: two to four short values; 1 px between them, the chosen one in the accent color */
#bac-root .bac-segs { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--bac-border); border-radius: 6px; overflow: hidden; }
#bac-root .bac-seg { -moz-appearance: none; appearance: none; border: none; margin: 0; min-width: 0; padding: 2px 8px; font: inherit; font-size: 12.5px;
  line-height: 16px; background: transparent; color: inherit; cursor: pointer; }
#bac-root .bac-seg + .bac-seg { border-inline-start: 1px solid var(--bac-border); }
#bac-root .bac-seg:hover:not(.bac-seg-on) { background: var(--fill-quinary, rgba(127,127,127,.15)); }
#bac-root .bac-seg-on { background: var(--bac-accent); color: var(--bac-on-accent); }
#bac-root .bac-seg:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -2px; }
/* Number with − and +: one framed control in the colors of the cards */
#bac-root .bac-stepper { display: inline-flex; align-items: stretch; height: 24px; box-sizing: border-box; border-radius: 5px; overflow: hidden;
  border: 1px solid var(--bac-line); background: var(--bac-bg); }
#bac-root .bac-stepper:focus-within { outline: 2px solid var(--bac-accent); outline-offset: 1px; }
#bac-root .bac-step-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; min-width: 0; height: auto; min-height: 0; margin: 0; padding: 0; border: none; border-radius: 0;
  background: var(--bac-head); color: inherit; cursor: pointer; }
#bac-root .bac-step-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--fill-primary, #000) 8%, var(--bac-bg)); }
#bac-root .bac-step-btn:disabled { color: var(--bac-muted); opacity: .45; cursor: default; }
#bac-root .bac-step-val { -moz-appearance: textfield; appearance: textfield; width: 4ch; height: auto; min-height: 0; margin: 0; padding: 0 4px;
  line-height: 22px; border: none; border-radius: 0; box-sizing: content-box;
  border-inline: 1px solid var(--bac-line); text-align: center; font: inherit; font-variant-numeric: tabular-nums; background: transparent; color: inherit; outline: none; }
/* Slider with number field and unit: track 4 px, handle 14 px in the accent color */
#bac-root .bac-rangepair { display: flex; align-items: center; gap: 8px; justify-self: stretch; min-width: 0; }
#bac-root .bac-field > .bac-rangepair { justify-self: end; width: 340px; max-width: 100%; }
#bac-root .bac-range-end { flex: none; display: inline-flex; align-items: center; gap: 4px; }
#bac-root .bac-range-unit { color: var(--bac-muted); font-size: 11.5px; min-width: 2ch; }
#bac-root .bac-range { position: relative; flex: 1; min-width: 140px; height: 20px; }
#bac-root .bac-range-track, #bac-root .bac-range-fill { position: absolute; top: 50%; height: 4px; margin-top: -2px; border-radius: 2px; }
#bac-root .bac-range-track { left: 0; right: 0; background: var(--bac-line); }
#bac-root .bac-range-fill { background: var(--bac-accent); }
#bac-root .bac-range-input { -moz-appearance: none; appearance: none; position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0;
  background: transparent; }
#bac-root .bac-range-input::-moz-range-track { background: transparent; border: 0; }
#bac-root .bac-range-input::-moz-range-progress { background: transparent; }
#bac-root .bac-range-input::-moz-range-thumb { width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%;
  border: 2px solid var(--bac-bg); background: var(--bac-accent); box-shadow: var(--bac-shadow-knob); cursor: grab; }
#bac-root .bac-range-input::-webkit-slider-runnable-track { background: transparent; border: 0; height: 100%; }
#bac-root .bac-range-input::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: 3px; box-sizing: border-box;
  border-radius: 50%; border: 2px solid var(--bac-bg); background: var(--bac-accent); box-shadow: var(--bac-shadow-knob); cursor: grab; }
#bac-root .bac-range-input:focus-visible { outline: none; }
#bac-root .bac-range-input:focus-visible::-moz-range-thumb { outline: 2px solid var(--bac-accent); outline-offset: 1px; }
#bac-root .bac-range-input:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--bac-accent); outline-offset: 1px; }
/* On/off switch in the head of a card: light gray track and white knob when off, accent color when on */
#bac-root .bac-switch { -moz-appearance: none; appearance: none; position: relative; flex: none; margin: 0; margin-inline-start: auto;
  width: 30px; height: 17px; padding: 0; border-radius: var(--bac-radius-pill); box-sizing: border-box; cursor: pointer;
  border: 1px solid var(--bac-line); background: color-mix(in srgb, var(--fill-primary, #000) 10%, var(--bac-bg));
  transition: background-color var(--bac-dur) ease; }
#bac-root .bac-switch:hover { background: color-mix(in srgb, var(--fill-primary, #000) 16%, var(--bac-bg)); }
#bac-root .bac-switch-knob { position: absolute; top: 1px; inset-inline-start: 1px; width: 13px; height: 13px; border-radius: 50%;
  background: var(--bac-on-accent); box-shadow: var(--bac-shadow-knob); transition: inset-inline-start var(--bac-dur) ease; }
#bac-root .bac-switch[aria-checked="true"] { background: var(--bac-accent); border-color: var(--bac-accent); }
#bac-root .bac-switch[aria-checked="true"]:hover { filter: brightness(.92); }
#bac-root .bac-switch[aria-checked="true"] .bac-switch-knob { inset-inline-start: 14px; }
#bac-root .bac-switch:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: 2px; }
/* Small, quiet “i”; stronger on hover and focus */
#bac-root .bac-info { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 13px; height: 13px; flex: none;
  box-sizing: border-box; border-radius: 50%; border: 1px solid currentColor; color: var(--bac-muted);
  font: italic 700 8.5px/1 Georgia, serif; cursor: help; user-select: none; }
#bac-root .bac-info:hover, #bac-root .bac-info:focus { color: var(--bac-accent); outline: none; }
#bac-root .bac-info:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: 1px; }
#bac-root .bac-info-pop { display: none; position: fixed; z-index: 1000; width: 330px; padding: 10px 12px;
  border-radius: 6px; background: var(--bac-raise); color: var(--fill-primary, CanvasText); border: 1px solid var(--bac-border);
  box-shadow: var(--bac-shadow-float); font: 12px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; font-style: normal; font-weight: normal;
  cursor: default; white-space: normal; text-align: left; }
#bac-root .bac-info:hover .bac-info-pop, #bac-root .bac-info:focus .bac-info-pop { display: block; }
#bac-root .bac-info-par { display: block; white-space: pre-line; }
#bac-root .bac-info-par + .bac-info-par { margin-top: 7px; }
#bac-root .bac-icon-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center;
  width: 24px; height: 24px; padding: 0; border: none; border-radius: 5px; background: transparent; color: var(--bac-muted); font: inherit; line-height: 1; }
#bac-root .bac-icon-btn:hover:not(:disabled) { background: var(--bac-border); color: inherit; }
#bac-root .bac-icon-btn:disabled { opacity: .3; }
#bac-root .bac-icon-btn:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -1px; }

/* ---- Colors of a profile: editable list ------------------------------------- */
#bac-root .bac-list { position: relative; display: flex; flex-direction: column; gap: 4px; }
#bac-root .bac-row { position: relative; display: flex; align-items: flex-start; gap: 8px; padding: 2px 6px;
  border-radius: 5px; border: 1px solid transparent; background: var(--bac-bg); box-sizing: border-box;
  transition: opacity var(--bac-dur) ease, height var(--bac-dur) ease, margin var(--bac-dur) ease, padding var(--bac-dur) ease, box-shadow var(--bac-dur) ease; }
#bac-root .bac-row:hover { border-color: var(--bac-border); }
#bac-root .bac-row.bac-off .bac-swatch { opacity: .35; }
#bac-root .bac-row.bac-off .bac-label:not(:focus):not(.bac-empty) { color: var(--bac-muted); text-decoration: line-through; }
#bac-root .bac-row.bac-dragging { z-index: 5; border-color: var(--bac-accent); box-shadow: var(--bac-shadow-float); background: var(--bac-raise); }
#bac-root .bac-row.bac-enter { opacity: 0; transform: translateY(-6px); }
#bac-root .bac-row.bac-removing { opacity: 0; height: 0 !important; padding-top: 0; padding-bottom: 0; margin-top: -4px; overflow: hidden; }
#bac-root .bac-row.bac-duplicate .bac-swatch-fill { outline: 2px solid var(--bac-danger); outline-offset: 1px; }
#bac-root .bac-handle { cursor: grab; user-select: none; color: var(--bac-muted); font-size: 16px; line-height: 1; padding: 2px; touch-action: none; }
#bac-root .bac-dragging .bac-handle { cursor: grabbing; }
#bac-root .bac-pos { width: 1.5em; text-align: right; color: var(--bac-muted); font-variant-numeric: tabular-nums; font-size: 12px; }
#bac-root .bac-handle, #bac-root .bac-pos, #bac-root .bac-usage { height: 24px; box-sizing: border-box; display: inline-flex; align-items: center; }
#bac-root .bac-pos, #bac-root .bac-usage { justify-content: flex-end; }
#bac-root .bac-visible { margin: 5px 0 0 !important; }
/* Swatch: 16 px color in a 24 px button (WCAG 2.5.8), radius 4, thin inner line; darker line on hover */
#bac-root .bac-swatch { -moz-appearance: none !important; appearance: none !important; display: inline-flex; align-items: center; justify-content: center;
  flex: none; width: 24px; height: 24px; min-width: 0; min-height: 0; margin: 0 !important; padding: 0 !important; border: 0 !important;
  border-radius: 5px; background: transparent !important; background-image: none !important; cursor: pointer; }
#bac-root .bac-swatch-fill { display: block; width: 16px; height: 16px; border-radius: 4px; background: var(--c);
  box-shadow: inset 0 0 0 1px var(--bac-swatch-line); }
#bac-root .bac-swatch:hover .bac-swatch-fill { box-shadow: inset 0 0 0 1px var(--bac-swatch-line-hover); }
#bac-root .bac-swatch:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -2px; }
#bac-root .bac-labelcol { flex: 1; min-width: 0; display: flex; flex-direction: column; }
#bac-root .bac-label { flex: none; min-width: 0; font: inherit; height: 24px; min-height: 0; box-sizing: border-box; padding: 0 6px; line-height: 22px;
  border-radius: 5px; margin: 0; border: 1px solid var(--bac-border); background: var(--bac-bg); color: inherit; }
#bac-root .bac-label.bac-empty:not(:focus) { background: transparent; }
#bac-root .bac-label::placeholder { color: var(--bac-muted); opacity: .6; font-style: italic; }
#bac-root .bac-label:focus::placeholder { color: transparent; }
#bac-root .bac-label:focus { outline: 2px solid color-mix(in srgb, var(--bac-accent) 55%, transparent); outline-offset: 0; }
#bac-root .bac-desc { display: block; box-sizing: border-box; width: 100%; min-height: 0; margin: 2px 0 0; padding: 2px 6px;
  resize: none; overflow: hidden; border: 1px solid transparent; border-radius: 5px; background: transparent;
  color: var(--bac-muted); font: inherit; font-size: 12px; line-height: 1.4; }
#bac-root .bac-desc:not(:focus) { max-height: calc(3 * 1.4em + 6px); }
#bac-root .bac-desc::placeholder { color: var(--bac-muted); font-style: italic; opacity: .75; }
#bac-root .bac-desc:hover { border-color: var(--bac-border); }
#bac-root .bac-desc:focus { color: inherit; background: var(--bac-bg); border-color: var(--bac-border);
  outline: 2px solid color-mix(in srgb, var(--bac-accent) 55%, transparent); outline-offset: 0; }
/* Other profiles with this color; fixed width, so all label fields are equally wide */
#bac-root .bac-shared { height: 24px; width: 2.4em; flex: none; display: inline-flex; align-items: center; justify-content: flex-end; gap: 2px;
  font-size: 11px; color: var(--bac-muted); font-variant-numeric: tabular-nums; }
#bac-root .bac-shared[hidden] { display: inline-flex; visibility: hidden; }
#bac-root .bac-usage { gap: 2px; font-size: 11px; color: var(--bac-muted); width: 2.6em; margin-inline-start: -4px; text-align: right; font-variant-numeric: tabular-nums; }
/* Delete: a flat × 24 × 24, muted, red on hover */
#bac-root .bac-del { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; justify-content: center; flex: none;
  border: none; background: transparent; color: var(--bac-muted); cursor: pointer; width: 24px; height: 24px; border-radius: 5px;
  padding: 0; margin: 0 !important; min-width: 0; }
#bac-root .bac-del:hover:not(:disabled) { background: color-mix(in srgb, var(--bac-danger) 12%, transparent); color: var(--bac-danger); }
#bac-root .bac-del:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -1px; }
#bac-root .bac-del:disabled { opacity: .25; cursor: default; }
#bac-root .bac-order { justify-content: space-between; }
#bac-root .bac-order .bac-pal-name { margin: 0; }
/* Save bar: appears with unsaved changes and stays at the bottom */
#bac-root .bac-actions { margin-top: 12px; padding-top: 8px; border-top: 1px solid var(--bac-border); }
#bac-root .bac-savebar:not(.bac-actions-dirty) { display: none; }
#bac-root .bac-savebar.bac-actions-dirty { position: sticky; bottom: 0; z-index: 4; flex-wrap: nowrap; margin: 4px 0 0; padding: 8px 14px;
  border-radius: 6px; background: var(--bac-head); border: 1px solid var(--bac-line); box-shadow: var(--bac-shadow-bar); }
#bac-root .bac-actions-dirty .bac-spacer { min-width: 0; }
#bac-root .bac-actions-dirty .bac-status { font-weight: 600; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
#bac-root .bac-actions-dirty .bac-save { -moz-appearance: none; appearance: none; background: var(--bac-accent); color: var(--bac-on-accent);
  border: 1px solid transparent; border-radius: 5px; padding: 2px 12px; }
#bac-root .bac-actions-dirty .bac-save:hover { filter: brightness(.9); }
#bac-root .bac-status { color: var(--bac-unsaved); font-size: 12px; margin-inline-end: 4px; }

/* ---- Palette menu and template library --------------------------------------- */
/* Zotero's context menu (menu-style.js), placed above its button; each palette with its colors at 10 px */
#bac-root .bac-palmenu { position: absolute; z-index: 20; width: max-content; min-width: 220px; }
#bac-root .bac-palmenu .bac-mi { gap: 16px; }
#bac-root .bac-mini { display: flex; gap: 2px; flex: none; }
#bac-root .bac-mini > span { width: 10px; height: 10px; border-radius: 3.5px; box-sizing: border-box; box-shadow: inset 0 0 0 1px var(--bac-swatch-line); }
#bac-root .bac-mini > .bac-mini-free { background: var(--bac-line); box-shadow: none; }
#bac-root .bac-popover { position: absolute; z-index: 20; width: 340px; padding: 6px; border-radius: 6px; box-sizing: border-box;
  background: var(--bac-raise); border: 1px solid var(--bac-border); box-shadow: var(--bac-shadow-float); }
#bac-root .bac-pop-hint { margin: 6px 6px 2px; }
#bac-root .bac-palettes { display: flex; flex-direction: column; gap: 6px; }
#bac-root .bac-library { padding: 10px 12px; border-radius: 6px; border: 1px solid var(--bac-line); background: var(--bac-head); }
#bac-root .bac-library-title { font-weight: 700; margin-bottom: 4px; }
#bac-root .bac-tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 8px; margin-top: 8px; }
#bac-root .bac-tpl { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 6px; border: 1px solid var(--bac-line); background: var(--bac-bg); }
#bac-root .bac-tpl-name { font-weight: 600; }
#bac-root .bac-tpl.bac-tpl-builtin { border-color: color-mix(in srgb, var(--bac-accent) 55%, var(--bac-line)); }
#bac-root .bac-tpl-source { font-size: 11px; color: var(--bac-muted); font-style: italic; }
#bac-root .bac-tpl-desc { font-size: 12px; line-height: 1.4; }
#bac-root .bac-tpl-actions { margin: auto 0 0; padding: 0; }
#bac-root .bac-chips { display: flex; flex-wrap: wrap; gap: 4px; }
#bac-root .bac-chip { display: inline-flex; align-items: center; gap: 4px; padding: 0 7px 0 4px; line-height: 16px; border-radius: var(--bac-radius-pill);
  font-size: 11px; border: 1px solid var(--bac-border); background: var(--bac-raise); }
#bac-root .bac-chip.bac-chip-empty { border-style: dashed; color: var(--bac-muted); font-style: italic; }
#bac-root .bac-chip-dot { width: 10px; height: 10px; border-radius: 3.5px; flex: none; box-shadow: inset 0 0 0 1px var(--bac-swatch-line); }
#bac-root .bac-community { margin: 8px 0 0; padding: 0; }

/* ---- Color picker ---------------------------------------------------------------- */
#bac-root .bac-picker { position: absolute; z-index: 20; width: 264px; padding: 10px; border-radius: 6px; box-sizing: border-box;
  background: var(--bac-raise); border: 1px solid var(--bac-border); box-shadow: var(--bac-shadow-float);
  display: flex; flex-direction: column; gap: 8px; }
#bac-root .bac-sv { position: relative; height: 140px; border-radius: 6px; cursor: crosshair; touch-action: none;
  background-image: linear-gradient(to top, #000, rgba(0,0,0,0)), linear-gradient(to right, #fff, rgba(255,255,255,0)); } /* design-allow: color model of the picker */
#bac-root .bac-hue { position: relative; height: 12px; border-radius: 6px; cursor: pointer; touch-action: none;
  background: linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00); } /* design-allow: color model of the picker */
#bac-root .bac-knob { position: absolute; width: 12px; height: 12px; margin: -6px 0 0 -6px; border-radius: 50%;
  border: 2px solid #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.4), 0 1px 3px rgba(0,0,0,.4); pointer-events: none; box-sizing: border-box; } /* design-allow: color model of the picker */
#bac-root .bac-hue .bac-knob { top: 50%; }
#bac-root .bac-prow { display: flex; align-items: center; gap: 6px; }
#bac-root .bac-preview { display: flex; width: 38px; height: 24px; border-radius: 5px; overflow: hidden; box-shadow: inset 0 0 0 1px var(--bac-swatch-line); flex: none; }
#bac-root .bac-preview > span { flex: 1; }
#bac-root .bac-hexin { flex: 1; min-width: 0; font-family: ui-monospace, Menlo, Consolas, monospace; padding: 2px 6px; margin: 0;
  border-radius: 5px; border: 1px solid var(--bac-border); background: var(--bac-bg); color: inherit; }
#bac-root .bac-pal-name { font-size: 10px; text-transform: uppercase; letter-spacing: .05em; color: var(--bac-muted); margin-bottom: 4px; }
/* Swatches of the palettes: 16 px, radius 4, 4 px apart; the chosen one with a check mark in the contrast color, no ring */
#bac-root .bac-presets { display: grid; grid-template-columns: repeat(12, 16px); gap: 4px; }
#bac-root .bac-preset { -moz-appearance: none !important; appearance: none !important; display: inline-flex; align-items: center; justify-content: center;
  width: 16px; height: 16px; min-width: 0; min-height: 0; margin: 0; padding: 0 !important; border: 0 !important; border-radius: 4px; box-sizing: border-box;
  background: var(--c); background-image: none !important; box-shadow: inset 0 0 0 1px var(--bac-swatch-line); cursor: pointer; flex: none;
  color: var(--bac-on-accent); }
#bac-root .bac-preset.bac-light { color: var(--bac-ink); }
#bac-root .bac-preset:hover { box-shadow: inset 0 0 0 1px var(--bac-swatch-line-hover); }
#bac-root .bac-preset:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: 1px; }
#bac-root .bac-check { display: none; }
#bac-root .bac-check > path { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
#bac-root .bac-preset.bac-current .bac-check { display: block; }
/* A free place: a gray square without a line */
#bac-root .bac-empty-slot { background: var(--bac-line) !important; box-shadow: none; cursor: default; }
#bac-root .bac-empty-slot:hover { box-shadow: none; }
#bac-root .bac-pal-row { display: flex; align-items: center; gap: 10px; padding: 4px 6px; border-radius: 5px; cursor: pointer; }
#bac-root .bac-pal-row:hover { background: color-mix(in srgb, var(--bac-accent) 14%, transparent); }
#bac-root .bac-pal-title { width: 6em; flex: none; }
#bac-root .bac-pal-row.bac-disabled { opacity: .5; cursor: default; }
#bac-root .bac-pal-row.bac-disabled:hover { background: transparent; }
#bac-root .bac-recent-hint { margin: 4px 0 0; font-size: 11px; }
#bac-root .bac-native { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }

/* ---- Rules: profile per collection -------------------------------------------- */
#bac-root .bac-rules { display: flex; flex-direction: column; gap: 2px; margin: 0 0 4px; }
/* Number, collection → profile, ↑ ↓ ✕ in one line; “with subcollections” below. Fixed columns, so nothing wraps */
#bac-root .bac-rule { display: grid; grid-template-columns: 1.4em minmax(0, 3fr) auto minmax(0, 2fr) 24px 24px 24px;
  align-items: center; gap: 2px 6px; padding: 6px 0; border-bottom: 1px solid var(--bac-line); }
#bac-root .bac-rule menulist { margin: 0; min-width: 0; }
#bac-root .bac-rule-sub { grid-column: 2 / -1; justify-self: start; }
#bac-root .bac-rule-no { color: var(--bac-muted); font-variant-numeric: tabular-nums; }
#bac-root .bac-rule-arrow { color: var(--bac-muted); }

/* ---- Live preview (pages “Appearance” and “General”) ----------------------------- */
/* Below the sticky tabs (z-index 7), in a box in the color of the page */
#bac-root .bac-pv-sticky { position: sticky; top: var(--bac-nav-h, 0px); z-index: 8; margin-bottom: 12px;
  background: var(--bac-page, var(--bac-bg)); }
#bac-root .bac-pv-card { margin-bottom: 0; overflow: visible; }
#bac-root .bac-pv-card > .bac-card-head { border-radius: 6px 6px 0 0; }
#bac-root .bac-pv { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 12px 24px; padding: 4px 0 6px; }
#bac-root .bac-pv-part { display: flex; flex-direction: column; gap: 4px; border-radius: 6px; }
#bac-root .bac-pv-cap { font-size: 11px; color: var(--bac-muted); }
#bac-root .bac-pv-target { cursor: pointer; }
#bac-root .bac-pv-target:hover { outline: 1.5px dashed color-mix(in srgb, var(--bac-accent) 70%, transparent); outline-offset: 3px; }
#bac-root .bac-pv-target:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: 3px; }
/* Selection popup: colors in their rows, the customize button, the selected text below */
#bac-root .bac-pv-popup { display: flex; flex-direction: column; gap: 8px; }
#bac-root .bac-pv-colors { display: grid; gap: 2px; align-self: flex-start; padding: 4px; border-radius: 6px;
  background: var(--bac-raise); border: 1px solid var(--bac-line); box-shadow: var(--bac-shadow-tip); }
#bac-root .bac-pv-cbtn { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px;
  border-radius: 4px; color: var(--bac-muted); }
#bac-root .bac-pv-cbtn:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
#bac-root .bac-pv-sw { display: block; width: 14px; height: 14px; border-radius: 4px; box-shadow: inset 0 0 0 1px var(--bac-swatch-line); flex: none; }
#bac-root .bac-pv-sample { display: flex; flex-direction: column; gap: 4px; width: 150px; }
#bac-root .bac-pv-sample > span { height: 4px; border-radius: 2px; background: var(--bac-line); }
#bac-root .bac-pv-sample > span:nth-child(2) { width: 85%; background: color-mix(in srgb, var(--bac-accent) 35%, transparent); }
#bac-root .bac-pv-sample > span:nth-child(3) { width: 60%; }
/* Label of a color after the hover delay: like the label in the reader */
#bac-root .bac-pv-ctip { position: absolute; top: calc(100% + 4px); left: 50%; transform: translateX(-50%); z-index: 2;
  display: inline-flex; align-items: center; gap: 6px; padding: 2px 8px; border-radius: 5px; white-space: nowrap; font-size: 12px;
  color: var(--fill-primary, CanvasText); background: var(--bac-raise); border: 1px solid var(--bac-border); box-shadow: var(--bac-shadow-tip);
  pointer-events: none; }
/* Context menu of an annotation: Zotero's menu, without its floating shadow */
#bac-root .bac-pv-menu { width: 210px; box-shadow: var(--bac-shadow-tip); }
/* Reader toolbar: Zotero's tools and the button with the profile */
#bac-root .bac-pv-toolbar { display: flex; align-items: center; gap: 4px; min-width: 260px; height: 32px; box-sizing: border-box; padding: 0 6px;
  border-radius: 6px; border: 1px solid var(--bac-line); background: var(--bac-head); }
#bac-root .bac-pv-tool { width: 20px; height: 20px; border-radius: 4px; background: color-mix(in srgb, var(--fill-primary, #000) 10%, transparent); }
#bac-root .bac-pv-tbtn { display: inline-flex; align-items: center; gap: 4px; max-width: 220px; height: 24px; padding: 0 6px; border-radius: 5px;
  font-size: 12px; color: var(--fill-primary, CanvasText); }
#bac-root .bac-pv-tbtn:hover { background: var(--fill-quinary, rgba(127,127,127,.15)); }
#bac-root .bac-pv-tbtn > svg { flex: none; }
#bac-root .bac-pv-tname { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
/* Tooltip of a part: the cards that set it; a click goes there */
#bac-root .bac-pvtip { position: absolute; z-index: 30; max-width: 340px; padding: 6px 8px; border-radius: 6px; font-size: 12px; line-height: 1.4;
  background: var(--bac-raise); border: 1px solid var(--bac-border); box-shadow: var(--bac-shadow-tip); pointer-events: none; }
#bac-root .bac-pvtip-title { font-weight: 600; margin-bottom: 2px; }
#bac-root .bac-pvtip-hint { color: var(--bac-muted); font-size: 11px; margin-top: 2px; }
/* The card that the preview leads to lights up once and fades (2.6 s, no movement, also with reduced motion) */
#bac-root .bac-card.bac-flash { animation: bac-flash 2.6s ease-out forwards; }
@keyframes bac-flash { 0%, 15% { box-shadow: 0 0 0 2px var(--bac-accent); } 100% { box-shadow: 0 0 0 2px transparent; } }
#bac-root .bac-card.bac-flash > .bac-card-head { animation: bac-flash-head 2.6s ease-out forwards; }
@keyframes bac-flash-head { 0%, 15% { background-color: color-mix(in srgb, var(--bac-accent) 14%, var(--bac-head)); } 100% { background-color: var(--bac-head); } }

/* ---- About: “More plugins” ------------------------------------------------------- */
/* One tile per plugin of the family: logo, name, one line, three points and a button; a plugin that is not published
   yet is grayed out (design system “Better for Zotero”, “More plugins”) */
#bac-root .bac-fam { display: flex; flex-direction: column; gap: 8px; padding-block: 10px; }
#bac-root .bac-fam-item { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 4px 14px;
  padding: 10px 12px; border-radius: 6px; border: 1px solid var(--bac-line); background: var(--bac-head); }
#bac-root .bac-fam-logo { width: 44px; height: 44px; align-self: start; }
#bac-root .bac-fam-main { min-width: 0; }
#bac-root .bac-fam-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
#bac-root .bac-fam-name { font-size: 13.5px; font-weight: 700; }
#bac-root .bac-fam-badge { font-size: 10.5px; font-weight: 600; padding: 0 7px; border-radius: var(--bac-radius-pill); line-height: 16px; white-space: nowrap;
  color: var(--bac-muted); border: 1px solid var(--bac-line); background: var(--bac-bg); }
#bac-root .bac-fam-badge[hidden] { display: none; }
#bac-root .bac-fam-tag { margin-top: 2px; line-height: 1.4; }
#bac-root .bac-fam-points { margin: 4px 0 0; padding-inline-start: 16px; color: var(--bac-muted); font-size: 12px; line-height: 1.45; }
#bac-root .bac-fam-act { align-self: center; }
#bac-root .bac-fam-soon .bac-fam-logo { filter: grayscale(1); opacity: .55; }
#bac-root .bac-fam-soon .bac-fam-name, #bac-root .bac-fam-soon .bac-fam-tag { color: var(--bac-muted); }
#bac-root .bac-fam-soon .bac-fam-points { opacity: .75; }
@media (max-width: 560px) { #bac-root .bac-fam-item { grid-template-columns: 44px minmax(0, 1fr); }
  #bac-root .bac-fam-act { grid-column: 2; justify-self: start; } }
`;

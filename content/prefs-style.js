/* Better Annotations – styles of the settings page that only this plugin has
 *
 * The frame of the page (header, tabs, cards, rows, controls, “Advanced”,
 * ↺, swatches, “More plugins”) and the menus come from the family UI kit
 * (content/family-ui.js, CorsiQa/better-for-zotero). Injected by
 * PaneController.injectStyle() after the kit's styles. Colors use Zotero's
 * theme variables; the only color values written here are those of the
 * color picker's own field (black, white and the hues), which are part of
 * the color model.
 */

/* global BetterAnnotations */

BetterAnnotations.PREFS_CSS = `
/* ---- Rows of this plugin: protocol lists, scope of actions, profile menu ------- */
#bac-root .bac-logrow { display: flex; align-items: center; gap: 8px; }
#bac-root .bac-logtext { flex: 1; min-width: 0; line-height: 1.4; }
#bac-root .bac-undone .bac-logtext { opacity: .55; text-decoration: line-through; }
#bac-root .bac-undone-label { margin: 0; }
#bac-root .bac-export-count { margin: 0; }
#bac-root .bac-card-body .bac-library { margin: 6px 0; }
#bac-root .bac-scope > checkbox { justify-self: end; margin: 0; }
#bac-root .bac-scope .bac-bar { flex-wrap: nowrap; }
#bac-root .bac-scope-menu { flex: 1; min-width: 0; }
#bac-root .bac-profile-menu { min-width: 240px; margin-inline-start: 0; }
#bac-root .bac-profile-row { justify-content: space-between; }
#bac-root .bac-profile-row > .bac-profile-menu { flex: 1 1 240px; max-width: 360px; }

/* The page never widens the settings window (roadmap test.9, 1.7): its content adds nothing to the least
   width of Zotero's pane container; the page takes the width it is given */
#bac-root { contain: inline-size; min-width: 0; }

/* ---- Colors of a profile: editable list ------------------------------------- */
/* Rows of labels and subcategories in one flat list (test.9): the handle flush with the left edge of the buttons
   above the list, × flush with their right edge (frame and padding of a row lie in the padding of the card, 7 px);
   4 px between the parts (spacing scale). Level 2 starts below the swatch of the label, level 3 below the swatch
   of level 2 (--bac-l2, --bac-l3, measured in layoutIndents()); the right edge stays. */
#bac-root .bac-list { position: relative; display: flex; flex-direction: column; gap: 4px; --bac-l2: 84px; --bac-l3: 123px; }
#bac-root .bac-row, #bac-root .bac-sub-row { position: relative; display: flex; align-items: flex-start; gap: 4px; padding: 2px 6px;
  margin-inline: -7px; border-radius: 5px; border: 1px solid transparent; background: var(--bac-bg); box-sizing: border-box; }
#bac-root .bac-list > [data-level="2"] { margin-inline-start: calc(var(--bac-l2) - 7px); }
#bac-root .bac-list > [data-level="3"] { margin-inline-start: calc(var(--bac-l3) - 7px); }
#bac-root .bac-row {
  transition: opacity var(--bac-dur) ease, height var(--bac-dur) ease, margin var(--bac-dur) ease, padding var(--bac-dur) ease, box-shadow var(--bac-dur) ease; }
#bac-root .bac-row:hover, #bac-root .bac-sub-row:hover { border-color: var(--bac-border); }
#bac-root .bac-row.bac-off .bac-swatch { opacity: .35; }
#bac-root .bac-row.bac-off .bac-label:not(:focus):not(.bac-empty) { color: var(--bac-muted); text-decoration: line-through; }
/* Dragging: the element with a frame in the accent color and a floating shadow, the other rows on a gray surface */
#bac-root .bac-list > .bac-dragging { z-index: 5; border-color: var(--bac-accent); box-shadow: var(--bac-shadow-float); background: var(--bac-raise); }
#bac-root .bac-drag-on > :not(.bac-dragging) { background: var(--bac-head); border-color: var(--bac-line); }
#bac-root .bac-drag-on .bac-desc, #bac-root .bac-drag-on .bac-subs, #bac-root .bac-list > .bac-drag-hidden { display: none; }
#bac-root .bac-list > .bac-drag-invalid { opacity: .55; }
/* Target while dragging (test.10): the place where the element lands, framed in the accent color and indented like
   its level; an empty opened list shows a dashed row in the accent color; a head that opens on resting gets a
   dashed frame, an opened head a light accent surface */
#bac-root .bac-list > .bac-drag-spacer { flex: none; margin-bottom: -4px; background: none; border: 0; }
#bac-root .bac-drop-target { position: absolute; z-index: 4; left: -7px; right: -7px; box-sizing: border-box; pointer-events: none;
  border: 2px solid var(--bac-accent); border-radius: 5px; background: color-mix(in srgb, var(--bac-accent) 12%, transparent); }
#bac-root .bac-drop-target[data-level="2"] { left: calc(var(--bac-l2) - 7px); }
#bac-root .bac-drop-target[data-level="3"] { left: calc(var(--bac-l3) - 7px); }
#bac-root .bac-drop-slot { height: 28px; margin-inline: -7px; border-radius: 5px; border: 1px dashed var(--bac-accent); box-sizing: border-box;
  background: color-mix(in srgb, var(--bac-accent) 6%, transparent) !important; }
#bac-root .bac-drag-on > .bac-drop-wait { border: 1px dashed var(--bac-accent); }
#bac-root .bac-drag-on > .bac-drop-open { border-color: var(--bac-accent); background: color-mix(in srgb, var(--bac-accent) 10%, var(--bac-bg)); }
#bac-root .bac-drop-slot[data-level="2"] { margin-inline-start: calc(var(--bac-l2) - 7px); }
#bac-root .bac-drop-slot[data-level="3"] { margin-inline-start: calc(var(--bac-l3) - 7px); }
#bac-root.bac-grabbing, #bac-root.bac-grabbing * { cursor: grabbing !important; }
/* A label on level 2 or 3 while dragged: the small swatch of the level, without the columns of a label */
#bac-root .bac-row:not([data-level="1"]) :is(.bac-visible, .bac-pos, .bac-shared, .bac-usage) { display: none; }
#bac-root .bac-row:not([data-level="1"]) .bac-swatch-fill { width: 12px; height: 12px; border-radius: 3.5px; }
#bac-root .bac-sub-row[data-level="1"] .bac-sub-swatch { width: 16px; height: 16px; margin: 4px; border-radius: 4px; }
#bac-root .bac-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
#bac-root .bac-row.bac-enter { opacity: 0; transform: translateY(-6px); }
#bac-root .bac-row.bac-removing { opacity: 0; height: 0 !important; padding-top: 0; padding-bottom: 0; margin-top: -4px; overflow: hidden; }
#bac-root .bac-row.bac-duplicate .bac-swatch-fill { outline: 2px solid var(--bac-danger); outline-offset: 1px; }
#bac-root .bac-handle { cursor: grab; user-select: none; color: var(--bac-muted); font-size: calc(16px * var(--bac-fs, 1)); line-height: 1; padding: 0;
  touch-action: none; flex: none; justify-content: flex-start; width: 12px; overflow: visible; white-space: nowrap; }
#bac-root .bac-dragging .bac-handle { cursor: grabbing; }
#bac-root .bac-pos { width: 2ch; margin-inline-start: -2px; flex: none; text-align: right; color: var(--bac-muted); font-variant-numeric: tabular-nums; font-size: calc(12px * var(--bac-fs, 1)); }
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
/* A value beside its button (size of the statistics) */
#bac-root .bac-hint-inline { color: var(--fill-secondary); align-self: center; margin-inline-end: 6px; font-variant-numeric: tabular-nums; }
/* Options of a checkbox: indented under it (reader toolbar) */
#bac-root .bac-checks.bac-sub { padding-inline-start: 22px; margin: 0 0 4px; }
#bac-root .bac-labelcol { flex: 1; min-width: 0; display: flex; flex-direction: column; }
/* Label fields: Zotero's own text field (frame, focus, hover per system); only size and place are set here */
#bac-root .bac-label { flex: none; min-width: 0; margin: 0; box-sizing: border-box; font: inherit; }
#bac-root .bac-row-gap { flex: none; width: 20px; }
#bac-root .bac-label::placeholder { color: var(--bac-muted); opacity: .6; font-style: italic; }
#bac-root .bac-label:focus::placeholder { color: transparent; }
/* Description: looks like a hint, a frame on hover, a full frame in the accent color with focus (as before test.9) */
#bac-root .bac-desc { display: block; box-sizing: border-box; width: 100%; min-height: 0; margin: 2px 0 0; padding: 2px 6px;
  appearance: none; resize: none; overflow: hidden; border: 1px solid transparent; border-radius: 5px; background: transparent;
  box-shadow: none; color: var(--bac-muted); font: inherit; font-size: calc(12px * var(--bac-fs, 1)); line-height: 1.4; }
#bac-root .bac-desc:hover { border-color: var(--bac-border); }
#bac-root .bac-desc:focus { color: inherit; background: var(--bac-bg); border-color: var(--bac-border);
  outline: 2px solid color-mix(in srgb, var(--bac-accent) 55%, transparent); outline-offset: 0; }
#bac-root .bac-desc:not(:focus) { max-height: calc(3 * 1.4em + 6px); }
#bac-root .bac-desc::placeholder { color: var(--bac-muted); font-style: italic; opacity: .75; }

/* Subcategories below a label (phase 6): a flat toggle and add button in the tone of the description,
   fields indented per level, + and × like the delete button of the row */
#bac-root .bac-subs { display: flex; flex-direction: column; gap: 2px; margin-top: 2px; }
#bac-root .bac-subs-head { display: flex; flex-wrap: wrap; align-items: center; gap: 2px; }
#bac-root .bac-subs-btn { -moz-appearance: none; appearance: none; display: inline-flex; align-items: center; gap: 5px; min-height: 22px; margin: 0;
  padding: 1px 6px; border: 1px solid transparent; border-radius: 5px; background: transparent; color: var(--bac-muted); font: inherit;
  font-size: calc(12px * var(--bac-fs, 1)); cursor: pointer; }
#bac-root .bac-subs-btn:hover:not(:disabled) { border-color: var(--bac-border); color: inherit; }
#bac-root .bac-subs-btn:focus-visible { outline: 2px solid var(--bac-accent); outline-offset: -1px; }
#bac-root .bac-subs-btn:disabled { opacity: .45; cursor: default; }
#bac-root .bac-subs-btn > svg { flex: none; }
#bac-root .bac-subs-toggle > svg { transition: transform var(--bac-dur) ease; }
#bac-root .bac-subs-toggle[aria-expanded="false"] > svg { transform: rotate(-90deg); }
#bac-root .bac-sub-handle { height: 24px; display: inline-flex; align-items: center; }
/* The color of a subcategory: a shade of its label's, not editable (no hover, no focus) */
#bac-root .bac-sub-swatch { flex: none; width: 12px; height: 12px; margin-top: 6px; border-radius: 3.5px; box-shadow: inset 0 0 0 1px var(--bac-swatch-line); }
#bac-root .bac-sub-col { flex: 1; min-width: 0; display: flex; flex-direction: column; }
#bac-root .bac-sub-label { font-size: calc(12px * var(--bac-fs, 1)); }
#bac-root .bac-list .bac-row-btn { margin-top: 2px; flex: none; }
/* Other profiles with this color; fixed width, so all label fields are equally wide */
#bac-root .bac-shared { height: 24px; width: 2.4em; flex: none; display: inline-flex; align-items: center; justify-content: flex-end; gap: 2px;
  font-size: calc(11px * var(--bac-fs, 1)); color: var(--bac-muted); font-variant-numeric: tabular-nums; }
#bac-root .bac-shared[hidden] { display: inline-flex; visibility: hidden; }
#bac-root .bac-usage { gap: 2px; font-size: calc(11px * var(--bac-fs, 1)); color: var(--bac-muted); width: 2.6em; margin-inline-start: -4px; text-align: right; font-variant-numeric: tabular-nums; }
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
#bac-root .bac-status { color: inherit; font-size: calc(12px * var(--bac-fs, 1)); margin-inline-end: 4px; }

/* ---- Palette menu and template library --------------------------------------- */
/* Zotero's context menu (family-ui.js), placed above its button; each palette with its colors at 10 px */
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
#bac-root .bac-tpl-source { font-size: calc(11px * var(--bac-fs, 1)); color: var(--bac-muted); font-style: italic; }
#bac-root .bac-tpl-desc { font-size: calc(12px * var(--bac-fs, 1)); line-height: 1.4; }
#bac-root .bac-tpl-actions { margin: auto 0 0; padding: 0; }
#bac-root .bac-chips { display: flex; flex-wrap: wrap; gap: 4px; }
#bac-root .bac-chip { display: inline-flex; align-items: center; gap: 4px; padding: 0 7px 0 4px; line-height: calc(16px * var(--bac-fs, 1)); border-radius: var(--bac-radius-pill);
  font-size: calc(11px * var(--bac-fs, 1)); border: 1px solid var(--bac-border); background: var(--bac-raise); }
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
/* Hex field: Zotero's text field, 7 characters wide (design system: color input) */
#bac-root .bac-hexin { flex: none; width: calc(7ch + 1.4em); box-sizing: border-box; margin: 0; font-family: ui-monospace, Menlo, Consolas, monospace; }
#bac-root .bac-pal-name { font-size: calc(10px * var(--bac-fs, 1)); text-transform: uppercase; letter-spacing: .05em; color: var(--bac-muted); margin-bottom: 4px; }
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
#bac-root .bac-recent-hint { margin: 4px 0 0; font-size: calc(11px * var(--bac-fs, 1)); }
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

`;

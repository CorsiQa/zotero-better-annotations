# Design audit: Better Annotations

Deviations of Better Annotations from the family design system “Better for Zotero”
(rules: design-system artifact, README and settings-ui; values: `design/tokens.json`,
`content/family-ui.js`). Kept as required by the family's CLAUDE.md.

Status: **open** (to be fixed or decided), **exception** (agreed, with reason),
**proposal** (the design system has no rule yet; a rule is proposed to the owner),
**fixed** (kept for the record).

Last check: 2026-12-03, kit 1.3.0 (family commit 48ad361), design system version 1.2.

## Exceptions

| Element | Deviation | Reason | Agreed |
|---|---|---|---|
| Color picker (`color-picker.js`) | Fixed values for black, white, the hue gradient and the border of the handle (`design-allow`) | They belong to the color model, not to the design | 2026-12-01 |
| Profile label in the head of an annotation, color of the profile tags (`ZBA: …`) | Signature color inside Zotero | Marks data that the plugin adds, so it is told apart from Zotero's own tags and labels (decision F2) | 2026-12-01 |
| Visible swatch in the color list | 16 px swatch inside a 24 × 24 px hit area | WCAG 2.2, 2.5.8 (target size); the visible size follows the rule | 2026-12-01 |

## Proposals (no rule in the design system yet)

| Element | Implementation | Proposed rule |
|---|---|---|
| Drag in a tree (labels and subcategories, `startTreeDrag` in `prefs-ui.js`) | While dragging, a 2 px line in the accent color with a circle at its start shows where the row lands; it is indented by 24 px per level, and moving the pointer to the side changes the level. Rows of the same level give way as in the flat list. Keyboard: Alt+↑/↓ reorders within a level | “Lists with levels: a drop line in `--color-accent`, indented by the level of the landing place, 24 px per level; the horizontal position of the pointer chooses the level within the allowed range.” |
| Swatch of a subcategory in the settings (`.bac-sub-swatch`) | 12 px, not clickable, tooltip “derived from the label color” | “A derived color that cannot be edited is shown smaller (12 px) than an editable swatch (16 px).” |

## Open

None known.

## Fixed in this branch

| Element | Before | Now | Rule |
|---|---|---|---|
| Default accent | Zotero Blue | Annotation Amethyst, first in the segments | Color rules inside Zotero (2026-12-03) |
| Frame of the selected annotation in the reader's sidebar | Zotero's blue | Accent of the plugin | Color rules inside Zotero |
| Slider track | Filled in the accent color up to the handle | Track without a fill (kit 1.3.0) | Controls, slider |
| + and × in the color list | Own button styles (`.bac-del`) | Kit class `bac-row-btn` | Buttons in list rows + and × |
| Preview of an annotation | 1000 ms default | 250 ms, 0–1000 ms | Timing and animations |
| Hide buttons in the reader's sidebar | 18 px icons, own hover color, wider gap | Zotero's `toolbar-button` with 16 px icons | Appearance of the elements in the bar |
| Settings page | Built when Zotero preloads the pane on hover | Built only when shown (`Kit.whenShown`), no change of the window size | Page layout |
| Credits | Author in the about line | Developer line first in Credits (kit 1.2.0) | Credits |

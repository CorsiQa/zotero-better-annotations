# Design audit: Better Annotations

Deviations of Better Annotations from the family design system “Better for Zotero”
(rules: design-system artifact, README and settings-ui; values: `design/tokens.json`,
`content/family-ui.js`). Kept as required by the family's CLAUDE.md.

Status: **open** (to be fixed or decided), **exception** (agreed, with reason),
**proposal** (the design system has no rule yet; a rule is proposed to the owner),
**fixed** (kept for the record).

Last check: 2026-12-06, kit 1.6.0 (family commit 25fee49), design system version 1.8.

## Exceptions

| Element | Deviation | Reason | Agreed |
|---|---|---|---|
| Color picker (`color-picker.js`) | Fixed values for black, white, the hue gradient and the border of the handle (`design-allow`) | They belong to the color model, not to the design | 2026-12-01 |
| Profile label in the head of an annotation, color of the profile tags (`ZBA: …`) | Signature color inside Zotero | Marks data that the plugin adds, so it is told apart from Zotero's own tags and labels (decision F2) | 2026-12-01 |
| Visible swatch in the color list | 16 px swatch inside a 24 × 24 px hit area | WCAG 2.2, 2.5.8 (target size); the visible size follows the rule | 2026-12-01 |

## Proposals (no rule in the design system yet)

| Element | Implementation | Proposed rule |
|---|---|---|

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
| Drag in the color list | Drop line (test.8); element at its place without a mark (test.9) | Element follows the pointer, target framed in the accent color with the place and width of its row on every level (attribute `data-mark-level`, so no level rule moves the frame), level by place and by side at the end of a group, opening on the text field (`dragDelay`), Alt+←/→ | Lists with levels (2026-12-06) |
| Swatch of a subcategory in the settings | 12 px as a proposal | 12 px, rule of the design system | Derived colors (2026-12-04) |
| Shades of subcategories | White mixed in by place among siblings (20–45 %, 55–80 %) | One color per level in OKLab, always lighter (since beta.4) | Derived colors (2026-12-04) |
| Text fields of the color list | Zotero's input with a shadow; test.9: kit class `-field`, which collided with the rows of settings (dark lower line) | Kit class `bac-textfield` for names (Zotero's search field in the settings), descriptions in the hint style | Controls, text field (kit 1.5.1) |
| Unsaved changes | Orange dot and orange status text | Dot in Zotero's accent, status text in the text color | Unsaved changes (kit 1.5.0) |
| Tabs of the settings | 12 px cover without an edge (test.8), square 12 px zone (test.9) | Band of 8 px rounded like the tabs, line following the rounding while content lies below, scrolled content visible at its rounded corners | Page layout (kit 1.5.1–1.5.3) |
| Active icon buttons (filter, descriptions, keep color), icon of the tool's subcategory | test.9 in the accent of the plugin | Zotero's icon color, gray background when pressed | Color rules inside Zotero (2026-12-06) |
| Accent color of the plugin | Annotation Amethyst by default, basic card | Zotero's blue by default, advanced card, Zotero's blue first | Color rules inside Zotero (2026-12-06) |
| Statistics of the toolbar button | Resize grip in the lower right corner; size fields in the card | Left, right and bottom edges resize, no grip; size fields in the block “Advanced” | Resizable popovers (2026-12-04) |
| Subcategories in the item pane, the window, the statistics, the popup list and the menus | Bars (test.8, test.9) | Dot in the color of the level; triangles on the left in the item pane and window (statistics: right), subcategories in the statistics only with their option | Lists with levels, outside the settings (2026-12-06) |
| Size of the settings window | Not sized; the page took the width Zotero gave it | `Kit.fitSettingsWindow` when the page is shown: largest width of the page, 3/4 of the screen height, only grows | Page layout (kit 1.6.0) |
| Reset of all settings | Only ↺ per card and “Reset Page…” | Card “Reset” last on the page General, with the offer of a full backup; profiles and switches that change the library stay | Reset ↺ (kit 1.6.0) |
| Duration of animations | 200 ms | 160 ms | Timing and animations (design system 1.8); test versions with 200 ms stored get 160 ms (data version 6) |
| German word for buttons | “Knopf” | “Button” in all German texts | Writing style (design system 1.8) |
| Heading of another profile in the section | Line height of the text, hover surface tight at the bottom | As high as a row, text centered | Lists with levels, outside the settings |
| Buttons in bars of the section, own area, window and statistics | Gap of 2–4 px between icon buttons; 4 px after the profile choice | Flush, no gap; the gap after the profile choice shrinks to 0 when narrow | Bars of icon buttons (design system 1.18) |
| Statistics panel | Background and lines of the alternative menu look, own hover | Colors of “Own menus: standard” (background, border, separators, hover, pressed) | Own menus: standard (design system 1.18) |
| Width of the toolbar button | Width of the content up to a largest width, count and icons inside | Shape Button / Compact, Width Flexible / Fixed with slider; grip at the left edge sets Fixed, snaps to Compact | Width set by dragging (design system 1.18) |
| Text of a card under “Features” in the README | Sentence as a plain paragraph, each item a paragraph of its own (design system 1.23) | Sentence in italics after the mark in Brand Violet (`docs/images/mark.svg` from `visuals/mark.py annotations`, light and dark mode) and a non-breaking space; the items in one paragraph, separated by `<br>` (GitHub removes `<small>`, `<sub>` is too small) | Core functions (design system 1.24, 2026-12-10) |
| Heading of a card under “Features” in the README | H3 below the picture; one non-breaking space after the mark (design system 1.24) | H2 with emoji at the top of the card, above the picture (GitHub draws a thin line below it); two non-breaking spaces between the mark and the sentence | Core functions (design system 1.25, 2026-12-10) |

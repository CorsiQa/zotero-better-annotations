# Changelog

All notable changes to Better Annotations are listed here.
The project uses [Semantic Versioning](https://semver.org/).

## Unreleased

Changes for the next release are collected here. The section is renamed to the version number when the release is published.

### Changed
- README: in each card under “Features”, the sentence below the heading stands in italics after a bar in Brand Violet (docs/images/mark.svg, light and dark mode), and the three to five items follow close together in one paragraph, one per line
- README: the heading of each card under “Features” stands as H2 above its picture, and a little more room separates the bar from the sentence
- README: the picture of the selection popup is cropped closer, so the popup and its list of subcategories appear larger

## 1.0.0-beta.4 – 2026-12-08

The main additions are hiding labels in the document, the new profile Better Standard, undo and redo for every change in the reader, a toolbar button whose width you can set, and many corrections to the reader's sidebar, the own area and the separate window.

### New
- **Hide labels and subcategories:** a click on the square of a label or the dot of a subcategory in the section, its own area or the separate window hides its annotations in the document and in the reader's sidebar; the square or dot then shows a thin gray outline. A label hides its subcategories as well. Hidden entries belong to the profile and are kept across restarts; “Show All” below the totals shows everything, and a new annotation in a hidden entry shows it again
- **Spacing and text size** of the list in the section, its own area and the separate window (Appearance → Section in the Item Pane): Spacing Small or Normal, Text size Small, Normal or Large
- **New Profile…** offers an empty profile with one color without a name and the new profile **Better Standard**, besides Zotero+ and a copy of the current palette. Better Standard has the eight labels of Zotero+ in the palette Pastel Bold, without the empty colors, and is also in the template library
- **Settings window:** it now also opens in the middle of the screen; General → Settings Window turns fitting and centering off
- **Width of the toolbar button:** Appearance → Reader toolbar offers the shape Button or Compact (icon and arrow) and the width Flexible or Fixed. Dragging the left edge of the button in the reader's toolbar sets Fixed and the width; narrower than the smallest width, the button becomes compact
- **Redo:** Ctrl+Y (also Ctrl+Shift+Z; macOS: Cmd+Shift+Z) redoes a change to annotations in the reader
- **Color filter hint:** while colors are chosen in Zotero's filter in the reader's sidebar, a hint below the totals of the section says so; folded, the strip of colors and tags shows a warning sign

### Changed
- **Reader sidebar:** the number of lines follows Zotero (3) unless you choose “Custom”; then it is set separately for the text and for the comment (1 to 5 each). The button “List follows the document” shows by default next to “Hide comments” and “Hide tags”; following starts when you press it
- **Own area and separate window:** the bar with the buttons stands fixed and only the list below it scrolls, with its scroll bar beside the list. In the section among Zotero's sections the bar stays at the top while you scroll through the section
- **About:** the card “More Plugins” is called “Related Plugins” and links Better Tabs, which is now published. The card “Credits” (German now also “Credits”) names the projects the plugin builds on first and the developer second
- **Narrower lists:** the own area and the separate window can get as narrow as their bar allows (about three characters of the profile name). The own area keeps its width; Zotero's item pane gets its usual width back
- **Shades of subcategories:** always lighter, also for very light colors such as yellow
- **Scroll only when needed:** a click on an annotation out of view scrolls just far enough that it appears at the nearer edge
- **Export:** with annotations of several profiles, “Profile” is the second column
- **Description and About:** the line in the header of the settings and in Zotero's list of plugins now reads “Give every annotation color a meaning: name and extend colors, build a code system, switch profiles and export annotations.” The text on the page About describes the current functions
- **Templates in Pastel Bold:** Better Standard, empty profiles and all templates use the palette Pastel Bold, so they share no color with the annotations already in your library; Zotero+ keeps Zotero's colors. Pastel Bold is second among the palettes; **+** suggests a free color of the palette the profile uses most
- **Toolbar button:** shows the profile without the number of annotations; the number stays in the statistics. Flexible by default, so long profile names take less room
- **Statistics** in the colors of Zotero's context menus (gray background, separators, hover of the buttons)
- **Buttons in a row** stand flush in the section, its own area, the separate window and the statistics, like the buttons of Zotero's side pane; the gap between the profile choice and the buttons shrinks to nothing when the list gets narrow
- **Numbers of annotations** in the section and the statistics show the colored dot and the number, without the pencil
- **Below the list:** the hints on Zotero's color filter, hidden entries and annotations without a profile stand together below a line, with the same room above and below every line

### Fixed
- **Add Label** (before “Add Color”): the new label did not appear in the list until you switched profiles
- **New profile:** after the dialogs, the settings jumped back to the profile of the document; the new profile now stays shown
- **Reader:** a click on an annotation in the sidebar did nothing (Zotero got no target from the plugin's scrolling, and the view did not move)
- **Undo in the reader:** Ctrl+Z (macOS: Cmd+Z) undoes every change to annotations in the document and in the reader's sidebar, also while an annotation is still selected: a highlight made with a chosen label, recoloring, dropping a label or subcategory, deleting. Before, it often worked only after a click elsewhere. Selecting and deselecting is not recorded
- **Section:** the total below the list was indented when subcategories are on
- **Reader sidebar:** after a reader tab had been closed, “Hide comments”, “Hide tags”, the number of lines and the other options of Appearance → Annotations only took effect in documents opened afterwards. They now apply at once in every open document, and the buttons act on the first click. The preview of a whole annotation appears again where comments or tags are hidden
- **Own area:** with more labels than fit on the screen, the list was cut off at the bottom and could not be scrolled
- **Reader sidebar:** with your own number of lines, the selected annotation did not show its whole text, and a click could leave an empty gap or show an opened comment cut to one line
- **List follows the document:** the list no longer jumps back and forth. It follows the first annotation in view in reading order and moves only when that annotation changes, also with two columns and horizontal scrolling
- **Preview of an annotation:** the comment icon stands below the colored square, and comment and text start at the same place. A long path of subcategories wraps only between its levels, the page number stays on one line, and the preview may be wider (up to 440 px)

## 1.0.0-beta.3 – 2026-12-07

The main additions are subcategories, which turn labels into a code system with three levels, settings on five pages with advanced settings and reset, an own pane next to the reader and more control over the reader's annotation sidebar.

### New
- **Subcategories:** each label can have two further levels below it, for example Method › Interview › Guide (Profiles → Code System, off by default). They are added in the color list with + and stored as one tag per annotation, “Label/Subcategory/Level 3” (with the prefix of “Labels as Tags”). Choose them by pointing at a color in the selection popup, in the context menu of an annotation and in the color menu of the reader's toolbar, where they fan out from each color, also below “More Colors” (in the toolbar for new annotations of the tool, shown beside the toolbar button until you end it), and by clicking or dragging them in the section “Better Annotations”. In the plugin's own lists and menus, subcategories show a lighter shade of their label color, computed and not editable (can be switched off); the annotation in the document keeps the label color. One button opens or closes all subcategories at once in the statistics, the section and the separate window. In the color list, drag labels and subcategories to reorder them or to move them to another level: a frame in the accent color shows where the row lands, and moving the pointer to the side changes the level. A label can become a subcategory and back; the annotations concerned get the new tag and color after a question, with undo in the history. The reader sidebar shows the path in the head of the annotation instead of the tag; the statistics count each level; the export has two columns for them. Renamed subcategories take their tags along, deleted ones can take them with them. A new color keeps the subcategory of the same name under that color. Library → Labels as Tags removes all their tags if needed
- **Page “General”** with the cards “Accent Color”, “Timing and Animations”, “Menus” and “Backup”. Animations can be switched off; with the advanced settings, one delay applies to everything that appears on hover (labels of colors, statistics) and each entry the plugin adds to Zotero's menus can be switched off on its own
- **Advanced settings:** a switch at the top shows fine values and rare variants in every card, set apart by a colored line. While it is off, a dot shows hidden values that differ from their defaults
- **Reset** for each card (↺) and for each page. Switches that change your library (“Profile applies”, “Labels as Tags”) are never reset
- **Accent color** under General (advanced setting), as in Better Tabs: Zotero Blue (default), Annotation Amethyst, the signature color of Better Annotations, gray or a color of your choice. It marks the profile and the subcategory in the head of an annotation, the frame of the selected annotation in the reader sidebar, the target while you drag a color and the chosen label in the section
- **Own pane next to the reader:** the section “Better Annotations” can get its own button in the side navigation of the reader, like Zotero's notes. It then fills the whole pane instead of sitting below the item information. Drag the button below the other buttons or use “Move to an Area of Its Own” in its context menu; both work back as well
- **Reader sidebar** (Appearance → Annotations): 1 to 5 lines of text and comment (Zotero shows 3), the whole text of the selected annotation, and a preview of the whole annotation when the pointer rests on one and something of it is cut or hidden (comment and tags below a line with their icons; the label is not repeated as a tag). The wait is set under General → Timing and Animations (advanced, 250 ms, 0 to 1000 ms). The selected annotation is marked by its frame only, without Zotero's blue background (can be switched off)
- **Hide comments and tags** in the reader sidebar, with two buttons next to Zotero's search. The selected annotation still shows them; its context menu offers “Add Comment” and “Add Tags…”
- **Scroll only when needed:** a click on an annotation in the sidebar keeps the page where it is while the annotation is visible. Otherwise the page scrolls only along the reading direction, vertically or, with horizontal scrolling, horizontally (PDFs; can be switched off)
- **Templates with descriptions:** every label of the ready-made templates comes with a one-sentence description in all languages; it is taken over with the template and shown as tooltip in the template library
- **Size of the statistics:** drag the left, right or bottom edge of the statistics of the toolbar button, or enter width and height in the block “Advanced” of Appearance → Reader Toolbar
- **More Plugins** on the page “About”: the other plugins of the family “Better for Zotero”
- **List follows the document:** a button next to “Hide comments” and “Hide tags” lets the list of annotations scroll along with the PDF, so the annotation in the upper third of the page stands at the same height in the list. It pauses while the pointer is over the list. Shown with its option under Appearance → Annotations, off by default; PDF only
- **Colors and tags** at the bottom of the reader sidebar fold to a strip with the surface of that area; folded, the strip with its arrow stays visible
- **Code System** (Profiles): descriptions, subcategories, their shades, subcategories in the statistics (off by default) and removing their tags are together in one card; it replaces the card “Labels”
- **Folding one by one:** with subcategories on, a triangle before a label or a level-2 subcategory folds its children in the section and the separate window, as in MAXQDA
- **View of the section in three steps:** this profile; also the other profiles of the document with the labels they use; these profiles with all their labels. Other profiles fold with a triangle, in the section, the separate window and the statistics alike
- **Descriptions everywhere:** with descriptions shown, every row of the section and the separate window has the pencil, also subcategories and labels of other profiles. A draft in the settings takes over the new description
- **Keyboard for levels:** in the color list, Alt+→ makes a label or subcategory the last child of the one above, Alt+← moves it one level up; a screen reader hears the result
- **Waiting while dragging** (General → Timing and Animations, advanced): how long the pointer rests on a label before its list opens, 300 ms by default
- **Reset all settings:** the card “Reset” at the end of the page General returns every setting to its default, after a question and, if you want, after a full backup. Profiles, colors, labels and the switches that change your library stay as they are

### Changed
- **Look:** the settings follow the family design system “Better for Zotero”, which Better Annotations shares with Better Tabs and Better Reader. Header, update check, language menu, advanced settings and the reset buttons look and read the same in all three plugins. Colors of buttons, switches, focus rings and selected states follow Zotero's accent color; menus, popovers and the color picker use one shadow; status labels use Zotero's colors in light and dark mode
- The settings and the item pane show the small version of the logo, which stays readable at 16 to 20 px
- **Pages:** “Profiles”, “Appearance”, “Library”, “General” and “About”. The tabs “Advanced” and “Export” are gone
  - “Profiles” (formerly “Colors and Profiles”): “Profile” chooses and manages the profiles and holds the list of its colors and labels; “Code System” holds descriptions and subcategories; “Assignment to Documents” sets whether one profile applies to all documents or each document has its own (formerly “Profile per Document”), with the default profile and the rules for collections
  - “Appearance”: all options are shown without the advanced settings. “Reader Toolbar” holds the button and the place of Zotero's tools. Where descriptions appear is set in the cards of the toolbar and of the section. The new card “Annotations” holds the profile in the head of an annotation and the colored profile tags
  - “Library”: “Labels as Tags”, “Recolor Annotations”, “Assign Profile” (only with a profile per document) and, last, “Export Annotations”
  - “General”: backups of settings and profiles, of the colors of annotations and the history are together in the card “Backup” at the end of the page
  - Each card has one line of description; longer explanations are in its “i”
- **Controls:** short choices as segments, durations as sliders without a colored fill, swatches at 16 px with a larger click area, the chosen palette color with a check mark, the palette menu in the style of Zotero's context menu, notices in paragraphs
- The first entry of the language menu is now called “Zotero language”
- Recoloring an annotation of another profile in the reader (context menu, color menu, selection popup) moves it into the profile of the document, so it gets the label of the color there
- The head of the statistics with its buttons stays at the top; only the rows scroll. The same holds for the bar of the separate window and of the own area
- Font sizes follow Zotero's font size also where the plugin sets them itself (family kit 1.1.0)
- Colors of other profiles in the section “Better Annotations” can be dragged onto annotations as well; the annotation gets the color and that profile
- The label fields use Zotero's own text field; the hex field of the color picker is 7 characters wide
- The labels in the selection popup appear after the delay under General → Timing and Animations; this replaces “Show labels immediately”. “Customize Annotations…” can be switched off separately in the context menu of an annotation and in the color menu of the toolbar. Your previous choices are taken over
- The button “Open in Separate Window” under Appearance is gone; the arrow button and the context menu of the section still open the window
- The statistics of the toolbar button and the submenu “More Colors” wait for the pointer as long as set under “Hide after”; the statistics close when the focus moves to another window
- The separate window no longer repeats the title of the document
- The settings page is built only when it is shown. Zotero's settings window no longer changes its size when the pointer passes over the entry of Better Annotations
- In the bar of the section and of the separate window, the profile name gets shorter when space runs out, so the buttons stay visible
- + and × in the color list follow the family rule for buttons in list rows
- Before the settings are converted to the new structure, the plugin saves a copy as profiles.before-v5.json in its data folder
- **Color list:** labels and subcategories form one list. A subcategory row starts flush with the text field of the level above; + and × of all levels stand in one column, the handle flush with the buttons above the list, the number close to the checkbox. Name fields look like Zotero's search field in the settings
- **Dragging in the color list:** the element follows the pointer and a frame in the accent color shows where and on which level it will land; the other rows give way. At the start all levels fold and descriptions hide; afterwards everything is as before. Resting on the text field of a label opens its list (the label is framed in the accent color), also an empty one; at the end of a group the side decides the level (further left is higher). Width and swatch follow the level
- **Shades of subcategories:** one color per level, computed in OKLab; very light colors such as yellow get darker instead of paler
- **Subcategories in the section, the separate window, the statistics, the list at the selection popup and the context menus** show a dot in the color of their level before the name; level 2 stands like the labels, only level 3 is indented
- The bar of the section shows only the profile name with ⌄ and the buttons; the name is shortened down to about 3 characters before a button would move
- Unsaved changes: the dot in the tab “Profiles” is blue (Zotero's accent), the text of the save bar has the normal text color
- Below the tabs of the settings a band rounded like the tabs shows a line while content scrolls below it; nothing scrolled shows beside the tabs, and at the rounded corners of the band the content stays visible (family kit 1.5.3)
- The page “Profiles” shows the profile of the Zotero tab that is selected when the settings open or the page is shown again, unless a draft is not saved
- The preview of an annotation: the color bar starts below the square of the head, text, comment and tags stand flush with the label
- The list at the selection popup has the surface and frame of the popup; its heading chooses the color without a subcategory
- The separate window keeps a size of at least 260 × 320 px
- Animations last 160 ms by default (family design system)
- Zotero's settings window opens wide enough for the whole width of the settings and 3/4 as high as the screen; a larger or maximized window stays as it is (family design system)
- German texts say “Button” instead of “Knopf”
- The heading of the list at the selection popup is a little smaller

### Fixed
- The buttons for hiding comments and tags in the reader sidebar look and behave like Zotero's toolbar buttons, with icons of the same size and a slash
- Messages of the settings, for example after a template was used as a new profile, no longer bring Zotero's main window to the front
- The profile label in the head of an annotation no longer flickers while a comment is typed
- After the section was moved back from its own area, its button did nothing until Zotero restarted
- After a switch between light and dark mode, the area around the tabs of the settings kept the colors of the other mode
- The toolbar button and the section “Better Annotations” always show the same profile for a document; the toolbar button is rebuilt when Zotero replaces the toolbar
- When a color is dragged onto an annotation, its label tag appears together with the new color
- Dragging a color also works in documents and reader tabs that were opened after the plugin started
- “Manage Plugins” in the notice about another plugin for annotation colors opens Zotero's plugin list
- The context menu of an annotation no longer shows an empty group or a double line after “Delete” when entries are switched off
- The focus ring of the close button in the conflict notice is visible on Windows
- The dialog about another plugin for annotation colors and the closed warning in the settings no longer return after every restart
- Content of the settings no longer disappears in an empty band below the tabs while the page scrolls
- The heading of the list at the selection popup can no longer be selected as text, and its entries react to every click
- With “Labels as Tags”, a label that becomes a subcategory (or the reverse) also gets the tag of its new label
- The settings page adds nothing to the least width of Zotero's settings window
- The settings no longer show a dark line under some rows and rounded edges above them (a class of the family kit had the name of the rows)
- “Subcategories (n)” folds and opens the list again instead of adding the rows once more
- While dragging a subcategory, the frame of the target has the width and place of its row on levels 2 and 3; it no longer reaches beyond the right edge of the window
- In the list at the selection popup, the dots of level 2 stand centered below the square of the label
- After a switch between light and dark mode, the bar of the separate window and of the own area next to the reader takes the new colors, as does the strip above colors and tags
- The heading of another profile in the section is as high as a row, so its surface on hover has the same room above and below the name


## 1.0.0-beta.2 – 2026-11-18

The main additions are a section in Zotero's item pane, drag and drop of colors, descriptions for labels and a profile per document.

### New
- **Item pane section** next to the reader and in the library: the labels of the profile with their number of annotations. A click on a label starts highlighting in its color or colors the selected text or annotations. Also available as a **separate window**, for example on a second screen
- **Drag and drop** of a color onto an annotation in the sidebar, a highlight in a PDF or selected text
- **Tab “Advanced”** with three functions that are off by default: **descriptions** for labels (in tooltips, the item pane, the statistics and exports), **labels as tags** (moved from “Tags & Library”) and a **profile per document** with profile tags “ZBA: Profile name”, rules for collections and a filter for one profile
- **Notice and one-time dialog** while Highlight Color Descriptions, Annotation Color Customizer or Just Enough Color is active, with the offer to take over their labels as a profile
- Palettes “Pastel Bold” and “Neon”; a one-time request for feedback a week after the first start

### Changed
- **Reader toolbar:** one button with the profile and its number of annotations; a click opens the profile menu, hovering shows the statistics grouped by profile. Zotero's tools stay above the middle of the document
- **Profiles:** the built-in profile “Standard” (formerly “Zotero Default”) is active after the installation and cannot be changed; “Zotero+” is an ordinary example profile. All profile menus are the same native Zotero menu
- **Export:** one column “Extract” for text and images, optional columns “Description” and “Profile”; Excel groups and sizes its columns and colors the number column; HTML starts with a legend; the folder opens afterwards; large exports no longer block Zotero
- **Look:** settings in cards with explanations and the tabs “Appearance” and “Library”, a save bar for profile changes in every tab, icons drawn like Zotero's own, tooltips in Zotero's light and dark appearance. “Customize Annotation Colors…” is now “Customize Annotations…”
- Labels of Highlight Color Descriptions are no longer taken over without asking at the first start
- Profile files and full backups include descriptions, rules for collections and the profile per document; older files remain valid
- Norwegian Bokmål and Swedish were removed; 11 languages remain

### Fixed
- Colors and labels in the selection popup and the context menu stay correct while another plugin for annotation colors is active
- With a long profile name, the item pane can be made narrow again

## 1.0.0-beta.1 – 2026-11-13

First public release (beta). Please report problems in the [issue tracker](https://github.com/CorsiQa/zotero-better-annotations/issues).

- Labels for annotation colors in the annotation context menu, the toolbar color menu, the selection popup and the sidebar color filter
- Any number of colors in any order, with drag and drop, visibility per color and a submenu for extra colors
- Profiles with the presets “Zotero+” and “Zotero Default”, profile switcher in the reader toolbar, import and export of single profiles
- Template library with ready-made profiles, for example PICO and a reading workflow
- Color picker with six palettes and recently used colors; apply a whole palette to a profile
- Statistics of the annotations in the open document by label
- Optional labels as tags, with tracking, renaming and removal of plugin tags
- Recolor and merge colors by document, selected items, collection, parent collection, library or all libraries
- Export of annotations to Excel (colored cells, images, links back to Zotero), CSV and HTML
- Backups of annotation colors, an undoable history and a full backup for moving to a new computer
- Update notice in the settings when automatic updates are turned off
- 13 languages: English, German, Spanish, French, Italian, Japanese, Norwegian Bokmål, Polish, Portuguese, Russian, Swedish, Simplified and Traditional Chinese

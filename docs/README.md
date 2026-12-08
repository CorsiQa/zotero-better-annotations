# Better Annotations – Documentation

Better Annotations extends the annotation colors of the Zotero reader. You can name colors, change them, add more colors, reorder them and keep several palettes as profiles. A section next to the reader lists the labels with their number of annotations. Advanced functions add descriptions, subcategories on two levels, labels as tags and a profile per document; further tools adjust the annotation sidebar, recolor existing annotations, export them and undo every change.

This documentation describes version 1.0.0-beta.4. Deutsch: [README.de.md](README.de.md)

## Contents

1. [Installation](#installation)
2. [Quick start](#quick-start)
3. [Where the colors appear](#where-the-colors-appear)
4. [The section “Better Annotations”](#the-section-better-annotations)
5. [The annotation sidebar](#the-annotation-sidebar)
6. [The settings](#the-settings)
7. [Settings: Profiles](#settings-profiles)
8. [Settings: Appearance](#settings-appearance)
9. [Settings: Library](#settings-library)
10. [Settings: General](#settings-general)
11. [Settings: About](#settings-about)
12. [Updates](#updates)
13. [Languages](#languages)
14. [Data and privacy](#data-and-privacy)
15. [Troubleshooting](#troubleshooting)

## Installation

1. Download the latest `better-annotations-<version>.xpi` from the [releases page](https://github.com/CorsiQa/zotero-better-annotations/releases).
2. In Zotero, open **Tools → Plugins**, click the gear icon and choose **Install Plugin From File…**.
3. Select the downloaded file.

Better Annotations is tested with Zotero 10 and built for Zotero 7 and later. Other plugins that change the same menus (“Highlight Color Descriptions”, “Annotation Color Customizer”, “Just Enough Color”) should be disabled. While one of them is active, a notice at the top of the settings says so and offers to take over its labels as a profile; a dialog appears once per plugin.

The plugin never changes existing annotations on its own. Your annotations keep their colors after installation. On first start, the plugin saves a backup of all annotation colors.

## Quick start

1. Open **Edit → Settings** (macOS: **Zotero → Settings**) and choose **Better Annotations**. The page **Profiles** opens.
2. After the installation, the profile **Standard** is active: Zotero's eight colors with their color names. Choose the example profile **Zotero+** (labels for literature work), click **Browse Templates**, or click **New Profile…**.
3. Edit a label or click a swatch to change a color, then click **Save**. Changes to “Standard” are saved as a new profile.
4. Open a PDF. Select text and pick a color, or click a label in the section **Better Annotations** next to the reader. Hover over a color to see its label.

For a code system, turn on **Use descriptions** and **Use subcategories** under **Profiles → Code System**. For a profile per document, set **Profile applies** to **Per document** under **Profiles → Assignment to Documents**.

## Where the colors appear

| Place | What the plugin does |
|---|---|
| Right-click on an annotation | Shows your colors with labels. The first 8 colors (configurable) appear directly, all others in the **More Colors** submenu, followed by **Customize Annotations…**. |
| Color menu of the reader toolbar | Same list, sets the color of the highlight, underline, note, text, image and ink tools. |
| Popup after selecting text | Shows all visible colors as buttons, the customize button at the end and the label as a tooltip. |
| Reader toolbar | One button with the profile. A click opens the profile menu; hovering or keyboard focus shows the statistics by label. Drag the left edge of the button to change its width; narrower than the smallest width, it becomes compact (icon and arrow). |
| Annotation sidebar | The color filter shows labels as tooltips. The list of annotations can be adjusted (see [The annotation sidebar](#the-annotation-sidebar)). |
| Section “Better Annotations” | In the item pane, in a pane of its own or in a separate window (see the next chapter). |

A color appears in the menus when its checkbox is selected and its label is not empty. A label that consists only of spaces counts as a label.

**Subcategories.** With subcategories turned on, pointing at a color that has subcategories opens their list: in the selection popup, in the context menu of an annotation and in the color menu of the toolbar, also below **More Colors**. A click on the heading of the list chooses the color without a subcategory. A subcategory chosen in the color menu of the toolbar applies to new annotations of the tool; the toolbar shows it beside the profile button until you click it to stop. In the plugin's own lists, subcategories show a dot in a lighter shade of their label color. The annotation in the document keeps the label color.

**Undo and redo.** Ctrl+Z (macOS: Cmd+Z) undoes the last change to annotations in the reader, and Ctrl+Y or Ctrl+Shift+Z (macOS: Cmd+Shift+Z) redoes it: creating a highlight with a chosen label, recoloring, dropping a label, deleting and the other changes in the document and in the reader's sidebar. This also works while an annotation is still selected. Selecting and deselecting annotations is not recorded. In a text field (comment, search), the keys act on the text.

## The section “Better Annotations”

The section **Better Annotations** lists the labels of the profile with the number of annotations, in the reader for the open document and in the library for the files of the selected item.

The bar at the top holds:

- **Profile name with ⌄**: opens the profile menu with all profiles and their number of annotations in the document, and **Manage Profiles…**. When space runs out, the name gets shorter, so the buttons stay visible.
- **Keep Color After Annotating** (⇄): when off, the reader returns to the pointer after each annotation.
- **View** (funnel): each click moves to the next step. This profile; also the other profiles of the document with the labels they use; these profiles with all their labels; only this profile, also in the document (Zotero's tag filter, only with a profile per document).
- **Show Descriptions** (lines): shows the descriptions below the labels.
- **Open all subcategories** or **Fold all subcategories** (with subcategories turned on).
- **Settings…**

In the list:

- **Click a label** (reader): turns on highlighting in this color (underlining, if Zotero's popup is set to underline). A second click returns to the pointer. With text or annotations selected, the click colors them once and the tool stays as it is. A click on a subcategory does the same with the subcategory.
- **Drag and drop**: drag a label or subcategory onto an annotation in the reader's sidebar, onto a highlight in a PDF or onto selected text. If the target is one of several selected annotations, all of them change. Labels of other profiles can be dragged as well; the annotation then gets that profile. Ctrl+Z (macOS: Cmd+Z) in the reader reverts the change.
- **Hide a label or subcategory**: a click on its square or dot hides its annotations in the document and in the reader's sidebar; the square or dot then shows only a thin gray outline. A label hides its subcategories as well. A click on a hidden square or dot, or on one below it, shows it again; **Show All** below the totals shows everything. Hidden entries belong to the profile and stay hidden in every document of the profile, also after a restart. A new annotation in a hidden label or subcategory shows it again. Numbers keep counting hidden annotations.
- **Color filter**: while colors are chosen in Zotero's filter at the bottom of the reader's sidebar, a hint below the totals says so, together with the hint on hidden entries.
- **Triangles** before a label or a subcategory of level 2 fold their children. Other profiles fold the same way; the section, the separate window and the statistics share this state.
- **Pencil** (with descriptions shown): edits the description of the row, also of subcategories and labels of other profiles.
- Below the list: all annotations of the document, annotations without a profile tag (**Assign**) and a warning if profiles in the document share colors.

**Where the section appears.** By default, the section stands among Zotero's sections in the item pane, with a button in the side navigation. A right click on the header of the section or on its button offers **Open in Separate Window**, **Move to an Area of Its Own** and **Remove from Sidebar**. In an area of its own, the button stands between dividers below Zotero's sections, and the section fills the whole pane next to the reader, like Zotero's notes. Dragging the button below the other buttons has the same effect; **Move to Zotero's Sections** or dragging it back undoes it. **Appearance → Section in the Item Pane** shows a removed section again. In an area of its own and in the separate window, the list can get as narrow as its bar allows: all buttons stay, the profile name shortens to a few letters. The area keeps its width; Zotero's sections get their usual width back. Among Zotero's sections, the section keeps Zotero's least width.

The header of the section also has two buttons: **Open in Separate Window** and **Show at Top**. The separate window shows the same list, follows the active reader tab and closes the reader's side pane while it is open, for example for a second screen. It keeps a size of at least 260 × 320 px.

## The annotation sidebar

Better Annotations adjusts the list of annotations on the left of the reader. The options are under **Appearance → Annotations**.

- **Lines**: Zotero shows 3 lines of text and 3 lines of comment. With **Custom**, you set 1 to 5 lines for the text and, separately, for the comment. The selected annotation shows its whole text.
- **Frame**: the selected annotation is marked by a frame in the accent color, without Zotero's blue background.
- **Preview**: when the pointer rests on an annotation and something of it is cut off or hidden, a preview shows the whole annotation. Comment and tags appear below a line with their icons; the label is not repeated as a tag. The wait is set under **General → Timing and Animations** (advanced setting, 250 ms by default).
- **Hide comments and tags**: two buttons next to Zotero's search hide them in the list. The selected annotation still shows them; its context menu offers **Add Comment** and **Add Tags…**.
- **List follows the document**: a third button lets the list scroll along with the PDF. The first annotation in view, in reading order, glides to the top of the list; the list moves only when that annotation changes. This works with two columns, spreads and horizontal scrolling. It pauses while the pointer is over the list. The button shows by default; following starts when you press it. PDF only.
- **Scroll only when needed**: a click on an annotation keeps the page where it is while the annotation is visible. Otherwise it scrolls just far enough that the annotation appears at the nearer edge of the view, also with the list following the document or not.
- **Colors and tags** at the bottom of the sidebar fold to a strip with an arrow. With a color filter set, the strip shows a warning sign.
- **Head of an annotation**: with a profile per document, it names the profile of the annotation instead of showing the profile tag. With subcategories, it shows the path such as “Crowdfunding › Success” instead of the tag.

## The settings

The settings have five pages: **Profiles**, **Appearance**, **Library**, **General** and **About**. Each page consists of cards; a card is one function with its options. The “i” next to a card title explains it in more detail.

- **Header**: version, update check, language menu and the switch **Advanced settings**.
- **Advanced settings**: shows fine values and rare variants in every card, set apart by a colored line. While it is off, a dot shows hidden values that differ from their defaults. The switch only changes what you see, never a value.
- **Reset**: ↺ in a card resets its options; **Reset Page…** at the end of a page resets the page; **Reset All Settings…** under **General** resets everything. Switches that change your library (“Profile applies”, “Labels as Tags”, “Use subcategories”) are never reset this way.
- **Saving**: changes to profiles and colors wait in a bar at the bottom of the page **Profiles** (**Save**, **Discard Changes**); a dot on the tab shows unsaved changes. All other settings apply at once.

When the settings open for the first time, Zotero's settings window grows to fit the width of the page and to 3/4 of the screen height and moves to the middle of the screen. A larger window keeps its size and is only centered; a maximized window stays as it is. You can turn this off under **General → Settings Window**.

## Settings: Profiles

### Profile

A profile stores a complete palette: colors, labels, order, visibility, descriptions and subcategories. The profile chosen here applies to all documents; with a profile per document, it is the profile you edit.

| Profile | Description |
|---|---|
| **Standard** | Built in and active after the installation: Zotero without changes, 8 colors named after the color. It cannot be changed or deleted; when you save changes to it, the plugin asks for a name and creates a new profile. |
| **Zotero+** | Example profile, created at the first start. 12 colors: Zotero's 8 colors plus teal, pink, indigo and lime, so the labels apply to the annotations already in your library. The first 8 carry labels for literature work: Key Finding, Critique / Limitation, Method & Data, Theory & Definition, Research Question / Hypothesis, Implication, Research Gap, Background. The 4 extra colors are empty and therefore hidden until you name them. It can be changed or deleted like your own profiles. |
| Your profiles | Any number of own palettes. |

- **New Profile…** asks how the profile starts: **Empty profile** (one color without a name, the first of Pastel Bold), **Better Standard** (the 8 labels of Zotero+ in the palette Pastel Bold, so they do not share a color with the annotations already in your library), **Zotero+** or **Copy of the current palette** (including unsaved changes). Then it asks for a name and shows the new profile. Profiles from the templates also use the palette Pastel Bold. **+** suggests a free color of the palette the profile uses most.
- **Rename…** and **Delete…** apply to your own profiles.
- **Export Profile…** saves the profile shown as a JSON file of its own; the file name contains the profile name. **Import Profile…** adds such a profile and shows it. Use this to exchange profiles with colleagues, for example when you work together in a group library. If the name already exists, the imported profile gets a number.
- **Browse Templates** opens the template library (see below).

If you switch profiles while there are unsaved changes, the plugin asks whether to save them. Switching profiles never changes annotations, only the labels that are shown for them.

### Template library

The library offers ready-made profiles as starting points. Using a template (**Use as New Profile…**) creates a new profile that you can change freely. Every label of the six research templates comes with a one-sentence description; it is taken over with the template and shown as a tooltip in the library.

| Template | Based on | Labels |
|---|---|---|
| Zotero+ (plugin default) | default of this plugin | Key Finding, Critique / Limitation, Method & Data, Theory & Definition, Research Question / Hypothesis, Implication, Research Gap, Background; four empty colors (Zotero's colors) |
| Better Standard | default of this plugin | the same eight labels in the palette Pastel Bold, without empty colors |
| Literature Review: TCCM | Paul & Rosado-Serrano (2019) | Theory, Context, Characteristics (Constructs), Methodology, Finding, Future Research |
| Literature Review: ADO | Paul & Benito (2018) | Antecedents, Decisions, Outcomes, Moderators & Mediators, Theory, Method, Future Research |
| Argument Analysis: Toulmin | Toulmin (1958) | Claim, Grounds / Evidence, Warrant, Backing, Qualifier, Rebuttal |
| Grounded Theory: Paradigm Model | Strauss & Corbin (1990) | Phenomenon, Causal Conditions, Context, Intervening Conditions, Actions / Interactions, Consequences, Memo |
| Evidence Extraction: PICO | Richardson et al. (1995) | Population, Intervention / Exposure, Comparison, Outcome, Study Design, Effect / Result, Risk of Bias |
| Reading Workflow | common practice | Key Point, Quote to Cite, Agree, Disagree, Question / Unclear, Definition, Follow Up (Reference), Own Idea |

A community collection for sharing your own schemes is in preparation. Until then, exchange profiles as files.

### Colors

Each row of the list is one color. A profile holds up to 40 colors.

- **⠿** handle: drag to reorder. Alt+↑/↓ in the text field moves the row as well.
- **Checkbox**: show or hide the color in the menus.
- **Number**: position in the menus. Hidden colors show “–”. A line marks where the **More Colors** submenu begins.
- **Swatch**: opens the color picker.
- **Label**: the name shown in the menus.
- **Counters**: how many of your other profiles use this color (two squares; the tooltip names them) and how many annotations in your libraries use it (marker).
- **Description** (with descriptions turned on): a click on the gray text below the label opens a field.
- **+** (with subcategories turned on): adds a subcategory below the label.
- **✕**: removes the color from the profile. Annotations keep their color.

**Subcategories** appear as rows below their label. A subcategory of level 2 starts where the text field of its label starts, a subcategory of level 3 where the text field of level 2 starts. Its **+** adds a subcategory of level 3; its swatch shows the shade of the label color and cannot be edited. The button above the list opens or folds all subcategories.

**Moving between levels.** Drag a label or subcategory by its handle: the other rows give way, and a frame in the accent color shows where and on which level it will land. Moving the pointer to the side changes the level at the end of a group (further left is higher). Resting on the text field of a label or subcategory opens its list (the wait is set under **General → Timing and Animations**). Esc cancels. By keyboard, Alt+→ in the text field makes a row the last child of the row above, Alt+← moves it one level up; a screen reader announces the result. A label can become a subcategory and back. When you save, the plugin asks whether the annotations concerned get the new tag and color; the change appears in the history and can be undone.

Below the list:

- **Reset to Zotero+…** replaces the palette with the preset.
- **Apply Palette…** maps the whole profile to another palette (for example Pastel). Colors are matched by their position in the Zotero+ order, labels stay the same.
- **Add Label** adds a new label with a free color of the palette at the end.
- **Save** stores the profile. If you changed colors that are already used by annotations, the plugin asks whether these annotations should be recolored as well. If you renamed a label or subcategory that is already used as a tag, it asks whether the tags should be renamed. Deleted subcategories can take their tags with them.

### Color picker

The picker offers a saturation/brightness field, a hue slider, a hex field, the color picker of your operating system and seven palettes with 12 colors each: Zotero+, Pastel Bold, Pastel, Neon, Strong, Muted and Earth. Below them, **Recently Used** shows the last 12 colors you chose; this row also appears under **Apply Palette…**. **Sorted** shows the palettes ordered by hue; **Zotero** shows them in the order of the Zotero+ slots, so you can see which colors correspond to each other. Zotero+ always keeps its own order. Esc restores the previous color.

### Code System

Functions for qualitative data analysis. All of them are off after the installation.

**Use descriptions.** A description says what a label or subcategory stands for and when to use it, for example the definition of a code. Descriptions are plain text with line breaks, up to 2000 characters. They appear in tooltips of the menus and the popup, in the section, in the separate window, in the statistics (optional) and as a column in exports. **Appearance** sets where they are shown. Profile files and full backups include them.

**Use subcategories.** Each label can have two further levels below it, for example Method › Interview › Guide, with up to 50 subcategories below each label or subcategory. You add them in the color list (see above) and choose them in the menus, the popup and the section. An annotation has at most one subcategory. The plugin stores it as one tag with the whole path, “Label/Subcategory/Level 3”, with the prefix of “Labels as Tags” in front. When an annotation gets another color, it takes the subcategory of the same name under the new color, else none. Turning the function off hides the subcategories; existing tags stay.

- **Shades of the label color**: subcategories show one lighter shade per level, computed by the plugin, also for very light colors such as yellow. Off: the label color.
- **Show subcategories in the statistics of the reader toolbar**: off by default.
- **Remove Tags of Subcategories…** removes all tags of subcategories from your annotations, with undo in the history. The row shows how many annotations have such tags, also while the function is off.

### Assignment to Documents

**Profile applies** decides whether one profile applies **To all documents** or each document keeps its own (**Per document**).

With **Per document**, the plugin uses, when a document opens, in this order:

1. the profile you last chose in this document,
2. the profile of most of its annotations,
3. the first rule for the collection the document was opened from (or one of its collections),
4. the default profile.

New annotations get a profile tag such as “ZBA: Literature Review” (the same in every language). The tag records which profile an annotation belongs to, so the same color can mean different things in different profiles. It syncs with the library, appears in the tag filter and in exports, and can be colored in the plugin's color if one of Zotero's nine places for colored tags is free (**Appearance → Annotations**).

Only the profile tag puts an annotation into a profile. Annotations without a tag count as “Standard” if they have one of Zotero's colors, otherwise as “No profile”. **Assign** in the section, or **Library → Assign Profile** for any area, gives them the tag of the document's profile for its colors, otherwise the tag of the profile with their color. When an annotation gets a color that its profile does not have, it moves to the profile with that color.

- **Default profile**: for documents without a choice of their own, without profile tags and without a matching rule.
- **When opening, show only the annotations of the document's profile**: turns on Zotero's tag filter.
- **Rules for collections**: give the documents of a collection a profile, optionally with subcollections; the first matching rule applies. **Add Rule** suggests the collection selected in the main window.
- Renaming a profile renames its tags; deleting a profile asks whether its tags are removed, given to another profile or kept.
- Switching to **Per document** offers to assign all existing annotations (**Turn On and Assign**, **Turn On Only**); switching back asks whether the tags stay. The choices per document and the rules are kept.

## Settings: Appearance

| Card | Settings |
|---|---|
| Selection Popup | **Adapt** to the popup width or a **Fixed** number of colors per row. Adapt: minimum number of colors per row (default 8), useful with plugins that add content to the popup, such as translators. Fixed: items per row (default 9; the customize button counts as an item, so eight colors and the button share one row). **Show the customize button in the selection popup**. |
| Context Menu | Number of colors shown directly before the **More Colors** submenu (default 8). The submenu is arranged in columns of up to 8 entries, so it does not grow out of the window. |
| Reader toolbar | **Show the profile and the annotations in the reader toolbar**: the button with the statistics. **Shape**: Button (icon, profile name and arrow) or Compact (icon and arrow). **Width** of the button: Flexible (as wide as the profile name, up to a largest width) or Fixed with **Fixed width** in px; choosing Fixed keeps the current width, and dragging the left edge of the button sets Fixed and the width. Options: warning about colors used by several profiles (with a profile per document), descriptions in the statistics. **Place Zotero's tools above the middle of the document** (on by default) keeps them in place however wide the button is. Advanced: **Size of the statistics**, automatic or width and height in px; dragging the left, right or bottom edge of the statistics sets the same values. |
| Section in the Item Pane | Switch for the section. **Button in the sidebar**: with Zotero's sections or in an area of its own. **Spacing** (Small, Normal) and **Text size** (Small, Normal, Large) of the list in the section, its own area and the separate window. Warning about shared colors (with a profile per document); descriptions in the section and in the separate window. |
| Annotations | **Reader Sidebar**: lines of text and of the comment (as in Zotero or custom), whole text of the selected annotation, frame instead of background, preview, hide comments, hide tags, buttons next to the search. **Scrolling**: scroll only when needed, button “List follows the document”. **Profile Tags** (with a profile per document): show the profile in the head of each annotation instead of the profile tag; color profile tags in Zotero. |

Whether a color creates a highlight or an underline is decided by Zotero's own toggle below the colors in the popup. Zotero remembers the last choice.

## Settings: Library

The functions on this page change annotations in your libraries. Each of them asks for confirmation first, explains the consequences and is recorded in the history so it can be undone.

### Labels as Tags

When turned on, every new annotation and every annotation whose color changes receives the label of its color as a tag. Tags come from the profile the annotation counts to and only from colors with a visible label; “Standard” adds no tags. Advanced: a **Tag prefix** such as `#` or `code: ` for tags added from now on, also for subcategories.

The plugin keeps a list of the tags it added (`tags.json`). Therefore it can:

- rename these tags when you rename a label,
- remove all of them (**Remove Plugin Tags…**, also while the function is off),
- add them again or bring them in line with the profile (**Apply Tags to Existing Annotations…**),

without touching tags you added yourself.

### Recolor Annotations

Changes the color of all annotations that use one color, for example to merge two categories or to move existing annotations to a new palette.

- **Annotations in** sets the area. It refers to the main Zotero window: the open document, the selected items, the selected collection, its parent collection (optionally with subcollections), the selected library or all libraries. If you change the selection in the main window, click **Refresh**.
- **From** lists the colors that annotations in this area currently use, with their count. The name comes from the profile on the page **Profiles**, otherwise from another profile (with its name in parentheses), otherwise it is the color name or hex code.
- **To** lists the colors of the profile on the page **Profiles**, including unsaved changes, for example after **Apply Palette…**. Other colors in use follow, so you can merge codes.
- **Update tags** gives the annotations the label of the new color as a tag and replaces a previous plugin tag. The box is checked by default when tags are enabled.

Annotations in read-only group libraries and annotations stored inside the PDF file are skipped. If you change colors on the page **Profiles** that are already in use, **Save** also asks whether existing annotations should be recolored. This then applies to all libraries.

### Assign Profile

Only with a profile per document. Gives annotations without a profile tag in an area the tag of a profile: annotations in its colors get its tag, the others the tag of the profile with their color.

### Export Annotations

Exports annotations as a table with one row per annotation. You choose the area as for recoloring and, with a profile per document, the profile.

| Column | Content |
|---|---|
| No., Label, Subcategory, Subcategory (level 3), Type | Running number (in Excel colored in the annotation color; CSV has a column with the hex code), the label from the profile of the annotation, its subcategories, highlight, underline, note, text, image or drawing |
| Extract, Comment | Highlighted text, or the image of image and drawing annotations (in CSV a placeholder such as “[Image]”), and your comment |
| Page, Citation, Link | Page label, citation as “Author (Year)” and a link that opens the annotation in Zotero |
| Details | Description of the label (optional), tags without profile tags, profile (with a profile per document), created, modified, created by (group libraries) |
| Source | Title, authors, year, collections and file name of the parent item |

In Excel, the groups “Details” and “Source” can be folded, column widths follow the content and images are scaled to the column. After an export, the folder with the file opens.

| Format | Best for |
|---|---|
| Excel (.xlsx) | Reviewing, filtering and sorting. Colored cells, embedded images, links back to Zotero, a frozen header row with filters and the sheets “Labels” (labels with descriptions and counts) and “Info” (profile, area, date). |
| CSV (.csv) | R, Python, SPSS and other statistics software. UTF-8 with commas, without colors and images. |
| HTML (.html) | Reading, printing or saving as PDF. Grouped by source or label, with colors, images and the descriptions in a legend. |

Options: order by source and page or by label; include images; add the descriptions as a column; only annotations whose color has a label.

Images of image and drawing annotations come from Zotero's cache. If an image is missing, the plugin asks Zotero to render it. If that fails, open the document once in Zotero.

## Settings: General

| Card | Settings |
|---|---|
| Accent Color (advanced) | Color of the plugin's own highlights: Zotero Blue (default), Annotation Amethyst, Gray or a color of your choice. It marks the profile and the subcategory in the head of an annotation, the frame of the selected annotation, the target while you drag a color and the chosen label in the section. Buttons and focus in the settings keep Zotero's accent color. |
| Timing and Animations | **Animations** on or off (160 ms by default). If the system asks for reduced motion, a notice says what the plugin does. Advanced: one delay for everything that appears on hover (labels of colors, statistics; 250 ms) or a delay for each element, the time until the statistics and **More Colors** close, the wait while dragging (300 ms), the wait for the preview in the sidebar (250 ms) and the duration of animations. |
| Menus (advanced) | Each entry the plugin adds to Zotero's menus can be switched off: **Customize Annotations…** in the context menu of an annotation and in the color menu of the toolbar; **Open in Separate Window**, **Move to an Area of Its Own** and **Remove from Sidebar** in the menu of the section. |
| Settings Window | **Fit and center the window** (on by default): when these settings are shown for the first time in a window, it becomes as wide as the page, 3/4 as high as the screen and moves to the middle of the screen. Off: the window keeps its size and place. |
| Backup | **Settings and Profiles**, **Colors of Annotations** and **History** (see below). |
| Reset | **Reset All Settings…** returns every setting on all pages to its default, after a question and, if you want, after a full backup (**Back Up and Reset**). Profiles, colors, labels and the switches that change your library stay as they are. |

### Full backup

**Create Full Backup…** saves all plugin data in one JSON file: profiles, settings, rules for collections, the profile chosen per document, the list of plugin tags, the history and the backups of annotation colors. Annotations, PDFs and other Zotero data are not included; they come from Zotero sync or your Zotero data directory.

On a new computer, set up Zotero as usual, install the plugin and choose **Load Full Backup…**. Libraries are stored in a portable form (“My Library” or the group ID), so tags and history work there as well. Before loading, the plugin saves the current state in the folder `full-backups`.

### Colors of annotations

A backup stores the color of every annotation. The first backup is created automatically on first start (“before installation”). **Restore…** sets the colors back and removes all plugin tags. Annotations created later and your own tags stay unchanged.

### History

Lists every change the plugin made to annotations (up to 50 entries). **Undo…** reverts one entry. Annotations that were deleted or changed again in the meantime are skipped.

## Settings: About

Shows the version, compatibility and license, the other plugins of the family “Better for Zotero” (**Related Plugins**), links to this documentation, the release notes, **Report an Issue**, **Request a Feature** (forms in the GitHub issue tracker) and the source code, the credits and the data folder (**Show Folder**).

## Updates

Zotero checks for plugin updates automatically. **Check for Updates** in the header starts the same check immediately and, if an update is available, installs it through Zotero's add-on manager. The header shows whether you have the latest version.

Whether Zotero installs updates on its own is set per plugin under **Tools → Plugins → Better Annotations → Allow automatic updates**. “Default” follows the general setting in the gear menu of the plugin manager. When you open the plugin settings, the plugin checks as well. If automatic updates are allowed, it installs a new version right away, as Zotero's plugin manager does (unless you have unsaved changes). If automatic updates are off for this plugin, a notice in the header offers **Install Update** and **Turn On Automatic Updates**. The plugin does not check in the background on its own; that is Zotero's job.

## Languages

By default, the plugin uses the language of Zotero (“Zotero language”). Available: English, German, Spanish, French, Italian, Japanese, Polish, Portuguese, Russian, Simplified and Traditional Chinese. Other languages fall back to English. You can change the language in the header.

## Data and privacy

All data is stored in `<Zotero data directory>/better-annotations/`:

| File | Content |
|---|---|
| `profiles.json` | Profiles, settings and rules for collections (previous state in `profiles.json.bak`; before the conversion to beta.3 also `profiles.before-v5.json`) |
| `documents.json` | Profile chosen by hand per document |
| `tags.json` | Tags added by the plugin |
| `history.json` | Change history for undo |
| `backups/` | Backups of annotation colors |
| `full-backups/` | Automatic state before loading a full backup |

Profiles are stored on your computer and are not synced by Zotero. To move them to another computer, use **Create Full Backup…** or export single profiles.

When you uninstall the plugin, this folder stays, so a later installation finds your profiles again. Delete it manually if you no longer need it. Tags that the plugin added stay on your annotations; remove them before uninstalling with **Remove Plugin Tags…** and **Remove Tags of Subcategories…** if you do not want to keep them.

Nothing is stored in the Zotero database apart from the annotation colors and tags you change on purpose. The only network access is the update check, which uses Zotero's own mechanism.

## Troubleshooting

**Every color underlines instead of highlighting.** Click the left half of the toggle below the colors in the selection popup. Zotero remembers this choice.

**Selecting text immediately creates a yellow highlight without a popup.** The highlight tool in the reader toolbar is active. Click it again or press Esc.

**New annotations get a subcategory I did not choose.** A subcategory chosen in the color menu of the toolbar applies to new annotations of the tool. Click it beside the profile button to stop using it.

**The menus look like Zotero's original menus or show other labels.** Another plugin may modify the same menus (the settings show a notice for the known ones), or a Zotero update changed the reader. Disable other color plugins and report the problem with the debug output (**Help → Debug Output Logging**, lines starting with `[BetterAnnotations]`).

**The toolbar buttons are missing.** They are added to documents opened after the plugin started; documents that were already open receive them within a few seconds.

**The section is missing.** Turn it on under **Appearance → Section in the Item Pane**, or right-click the side navigation and show it again.

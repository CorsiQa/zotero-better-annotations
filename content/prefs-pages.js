/* Better Annotations – settings page: content of the pages
 *
 * Structure of the design system “Better for Zotero” (settings-ui.md,
 * “Structure of the settings”), agreed on 2026-12-01 and revised on
 * 2026-12-02 (roadmap 1.0.0-beta.3, E3): Profiles, Appearance, Library,
 * General, About. A page is a family of functions, a card one function with
 * its switch in the head. Inside a card: the main choice first, then the
 * options that depend on it, at the end the block “Advanced” (keys with
 * advanced: true in SB.SCHEMA). Every card with settings has ↺; every
 * function page ends with “Reset Page…”. No preview: the plugin changes
 * little of Zotero's look (decision E5).
 *
 * Cards “Timing and Animations”, “Menus” and “More Plugins” adapted from
 * Better Tabs (content/prefs-pages.js and content/prefs-ui.js, commit 6f3538e).
 */

/* global Zotero, BetterAnnotations */

Object.assign(BetterAnnotations.PaneController.prototype, {
  renderPage(id, panel) {
    this._pageKeys = new Set();
    switch (id) {
      case "profiles":
        this.renderProfilesPage(panel);
        break;
      case "display":
        this.renderDisplayPage(panel);
        break;
      case "library":
        this.renderLibraryPage(panel);
        break;
      case "general":
        this.renderGeneralPage(panel);
        break;
      case "about":
        this.renderAboutPage(panel);
        break;
    }
    if (id !== "general" && id !== "about") {
      const title = (this.TABS.find(([t]) => t === id) || [])[1];
      const row = this.pageResetRow(title ? this.S(title) : "");
      if (row) {
        panel.append(row);
      }
    }
    this.applyAdvancedMode(panel);
    this._pageKeys = null;
  },

  // --- Page “Profiles” ---------------------------------------------------------

  /**
   * Three cards (decision of 2026-12-02): Profile (choose, manage and edit
   * the chosen profile: colors, labels, order), Labels (what a label carries
   * besides its name: descriptions, later subcategories) and Assignment to
   * Documents (one profile for all documents or one per document, with the
   * default profile and the rules for collections). How annotations and
   * descriptions appear is set under Appearance.
   */
  renderProfilesPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const profileItems = [{ value: "standard", label: S("presetZotero") }];
    if (this.Store.getProfiles().length) {
      profileItems.push("-");
      for (const p of this.Store.getProfiles()) {
        profileItems.push({ value: p.id, label: p.name });
      }
    }
    this.profileMenu = this.menulist(profileItems, this.baseId, id => this.onSelectProfile(id));
    this.profileMenu.classList.add("bac-profile-menu");
    const perDocument = SB.Profiles.enabled();
    // Buttons wrap only in groups that belong together
    const group = (...items) => this.h("span", { class: "bac-group" }, ...items);
    this.listEl = this.h("div", { class: "bac-list", role: "list" });
    this.renderList();
    this.addBtn = this.button(S("btnAddColor"), () => this.addColor());
    const paletteBtn = this.button(S("btnApplyPalette"), () => this.openPaletteMenu(paletteBtn), { tooltip: S("applyPaletteHint") });
    const info = S(perDocument ? "infoProfilePerDoc" : "infoProfile") + "\n\n" + S("infoColors")
      + (SB.descriptionsOn() ? "\n\n" + S("infoDescriptions") : "");
    const profile = this.card(S("secProfile"), info, S(perDocument ? "cardProfilePerDoc" : "cardProfile"),
      // Choosing and managing profiles: one row, even if it wraps
      this.h("div", { class: "bac-stack" },
        this.h("div", { class: "bac-bar bac-profile-row" },
          this.profileMenu,
          group(
            this.button(S("btnNewProfile"), () => this.newProfile()),
            this.button(S("btnRename"), () => this.renameProfile(), { disabled: this.isPreset() }),
            this.button(S("btnDelete"), () => this.deleteProfile(), { disabled: this.isPreset() }),
          ),
        ),
        this.h("div", { class: "bac-bar bac-profile-row" },
          group(this.button(S(this.libraryOpen ? "btnHideTemplates" : "btnTemplates"), () => {
            this.libraryOpen = !this.libraryOpen;
            this.render();
          })),
          group(
            this.button(S("btnImport"), () => this.importProfiles()),
            this.button(S("btnExport"), () => this.exportProfiles()),
          ),
        ),
      ),
      this.isPreset() ? this.hint(S("presetInfo", { name: this.draft.name })) : null,
      this.libraryOpen ? this.renderLibrary() : null,
      // The colors of the chosen profile, right below its menu
      this.listEl,
      // Everything that changes the list: one bar below it, adding on the right
      this.h("div", { class: "bac-bar bac-actions" },
        this.button(S("btnResetPlus"), () => this.resetToPlus()),
        paletteBtn,
        this.h("span", { class: "bac-spacer" }),
        this.addBtn,
      ),
    );
    profile.classList.add("bac-card-profile");
    panel.append(profile);

    // Code system (test.10): everything that extends Zotero for qualitative data analysis, off after the installation
    const labels = this.card(S("secLabels"), S("infoLabels") + "\n\n" + S("infoSubs"), S("cardLabels"),
      this.h("div", { class: "bac-checks" },
        this.check("descriptionsEnabled", "optDescriptions", { rerender: true }),
        this.hint(S("descriptionsIntro")),
        // Subcategories write tags only when one is chosen; ↺ does not switch them off (data)
        this.check("subsEnabled", "optSubs", { rerender: true }),
        this.hint(S(SB.Subs.enabled() ? "subsIntroOn" : "subsIntro")),
        // Shades of the label color (design system “Derived colors”) and the statistics, only while subcategories are on
        SB.Subs.enabled() ? this.h("div", { class: "bac-checks bac-sub" },
          this.check("subsShade", "optSubsShade", { rerender: true }),
          this.check("statsSubs", "optStatsSubs")) : null),
      // Tags of subcategories: their number and removing them (also while subcategories are off)
      this.subsCleanupRow(),
    );
    this.withReset(labels, ["descriptionsEnabled", "subsShade", "statsSubs"]);
    panel.append(labels);

    // Applies to all documents or each document (writes tags: ↺ never changes the choice)
    this.docProfileBox = this.h("div");
    const assign = this.card(S("secDocAssign"), S("infoDocProfile"), S("cardDocAssign"), this.docProfileBox);
    this.withReset(assign, ["profileFilterDefault"]);
    panel.append(assign);
    this.renderDocProfiles();
  },

  /** “Default profile” menu (profile per document). */
  defaultProfileField() {
    const Store = this.Store;
    const P = this.SB.Profiles;
    const items = Store.listForMenu().map(p => ({ value: p.id, label: p.name }));
    const menu = this.menulist(items, P.defaultId(), (id) => {
      if (id && id !== Store.data.activeProfileId) {
        this.own(() => Store.setDefault(id)).catch(e => this.SB.logError(e));
      }
    });
    menu.classList.add("bac-default-menu");
    return this.field(this.S("optDefaultProfile"), menu);
  },

  syncDefaultMenus(id) {
    for (const ml of this.root.querySelectorAll(".bac-default-menu")) {
      this.selectMenu(ml, id);
    }
  },

  /**
   * Part of the card “Profile”: whether the profile applies to all documents
   * or each document remembers its own (“Profile per Document”), and with
   * the latter the default profile, the filter and the rules for collections.
   * Turning it on or off writes tags and asks first; ↺ leaves it alone.
   */
  renderDocProfiles() {
    const S = (k, a) => this.S(k, a);
    const Store = this.Store;
    const P = this.SB.Profiles;
    const on = P.enabled();
    const scopeRow = this.field(S("optProfileScope"), this.keyed(this.segments([
      { value: "all", label: S("profileScopeAll"), tooltip: S("profileScopeAllTip") },
      { value: "each", label: S("profileScopeEach"), tooltip: S("profileScopeEachTip") },
    ], on ? "each" : "all", v => this.onProfilesToggle(v === "each"), S("optProfileScope").replace(/:\s*$/, "")), "profilesPerDocument"));
    if (!on) {
      this.fill(this.docProfileBox, scopeRow);
      this.renderAssign();
      return;
    }
    const profiles = Store.listForMenu();
    const profileItems = profiles.map(p => ({ value: p.id, label: p.name }));
    const rules = P.rules().map(r => Object.assign({}, r));
    const saveRules = () => this.own(() => Store.setRules(rules)).then(() => this.renderDocProfiles()).catch(e => this.SB.logError(e));
    const collections = this.collectionItems();
    const iconBtn = (kind, label, onClick, disabled) => this.h("button", {
      class: "bac-icon-btn",
      title: label,
      "aria-label": label,
      disabled: disabled || null,
      on: { click: onClick },
    }, this.SB.Icons.make(this.doc, kind, kind === "close" ? 14 : 16, kind === "close" ? 1.5 : 1));
    const rows = rules.map((rule, i) => {
      const coll = P.collectionOf(rule);
      const value = rule.lib + "/" + rule.key;
      const items = coll ? collections : [{ value, label: S("ruleMissingCollection") }, "-", ...collections];
      const collMenu = this.menulist(items, value, (v) => {
        const j = v ? v.indexOf("/") : -1;
        if (j > 0) {
          rule.lib = +v.slice(0, j);
          rule.key = v.slice(j + 1);
          saveRules();
        }
      });
      collMenu.classList.add("bac-rule-coll");
      collMenu.setAttribute("aria-label", S("ruleCollection"));
      if (coll) {
        collMenu.setAttribute("tooltiptext", this.collectionPath(coll)); // the full path; the menu shows the name
      }
      const profMenu = this.menulist(profileItems, rule.profileId, (id) => {
        rule.profileId = id;
        saveRules();
      });
      profMenu.classList.add("bac-rule-profile");
      profMenu.setAttribute("aria-label", S("ruleProfile"));
      const sub = this.checkbox(S("ruleSub"), rule.sub !== false, (v) => {
        rule.sub = v;
        saveRules();
      });
      const name = coll ? this.collectionPath(coll) : S("ruleMissingCollection");
      sub.classList.add("bac-rule-sub");
      return this.h("div", { class: "bac-rule", role: "listitem" },
        this.h("span", { class: "bac-rule-no", text: String(i + 1) }),
        collMenu,
        this.h("span", { class: "bac-rule-arrow", "aria-hidden": "true", text: "→" }),
        profMenu,
        iconBtn("up", S("ruleUp", { name }), () => {
          [rules[i - 1], rules[i]] = [rules[i], rules[i - 1]];
          saveRules();
        }, i === 0),
        iconBtn("down", S("ruleDown", { name }), () => {
          [rules[i + 1], rules[i]] = [rules[i], rules[i + 1]];
          saveRules();
        }, i === rules.length - 1),
        iconBtn("close", S("ruleRemove", { name }), () => {
          rules.splice(i, 1);
          saveRules();
        }),
        sub,
      );
    });
    const hasCollections = collections.some(c => c !== "-" && !c.disabled);
    const addBtn = this.button(S("btnAddRule"), () => {
      // Preset: the collection selected in the main window and the profile shown above
      let lib = null;
      let key = null;
      try {
        const sel = Zotero.getMainWindow().ZoteroPane.getSelectedCollection();
        if (sel) {
          lib = sel.libraryID;
          key = sel.key;
        }
      }
      catch (e) {}
      if (!key) {
        const first = collections.find(c => c !== "-" && !c.disabled);
        const j = first.value.indexOf("/");
        lib = +first.value.slice(0, j);
        key = first.value.slice(j + 1);
      }
      rules.push({ id: this.SB.uid("r"), lib, key, profileId: Store.getProfile(this.baseId) ? this.baseId : P.defaultId(), sub: true });
      saveRules();
    }, { disabled: !hasCollections });
    // Order: scope, default profile, filter, rules
    this.fill(this.docProfileBox,
      scopeRow,
      this.defaultProfileField(),
      this.hint(S("docProfileSummary")),
      this.h("div", { class: "bac-checks" },
        this.check("profileFilterDefault", "optProfileFilterDefault"),
        this.hint(S("hintFilterDefault"))),
      this.subsection([S("rulesTitle"), S("infoRules")],
        this.hint(S("rulesIntro")),
        rows.length
          ? this.h("div", { class: "bac-rules", role: "list" }, rows)
          : this.h("div", { class: "bac-hint", text: hasCollections ? S("rulesEmpty") : S("rulesNoCollections") }),
        this.h("div", { class: "bac-bar" }, addBtn),
      ),
    );
    this.renderAssign();
  },

  /**
   * Card “Assign Profile” (page Library): gives annotations without a
   * profile tag in an area the tag of a profile. Only with “each document”.
   */
  renderAssign() {
    const card = this.assignBox && this.assignBox.closest(".bac-card");
    if (!card) {
      return;
    }
    const S = (k, a) => this.S(k, a);
    const Store = this.Store;
    const P = this.SB.Profiles;
    card.hidden = !P.enabled();
    if (!P.enabled()) {
      this.fill(this.assignBox);
      return;
    }
    const profileItems = Store.listForMenu().map(p => ({ value: p.id, label: p.name }));
    const scope = this.scopeControls("assign", () => {});
    this.assignScope = scope;
    if (!this.assignProfile || !Store.getProfile(this.assignProfile)) {
      this.assignProfile = P.currentId();
    }
    const assignTarget = this.menulist(profileItems, this.assignProfile, (v) => {
      this.assignProfile = v;
    });
    const count = this.h("div", { class: "bac-hint" });
    this.fill(this.assignBox,
      scope.el,
      this.field(S("assignTo"), assignTarget),
      this.h("div", { class: "bac-bar" },
        count,
        this.h("span", { class: "bac-spacer" }),
        this.button(S("btnAssignProfile"), () => this.assignProfileTags())),
    );
    this.Library.countProfileTags().then((n) => {
      count.textContent = S("profileTagsCount", { n });
    }).catch(e => this.SB.logError(e));
  },

  // --- Page “Appearance” ----------------------------------------------------

  /**
   * Everything that changes how the plugin looks in Zotero; no block
   * “Advanced” on this page (decision of 2026-12-02): selection popup, menus,
   * reader toolbar (button and Zotero's tools), section in the item pane,
   * annotations (profile in the head, colored profile tags; later lines,
   * preview, tags and comments).
   */
  renderDisplayPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const fixed = SB.setting("popupLayout") === "fixed";
    const popup = this.card(S("secPopup"), S("infoPopup"), S("cardPopup"),
      this.field(S("optPopupLayout"), this.seg("popupLayout", [
        { value: "flow", label: S("layoutFlowShort"), tooltip: S("layoutFlow") },
        { value: "fixed", label: S("layoutFixedShort"), tooltip: S("layoutFixed") },
      ], { rerender: true, label: S("optPopupLayout").replace(/:\s*$/, "") })),
      fixed ? this.number("popupFixedColumns", "optPopupFixedColumns", { info: S("optPopupFixedHint") }) : null,
      fixed ? null : this.number("popupColumns", "optPopupColumns", { info: S("optPopupColumnsHint") }),
      this.h("div", { class: "bac-checks" }, this.check("showPopupButton", "optShowPopupButton")),
    );
    this.withReset(popup, ["popupLayout", "popupFixedColumns", "popupColumns", "showPopupButton"]);

    const menu = this.card(S("secContextMenu"), S("infoContextMenu"), S("cardContextMenu"),
      this.number("menuLimit", "optMenuLimit", { after: () => this.renumber() }),
      this.hint(S("optMenuLimitHint")),
    );
    this.withReset(menu, ["menuLimit"]);

    // Button with profile and statistics, and where Zotero's tools stand: one card for the toolbar
    this.toolbarBox = this.h("div");
    const toolbar = this.card(S("secToolbar"), S("infoToolbar") + "\n\n" + S("cardCenterTools") + " " + S("hintCenterTools"),
      S("cardToolbar"), this.toolbarBox);
    this.withReset(toolbar, ["showToolbarButton", "toolbarForm", "toolbarWidthMode", "toolbarWidth", "statsSharedHint", "statsDescriptions", "statsWidth", "statsHeight", "centerReaderTools"]);

    this.sectionBox = this.h("div");
    const section = this.card(S("secSidebar"), S("infoItemPane"), S("cardSidebar"), this.sectionBox);
    this.withReset(section, ["showItemPaneSection", "sidenavPlacement", "panelSpacing", "panelTextSize", "panelSharedHint", "sectionDescriptions", "popoutDescriptions"],
      { switchKey: "showItemPaneSection" });

    this.annotationsBox = this.h("div");
    const annotations = this.card(S("secAnnotationsView"), S("infoAnnotationsCard"), S("cardAnnotationsView"), this.annotationsBox);
    this.withReset(annotations, ["sidebarLinesCustom", "sidebarLines", "sidebarCommentLines", "sidebarExpandSelected", "sidebarOutlineSelected", "sidebarPreview", "sidebarHideComments", "sidebarHideTags",
      "sidebarButtons", "scrollIfNeeded", "sidebarFollowButton", "hideProfileTags", "profileTagColor"]);

    panel.append(popup, menu, toolbar, section, annotations);
    this.renderToolbarCard();
    this.renderSectionCard();
    this.renderAnnotationsCard();
  },

  /** Card “Section in the Item Pane”: switch, place of the button, warning, descriptions. The separate window opens from the section. */
  renderSectionCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const on = SB.setting("showItemPaneSection") !== false;
    this.setCardSwitch(this.sectionBox, on, S("optItemPaneSection"), async (v) => {
      await this.setKey("showItemPaneSection", v);
      this.renderSectionCard();
    });
    const shared = SB.Profiles.enabled();
    const checks = [];
    if (shared) {
      checks.push(this.check("panelSharedHint", "optSharedHint"), this.hint(S("hintSharedHint")));
    }
    if (SB.descriptionsOn()) {
      checks.push(this.check("sectionDescriptions", "optSectionDescriptions"), this.check("popoutDescriptions", "optPopoutDescriptions"));
    }
    this.fill(this.sectionBox,
      on ? this.field(S("optSidenavPlacement"), this.seg("sidenavPlacement", [
        { value: "group", label: S("sidenavGroup") },
        { value: "separate", label: S("sidenavSeparateShort"), tooltip: S("sidenavSeparate") },
      ], { label: S("optSidenavPlacement").replace(/:\s*$/, "") })) : null,
      on ? this.hint(S("hintSidenavPlacement")) : null,
      // Spacing and text size of the list (rule “Density and text size of lists”, design system 1.13): scales, Normal by default
      on ? this.field(S("optPanelSpacing"), this.seg("panelSpacing", [
        { value: "small", label: S("spacingSmall") },
        { value: "normal", label: S("spacingNormal") },
      ], { label: S("optPanelSpacing").replace(/:\s*$/, "") })) : null,
      on ? this.field(S("optPanelTextSize"), this.seg("panelTextSize", [
        { value: "small", label: S("textSizeSmall") },
        { value: "normal", label: S("textSizeNormal") },
        { value: "large", label: S("textSizeLarge") },
      ], { label: S("optPanelTextSize").replace(/:\s*$/, "") })) : null,
      on ? this.hint(S("hintPanelSize")) : null,
      on && checks.length ? this.h("div", { class: "bac-checks" }, ...checks) : null,
    );
  },

  /**
   * Card “Reader Toolbar”: the button with profile and statistics (with its
   * options) and the place of Zotero's tools. Two functions, so two
   * checkboxes instead of a switch in the head.
   */
  /** Size of the statistics when “Custom” is chosen: their usual size (CSS: 260 to 340 px wide). */
  STATS_SIZE: { w: 300, h: 360 },

  renderToolbarCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const on = SB.setting("showToolbarButton") !== false;
    const sub = [];
    if (on && SB.Profiles.enabled()) {
      sub.push(this.check("statsSharedHint", "optSharedHint"), this.hint(S("hintSharedHint")));
    }
    if (on && SB.descriptionsOn()) {
      sub.push(this.check("statsDescriptions", "optStatsDescriptions"));
    }
    const adv = [];
    if (on) {
      // Size of the statistics: automatic, or width and height in px. Dragging
      // their edges sets the same values; the fields are the way without
      // dragging (WCAG 2.5.7), in the block “Advanced” (design system 1.4).
      const w = SB.setting("statsWidth");
      const h = SB.setting("statsHeight");
      const custom = w > 0 || h > 0;
      adv.push(this.keyed(this.field(S("optStatsSize"), this.segments([
        { value: "auto", label: S("statsSizeAuto") },
        { value: "custom", label: S("statsSizeCustom") },
      ], custom ? "custom" : "auto", async (v) => {
        if (v === "auto") {
          await this.setKey("statsWidth", 0);
          await this.setKey("statsHeight", 0);
        }
        else {
          await this.setKey("statsWidth", this.STATS_SIZE.w);
          await this.setKey("statsHeight", this.STATS_SIZE.h);
        }
        this.renderToolbarCard();
      }, S("optStatsSize").replace(/:\s*$/, ""))), "statsWidth", "statsHeight"));
      if (custom) {
        adv.push(
          this.number("statsWidth", "optStatsWidth", { min: 260, max: 1200, step: 20, value: w || this.STATS_SIZE.w }),
          this.number("statsHeight", "optStatsHeight", { min: 120, max: 1200, step: 20, value: h || this.STATS_SIZE.h }));
      }
      adv.push(this.hint(S("hintStatsSize")));
    }
    // Form and width of the button (beta.4-test.7, as the library tab of Better Tabs): Button | Compact;
    // with Button: Flexible | Fixed and the width. Dragging the button's left edge sets the same values.
    const size = [];
    if (on) {
      const compact = SB.setting("toolbarForm") === "compact";
      size.push(this.keyed(this.field(S("optToolbarForm"), this.segments([
        { value: "button", label: S("toolbarForm_button"), tooltip: S("toolbarForm_buttonTip") },
        { value: "compact", label: S("toolbarForm_compact"), tooltip: S("toolbarForm_compactTip") },
      ], compact ? "compact" : "button", async (v) => {
        await this.setKey("toolbarForm", v);
        this.renderToolbarCard();
      }, S("optToolbarForm").replace(/:\s*$/, ""))), "toolbarForm"));
      if (!compact) {
        const fixed = SB.setting("toolbarWidthMode") === "fixed";
        size.push(this.keyed(this.field(S("optToolbarWidthMode"), this.segments([
          { value: "flexible", label: S("toolbarWidth_flexible"), tooltip: S("toolbarWidth_flexibleTip") },
          { value: "fixed", label: S("toolbarWidth_fixed"), tooltip: S("toolbarWidth_fixedTip") },
        ], fixed ? "fixed" : "flexible", async (v) => {
          if (v === "fixed") {
            // The width the button has now: nothing jumps
            const rule = SB.SCHEMA.toolbarWidth;
            const now = SB.Reader.currentToolbarWidth();
            const values = { toolbarWidthMode: "fixed" };
            if (now) {
              values.toolbarWidth = Math.max(rule.min, Math.min(rule.max, now));
            }
            await this.own(() => this.Store.setSettings(values));
          }
          else {
            await this.setKey("toolbarWidthMode", v);
          }
          this.renderToolbarCard();
        }, S("optToolbarWidthMode").replace(/:\s*$/, "")), S("infoToolbarWidthMode")), "toolbarWidthMode"));
        if (fixed) {
          size.push(this.field(S("optToolbarWidth"), this.rangeSingle("toolbarWidth", { step: 2, unit: "px", label: S("optToolbarWidth").replace(/:\s*$/, "") })));
        }
      }
    }
    this.fill(this.toolbarBox,
      this.h("div", { class: "bac-checks" },
        this.check("showToolbarButton", "optToolbarButton", { after: () => this.renderToolbarCard() }),
        sub.length ? this.h("div", { class: "bac-checks bac-sub" }, ...sub) : null),
      ...size,
      this.h("div", { class: "bac-checks" },
        this.check("centerReaderTools", "optCenterTools"),
        this.hint(S("hintCenterTools"))),
      this.advanced(adv),
    );
  },

  /**
   * Card “Annotations”: how annotations appear in the reader's sidebar
   * (lines, full text when selected, preview, comments and tags), whether a
   * click on one scrolls, and with one profile per document the profile tag.
   */
  renderAnnotationsCard() {
    const S = (k, a) => this.S(k, a);
    const P = this.SB.Profiles;
    if (!this.annotationsBox) {
      return;
    }
    const sidebar = this.subsection([S("subSidebarList"), S("infoSidebarList")],
      // Lines: Zotero's 3 or own numbers (beta.4: the steppers only with “Custom”, as Automatic / Custom of the statistics)
      this.keyed(this.field(S("optSidebarLinesMode"), this.segments([
        { value: "zotero", label: S("linesAsZotero") },
        { value: "custom", label: S("linesCustom") },
      ], this.SB.setting("sidebarLinesCustom") === true ? "custom" : "zotero", async (v) => {
        await this.setKey("sidebarLinesCustom", v === "custom");
        this.renderAnnotationsCard();
      }, S("optSidebarLinesMode").replace(/:\s*$/, ""))), "sidebarLinesCustom"),
      this.SB.setting("sidebarLinesCustom") === true ? this.number("sidebarLines", "optSidebarLines", { info: S("optSidebarLinesHint") }) : this.hint(S("hintLinesAsZotero")),
      this.SB.setting("sidebarLinesCustom") === true ? this.number("sidebarCommentLines", "optSidebarCommentLines", { info: S("optSidebarLinesHint") }) : null,
      this.h("div", { class: "bac-checks" },
        this.check("sidebarExpandSelected", "optSidebarExpandSelected"),
        this.check("sidebarOutlineSelected", "optSidebarOutlineSelected"),
        this.check("sidebarPreview", "optSidebarPreview"),
        this.hint(S("hintSidebarPreview")),
        this.check("sidebarHideComments", "optSidebarHideComments"),
        this.check("sidebarHideTags", "optSidebarHideTags"),
        this.hint(S("hintSidebarHide")),
        this.check("sidebarButtons", "optSidebarButtons")),
    );
    const scrolling = this.subsection([S("subScrolling"), S("infoScrolling")],
      this.h("div", { class: "bac-checks" },
        this.check("scrollIfNeeded", "optScrollIfNeeded"),
        this.hint(S("hintScrollIfNeeded")),
        // Button that lets the list follow the PDF (test.9, T7)
        this.check("sidebarFollowButton", "optSidebarFollowButton"),
        this.hint(S("hintSidebarFollow"))),
    );
    const profileTags = this.subsection([S("subProfileTags"), S("infoAnnotationsView")], P.enabled()
      ? this.h("div", { class: "bac-checks" },
        this.check("hideProfileTags", "optHideProfileTags"),
        this.hint(S("hintHideProfileTags")),
        this.check("profileTagColor", "optProfileTagColor", { after: () => P.syncTagColors().catch(e => this.SB.logError(e)) }),
        this.hint(S("hintTagColor")))
      : this.hint(S("hintAnnotationsPerDoc")));
    this.fill(this.annotationsBox, sidebar, scrolling, profileTags);
  },


  // --- Page “Library” --------------------------------------------------------

  renderLibraryPage(panel) {
    const S = (k, a) => this.S(k, a);
    this.recolorBox = this.h("div");
    this.assignBox = this.h("div");
    this.exportBox = this.h("div");
    this.tagsBox = this.h("div");
    const assign = this.card(S("secAssign"), S("infoAssign"), S("assignIntro"), this.assignBox);
    const exportCard = this.card(S("secExport"), S("infoExport"), S("exportIntro"), this.exportBox);
    // The area is the input of the action and is remembered, but not reset (design system gap L6)
    this.withReset(exportCard, ["exportFormat", "exportSort", "exportImages", "exportDescriptions", "exportLabeledOnly"]);
    const tags = this.card(S("secTags"), S("infoTags"), S("tagsIntro"), this.tagsBox);
    // Turning “Labels as Tags” on asks first; ↺ resets only its options
    this.withReset(tags, ["tagsEnabled", "tagPrefix"], { switchKey: "tagsEnabled", dataSwitch: true });
    // Labels as Tags first (a function that stays on), actions after it, the export last
    panel.append(
      tags,
      this.card(S("secRecolor"), S("infoRecolor"), S("cardRecolor"), this.recolorBox),
      assign,
      exportCard,
    );
    this.renderRecolor();
    this.renderAssign();
    this.renderExport();
    this.renderTags();
  },

  /** Card “Labels as Tags”: switch, the tags in use and, under “Advanced”, the prefix. */
  renderTags() {
    const S = (k, a) => this.S(k, a);
    const enabled = !!this.SB.setting("tagsEnabled");
    const n = this.Library.registry.size;
    this.setCardSwitch(this.tagsBox, enabled, S("optTagsEnabled"), v => this.onTagsToggle(v));
    if (!enabled) {
      // Tags added earlier can still be removed while the function is off (cleanup row)
      this.fill(this.tagsBox,
        n ? this.h("div", { class: "bac-bar" }, this.h("span", { class: "bac-hint bac-grow", text: S("tagsCount", { n }) }),
          this.button(S("btnRemoveTags"), () => this.removeTags())) : null,
      );
      return;
    }
    const prefix = this.h("input", {
      class: "bac-text",
      type: "text",
      value: this.SB.setting("tagPrefix") || "",
      maxlength: "40",
      "aria-label": S("optTagPrefix").replace(/:\s*$/, ""),
      on: { change: e => this.setKey("tagPrefix", e.target.value) },
    });
    this.fill(this.tagsBox,
      this.h("div", { class: "bac-bar" },
        this.h("span", { class: "bac-hint bac-grow", text: S("tagsCount", { n }) }),
        this.button(S("btnApplyTags"), () => this.applyTags()),
        this.button(S("btnRemoveTags"), () => this.removeTags(), { disabled: !n }),
      ),
      this.advanced(this.keyed(this.field(S("optTagPrefix"), prefix), "tagPrefix"), this.hint(S(this.SB.Subs.enabled() ? "tagPrefixHintSubs" : "tagPrefixHint"))),
    );
  },

  /**
   * Tags of subcategories (phase 6): their number and an action that removes
   * them from all annotations (with undo in the history). Also while
   * subcategories are off; hidden while there are none.
   */
  subsCleanupRow() {
    const S = (k, a) => this.S(k, a);
    const hasTree = this.Store.getProfiles().some(p => p.colors.some(c => Array.isArray(c.subs) && c.subs.length));
    if (!hasTree) {
      return null;
    }
    const text = this.h("span", { class: "bac-hint bac-grow", text: S("subsTagsCounting") });
    const btn = this.button(S("btnRemoveSubTags"), () => this.removeSubTags(), { disabled: true });
    const row = this.h("div", { class: "bac-bar" }, text, btn);
    this.SB.Subs.planRemove(null, null).then((plan) => {
      if (!row.isConnected) {
        return;
      }
      text.textContent = S("subsTagsCount", { n: plan.length });
      this.setDisabled(btn, !plan.length);
    }).catch(e => this.SB.logError(e));
    return row;
  },

  async removeSubTags() {
    const plan = await this.SB.Subs.planRemove(null, null);
    if (!plan.length) {
      return;
    }
    if (!this.confirmAction(this.S("dlgSubsCleanupTitle"), this.S("dlgSubsCleanupText", { n: plan.length }), this.S("dlgSubsRemove"))) {
      return;
    }
    await this.runLibraryTask(() => this.Library.run("subsRemove", { profile: "" }, plan));
  },

  // --- Export (page Library) --------------------------------------------------

  /** Area, profile, format, order, options; status and the action in the last row. */
  renderExport() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const scope = this.scopeControls("export", () => this.updateExportCount());
    this.exportScope = scope;
    const format = SB.setting("exportFormat");
    const images = this.check("exportImages", "optExportImages");
    images.hidden = format === "csv";
    // HTML shows the descriptions in the legend at the top
    const descriptions = this.check("exportDescriptions", "optExportDescriptions");
    descriptions.hidden = format === "html" || !SB.descriptionsOn();
    const hintKey = v => (v === "csv" ? "fmtCsvHint" : v === "html" ? "fmtHtmlHint" : "fmtXlsxHint");
    const formatHint = this.h("div", { class: "bac-hint", text: S(hintKey(format)) });
    const formatSeg = this.keyed(this.segments([
      { value: "xlsx", label: "Excel", tooltip: S("fmtXlsx") },
      { value: "csv", label: "CSV", tooltip: S("fmtCsv") },
      { value: "html", label: "HTML", tooltip: S("fmtHtml") },
    ], format, (v) => {
      this.setKey("exportFormat", v);
      images.hidden = v === "csv";
      descriptions.hidden = v === "html" || !SB.descriptionsOn();
      formatHint.textContent = S(hintKey(v));
    }, S("exportFormat").replace(/:\s*$/, "")), "exportFormat");
    const profileMenu = this.profileFilter("export", () => this.updateExportCount());
    this.exportCount = this.h("div", { class: "bac-hint bac-export-count" });
    this.exportBtn = this.button(S("btnExportAnnotations"), () => this.exportAnnotations());
    this.fill(this.exportBox,
      scope.el,
      SB.Profiles.enabled() ? this.field(S("filterProfile"), profileMenu) : null,
      this.field(S("exportFormat"), formatSeg),
      formatHint,
      this.field(S("exportSort"), this.seg("exportSort", [
        { value: "doc", label: S("sortDocShort"), tooltip: S("sortDoc") },
        { value: "label", label: S("sortLabelShort"), tooltip: S("sortLabel") },
      ], { label: S("exportSort").replace(/:\s*$/, "") })),
      this.h("div", { class: "bac-checks" },
        images,
        descriptions,
        this.check("exportLabeledOnly", "optExportLabeled", { after: () => this.updateExportCount() }),
      ),
      this.h("div", { class: "bac-bar" }, this.exportCount, this.h("span", { class: "bac-spacer" }), this.exportBtn),
    );
    this.updateExportCount();
  },

  // --- Page “General” ----------------------------------------------------------

  renderGeneralPage(panel) {
    const S = (k, a) => this.S(k, a);
    this.backupBox = this.h("div");
    this.historyBox = this.h("div");
    panel.append(
      this.accentCard(),
      this.timingCard(),
      // Only advanced settings: hidden while “Advanced settings” is off
      this.menusCard(),
      // Size and place of this window (design system 1.17): after the other cards, before backups and Reset
      this.windowCard(),
      // Everything that can be restored: settings and profiles, colors of the annotations, changes of the plugin (last on the page)
      this.card(S("secBackup"), S("infoBackupCard"), S("cardBackup"),
        this.subsection([S("subBackupSettings"), S("infoFullBackup")],
          this.hint(S("fullBackupIntro")),
          this.h("div", { class: "bac-bar" },
            this.button(S("btnFullBackup"), () => this.saveFullBackup()),
            this.button(S("btnFullRestore"), () => this.loadFullBackup()),
          ),
        ),
        this.subsection([S("subBackupColors"), S("infoBackups")], this.hint(S("backupIntro")), this.backupBox),
        this.subsection([S("secHistory"), S("infoHistory")], this.hint(S("historyIntro")), this.historyBox),
      ),
      // Reset all settings: last card of the page General in every plugin (design system 1.8)
      this.card(S("secReset"), S("infoResetAll") + " " + S("infoResetAllBackup"), S("cardReset"),
        this.h("div", { class: "bac-bar" },
          this.h("span", { class: "bac-spacer" }),
          this.button(S("btnResetAll"), () => this.resetAll()),
        ),
      ),
    );
    this.renderBackups();
    this.renderHistory();
  },

  /**
   * Accent color of the plugin, as in Better Tabs (card “Colors” there):
   * Zotero's blue by default, Annotation Amethyst, gray or a chosen color (advanced card). It marks
   * the profile label in the reader, the target while dragging and the chosen
   * row in the item pane. Buttons and focus in the settings keep Zotero's
   * accent color.
   */
  accentCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const rows = [this.field(S("optAccent"), this.seg("accentMode", SB.SCHEMA.accentMode.values.map(v => ({
      value: v, label: S("accent_" + v), tooltip: S("accent_" + v + "Tip"),
    })), { rerender: true, label: S("optAccent").replace(/:\s*$/, "") }))];
    if (SB.setting("accentMode") === "custom") {
      const entry = {
        color: SB.setting("accentColor"),
        onChange: (c) => {
          swatch.style.setProperty("--c", c);
          this.win.clearTimeout(this._accentTimer);
          this._accentTimer = this.win.setTimeout(() => this.setKey("accentColor", c), 80);
        },
      };
      const swatch = this.h("button", {
        class: "bac-swatch",
        "aria-label": S("optAccentColor").replace(/:\s*$/, ""),
        title: entry.color,
        on: { click: () => {
          if (this.picker && this.picker.entry === entry) {
            this.closePicker(false);
            return;
          }
          this.closePicker(false);
          this.picker = new BetterAnnotations.ColorPicker(this, entry, swatch);
          this.picker.open();
        } },
      }, this.h("span", { class: "bac-swatch-fill" }));
      swatch.style.setProperty("--c", entry.color);
      rows.push(this.keyed(this.field(S("optAccentColor"), swatch), "accentColor"));
    }
    const card = this.card(S("secAccent"), S("infoAccent"), S("cardAccent"), ...rows);
    this.withReset(card, ["accentMode", "accentColor"]);
    return card;
  },

  /**
   * All delays and animations in one place: one delay for everything that
   * appears on hover (labels of colors, statistics), animations. Advanced:
   * a delay per element, the time until something disappears, the duration.
   */
  timingCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const separate = SB.setting("delaysSeparate");
    const anim = SB.setting("animations");
    const ms = (key, label, info, step = 50) => this.field(S(label),
      this.rangeSingle(key, { step, unit: "ms", label: S(label).replace(/:\s*$/, "") }), info ? S(info) : null);
    const rows = [];
    rows.push(this.h("div", { class: "bac-checks" }, this.check("animations", "optAnimations", { rerender: true, info: S("infoAnimations") })));
    // The system asks for reduced motion: say what the plugin does, with the choice to follow the system
    if (anim && SB.systemReducesMotion(this.win)) {
      rows.push(this.h("div", { class: "bac-notice" },
        S(SB.setting("ignoreReducedMotion") ? "hintReducedMotionOn" : "hintReducedMotion"),
        this.h("div", { class: "bac-checks bac-notice-check" }, this.check("ignoreReducedMotion", "optIgnoreReducedMotion", { rerender: true }))));
    }
    // Delays are advanced (decision E6): few elements of the plugin appear on hover
    const adv = [];
    if (!separate) {
      adv.push(ms("hoverDelay", "optHoverDelay", "infoHoverDelay"));
    }
    adv.push(this.h("div", { class: "bac-checks" }, this.check("delaysSeparate", "optDelaysSeparate", { rerender: true, info: S("infoDelaysSeparate") })));
    if (separate) {
      adv.push(ms("tooltipDelay", "optDelayTooltip", "infoDelayTooltip"), ms("statsDelay", "optDelayStats", "infoDelayStats"));
    }
    adv.push(ms("hideDelay", "optHideDelay", "infoHideDelay"));
    adv.push(ms("dragDelay", "optDragDelay", "infoDragDelay"));
    // Longer wait for the large preview of annotations in the reader's sidebar
    adv.push(ms("previewDelay", "optPreviewDelay", "infoPreviewDelay", 50));
    if (anim) {
      adv.push(ms("animationDuration", "optAnimationDuration", "infoAnimationDuration", 10));
    }
    const card = this.card(S("secTiming"), S("infoTiming"), S("cardTiming"), ...rows, this.advanced(adv));
    return this.withReset(card, ["hoverDelay", "animations", "ignoreReducedMotion", "delaysSeparate", "tooltipDelay", "statsDelay",
      "hideDelay", "dragDelay", "previewDelay", "animationDuration"]);
  },

  /**
   * Menus: every entry the plugin adds to Zotero's menus, each on after the
   * installation. An entry switched off disappears; a separator of the
   * plugin goes when all entries of its part go.
   */
  /** Settings window: fit and center it when the page is shown first (kit 1.8.0, the same card in every plugin). */
  windowCard() {
    const S = (k, a) => this.S(k, a);
    const card = this.card(S("secWindow"), null, S("cardWindow"),
      this.h("div", { class: "bac-checks" }, this.check("fitSettingsWindow", "optFitWindow", { info: S("infoFitWindow") })));
    return this.withReset(card, ["fitSettingsWindow"]);
  },

  menusCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const box = (...list) => this.h("div", { class: "bac-checks" }, ...list);
    const placement = SB.setting("sidenavPlacement") === "separate" ? "menuSidenavJoin" : "menuSidenavSeparate";
    const card = this.card(S("secMenus"), S("infoMenus"), S("cardMenus"),
      this.subsection([S("subMenuAnnotation"), S("infoMenuCustomize")], box(this.check("menuAnnotationCustomize", "menuCustomize"))),
      this.subsection([S("subMenuColor"), S("infoMenuCustomize")], box(this.check("menuColorCustomize", "menuCustomize"))),
      this.subsection([S("subMenuSection"), S("infoMenuSection")], box(
        this.check("menuSectionPopout", "menuOpenPopout"),
        this.check("menuSectionPlacement", placement),
        this.check("menuSectionRemove", "menuRemoveSection"))),
    );
    return this.withReset(card, ["menuAnnotationCustomize", "menuColorCustomize", "menuSectionPopout", "menuSectionPlacement", "menuSectionRemove"]);
  },

  // --- Page “About” -------------------------------------------------------------

  /** “Developed by CorsiQa.” with the name linked to the GitHub account (Kit.DEVELOPER). */
  developerLine() {
    const dev = this.SB.Kit.DEVELOPER;
    const [before, after] = String(this.S("aboutDeveloper", { author: "\u0000" })).split("\u0000");
    const a = this.h("a", {
      href: dev.url,
      on: {
        click: (e) => {
          e.preventDefault();
          this.openURL(dev.url);
        },
      },
    }, dev.name);
    return this.h("p", { class: "bac-about-text bac-developer" }, before || "", a, after || "");
  },

  renderAboutPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const P = SB.PROJECT;
    const link = (label, url) => this.button(label, () => this.openURL(url));
    panel.append(
      this.card(S("secAbout"), null, null,
        this.h("div", { class: "bac-prose" }, ...String(S("aboutText")).split("\n\n").map(t => this.h("p", { class: "bac-about-text", text: t }))),
        this.h("div", { class: "bac-hint bac-about-meta", text: S("versionLabel", { v: SB.version || "?" }) + " · "
          + S("aboutCompat", { min: P.zoteroMin, max: P.zoteroMax }) + " · " + S("aboutLicense", { license: P.license }) }),
      ),
      this.familyCard(),
      this.card(S("secLinks"), null, null,
        this.h("div", { class: "bac-bar" },
          link(S("btnDocs"), P.docs),
          link(S("btnReleaseNotes"), P.releases),
          link(S("btnReportIssue"), P.bugReport),
          link(S("btnFeatureRequest"), P.featureRequest),
          link(S("btnSourceCode"), P.repo),
        ),
      ),
      // Credits (design system 1.13): first the projects of others the plugin builds on, then the developer
      this.card(S("secCredits"), null, S("aboutCredits"),
        this.h("ul", { class: "bac-credits" }, P.credits.map(([name, author, url, key]) => this.h("li", {},
          this.h("a", {
            href: url,
            on: {
              click: (e) => {
                e.preventDefault();
                this.openURL(url);
              },
            },
          }, name),
          " (" + author + "): " + S(key)))),
        this.developerLine(),
      ),
      // One sentence is enough here: no “i”
      this.card(S("secData"), null, S("infoData"),
        this.h("div", { class: "bac-bar" },
          this.h("span", { class: "bac-hint bac-grow" }, S("storageLocation") + " ", this.h("code", { class: "bac-path", text: this.Store.dir })),
          this.button(S("btnShowFolder"), () => this.showFolder())),
      ),
    );
  },

  /**
   * “Related Plugins” (until beta.3 “More Plugins”): the other plugins of the family as tiles with logo, name,
   * one line, three short points and a button to their page. A plugin that
   * is not published yet is grayed out with “Coming soon”; an installed one
   * shows “Installed” and its logo in color, also before it is published
   * (decision of 2026-12-01).
   */
  familyCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const list = this.h("div", { class: "bac-fam", role: "list" });
    // Texts in the language of the plugin, English otherwise (content/family.js, generated from the design system)
    const text = obj => (obj && (obj[SB.lang] || obj.en)) || "";
    for (const p of SB.FAMILY.plugins.filter(x => x.id !== SB.id)) {
      const soon = !p.url;
      const status = this.h("span", { class: "bac-fam-badge", hidden: !soon }, soon ? S("famSoon") : "");
      const action = soon
        ? this.button(S("famSoon"), () => {}, { disabled: true })
        : this.button(S("famOpen"), () => this.openURL(p.url), { tooltip: p.url });
      const item = this.h("div", { class: "bac-fam-item" + (soon ? " bac-fam-soon" : ""), role: "listitem" },
        this.h("img", { class: "bac-fam-logo", src: SB.rootURI + p.logo, alt: "" }),
        this.h("div", { class: "bac-fam-main" },
          this.h("div", { class: "bac-fam-head" }, this.h("span", { class: "bac-fam-name", text: p.name }), status),
          this.h("div", { class: "bac-fam-tag", text: text(p.tagline) }),
          this.h("ul", { class: "bac-fam-points" }, (text(p.features) || []).map(t => this.h("li", { text: t })))),
        this.h("div", { class: "bac-fam-act" }, action));
      list.append(item);
      this.isInstalled(p.id).then((on) => {
        if (on && item.isConnected) {
          status.textContent = S("famInstalled");
          status.hidden = false;
          status.classList.add("bac-fam-on");
          item.classList.remove("bac-fam-soon");
        }
      });
    }
    return this.card(S("secFamily"), S("infoFamily"), S("cardFamily"), list);
  },

  /** Whether a plugin is installed and enabled; false when unknown. */
  async isInstalled(id) {
    try {
      const addon = await this.SB.Updates.addonManager().getAddonByID(id);
      return !!(addon && addon.isActive);
    }
    catch (e) {
      return false;
    }
  },

});

/* Better Annotations – settings page: content of the pages
 *
 * Structure of the design system “Better for Zotero” (settings-ui.md,
 * “Structure of the settings”), agreed on 2026-12-01: Colors and Profiles,
 * Appearance, Library, Export, General, About. A page is a family of
 * functions, a card one function with its switch in the head. Inside a
 * card: the main choice first, then the options that depend on it, at the
 * end the block “Advanced” (keys with advanced: true in SB.SCHEMA). Every
 * card with settings has ↺; every function page ends with “Reset This Page
 * to Defaults…”.
 *
 * Page structure and the cards “Timing and Animations”, “Menus” and “More
 * Plugins” adapted from Better Tabs (content/prefs-pages.js and
 * content/prefs-ui.js, commit 6f3538e).
 */

/* global Zotero, BetterAnnotations */

Object.assign(BetterAnnotations.PaneController.prototype, {
  renderPage(id, panel) {
    this._pageKeys = new Set();
    switch (id) {
      case "colors":
        this.renderColorsPage(panel);
        break;
      case "display":
        this.renderDisplayPage(panel);
        break;
      case "library":
        this.renderLibraryPage(panel);
        break;
      case "export":
        this.renderExportPage(panel);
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

  // --- Page “Colors and Profiles” -------------------------------------------

  renderColorsPage(panel) {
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
    panel.append(this.card(S("secProfile"), S(perDocument ? "infoProfilePerDoc" : "infoProfile"), S(perDocument ? "cardProfilePerDoc" : "cardProfile"),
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
      perDocument ? this.hint(S("profilePerDocHint")) : null,
      this.libraryOpen ? this.renderLibrary() : null,
    ));

    this.listEl = this.h("div", { class: "bac-list", role: "list" });
    this.renderList();
    this.addBtn = this.button(S("btnAddColor"), () => this.addColor());
    const paletteBtn = this.button(S("btnApplyPalette"), () => this.openPaletteMenu(paletteBtn), { tooltip: S("applyPaletteHint") });
    panel.append(this.card(S("secColors"), S("infoColors") + (SB.descriptionsOn() ? "\n\n" + S("infoDescriptions") : ""), S("cardColors"),
      this.listEl,
      // Everything that changes the list: one bar below it, adding on the right
      this.h("div", { class: "bac-bar bac-actions" },
        this.button(S("btnResetPlus"), () => this.resetToPlus()),
        paletteBtn,
        this.h("span", { class: "bac-spacer" }),
        this.addBtn,
      ),
    ));

    // Functions that are off after the installation; their switch is a basic setting
    this.descBox = this.h("div");
    const desc = this.card(S("secDescriptions"), S("infoDescriptionsCard"), S("descriptionsIntro"), this.descBox);
    this.withReset(desc, ["descriptionsEnabled", "sectionDescriptions", "popoutDescriptions", "statsDescriptions"], { switchKey: "descriptionsEnabled" });
    this.docProfileBox = this.h("div");
    const docProfile = this.card(S("secDocProfile"), S("infoDocProfile"), S("docProfileIntro"), this.docProfileBox);
    // Turning “Profile per Document” on or off writes tags: ↺ resets only its options
    this.withReset(docProfile, ["profilesPerDocument", "profileFilterDefault", "hideProfileTags", "profileTagColor"],
      { switchKey: "profilesPerDocument", dataSwitch: true });
    panel.append(desc, docProfile);
    this.renderDescriptionsCard();
    this.renderDocProfiles();
  },

  /** Card “Descriptions”: switch and where descriptions are shown. */
  renderDescriptionsCard() {
    const S = (k, a) => this.S(k, a);
    const on = this.SB.descriptionsOn();
    this.setCardSwitch(this.descBox, on, S("optDescriptions"), v => this.setKey("descriptionsEnabled", v, { rerender: true }));
    this.fill(this.descBox,
      on ? this.h("div", { class: "bac-checks" },
        this.check("sectionDescriptions", "optSectionDescriptions"),
        this.check("popoutDescriptions", "optPopoutDescriptions"),
        this.check("statsDescriptions", "optStatsDescriptions")) : null,
    );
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

  /** Card for profiles per document and per collection (rules). */
  renderDocProfiles() {
    const S = (k, a) => this.S(k, a);
    const Store = this.Store;
    const P = this.SB.Profiles;
    this.setCardSwitch(this.docProfileBox, P.enabled(), S("optProfilesPerDocument"), v => this.onProfilesToggle(v));
    if (!P.enabled()) {
      this.fill(this.docProfileBox);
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
    // Assign annotations without a profile tag in an area
    const scope = this.scopeControls("assign", () => {});
    this.assignScope = scope;
    if (!this.assignProfile || !Store.getProfile(this.assignProfile)) {
      this.assignProfile = P.currentId();
    }
    const assignTarget = this.menulist(profileItems, this.assignProfile, (v) => {
      this.assignProfile = v;
    });
    const count = this.h("div", { class: "bac-hint" });
    // Order of the card: main choice (default profile), options that depend on it, rules, assignment, block “Advanced”
    this.fill(this.docProfileBox,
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
      this.subsection(S("assignTitle"),
        this.hint(S("assignIntro")),
        count,
        scope.el,
        this.field(S("assignTo"), assignTarget),
        this.h("div", { class: "bac-bar bac-end" }, this.button(S("btnAssignProfile"), () => this.assignProfileTags())),
      ),
      this.advanced(
        this.h("div", { class: "bac-checks" },
          this.check("hideProfileTags", "optHideProfileTags"),
          this.hint(S("hintHideProfileTags")),
          this.check("profileTagColor", "optProfileTagColor", { after: () => P.syncTagColors().catch(e => this.SB.logError(e)) }),
          this.hint(S("hintTagColor"))),
      ),
    );
    this.Library.countProfileTags().then((n) => {
      count.textContent = S("profileTagsCount", { n });
    }).catch(e => this.SB.logError(e));
  },

  // --- Page “Appearance” ----------------------------------------------------

  renderDisplayPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    panel.append(this.previewCard());

    const fixed = SB.setting("popupLayout") === "fixed";
    const popup = this.card(S("secPopup"), S("infoPopup"), S("cardPopup"),
      this.field(S("optPopupLayout"), this.seg("popupLayout", [
        { value: "flow", label: S("layoutFlowShort"), tooltip: S("layoutFlow") },
        { value: "fixed", label: S("layoutFixedShort"), tooltip: S("layoutFixed") },
      ], { rerender: true, label: S("optPopupLayout").replace(/:\s*$/, "") })),
      fixed ? this.number("popupFixedColumns", "optPopupFixedColumns", { info: S("optPopupFixedHint") }) : null,
      this.h("div", { class: "bac-checks" }, this.check("showPopupButton", "optShowPopupButton")),
      fixed ? null : this.advanced(this.number("popupColumns", "optPopupColumns"), this.hint(S("optPopupColumnsHint"))),
    );
    this.withReset(popup, ["popupLayout", "popupFixedColumns", "popupColumns", "showPopupButton"]);

    const menu = this.card(S("secContextMenu"), S("infoContextMenu"), S("cardContextMenu"),
      this.number("menuLimit", "optMenuLimit", { after: () => this.renumber() }),
      this.hint(S("optMenuLimitHint")),
    );
    this.withReset(menu, ["menuLimit"]);

    this.sectionBox = this.h("div");
    const section = this.card(S("secSidebar"), S("infoItemPane"), S("cardSidebar"), this.sectionBox);
    this.withReset(section, ["showItemPaneSection", "sidenavPlacement", "panelSharedHint"], { switchKey: "showItemPaneSection" });

    this.toolbarBox = this.h("div");
    const toolbar = this.card(S("secToolbar"), S("infoToolbar"), S("cardToolbar"), this.toolbarBox);
    this.withReset(toolbar, ["showToolbarButton", "statsSharedHint"], { switchKey: "showToolbarButton" });

    // Not part of the toolbar button: its own function, it stays when the button is hidden
    this.centerBox = this.h("div");
    const center = this.card(S("secCenterTools"), S("hintCenterTools"), S("cardCenterTools"), this.centerBox);
    this.withReset(center, ["centerReaderTools"], { switchKey: "centerReaderTools" });

    panel.append(popup, menu, section, toolbar, center);
    this.renderSectionCard();
    this.renderToolbarCard();
    this.renderCenterCard();
  },

  /** Card “Section in the Item Pane”: switch, separate window, place of the button, warning. */
  renderSectionCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const on = SB.setting("showItemPaneSection") !== false;
    this.setCardSwitch(this.sectionBox, on, S("optItemPaneSection"), async (v) => {
      await this.setKey("showItemPaneSection", v);
      this.renderSectionCard();
    });
    const shared = SB.Profiles.enabled();
    this.fill(this.sectionBox,
      on ? this.h("div", { class: "bac-bar" }, this.button(S("btnOpenPopout"), () => SB.Panel.openPopout())) : null,
      on ? this.advanced(
        this.field(S("optSidenavPlacement"), this.seg("sidenavPlacement", [
          { value: "group", label: S("sidenavGroup") },
          { value: "separate", label: S("sidenavSeparateShort"), tooltip: S("sidenavSeparate") },
        ], { label: S("optSidenavPlacement").replace(/:\s*$/, "") })),
        this.hint(S("hintSidenavPlacement")),
        shared ? this.h("div", { class: "bac-checks" }, this.check("panelSharedHint", "optSharedHint"), this.hint(S("hintSharedHint"))) : null,
      ) : null,
    );
  },

  /** Card “Reader Toolbar”: switch and the warning in the statistics. */
  renderToolbarCard() {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const on = SB.setting("showToolbarButton") !== false;
    this.setCardSwitch(this.toolbarBox, on, S("optToolbarButton"), async (v) => {
      await this.setKey("showToolbarButton", v);
      this.renderToolbarCard();
    });
    const shared = SB.Profiles.enabled();
    this.fill(this.toolbarBox,
      on && shared ? this.advanced(this.h("div", { class: "bac-checks" },
        this.check("statsSharedHint", "optSharedHint"), this.hint(S("hintSharedHint")))) : null,
    );
  },

  /** Card “Zotero's Tools above the Middle”: only the switch. */
  renderCenterCard() {
    const on = this.SB.setting("centerReaderTools") !== false;
    this.setCardSwitch(this.centerBox, on, this.S("optCenterTools"), async (v) => {
      await this.setKey("centerReaderTools", v);
      this.renderCenterCard();
    });
    this.fill(this.centerBox);
  },

  // --- Page “Library” --------------------------------------------------------

  renderLibraryPage(panel) {
    const S = (k, a) => this.S(k, a);
    this.recolorBox = this.h("div");
    this.tagsBox = this.h("div");
    this.backupBox = this.h("div");
    this.historyBox = this.h("div");
    const tags = this.card(S("secTags"), S("infoTags"), S("tagsIntro"), this.tagsBox);
    // Turning “Labels as Tags” on asks first; ↺ resets only its options
    this.withReset(tags, ["tagsEnabled", "tagPrefix"], { switchKey: "tagsEnabled", dataSwitch: true });
    panel.append(
      this.card(S("secRecolor"), S("infoRecolor"), S("cardRecolor"), this.recolorBox),
      tags,
      this.card(S("secBackups"), S("infoBackups"), S("backupIntro"), this.backupBox),
      this.card(S("secHistory"), S("infoHistory"), S("historyIntro"), this.historyBox),
    );
    this.renderRecolor();
    this.renderTags();
    this.renderBackups();
    this.renderHistory();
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
      this.advanced(this.keyed(this.field(S("optTagPrefix"), prefix), "tagPrefix"), this.hint(S("tagPrefixHint"))),
    );
  },

  // --- Page “Export” ---------------------------------------------------------

  renderExportPage(panel) {
    const S = (k, a) => this.S(k, a);
    this.exportBox = this.h("div");
    const card = this.card(S("secExport"), S("infoExport"), S("exportIntro"), this.exportBox);
    // The area is the input of the action and is remembered, but not reset (design system gap L6)
    this.withReset(card, ["exportFormat", "exportSort", "exportImages", "exportDescriptions", "exportLabeledOnly"]);
    panel.append(card);
    this.renderExport();
  },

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
    panel.append(
      // Timing changes what the preview shows (the label of a color appears after the delay)
      this.previewCard(),
      this.timingCard(),
      this.menusCard(),
      this.card(S("secFullBackup"), S("infoFullBackup"), S("fullBackupIntro"),
        this.h("div", { class: "bac-bar" },
          this.button(S("btnFullBackup"), () => this.saveFullBackup()),
          this.button(S("btnFullRestore"), () => this.loadFullBackup()),
        ),
      ),
    );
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
    if (!separate) {
      rows.push(ms("hoverDelay", "optHoverDelay", "infoHoverDelay"));
    }
    rows.push(this.h("div", { class: "bac-checks" }, this.check("animations", "optAnimations", { rerender: true, info: S("infoAnimations") })));
    // The system asks for reduced motion: say what the plugin does, with the choice to follow the system
    if (anim && SB.systemReducesMotion(this.win)) {
      rows.push(this.h("div", { class: "bac-notice" },
        S(SB.setting("ignoreReducedMotion") ? "hintReducedMotionOn" : "hintReducedMotion"),
        this.h("div", { class: "bac-checks bac-notice-check" }, this.check("ignoreReducedMotion", "optIgnoreReducedMotion", { rerender: true }))));
    }
    const adv = [this.h("div", { class: "bac-checks" }, this.check("delaysSeparate", "optDelaysSeparate", { rerender: true, info: S("infoDelaysSeparate") }))];
    if (separate) {
      adv.push(ms("tooltipDelay", "optDelayTooltip", "infoDelayTooltip"), ms("statsDelay", "optDelayStats", "infoDelayStats"));
    }
    adv.push(ms("hideDelay", "optHideDelay", "infoHideDelay"));
    if (anim) {
      adv.push(ms("animationDuration", "optAnimationDuration", "infoAnimationDuration", 10));
    }
    const card = this.card(S("secTiming"), S("infoTiming"), S("cardTiming"), ...rows, this.advanced(adv));
    return this.withReset(card, ["hoverDelay", "animations", "ignoreReducedMotion", "delaysSeparate", "tooltipDelay", "statsDelay",
      "hideDelay", "animationDuration"]);
  },

  /**
   * Menus: every entry the plugin adds to Zotero's menus, each on after the
   * installation. An entry switched off disappears; a separator of the
   * plugin goes when all entries of its part go.
   */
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

  renderAboutPage(panel) {
    const S = (k, a) => this.S(k, a);
    const SB = this.SB;
    const P = SB.PROJECT;
    const link = (label, url) => this.button(label, () => this.openURL(url));
    panel.append(
      this.card(S("secAbout"), null, null,
        this.h("div", { class: "bac-prose" }, ...String(S("aboutText")).split("\n\n").map(t => this.h("p", { class: "bac-about-text", text: t }))),
        this.h("div", { class: "bac-hint bac-about-meta", text: S("versionLabel", { v: SB.version || "?" }) + " · "
          + S("aboutCompat", { min: P.zoteroMin, max: P.zoteroMax }) + " · " + S("aboutLicense", { license: P.license })
            + (P.author ? " · " + S("aboutAuthor", { author: P.author }) : "") }),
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
   * “More Plugins”: the other plugins of the family as tiles with logo, name,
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

  // --- Preview ---------------------------------------------------------------------

  /**
   * Live preview of what the page changes in the reader: selection popup,
   * context menu and toolbar button with the colors of the profile. Stays at
   * the top while scrolling (inside a square box in the color of the page).
   */
  previewCard() {
    const S = (k, a) => this.S(k, a);
    const pv = new BetterAnnotations.Preview(this);
    this.previews.push(pv);
    const card = this.card(S("secPreview"), S("infoPreview"), S("cardPreview"), this.h("div", { class: "bac-pv-slot" }, pv.el));
    card.classList.add("bac-pv-card");
    pv.update();
    return this.h("div", { class: "bac-pv-sticky" }, card);
  },
});

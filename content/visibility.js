/* Better Annotations – hide labels and subcategories (beta.4)
 *
 * A click on the square of a label or on the dot of a subcategory in the
 * section hides it; the square or dot is then drawn as an outline. Hidden
 * annotations are not marked in the document and do not appear in the
 * reader's sidebar. A label hides its own annotations and those of all its
 * subcategories, a level-2 subcategory those of its level-3 subcategories.
 *
 * The state belongs to the profile: it holds in every document that uses the
 * profile and is kept across restarts (setting hiddenCodes, entries
 * "<profile ID>|<ID of the label or subcategory>"). A new annotation in a
 * hidden category, or one moved into it, shows that category again.
 *
 * How: the reader's annotation manager marks annotations that Zotero's own
 * filter leaves out with _hidden, and render() hands only the others to the
 * document views and the sidebar (zotero/reader: annotation-manager.js,
 * reader.js _updateState). The plugin wraps render() and adds _hidden for
 * hidden categories; to show them again it lets Zotero's filter compute
 * anew (setFilter). Internal API: check after Zotero updates.
 */

/* global Zotero, BetterAnnotations, Components */

BetterAnnotations.Visibility = {
  _wrapped: new WeakMap(), // reader -> { manager, original, token, seen, init }
  _token: 0,

  get SB() {
    return BetterAnnotations;
  },

  // -------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------

  key(profileId, id) {
    return String(profileId) + "|" + String(id);
  },

  list() {
    return this.SB.setting("hiddenCodes") || [];
  },

  isHidden(profileId, id) {
    return !!profileId && !!id && this.list().includes(this.key(profileId, id));
  },

  /** IDs hidden in a profile. */
  hiddenIn(profileId) {
    const prefix = String(profileId) + "|";
    return this.list().filter(k => k.startsWith(prefix)).map(k => k.slice(prefix.length));
  },

  /**
   * The chain of a row: [label ID] or [label ID, level-2 ID] or
   * [label ID, level-2 ID, level-3 ID] (entry: the color entry, node: a
   * subcategory or null).
   */
  chain(entry, node) {
    if (!entry) {
      return [];
    }
    if (!node) {
      return [entry.id];
    }
    return node.parentId ? [entry.id, node.parentId, node.id] : [entry.id, node.id];
  },

  /** The first hidden ID of a chain (the one that hides the row), or null. */
  hiddenBy(profileId, chain) {
    return chain.find(id => this.isHidden(profileId, id)) || null;
  },

  async save(list) {
    // Without IDs of profiles that no longer exist
    const ids = new Set(this.SB.Store.data.profiles.map(p => String(p.id)).concat(["standard", "zoteroplus"]));
    const clean = [...new Set(list)].filter(k => ids.has(k.split("|")[0]));
    await this.SB.Store.setSetting("hiddenCodes", clean);
  },

  /**
   * Hide or show one row. A hidden row is shown, also when its label or a
   * level above hides it: then that one is shown again as well.
   */
  async toggle(profileId, chain) {
    const own = chain[chain.length - 1];
    let list = this.list();
    if (this.hiddenBy(profileId, chain)) {
      const keys = new Set(chain.map(id => this.key(profileId, id)));
      list = list.filter(k => !keys.has(k));
    }
    else {
      list = list.concat(this.key(profileId, own));
    }
    await this.save(list);
  },

  /** Show everything hidden in these profiles. */
  async showAll(profileIds) {
    const prefixes = profileIds.map(id => String(id) + "|");
    await this.save(this.list().filter(k => !prefixes.some(p => k.startsWith(p))));
  },

  /** Show a chain again (a new annotation in a hidden category). */
  async showChain(profileId, chain) {
    const keys = new Set(chain.map(id => this.key(profileId, id)));
    if (this.list().some(k => keys.has(k))) {
      await this.save(this.list().filter(k => !keys.has(k)));
    }
  },

  // -------------------------------------------------------------------
  // Annotations in the reader
  // -------------------------------------------------------------------

  /** { profileId, chain } of an annotation of the reader, or null when it has no label of a stored profile. */
  placeOf(reader, a) {
    const SB = this.SB;
    const P = SB.Profiles;
    const profile = P.profileOrNone(P.ofReaderAnnotation(a, P.cachedId(reader)));
    if (!profile || profile.none || !Array.isArray(profile.colors)) {
      return null;
    }
    const color = SB.normalize(a.color);
    const entry = profile.colors.find(c => c.color === color);
    if (!entry) {
      return null;
    }
    let node = null;
    if (SB.Subs.enabled() && !profile.standard) {
      const hit = SB.Subs.find(a.tags, entry);
      node = hit ? hit.node : null;
    }
    return { profileId: profile.id, chain: this.chain(entry, node) };
  },

  /** Was the annotation made or changed just now (not an old one, not one that arrives by syncing later)? */
  recent(a) {
    const t = Date.parse(a.dateModified || "");
    return Number.isFinite(t) && Date.now() - t < 60000;
  },

  /**
   * Called by the wrapped render(): mark annotations of hidden categories.
   * A new annotation, or one whose color or tags just changed, in a hidden
   * category shows that category again instead of disappearing.
   */
  apply(reader, rec, manager) {
    const list = this.list();
    const raw = Components.utils.waiveXrays(manager);
    const annotations = Array.from(raw._annotations || []);
    let reshow = false;
    const showAgain = [];
    for (const a of annotations) {
      if (!a) {
        continue;
      }
      let tags = "";
      try {
        tags = Array.from(a.tags || []).map(t => t && t.name).sort().join("\u0000");
      }
      catch (e) {}
      const sig = String(a.color || "") + "|" + tags;
      const before = rec.seen.get(a.id);
      rec.seen.set(a.id, sig);
      let hidden = false;
      if (list.length) {
        const place = this.placeOf(reader, a);
        if (place && this.hiddenBy(place.profileId, place.chain)) {
          if (rec.init && before !== sig && this.recent(a)) {
            showAgain.push(place);
          }
          else {
            hidden = true;
          }
        }
      }
      if (hidden) {
        a._hidden = true;
        a._bacHidden = true;
      }
      else if (a._bacHidden) {
        delete a._bacHidden;
        reshow = true;
      }
    }
    rec.init = true;
    if (showAgain.length) {
      this.SB.setTimeout(() => {
        (async () => {
          for (const p of showAgain) {
            await this.showChain(p.profileId, p.chain);
          }
        })().catch(e => this.SB.logError(e));
      }, 0);
    }
    if (reshow) {
      // Zotero's own filter decides again about the annotations shown again
      const win = reader._iframeWindow;
      win.setTimeout(() => {
        try {
          // An empty object of the reader's window: an object from here would arrive unreadable
          manager.setFilter(Components.utils.cloneInto({}, win));
        }
        catch (e) {
          this.SB.logError(e);
        }
      }, 0);
    }
  },

  /** Wrap render() of the reader's annotation manager (once; again after the reader made a new manager). */
  wrap(reader) {
    try {
      const win = reader._iframeWindow;
      const manager = reader._internalReader && reader._internalReader._annotationManager;
      if (!win || !manager || typeof manager.render !== "function") {
        return;
      }
      const known = this._wrapped.get(reader);
      if (known && known.manager === manager && manager.__bacRenderToken === known.token) {
        return;
      }
      const original = typeof manager.__bacOriginalRender === "function" ? manager.__bacOriginalRender : manager.render;
      const self = this;
      const rec = { manager, original, token: "v" + (++this._token), seen: new Map(), init: false };
      manager.__bacOriginalRender = original;
      manager.render = Components.utils.exportFunction(function () {
        try {
          self.apply(reader, rec, manager);
        }
        catch (e) {
          self.SB.logError(e);
        }
        return original.apply(manager, arguments);
      }, win);
      manager.__bacRenderToken = rec.token;
      this._wrapped.set(reader, rec);
      // Hidden categories apply at once in a reader that is already open
      if (this.list().length) {
        manager.render();
      }
      else {
        this.apply(reader, rec, manager);
      }
    }
    catch (e) {
      this.SB.log("could not wrap render: " + e);
    }
  },

  unwrap(reader) {
    const rec = this._wrapped.get(reader);
    this._wrapped.delete(reader);
    if (!rec) {
      return;
    }
    try {
      if (rec.manager.__bacRenderToken === rec.token) {
        rec.manager.render = rec.manager.__bacOriginalRender || rec.original;
        delete rec.manager.__bacOriginalRender;
        delete rec.manager.__bacRenderToken;
        // Show everything the plugin hid; Zotero's filter decides again
        const raw = Components.utils.waiveXrays(rec.manager);
        for (const a of Array.from(raw._annotations || [])) {
          if (a && a._bacHidden) {
            delete a._bacHidden;
          }
        }
        rec.manager.setFilter({});
      }
    }
    catch (e) {}
  },

  /** Every second with the reader scan: wrap new readers. */
  scan() {
    for (const reader of this.SB.Profiles.openReaders()) {
      this.wrap(reader);
    }
  },

  /** The hidden categories changed: draw every reader again. */
  refresh() {
    const sig = this.list().join("\n");
    if (sig === this._lastSig) {
      return;
    }
    this._lastSig = sig;
    for (const reader of this.SB.Profiles.openReaders()) {
      try {
        this.wrap(reader);
        const rec = this._wrapped.get(reader);
        if (rec) {
          rec.manager.render();
        }
      }
      catch (e) {
        this.SB.logError(e);
      }
    }
  },

  shutdown() {
    for (const reader of this.SB.Profiles.openReaders()) {
      this.unwrap(reader);
    }
  },
};

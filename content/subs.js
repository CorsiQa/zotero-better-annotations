"use strict";
/* global BetterAnnotations, Zotero, Components */

/**
 * Subcategories (phase 6, decisions of 2026-12-02 and 2026-12-03):
 *   E12 B  The color stays the main category (level 1, its label). Below it
 *          are two levels of subcategories. An annotation has at most one.
 *   U1 a   Stored as one tag with the whole path, e.g. “Method/Interview/Guide”,
 *          with the prefix of “Labels as Tags” in front.
 *   U2 a   Selection popup: hovering a color opens the list of its subcategories.
 *   U3 a   Reader sidebar: the path in the header of the annotation; the tag
 *          is left out of the tag line.
 *   U4 a   New color: the subcategory with the same name under the new color,
 *          else none.
 *
 * The tree lives in the profile (colors[i].subs, see Store.sanitizeProfile).
 * A tag counts as a subcategory only if it is the path of a node under the
 * color of the annotation (with a prefix used so far), so other tags with
 * “/” stay ordinary tags. Without the profile the tag still reads well.
 */
BetterAnnotations.Subs = {
  MAX_LABEL: 100,
  MAX_PER_LEVEL: 50,
  SEP: "/",
  // Subcategory chosen for new annotations of the tool (per reader): { color, id }
  _tool: new WeakMap(),
  // > 0 while the selection popup creates an annotation (the tool's subcategory does not apply)
  _popupAdd: 0,

  get SB() {
    return BetterAnnotations;
  },

  enabled() {
    return this.SB.setting("subsEnabled") === true;
  },

  // -------------------------------------------------------------------
  // Tree and tags
  // -------------------------------------------------------------------

  /** Prefixes a tag of a subcategory may have: none, the current one and earlier ones. */
  prefixes() {
    const set = new Set(["", this.SB.setting("tagPrefix") || ""]);
    for (const p of this.SB.setting("subsPrefixes") || []) {
      set.add(p);
    }
    return set;
  },

  /** Remember the current prefix, so that tags written with it are still found after a change. */
  rememberPrefix() {
    const p = this.SB.setting("tagPrefix") || "";
    const list = this.SB.setting("subsPrefixes") || [];
    if (p && !list.includes(p)) {
      this.SB.Store.setSetting("subsPrefixes", [...list, p].slice(-20)).catch(e => this.SB.logError(e));
    }
  },

  /** Entry of a color that can have subcategories: an own profile and a label. */
  entry(profile, color) {
    if (!profile || profile.standard || profile.none || !Array.isArray(profile.colors)) {
      return null;
    }
    const c = this.SB.normalize(color);
    const e = profile.colors.find(x => x.color === c);
    return e && typeof e.label === "string" && e.label.trim() ? e : null;
  },

  /**
   * Subcategories of an entry, flat in the order of the tree:
   * [{ id, label, level (2 or 3), parentId, path: [labels below the color], key, description, children }]
   * key: the path with the label of the color, as in the tag (without prefix).
   */
  list(entry) {
    const out = [];
    if (!entry || typeof entry.label !== "string" || !entry.label.trim()) {
      return out;
    }
    const base = entry.label.trim();
    for (const s of Array.isArray(entry.subs) ? entry.subs : []) {
      const a = String(s && s.label || "").trim();
      if (!a) {
        continue;
      }
      const kids = (Array.isArray(s.subs) ? s.subs : []).filter(t => t && String(t.label || "").trim());
      out.push({ id: s.id, label: a, level: 2, parentId: null, path: [a], key: base + this.SEP + a, description: s.description || "", children: kids.length });
      for (const t of kids) {
        const b = String(t.label).trim();
        out.push({ id: t.id, label: b, level: 3, parentId: s.id, path: [a, b], key: base + this.SEP + a + this.SEP + b, description: t.description || "", children: 0 });
      }
    }
    return out;
  },

  has(entry) {
    return this.list(entry).length > 0;
  },

  node(entry, id) {
    return id ? this.list(entry).find(n => n.id === id) || null : null;
  },

  /** Tag for a node (with the current prefix). */
  tagOf(node) {
    if (!node) {
      return null;
    }
    this.rememberPrefix();
    return (this.SB.setting("tagPrefix") || "") + node.key;
  },

  /** Does a tag name belong to the node (with any known prefix)? */
  isTagOf(name, node, prefixes) {
    const n = String(name || "");
    if (!node || !n.endsWith(node.key)) {
      return false;
    }
    return (prefixes || this.prefixes()).has(n.slice(0, n.length - node.key.length));
  },

  /** Names of tags in any form: strings, { name }, { tag }. */
  names(tags) {
    const out = [];
    try {
      for (const t of Array.from(tags || [])) {
        const name = typeof t === "string" ? t : (t && (t.name ?? t.tag));
        if (name !== undefined && name !== null) {
          out.push(String(name));
        }
      }
    }
    catch (e) {}
    return out;
  },

  /** The subcategory among tags under an entry: { node, tag } or null. The deepest one wins. */
  find(tags, entry) {
    const list = this.list(entry);
    if (!list.length) {
      return null;
    }
    const prefixes = this.prefixes();
    let best = null;
    for (const name of this.names(tags)) {
      for (const node of list) {
        if (this.isTagOf(name, node, prefixes) && (!best || node.level > best.node.level)) {
          best = { node, tag: name };
        }
      }
    }
    return best;
  },

  /** All tags among `tags` that are subcategories of the entry. */
  findAll(tags, entry) {
    const list = this.list(entry);
    const prefixes = this.prefixes();
    return this.names(tags).filter(name => list.some(node => this.isTagOf(name, node, prefixes)));
  },

  /** The node with the same names under another entry (U4), or null. */
  same(entry, node) {
    if (!node) {
      return null;
    }
    const want = node.path.map(s => s.toLocaleLowerCase()).join("\u0000");
    return this.list(entry).find(n => n.path.map(s => s.toLocaleLowerCase()).join("\u0000") === want) || null;
  },

  /** “Interview › Guide” (withLabel: “Method › Interview › Guide”). */
  pathText(node, entry, withLabel) {
    if (!node) {
      return "";
    }
    const parts = withLabel && entry && entry.label ? [entry.label.trim(), ...node.path] : node.path;
    return parts.join(" › ");
  },

  // -------------------------------------------------------------------
  // Folding (one state for the statistics and the section, setting subsClosed)
  // -------------------------------------------------------------------

  isOpen(entry) {
    return !!entry && !(this.SB.setting("subsClosed") || []).includes(entry.id);
  },

  /** Open or fold the subcategories of entries (ids). */
  setOpen(ids, open) {
    const set = new Set(this.SB.setting("subsClosed") || []);
    for (const id of ids) {
      if (open) {
        set.delete(id);
      }
      else {
        set.add(id);
      }
    }
    return this.SB.Store.setSetting("subsClosed", [...set].slice(-200));
  },

  /** Entries with subcategories among entries; all open? */
  foldState(entries) {
    const withSubs = entries.filter(e => this.has(e));
    // Labels and level-2 subcategories with children fold one by one (test.10)
    const nodes = withSubs.flatMap(e => (e.subs || []).filter(s2 => (s2.subs || []).length));
    const all = [...withSubs, ...nodes];
    return { ids: all.map(e => e.id), allOpen: all.every(e => this.isOpen(e)), any: withSubs.length > 0 };
  },

  // -------------------------------------------------------------------
  // Colors (design system “Derived colors”)
  // -------------------------------------------------------------------

  /**
   * Color of a subcategory in the interface (design system “Derived colors”,
   * rule of 2026-12-04): one color per level, computed from the label's color.
   * Computed, not editable; the annotation keeps the label's color. Without
   * node, or with the shades switched off (Profiles → Labels), the label's
   * color. node: an element of list() or anything with a level (2 or 3).
   */
  colorOf(entry, node) {
    if (!entry) {
      return null;
    }
    if (!node || this.SB.setting("subsShade") === false) {
      return entry.color;
    }
    return this.shade(entry.color, node.level === 3 ? 3 : 2);
  },

  /** Color of a level (1: the label's color) for a label color, with the shades switch. */
  levelColor(hex, level) {
    return level > 1 && this.SB.setting("subsShade") !== false ? this.shade(hex, level) : hex;
  },

  _shadeCache: new Map(),

  /**
   * Shade of hex for level 2 or 3, in OKLab (L, C, h). Normal colors
   * (L ≤ 0.78) get lighter and paler: level 2 L + (1 − L) · 0.35, chroma
   * · 0.75; level 3 L + (1 − L) · 0.72, chroma · 0.45. Very light colors
   * (yellow, lime) get darker and stronger instead: L − 0.10 and L − 0.20,
   * chroma · 1.1. Out of sRGB, the chroma is lowered until it fits. Checked
   * over the colors of Zotero, Zotero+ and all palettes: ΔE (OKLab) ≥ 0.087
   * between label and level 2 and between level 2 and 3.
   */
  shade(hex, level) {
    const key = hex + "|" + level;
    if (this._shadeCache.has(key)) {
      return this._shadeCache.get(key);
    }
    const c = this.SB.normalize(hex);
    if (!c) {
      return hex;
    }
    const toLin = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    const toSrgb = v => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
    const r = toLin(parseInt(c.slice(1, 3), 16) / 255);
    const g = toLin(parseInt(c.slice(3, 5), 16) / 255);
    const b = toLin(parseInt(c.slice(5, 7), 16) / 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    const C = Math.hypot(A, B);
    const h = Math.atan2(B, A);
    let L2;
    let C2;
    if (L <= 0.78) {
      L2 = L + (1 - L) * (level === 3 ? 0.72 : 0.35);
      C2 = C * (level === 3 ? 0.45 : 0.75);
    }
    else {
      L2 = L - (level === 3 ? 0.20 : 0.10);
      C2 = C * 1.1;
    }
    const lin = (ch) => {
      const a2 = ch * Math.cos(h);
      const b2 = ch * Math.sin(h);
      const l3 = Math.pow(L2 + 0.3963377774 * a2 + 0.2158037573 * b2, 3);
      const m3 = Math.pow(L2 - 0.1055613458 * a2 - 0.0638541728 * b2, 3);
      const s3 = Math.pow(L2 - 0.0894841775 * a2 - 1.2914855480 * b2, 3);
      return [
        4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3,
        -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3,
        -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3,
      ];
    };
    const fits = v => v.every(x => x >= -1e-4 && x <= 1 + 1e-4);
    let rgb = lin(C2);
    if (!fits(rgb)) {
      let lo = 0;
      let hi = C2;
      for (let i = 0; i < 20; i++) {
        const mid = (lo + hi) / 2;
        if (fits(lin(mid))) {
          lo = mid;
        }
        else {
          hi = mid;
        }
      }
      rgb = lin(lo);
    }
    const res = "#" + rgb.map(v => Math.round(Math.max(0, Math.min(1, toSrgb(Math.max(0, v)))) * 255).toString(16).padStart(2, "0")).join("");
    this._shadeCache.set(key, res);
    return res;
  },

  // -------------------------------------------------------------------
  // Annotations in the reader
  // -------------------------------------------------------------------

  /** Profile an annotation of the reader counts to (copy), or an empty one. */
  profileOf(reader, a) {
    const P = this.SB.Profiles;
    return P.profileOrNone(P.ofReaderAnnotation(a, P.cachedId(reader)));
  },

  /** Subcategory of an annotation of the reader: { entry, node, tag } or null. */
  ofAnnotation(reader, a) {
    if (!this.enabled() || !a) {
      return null;
    }
    const entry = this.entry(this.profileOf(reader, a), a.color);
    const hit = entry && this.find(a.tags, entry);
    return hit ? { entry, node: hit.node, tag: hit.tag } : null;
  },

  /** Tags as plain objects { name, color } (for the reader's update functions). */
  plain(tags) {
    const out = [];
    try {
      for (const t of Array.from(tags || [])) {
        const name = typeof t === "string" ? t : (t && (t.name ?? t.tag));
        if (name === undefined || name === null) {
          continue;
        }
        const o = { name: String(name) };
        if (t && typeof t === "object" && t.color) {
          o.color = String(t.color);
        }
        out.push(o);
      }
    }
    catch (e) {}
    return out;
  },

  /**
   * Tags of an annotation after a change of color or subcategory.
   * tags: the tags it will have (plain objects), oldEntry/newEntry: entries
   * of the old and new color, subId: the chosen subcategory (null: none,
   * undefined: keep it by name, U4). Returns the new list or null if nothing changes.
   */
  retagList(tags, oldEntry, newEntry, subId) {
    const list = this.plain(tags);
    const current = oldEntry ? this.find(list, oldEntry) : null;
    let target = null;
    if (subId === undefined) {
      target = current ? this.same(newEntry, current.node) : null;
    }
    else if (subId) {
      target = this.node(newEntry, subId);
    }
    const desired = target ? this.tagOf(target) : null;
    // Remove every subcategory of the old and the new color except the one wanted
    const remove = new Set([...(oldEntry ? this.findAll(list, oldEntry) : []), ...(newEntry ? this.findAll(list, newEntry) : [])]);
    remove.delete(desired);
    let changed = false;
    let out = list.filter((t) => {
      if (remove.has(t.name)) {
        changed = true;
        return false;
      }
      return true;
    });
    if (desired && !out.some(t => t.name === desired)) {
      out.push({ name: desired });
      changed = true;
    }
    return changed ? out : null;
  },

  /**
   * Called when the plugin or the reader changes the color of an annotation
   * (Profiles.recolor and the wrapper of updateAnnotations). u: the update
   * ({ id, color, tags? }); existing: the annotation before. subId as in retagList().
   */
  forRecolor(reader, existing, u, subId) {
    if (!this.enabled() || !existing) {
      return;
    }
    try {
      const P = this.SB.Profiles;
      const docId = P.cachedId(reader);
      const oldEntry = this.entry(P.profileOrNone(P.ofReaderAnnotation(existing, docId)), existing.color);
      const tags = u.tags || this.plain(existing.tags);
      const newColor = this.SB.normalize(u.color || existing.color);
      const newProfile = P.profileOrNone(P.attribute(newColor, P.idForTags(this.plain(tags)), docId));
      const list = this.retagList(tags, oldEntry, this.entry(newProfile, newColor), subId);
      if (list) {
        u.tags = list;
      }
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Set the subcategory of annotations of a reader (null: none). */
  assign(reader, ids, subId) {
    const P = this.SB.Profiles;
    const target = P.originalUpdate(reader);
    if (!target) {
      throw new Error("_internalReader._annotationManager missing");
    }
    const byId = new Map(P.readerAnnotations(reader).map(a => [a.id, a]));
    const updates = [];
    for (const id of ids) {
      const a = byId.get(id);
      if (!a || a.readOnly) {
        continue;
      }
      const entry = this.entry(this.profileOf(reader, a), a.color);
      const list = this.retagList(a.tags, entry, entry, subId || null);
      if (list) {
        updates.push({ id, tags: list });
      }
    }
    if (updates.length) {
      target.fn.call(target.manager, Components.utils.cloneInto(updates, reader._iframeWindow));
    }
  },

  /** Tags of a new annotation with the subcategory added (profile: the profile it goes to). */
  tagsForNew(tags, profile, color, subId) {
    const entry = this.entry(profile, color);
    const node = this.node(entry, subId);
    const list = this.plain(tags);
    const tag = this.tagOf(node);
    if (tag && !list.some(t => t.name === tag)) {
      list.push({ name: tag });
    }
    return list;
  },

  // -------------------------------------------------------------------
  // Subcategory of the tool (new annotations made with a tool of the reader)
  // -------------------------------------------------------------------

  toolFor(reader) {
    return this.enabled() ? this._tool.get(reader) || null : null;
  },

  setTool(reader, color, subId) {
    if (subId) {
      this._tool.set(reader, { color: this.SB.normalize(color), id: subId });
    }
    else {
      this._tool.delete(reader);
    }
    this.SB.Reader?.refreshToolbars?.();
  },

  /** The tool has another color now: its subcategory no longer applies. */
  checkTool(reader, toolColor) {
    const t = this._tool.get(reader);
    if (t && t.color !== toolColor) {
      this._tool.delete(reader);
      return true;
    }
    return false;
  },

  /** Node of the tool's subcategory and its entry, or null. */
  toolNode(reader) {
    const t = this.toolFor(reader);
    if (!t) {
      return null;
    }
    const entry = this.entry(this.SB.Profiles.profileForReader(reader), t.color);
    const node = this.node(entry, t.id);
    return node ? { entry, node } : null;
  },

  /** Called by the wrapper of addAnnotation for annotations the reader creates itself. */
  incoming(reader, raw) {
    if (this._popupAdd > 0 || !raw || typeof raw !== "object") {
      return;
    }
    const t = this.toolFor(reader);
    if (!t || this.SB.normalize(raw.color) !== t.color) {
      return;
    }
    try {
      const P = this.SB.Profiles;
      const tags = this.plain(raw.tags);
      const profile = P.profileOrNone(P.attribute(t.color, P.idForTags(tags), P.cachedId(reader)));
      raw.tags = Components.utils.cloneInto(this.tagsForNew(tags, profile, t.color, t.id), reader._iframeWindow);
    }
    catch (e) {
      this.SB.logError(e);
    }
  },

  /** Zotero's popup creates an annotation: the tool's subcategory stays out (see incoming). */
  popupAdd(fn) {
    this._popupAdd++;
    try {
      fn();
    }
    finally {
      this.SB.setTimeout(() => {
        this._popupAdd = Math.max(0, this._popupAdd - 1);
      }, 300);
    }
  },

  // -------------------------------------------------------------------
  // Counting in the reader
  // -------------------------------------------------------------------

  /** Number of annotations per node ID in a list of reader annotations of one profile. */
  countIn(reader, annotations, profile) {
    const counts = new Map();
    if (!this.enabled()) {
      return counts;
    }
    for (const a of annotations) {
      const entry = this.entry(profile, a.color);
      const hit = entry && this.find(a.tags, entry);
      if (hit) {
        counts.set(hit.node.id, (counts.get(hit.node.id) || 0) + 1);
        // Level 2 also counts the annotations of its level 3
        if (hit.node.parentId) {
          counts.set(hit.node.parentId + ":all", (counts.get(hit.node.parentId + ":all") || 0) + 1);
        }
      }
    }
    return counts;
  },

  /** Count of a node including its level 3 (from countIn()). */
  total(counts, node) {
    return (counts.get(node.id) || 0) + (node.level === 2 ? counts.get(node.id + ":all") || 0 : 0);
  },

  // -------------------------------------------------------------------
  // Library: annotations with tags of subcategories
  // -------------------------------------------------------------------

  /** Annotations with a tag that contains “/”: [{ id, l, k, c, name, att }]. */
  async rows() {
    const rows = await Zotero.DB.queryAsync(
      "SELECT IA.itemID AS id, I.libraryID AS l, I.key AS k, LOWER(IA.color) AS c, T.name AS name, IA.parentItemID AS att "
      + "FROM itemAnnotations IA JOIN items I ON I.itemID = IA.itemID JOIN itemTags IT ON IT.itemID = IA.itemID "
      + "JOIN tags T ON T.tagID = IT.tagID WHERE T.name LIKE '%/%' AND IA.isExternal = 0 "
      + "AND IA.itemID NOT IN (SELECT itemID FROM deletedItems)");
    return (rows || []).map(r => ({ id: r.id, l: r.l, k: r.k, c: this.SB.normalize(r.c), name: r.name, att: r.att }));
  },

  /**
   * Subcategory of each annotation in the library: Map itemID -> { entry, node, tag, profileId }.
   * The profile of an annotation comes from the resolver (tag, else document).
   */
  async map() {
    const out = new Map();
    if (!this.enabled()) {
      return out;
    }
    const P = this.SB.Profiles;
    const resolver = await P.resolver();
    const profiles = new Map();
    const index = new Map((await this.SB.Library.index()).map(r => [r.id, r]));
    for (const r of await this.rows()) {
      const row = index.get(r.id);
      if (!row) {
        continue;
      }
      const pid = resolver.of(row);
      if (!profiles.has(pid)) {
        profiles.set(pid, P.profileOrNone(pid));
      }
      const entry = this.entry(profiles.get(pid), r.c);
      const hit = entry && this.find([r.name], entry);
      if (hit && (!out.has(r.id) || out.get(r.id).node.level < hit.node.level)) {
        out.set(r.id, { entry, node: hit.node, tag: r.name, profileId: pid });
      }
    }
    return out;
  },

  /** Number of annotations per node ID of a profile (settings). */
  async usage(profileId) {
    const counts = new Map();
    for (const v of (await this.map()).values()) {
      if (v.profileId === profileId) {
        counts.set(v.node.id, (counts.get(v.node.id) || 0) + 1);
      }
    }
    return counts;
  },

  /**
   * Changes for moved, renamed or converted subcategories and labels of a
   * profile (see PaneController.subsDiff): for each annotation of the old
   * color (and the old tag; with fromKey null: without a subcategory of the
   * old label) the new color and the new tag. A tag keeps its prefix.
   */
  async planMoves(profileId, moves) {
    const changes = [];
    if (!moves.length) {
      return changes;
    }
    const SB = this.SB;
    const prefixes = this.prefixes();
    const current = SB.setting("tagPrefix") || "";
    const of = SB.Profiles.enabled() ? (await SB.Profiles.resolver()).of : null;
    const tags = new Map();
    for (const r of await this.rows()) {
      if (!tags.has(r.id)) {
        tags.set(r.id, []);
      }
      tags.get(r.id).push(r.name);
    }
    // “Labels as tags”: a label that becomes a subcategory (or the reverse) also swaps the tag of the label
    const labelTag = l => (SB.setting("tagsEnabled") ? SB.Library.tagForLabel(l) : null);
    const oldLabelTags = [...new Set(moves.map(m => labelTag(m.fromLabel)).filter(Boolean))];
    const labelTags = new Map();
    if (oldLabelTags.length) {
      const rows = await Zotero.DB.queryAsync(
        "SELECT IT.itemID AS id, T.name AS name FROM itemTags IT JOIN tags T ON T.tagID = IT.tagID JOIN itemAnnotations IA ON IA.itemID = IT.itemID "
        + "WHERE T.name IN (" + oldLabelTags.map(() => "?").join(", ") + ")", oldLabelTags);
      for (const r of rows || []) {
        if (!labelTags.has(r.id)) {
          labelTags.set(r.id, []);
        }
        labelTags.get(r.id).push(r.name);
      }
    }
    for (const r of await SB.Library.index()) {
      const color = SB.normalize(r.c);
      if (r.ext || r.del || !SB.Library.editableLibrary(r.l) || (of && of(r) !== profileId)) {
        continue;
      }
      const names = tags.get(r.id) || [];
      for (const m of moves) {
        if (color !== m.fromColor) {
          continue;
        }
        let tag = null;
        if (m.fromKey) {
          tag = names.find(n => n.endsWith(m.fromKey) && prefixes.has(n.slice(0, n.length - m.fromKey.length))) || null;
          if (!tag) {
            continue;
          }
        }
        else if (m.fromEntry && this.findAll(names, m.fromEntry).length) {
          continue;
        }
        const prefix = tag ? tag.slice(0, tag.length - m.fromKey.length) : current;
        const ch = { l: r.l, k: r.k, rem: tag ? [tag] : [], add: m.toKey ? [prefix + m.toKey] : [] };
        const fromTag = labelTag(m.fromLabel);
        const toTag = labelTag(m.toLabel);
        if (fromTag && fromTag !== toTag && (labelTags.get(r.id) || []).includes(fromTag)) {
          ch.rem.push(fromTag);
          if (toTag) {
            ch.add.push(toTag);
          }
        }
        if (m.toColor !== m.fromColor) {
          ch.b = m.fromColor;
          ch.a = m.toColor;
        }
        if (ch.a || ch.rem.join() !== ch.add.join()) {
          changes.push(ch);
        }
        break;
      }
    }
    return changes;
  },

  /**
   * Changes that remove tags of subcategories. nodes: [{ colors, key }] of one
   * profile (profileId), or null for every subcategory of every profile.
   */
  async planRemove(profileId, nodes) {
    const P = this.SB.Profiles;
    const resolver = await P.resolver();
    const index = new Map((await this.SB.Library.index()).map(r => [r.id, r]));
    const prefixes = this.prefixes();
    const wanted = nodes || [];
    if (!nodes) {
      for (const p of this.SB.Store.getProfiles()) {
        for (const e of p.colors) {
          for (const n of this.list(e)) {
            wanted.push({ colors: [e.color], key: n.key, profileId: p.id });
          }
        }
      }
    }
    const changes = [];
    const seen = new Set();
    for (const r of await this.rows()) {
      if (!this.SB.Library.editableLibrary(r.l)) {
        continue;
      }
      const pid = resolver.of(index.get(r.id) || {});
      const hit = wanted.some(w => w.colors.includes(r.c) && (w.profileId || profileId) === pid
        && r.name.endsWith(w.key) && prefixes.has(r.name.slice(0, r.name.length - w.key.length)));
      if (hit && !seen.has(r.id + "\u0000" + r.name)) {
        seen.add(r.id + "\u0000" + r.name);
        changes.push({ l: r.l, k: r.k, rem: [r.name], add: [] });
      }
    }
    return changes;
  },

  /**
   * Recoloring in the library (Library → Recolor, saving a changed color):
   * U4 for each change { l, k, b, a } of planRecolor; profileFor(ch) gives the
   * profile of the annotation (it keeps its profile).
   */
  async addToRecolor(changes, profileFor) {
    if (!this.enabled() || !changes.length) {
      return;
    }
    const byKey = new Map();
    for (const r of await this.rows()) {
      const key = r.l + "/" + r.k;
      if (!byKey.has(key)) {
        byKey.set(key, []);
      }
      byKey.get(key).push(r.name);
    }
    for (const ch of changes) {
      const names = byKey.get(ch.l + "/" + ch.k);
      if (!names || !ch.a) {
        continue;
      }
      const profile = profileFor(ch);
      const oldEntry = this.entry(profile, ch.b);
      const hit = oldEntry && this.find(names, oldEntry);
      if (!hit) {
        continue;
      }
      const target = this.same(this.entry(profile, ch.a), hit.node);
      const desired = target ? this.tagOf(target) : null;
      if (desired === hit.tag) {
        continue;
      }
      ch.rem = [...(ch.rem || []), hit.tag];
      if (desired) {
        ch.add = [...(ch.add || []), desired];
      }
    }
  },
};

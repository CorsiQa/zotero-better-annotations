/* Better Annotations: Ctrl+Z and Ctrl+Y for the annotations of a reader (beta.4)
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The reader undoes and redoes a change of its annotations (new, recolored,
 * deleted, moved, tagged) only while the focus is in its view or on an
 * annotation of its sidebar, and redoes only with Ctrl+Shift+Z. After a click
 * in the item pane (a label, a subcategory, a drop) or with an annotation
 * still selected, Ctrl+Z did nothing until one clicked into the document.
 *
 * This module listens in the main window and in the documents of every
 * reader: Ctrl+Z (macOS: Cmd+Z) undoes, Ctrl+Y and Ctrl+Shift+Z (macOS:
 * Cmd+Shift+Z) redo, through the reader's own history. Selecting annotations
 * is not part of that history. Text fields keep their own undo (a comment
 * being typed, a search field). Where Zotero already handled the key (its
 * event is default-prevented), nothing happens twice; where this module
 * handles it, it prevents the default, so Zotero's own command does not run
 * as well.
 */
var BetterAnnotations = BetterAnnotations || {};

BetterAnnotations.UndoKeys = {
  get SB() {
    return BetterAnnotations;
  },

  /** document → { handler, reader } for every document with a listener */
  _docs: new Map(),

  /** Listeners in the main windows and in the documents of open readers (called every second). */
  scan() {
    const SB = this.SB;
    for (const [doc] of [...this._docs]) {
      if (!SB.alive(doc)) {
        this._docs.delete(doc);
      }
    }
    const mains = new Set();
    try {
      for (const win of Zotero.getMainWindows ? Zotero.getMainWindows() : [Zotero.getMainWindow()]) {
        if (win && win.document) {
          mains.add(win.document);
          this.attach(win.document, null);
        }
      }
    }
    catch (e) {}
    let readers = [];
    try {
      readers = Zotero.Reader._readers || [];
    }
    catch (e) {}
    for (const reader of readers) {
      try {
        // A main window keeps its own listener: there the reader of the selected tab counts
        const docs = [reader._iframeWindow && reader._iframeWindow.document];
        const internal = reader._internalReader;
        for (const v of [internal && internal._primaryView, internal && internal._secondaryView]) {
          docs.push(v && v._iframeWindow && v._iframeWindow.document);
        }
        for (const doc of docs) {
          if (doc && !mains.has(doc)) {
            this.attach(doc, reader);
          }
        }
      }
      catch (e) {}
    }
  },

  attach(doc, reader) {
    if (!doc || !this.SB.alive(doc)) {
      return;
    }
    const known = this._docs.get(doc);
    if (known && known.reader === reader) {
      return;
    }
    if (known) {
      doc.removeEventListener("keydown", known.handler, true);
    }
    const handler = (e) => this.onKey(e, reader);
    doc.addEventListener("keydown", handler, true);
    this._docs.set(doc, { handler, reader });
  },

  shutdown() {
    for (const [doc, { handler }] of this._docs) {
      try {
        if (this.SB.alive(doc)) {
          doc.removeEventListener("keydown", handler, true);
        }
      }
      catch (e) {}
    }
    this._docs.clear();
  },

  /** "undo", "redo" or null for a key event. */
  actionOf(e, isMac) {
    if (e.altKey) {
      return null;
    }
    const mod = isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey;
    if (!mod) {
      return null;
    }
    const key = String(e.key || "").toLowerCase();
    if (key === "z") {
      return e.shiftKey ? "redo" : "undo";
    }
    if (key === "y" && !e.shiftKey && !isMac) {
      return "redo";
    }
    return null;
  },

  /** A field that takes typed text keeps its own undo. */
  isTextField(el) {
    if (!el || el.nodeType !== 1) {
      return false;
    }
    if (el.isContentEditable || (el.closest && el.closest("[contenteditable=''], [contenteditable='true']"))) {
      return true;
    }
    const tag = String(el.localName || "").toLowerCase();
    if (tag === "textarea") {
      return true;
    }
    if (tag === "input") {
      const type = String(el.type || "text").toLowerCase();
      return !["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image"].includes(type);
    }
    return false;
  },

  /** The reader of the selected tab of a main window, or null. */
  selectedReader(doc) {
    try {
      const tabs = doc.defaultView && doc.defaultView.Zotero_Tabs;
      if (!tabs || tabs.selectedType !== "reader") {
        return null;
      }
      return Zotero.Reader.getByTabID(tabs.selectedID) || null;
    }
    catch (e) {
      return null;
    }
  },

  onKey(e, reader) {
    try {
      if (e.defaultPrevented) {
        return; // Zotero's reader did it already
      }
      const action = this.actionOf(e, !!Zotero.isMac);
      if (!action) {
        return;
      }
      const doc = e.target && e.target.ownerDocument;
      const active = doc && doc.activeElement;
      if (this.isTextField(e.target) || this.isTextField(active)) {
        return;
      }
      const target = reader || (doc && this.selectedReader(doc));
      const internal = target && target._internalReader;
      if (!internal || typeof internal[action] !== "function") {
        return;
      }
      // Nothing to undo or redo: leave the key to Zotero (another history may take it)
      const can = action === "undo" ? internal.canUndo : internal.canRedo;
      if (can === false) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      internal[action]();
    }
    catch (err) {
      this.SB.logError(err);
    }
  },
};

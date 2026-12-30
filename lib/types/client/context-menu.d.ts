/**
 * Native edit menu: the desktop shell's WebContents context menu, rebuilt in
 * the page so it wears the same glass as every other menu.
 *
 * The desktop main process listens for `webContents`' `context-menu` event and
 * builds its popup from Electron's renderer-supplied flags:
 *
 *  - editable hit → Undo, Redo, separator, Cut, Copy, Paste, separator, Select All
 *    (each greyed out from its edit flag);
 *  - non-editable hit on selected text → Copy only;
 *  - anything else → no menu at all.
 *
 * That popup is an OS-drawn window, so no selector reaches it. A renderer
 * `contextmenu` listener runs BEFORE the browser reports the event to the main
 * process, and calling `preventDefault()` stops Blink from forwarding it
 * (`EventHandler::SendContextMenuEvent` returns kHandledApplication). This
 * module takes over exactly when the main process would have shown a menu and
 * leaves every other right-click alone.
 *
 * The flags come from `document.queryCommandEnabled`, which is Blink's own
 * `Editor::IsCommandEnabled` — the same function `ComputeEditFlags` reads to
 * fill Electron's `editFlags`, so the greyed-out rows agree with the native
 * menu. Labels are the desktop shell's eight dictionaries, chosen from
 * `document.documentElement.lang`.
 */
/** Marker on the single menu element this module owns. */
export declare const CONTEXT_MENU_ATTR = "data-dsh-context-menu";
/** Command id on each row: `data-dsh-context-menu-item="undo"`. */
export declare const CONTEXT_MENU_ITEM_ATTR = "data-dsh-context-menu-item";
/** Marker on the keyboard-active row. */
export declare const CONTEXT_MENU_ACTIVE_ATTR = "data-dsh-context-menu-active";
/** Row label span. */
export declare const CONTEXT_MENU_LABEL_ATTR = "data-dsh-context-menu-label";
/** Row accelerator caption span. */
export declare const CONTEXT_MENU_SHORTCUT_ATTR = "data-dsh-context-menu-shortcut";
export type ContextCommand = 'undo' | 'redo' | 'cut' | 'copy' | 'paste' | 'delete' | 'selectAll';
export interface ContextMenuLabels {
    undo: string;
    redo: string;
    cut: string;
    copy: string;
    paste: string;
    delete: string;
    selectAll: string;
}
/** The desktop shell's dictionaries, keyed by primary language subtag. */
export declare const CONTEXT_MENU_LABELS: Readonly<Record<string, ContextMenuLabels>>;
/**
 * Pick the dictionary the desktop shell would use for a document language.
 * Mirrors `resolveDesktopLocale`: primary subtag, unknown → English.
 */
export declare function contextMenuLabels(lang: string): ContextMenuLabels;
export interface ContextEditFlags {
    canUndo: boolean;
    canRedo: boolean;
    canCut: boolean;
    canCopy: boolean;
    canPaste: boolean;
    canSelectAll: boolean;
}
export interface ContextMenuAction {
    command: ContextCommand;
    enabled: boolean;
    shortcut?: string;
}
export interface ContextMenuSeparator {
    separator: true;
}
export type ContextMenuEntry = ContextMenuAction | ContextMenuSeparator;
/** Accelerator captions the Windows caption edit menu draws beside each row. */
export declare const EDIT_MENU_SHORTCUTS: Readonly<Record<ContextCommand, string>>;
/**
 * The Windows caption Edit menu, as the main process builds it for the
 * titlebar: every row enabled, the Delete row between Paste and Select All.
 */
export declare function editMenuEntries(): ContextMenuEntry[];
/**
 * The editable root under a hit, judged the way Blink's
 * `HitTestResult::IsContentEditable()` does: textarea and text inputs are
 * judged by their disabled/readonly state; everything else by contenteditable.
 * Returns null when the hit is not editable.
 */
export declare function contextEditableRoot(target: EventTarget | null): HTMLElement | null;
/** The history signals a Lexical editor keeps for its own undo and redo stacks. */
export interface LexicalHistoryFlags {
    canUndo: boolean;
    canRedo: boolean;
}
/**
 * Read the undo / redo availability of a Lexical editor root. The composer
 * keeps its own undo and redo stacks and drives them through its own history
 * object, so Blink's `queryCommandEnabled('undo'|'redo')` never turns true for
 * it: the native stacks hold nothing because Lexical prevents default on every
 * input. Lexical does announce the two states by dispatching
 * `CAN_UNDO_COMMAND` / `CAN_REDO_COMMAND` with a boolean once its update
 * listener moves the stacks, so the editor's `dispatchCommand` is wrapped to
 * remember those booleans. Returns null for anything that is not a Lexical
 * editor root.
 */
export declare function trackLexicalHistory(root: HTMLElement): LexicalHistoryFlags | null;
/**
 * Edit flags for the menu, matching `ComputeEditFlags` in Blink. Undo, redo and
 * select-all come from `queryCommandEnabled` (the same `Editor::IsCommandEnabled`
 * the main process sees). Copy and cut follow `Editor::CanCopy`/`CanCut` — a
 * non-empty selection — and paste follows `Editor::CanPaste` — an editable
 * selection root.
 */
export declare function contextEditFlags(root: HTMLElement | null, editable: boolean, selection: string): ContextEditFlags;
/** The rows the main process builds, in its order. Empty → the shell shows nothing. */
export declare function contextMenuEntries(editable: boolean, selection: string, flags: ContextEditFlags): ContextMenuEntry[];
/**
 * Labels the Windows caption menubar draws on its two buttons, from the shell
 * dictionaries. The menubar itself is built by the preload in a shadow root;
 * its two buttons are identified by these labels.
 */
export interface TitlebarMenuLabels {
    application: string;
    edit: string;
}
export declare const TITLEBAR_MENU_LABELS: Readonly<Record<string, TitlebarMenuLabels>>;
/** Pick the titlebar dictionary from a document language. */
export declare function titlebarMenuLabels(lang: string): TitlebarMenuLabels;
/** The preload's Windows caption menubar host (light DOM, shadow root inside). */
export declare const TITLEBAR_MENU_HOST = "[data-windows-menu]";
/** The button inside the caption menubar a composed event path belongs to. */
export declare function titlebarMenuButton(event: Event): HTMLButtonElement | null;
/** Whether a caption menubar button is the Edit button. */
export declare function isTitlebarEditButton(button: HTMLButtonElement, labels: TitlebarMenuLabels): boolean;
/**
 * Take over the desktop edit context menu while the theme is on.
 * @returns a disposer that drops the listeners and the open menu.
 */
export declare function startNativeContextMenu(): () => void;

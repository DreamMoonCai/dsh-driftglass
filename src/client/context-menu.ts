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
export const CONTEXT_MENU_ATTR = 'data-dsh-context-menu'
/** Command id on each row: `data-dsh-context-menu-item="undo"`. */
export const CONTEXT_MENU_ITEM_ATTR = 'data-dsh-context-menu-item'
/** Marker on the keyboard-active row. */
export const CONTEXT_MENU_ACTIVE_ATTR = 'data-dsh-context-menu-active'
/** Row label span. */
export const CONTEXT_MENU_LABEL_ATTR = 'data-dsh-context-menu-label'
/** Row accelerator caption span. */
export const CONTEXT_MENU_SHORTCUT_ATTR = 'data-dsh-context-menu-shortcut'

export type ContextCommand = 'undo' | 'redo' | 'cut' | 'copy' | 'paste' | 'delete' | 'selectAll'

export interface ContextMenuLabels {
  undo: string
  redo: string
  cut: string
  copy: string
  paste: string
  delete: string
  selectAll: string
}

/** The desktop shell's dictionaries, keyed by primary language subtag. */
export const CONTEXT_MENU_LABELS: Readonly<Record<string, ContextMenuLabels>> = {
  en: { undo: 'Undo', redo: 'Redo', cut: 'Cut', copy: 'Copy', paste: 'Paste', delete: 'Delete', selectAll: 'Select All' },
  zh: { undo: '撤销', redo: '重做', cut: '剪切', copy: '复制', paste: '粘贴', delete: '删除', selectAll: '全选' },
  ja: { undo: '元に戻す', redo: 'やり直す', cut: '切り取り', copy: 'コピー', paste: '貼り付け', delete: '削除', selectAll: 'すべて選択' },
  es: { undo: 'Deshacer', redo: 'Rehacer', cut: 'cortar', copy: 'Copiar', paste: 'Pegar', delete: 'Eliminar', selectAll: 'Seleccionar todo' },
  fr: { undo: 'Annuler', redo: 'Refaire', cut: 'Couper', copy: 'Copier', paste: 'Coller', delete: 'Supprimer', selectAll: 'Sélectionner tout' },
  de: { undo: 'Rückgängig machen', redo: 'Wiederholen', cut: 'Ausschneiden', copy: 'Kopieren', paste: 'Einfügen', delete: 'Löschen', selectAll: 'Alles auswählen' },
  ru: { undo: 'Отменить', redo: 'Повторить', cut: 'Вырезать', copy: 'Копировать', paste: 'Вставить', delete: 'Удалить', selectAll: 'Выбрать все' },
  pt: { undo: 'Desfazer', redo: 'Refazer', cut: 'Cortar', copy: 'Copiar', paste: 'Colar', delete: 'Excluir', selectAll: 'Selecionar tudo' },
}

/**
 * Pick the dictionary the desktop shell would use for a document language.
 * Mirrors `resolveDesktopLocale`: primary subtag, unknown → English.
 */
export function contextMenuLabels(lang: string): ContextMenuLabels {
  const primary = lang.toLowerCase().split('-')[0] ?? ''
  return CONTEXT_MENU_LABELS[primary] ?? { ...CONTEXT_MENU_LABELS.en }
}

export interface ContextEditFlags {
  canUndo: boolean
  canRedo: boolean
  canCut: boolean
  canCopy: boolean
  canPaste: boolean
  canSelectAll: boolean
}

export interface ContextMenuAction { command: ContextCommand; enabled: boolean; shortcut?: string }
export interface ContextMenuSeparator { separator: true }
export type ContextMenuEntry = ContextMenuAction | ContextMenuSeparator

/** Accelerator captions the Windows caption edit menu draws beside each row. */
export const EDIT_MENU_SHORTCUTS: Readonly<Record<ContextCommand, string>> = {
  undo: 'Ctrl+Z',
  redo: 'Ctrl+Y',
  cut: 'Ctrl+X',
  copy: 'Ctrl+C',
  paste: 'Ctrl+V',
  delete: 'Delete',
  selectAll: 'Ctrl+A',
}

/**
 * The Windows caption Edit menu, as the main process builds it for the
 * titlebar: every row enabled, the Delete row between Paste and Select All.
 */
export function editMenuEntries(): ContextMenuEntry[] {
  return [
    { command: 'undo', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.undo },
    { command: 'redo', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.redo },
    { separator: true },
    { command: 'cut', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.cut },
    { command: 'copy', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.copy },
    { command: 'paste', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.paste },
    { command: 'delete', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.delete },
    { separator: true },
    { command: 'selectAll', enabled: true, shortcut: EDIT_MENU_SHORTCUTS.selectAll },
  ]
}

/** Input types Blink treats as text controls (`HTMLInputElement::IsTextField`). */
const TEXT_INPUT_TYPES = new Set(['', 'text', 'search', 'url', 'tel', 'email', 'password', 'date', 'month', 'week', 'time', 'datetime-local', 'number'])

function elementOf(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target
  if (target instanceof Node) return target.parentElement
  return null
}

function isEditableContent(element: Element): boolean {
  const host = element.closest('[contenteditable]')
  if (host === null) return false
  const value = host.getAttribute('contenteditable')
  if (value === null) return true
  return value.toLowerCase() !== 'false'
}

/**
 * The editable root under a hit, judged the way Blink's
 * `HitTestResult::IsContentEditable()` does: textarea and text inputs are
 * judged by their disabled/readonly state; everything else by contenteditable.
 * Returns null when the hit is not editable.
 */
export function contextEditableRoot(target: EventTarget | null): HTMLElement | null {
  const element = elementOf(target)
  if (element === null) return null
  const control = element.closest('textarea, input')
  if (control instanceof HTMLTextAreaElement) {
    if (control.disabled || control.readOnly) return null
    return control
  }
  if (control instanceof HTMLInputElement) {
    if (control.disabled || control.readOnly) return null
    if (!TEXT_INPUT_TYPES.has((control.getAttribute('type') ?? control.type ?? '').toLowerCase())) return null
    return control
  }
  const host = element.closest<HTMLElement>('[contenteditable]')
  return isEditableContent(element) && host !== null ? host : null
}

function selectedTextOf(root: HTMLElement | null): string {
  if (root === null) return ''
  if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) {
    const start = root.selectionStart
    const end = root.selectionEnd
    if (start === null || end === null || end <= start) return ''
    return root.value.slice(start, end)
  }
  const selection = document.getSelection()
  if (selection === null || selection.isCollapsed) return ''
  return selection.toString()
}

/** The history signals a Lexical editor keeps for its own undo and redo stacks. */
export interface LexicalHistoryFlags {
  canUndo: boolean
  canRedo: boolean
}

interface LexicalEditorHandle {
  dispatchCommand?: (command: unknown, ...args: unknown[]) => unknown
}

const lexicalHistory = new WeakMap<object, LexicalHistoryFlags>()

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
export function trackLexicalHistory(root: HTMLElement): LexicalHistoryFlags | null {
  if (!root.hasAttribute('data-lexical-editor')) return null
  const editor = (root as unknown as { __lexicalEditor?: LexicalEditorHandle | null }).__lexicalEditor
  if (editor === null || editor === undefined || typeof editor !== 'object') return null
  const known = lexicalHistory.get(editor)
  if (known !== undefined) return known
  const state: LexicalHistoryFlags = { canUndo: false, canRedo: false }
  lexicalHistory.set(editor, state)
  const original = editor.dispatchCommand
  if (typeof original !== 'function') return state
  editor.dispatchCommand = function (this: unknown, command: unknown, ...args: unknown[]): unknown {
    if (command !== null && typeof command === 'object') {
      const type = (command as { type?: unknown }).type
      const payload = args[0]
      if (type === 'CAN_UNDO_COMMAND' && typeof payload === 'boolean') state.canUndo = payload
      else if (type === 'CAN_REDO_COMMAND' && typeof payload === 'boolean') state.canRedo = payload
    }
    return original.call(this, command, ...args)
  }
  return state
}

function queryEnabled(command: ContextCommand): boolean | null {
  const fn = (document as Document & { queryCommandEnabled?: (name: string) => boolean }).queryCommandEnabled
  if (typeof fn !== 'function') return null
  try {
    return fn.call(document, command)
  } catch {
    return null
  }
}

/**
 * Edit flags for the menu, matching `ComputeEditFlags` in Blink. Undo, redo and
 * select-all come from `queryCommandEnabled` (the same `Editor::IsCommandEnabled`
 * the main process sees). Copy and cut follow `Editor::CanCopy`/`CanCut` — a
 * non-empty selection — and paste follows `Editor::CanPaste` — an editable
 * selection root.
 */
export function contextEditFlags(root: HTMLElement | null, editable: boolean, selection: string): ContextEditFlags {
  const hasSelection = selection.length > 0
  const content = root === null
    ? ''
    : root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement
      ? root.value
      : (root.textContent ?? '')
  const lexical = root !== null ? trackLexicalHistory(root) : null
  return {
    canUndo: lexical !== null ? lexical.canUndo : queryEnabled('undo') ?? false,
    canRedo: lexical !== null ? lexical.canRedo : queryEnabled('redo') ?? false,
    canCut: editable && hasSelection,
    canCopy: hasSelection,
    canPaste: editable,
    canSelectAll: queryEnabled('selectAll') ?? (editable && content.length > 0),
  }
}

/** The rows the main process builds, in its order. Empty → the shell shows nothing. */
export function contextMenuEntries(editable: boolean, selection: string, flags: ContextEditFlags): ContextMenuEntry[] {
  if (editable) {
    return [
      { command: 'undo', enabled: flags.canUndo },
      { command: 'redo', enabled: flags.canRedo },
      { separator: true },
      { command: 'cut', enabled: flags.canCut },
      { command: 'copy', enabled: flags.canCopy },
      { command: 'paste', enabled: flags.canPaste },
      { separator: true },
      { command: 'selectAll', enabled: flags.canSelectAll },
    ]
  }
  if (selection.length > 0) return [{ command: 'copy', enabled: flags.canCopy }]
  return []
}

function execCommand(name: string, value?: string): boolean {
  const fn = (document as Document & { execCommand?: (cmd: string, ui: boolean, value?: string) => boolean }).execCommand
  if (typeof fn !== 'function') return false
  try {
    return fn.call(document, name, false, value) === true
  } catch {
    return false
  }
}

/**
 * Replicate Blink's right-click word selection on non-editable text
 * (`SelectClosestWordFromMouseEvent`): select the word under the pointer and
 * return it, or '' when the point is not over text.
 */
function selectWordAtPoint(x: number, y: number): string {
  const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }
  if (typeof doc.caretRangeFromPoint !== 'function') return ''
  const range = doc.caretRangeFromPoint(x, y)
  if (range === null) return ''
  const node = range.startContainer
  if (node.nodeType !== Node.TEXT_NODE) return ''
  const text = node.textContent ?? ''
  const word = /[\p{L}\p{N}_'’-]/u
  let start = Math.min(range.startOffset, text.length)
  let end = start
  if (start < text.length && !word.test(text[start] ?? '')) {
    if (start > 0 && word.test(text[start - 1] ?? '')) start -= 1
    else return ''
  }
  while (start > 0 && word.test(text[start - 1] ?? '')) start -= 1
  while (end < text.length && word.test(text[end] ?? '')) end += 1
  if (end <= start) return ''
  const selection = document.getSelection()
  if (selection === null) return ''
  const wordRange = document.createRange()
  wordRange.setStart(node, start)
  wordRange.setEnd(node, end)
  selection.removeAllRanges()
  selection.addRange(wordRange)
  return wordRange.toString()
}

/** Whether the current selection already covers the pointer (Blink's `IsSelected`). */
function pointInsideSelection(x: number, y: number): boolean {
  const selection = document.getSelection()
  if (selection === null || selection.rangeCount === 0 || selection.isCollapsed) return false
  const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }
  if (typeof doc.caretRangeFromPoint !== 'function') return false
  const caret = doc.caretRangeFromPoint(x, y)
  if (caret === null) return false
  try {
    return selection.getRangeAt(0).comparePoint(caret.startContainer, caret.startOffset) === 0
  } catch {
    return false
  }
}

/**
 * Labels the Windows caption menubar draws on its two buttons, from the shell
 * dictionaries. The menubar itself is built by the preload in a shadow root;
 * its two buttons are identified by these labels.
 */
export interface TitlebarMenuLabels {
  application: string
  edit: string
}

export const TITLEBAR_MENU_LABELS: Readonly<Record<string, TitlebarMenuLabels>> = {
  en: { application: 'Application', edit: 'Edit' },
  zh: { application: '应用', edit: '编辑' },
  ja: { application: 'アプリケーション', edit: '編集' },
  es: { application: 'Solicitud', edit: 'Editar' },
  fr: { application: 'Application', edit: 'Modifier' },
  de: { application: 'Anwendung', edit: 'Bearbeiten' },
  ru: { application: 'Приложение', edit: 'Редактировать' },
  pt: { application: 'Aplicativo', edit: 'Editar' },
}

/** Pick the titlebar dictionary from a document language. */
export function titlebarMenuLabels(lang: string): TitlebarMenuLabels {
  const primary = lang.toLowerCase().split('-')[0] ?? ''
  return TITLEBAR_MENU_LABELS[primary] ?? { ...TITLEBAR_MENU_LABELS.en }
}

/** The preload's Windows caption menubar host (light DOM, shadow root inside). */
export const TITLEBAR_MENU_HOST = '[data-windows-menu]'

/** The button inside the caption menubar a composed event path belongs to. */
export function titlebarMenuButton(event: Event): HTMLButtonElement | null {
  for (const node of event.composedPath()) {
    if (!(node instanceof HTMLButtonElement)) continue
    const root = node.getRootNode()
    if (!(root instanceof ShadowRoot)) continue
    if (!root.host.matches(TITLEBAR_MENU_HOST)) continue
    return node
  }
  return null
}

/** Whether a caption menubar button is the Edit button. */
export function isTitlebarEditButton(button: HTMLButtonElement, labels: TitlebarMenuLabels): boolean {
  if ((button.textContent ?? '').trim() === labels.edit) return true
  const bar = button.parentElement
  if (bar === null) return false
  const buttons = [...bar.querySelectorAll('button')]
  return buttons.length === 2 && buttons.indexOf(button) === 1
}
/**
 * Take over the desktop edit context menu while the theme is on.
 * @returns a disposer that drops the listeners and the open menu.
 */
export function startNativeContextMenu(): () => void {
  let menu: HTMLElement | null = null
  let rows: Array<{ command: ContextCommand; enabled: boolean; button: HTMLButtonElement }> = []
  let targetRoot: HTMLElement | null = null
  let active = -1
  let disposed = false

  const clearActive = (): void => {
    for (const row of rows) row.button.removeAttribute(CONTEXT_MENU_ACTIVE_ATTR)
  }

  const setActive = (index: number): void => {
    clearActive()
    if (index < 0 || index >= rows.length) { active = -1; return }
    active = index
    rows[index]?.button.setAttribute(CONTEXT_MENU_ACTIVE_ATTR, '')
  }

  const step = (delta: number): void => {
    if (rows.length === 0) return
    const enabled = rows.map((row, index) => (row.enabled ? index : -1)).filter((index) => index >= 0)
    if (enabled.length === 0) return
    const current = enabled.indexOf(active)
    const next = enabled[(current + delta + enabled.length) % enabled.length]
    if (next !== undefined) setActive(next)
  }

  const close = (): void => {
    menu?.remove()
    menu = null
    rows = []
    active = -1
    targetRoot = null
  }

  const run = (command: ContextCommand): void => {
    const root = targetRoot
    close()
    if (command === 'undo' || command === 'redo') {
      // A Lexical editor keeps its own history: it listens for beforeinput
      // historyUndo / historyRedo on its root and cancels the native stack.
      // Blink's execCommand('undo') would run the native stack under Lexical,
      // so drive the editor's own command for it.
      if (root !== null && root.hasAttribute('data-lexical-editor')) {
        root.focus?.()
        const inputType = command === 'undo' ? 'historyUndo' : 'historyRedo'
        root.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType }))
        return
      }
      execCommand(command)
      return
    }
    if (command === 'selectAll') {
      if (root !== null) root.focus?.()
      if (execCommand('selectAll')) return
      if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) { root.select(); return }
      if (root !== null) {
        const range = document.createRange()
        range.selectNodeContents(root)
        const selection = document.getSelection()
        selection?.removeAllRanges()
        selection?.addRange(range)
      }
      return
    }
    if (command === 'copy' || command === 'cut') {
      if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) root.focus?.()
      if (execCommand(command)) return
      const text = selectedTextOf(root) || document.getSelection()?.toString() || ''
      if (command === 'copy') {
        void navigator.clipboard?.writeText(text).catch(() => undefined)
        return
      }
      const range = document.getSelection()
      if (root !== null && range !== null && !range.isCollapsed) {
        void navigator.clipboard?.writeText(text).catch(() => undefined)
        if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) {
          const start = root.selectionStart ?? 0
          const end = root.selectionEnd ?? start
          root.setRangeText('', start, end, 'end')
        } else {
          range.deleteFromDocument()
        }
      }
      return
    }
    if (command === 'delete') {
      if (root !== null && root.hasAttribute('data-lexical-editor')) {
        root.focus?.()
        root.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'deleteContentBackward' }))
        return
      }
      if (execCommand('delete')) return
      if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) {
        const start = root.selectionStart ?? 0
        const end = root.selectionEnd ?? start
        if (end > start) root.setRangeText('', start, end, 'end')
        return
      }
      const selection = document.getSelection()
      if (selection !== null && !selection.isCollapsed) selection.deleteFromDocument()
      return
    }
    void pasteInto(root)
  }

  const pasteInto = async (root: HTMLElement | null): Promise<void> => {
    if (root === null) return
    let text = ''
    try {
      text = await navigator.clipboard.readText()
    } catch {
      return
    }
    if (text === '' || disposed) return
    root.focus?.()
    if (root instanceof HTMLInputElement || root instanceof HTMLTextAreaElement) {
      if (execCommand('insertText', text)) return
      const start = root.selectionStart ?? root.value.length
      const end = root.selectionEnd ?? start
      root.setRangeText(text, start, end, 'end')
      root.dispatchEvent(new Event('input', { bubbles: true }))
      return
    }
    // The composer is a Lexical editor: its paste handler reads clipboardData
    // off a ClipboardEvent and dispatches PASTE_COMMAND, so the pasted text
    // goes through its own node insertion instead of a raw text insert.
    if (root.hasAttribute('data-lexical-editor')) {
      const data = new DataTransfer()
      data.setData('text/plain', text)
      root.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }))
      return
    }
    if (execCommand('insertText', text)) return
    root.dispatchEvent(new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: text }))
  }

  // A Lexical editor announces its undo / redo stacks through its own
  // commands after the root is attached, so start watching roots as soon as the
  // layer mounts instead of waiting for the first right-click.
  const watchRoot = (node: Element): void => {
    if (node instanceof HTMLElement && node.hasAttribute('data-lexical-editor')) trackLexicalHistory(node)
  }
  const scanRoots = (node: Node): void => {
    if (!(node instanceof Element)) return
    watchRoot(node)
    for (const child of node.querySelectorAll('[data-lexical-editor]')) watchRoot(child)
  }
  scanRoots(document.body)
  const rootObserver = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'attributes') { if (record.target instanceof Element) watchRoot(record.target) }
      else for (const node of record.addedNodes) scanRoots(node)
    }
  })
  rootObserver.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-lexical-editor'] })

  const open = (x: number, y: number, entries: ContextMenuEntry[], root: HTMLElement | null, focusRoot = true): void => {
    close()
    targetRoot = root
    // Chromium focuses a text control on right-click before the popup opens;
    // the commands below run on the focused editor, so do the same here. The
    // titlebar menu opens from a click on the caption, where the editor keeps
    // its focus and selection, so that call passes false.
    if (focusRoot && root !== null && document.activeElement !== root) root.focus({ preventScroll: true })
    const labels = contextMenuLabels(document.documentElement.lang)
    menu = document.createElement('div')
    menu.setAttribute('role', 'menu')
    menu.setAttribute(CONTEXT_MENU_ATTR, '')
    menu.setAttribute('tabindex', '-1')
    // Keep focus in the editable: the native popup is a separate OS window and
    // never steals it, which is what lets undo / paste act on the field.
    menu.addEventListener('mousedown', (event) => { event.preventDefault() })
    for (const entry of entries) {
      if ('separator' in entry) {
        const separator = document.createElement('div')
        separator.setAttribute('role', 'separator')
        menu.appendChild(separator)
        continue
      }
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('role', 'menuitem')
      button.setAttribute(CONTEXT_MENU_ITEM_ATTR, entry.command)
      const label = document.createElement('span')
      label.setAttribute(CONTEXT_MENU_LABEL_ATTR, '')
      label.textContent = labels[entry.command]
      button.appendChild(label)
      if (entry.shortcut !== undefined) {
        const keycap = document.createElement('span')
        keycap.setAttribute(CONTEXT_MENU_SHORTCUT_ATTR, '')
        keycap.textContent = entry.shortcut
        button.appendChild(keycap)
      }
      button.disabled = !entry.enabled
      button.addEventListener('click', () => { run(entry.command) })
      button.addEventListener('mouseenter', () => {
        const index = rows.findIndex((row) => row.button === button)
        if (index >= 0) setActive(index)
      })
      menu.appendChild(button)
      rows.push({ command: entry.command, enabled: entry.enabled, button })
    }
    document.body.appendChild(menu)
    const rect = menu.getBoundingClientRect()
    const margin = 12
    const maxLeft = Math.max(margin, window.innerWidth - rect.width - margin)
    const maxTop = Math.max(margin, window.innerHeight - rect.height - margin)
    const left = x > maxLeft ? Math.max(margin, x - rect.width) : Math.max(margin, x)
    const top = y > maxTop ? Math.max(margin, y - rect.height) : Math.max(margin, y)
    menu.style.left = `${String(Math.round(left))}px`
    menu.style.top = `${String(Math.round(top))}px`
  }

  const onContextMenu = (event: MouseEvent): void => {
    if (disposed || event.defaultPrevented) return
    const target = event.target
    if (target instanceof Node && menu !== null && menu.contains(target)) return
    const root = contextEditableRoot(target)
    const editable = root !== null
    const x = event.clientX
    const y = event.clientY
    let selection = editable ? selectedTextOf(root) : ''
    if (!editable) {
      const current = document.getSelection()
      const text = current !== null && !current.isCollapsed && pointInsideSelection(x, y) ? current.toString() : ''
      selection = text !== '' ? text : selectWordAtPoint(x, y)
    }
    const flags = contextEditFlags(root, editable, selection)
    const entries = contextMenuEntries(editable, selection, flags)
    if (entries.length === 0) { close(); return }
    event.preventDefault()
    open(x, y, entries, root)
  }

  const onPointerDown = (event: Event): void => {
    if (menu === null) return
    const target = event.target
    if (target instanceof Node && menu.contains(target)) return
    close()
  }

  const onKeyDown = (event: KeyboardEvent): void => {
    if (menu === null) return
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault()
      close()
      return
    }
    if (event.key === 'ArrowDown') { event.preventDefault(); step(1); return }
    if (event.key === 'ArrowUp') { event.preventDefault(); step(-1); return }
    if (event.key === 'Home') {
      event.preventDefault()
      const first = rows.findIndex((row) => row.enabled)
      if (first >= 0) setActive(first)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      for (let index = rows.length - 1; index >= 0; index -= 1) {
        if (rows[index]?.enabled === true) { setActive(index); break }
      }
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      const row = rows[active]
      if (row === undefined) {
        if (event.key === ' ') event.preventDefault()
        return
      }
      event.preventDefault()
      if (row.enabled) run(row.command)
      return
    }
    close()
  }

  // The Windows caption menubar lives in a shadow root the preload built; its
  // Edit button asks the main process for a native popup. Intercept that click
  // in the capture phase (before the button's own handler) and draw the same
  // rows in the page. The Application button stays with the shell: its rows
  // (about, manage dsh command, developer tools, exit) have no renderer API.
  const onTitlebarClick = (event: MouseEvent): void => {
    if (disposed || event.defaultPrevented) return
    const button = titlebarMenuButton(event)
    if (button === null) return
    if (!isTitlebarEditButton(button, titlebarMenuLabels(document.documentElement.lang))) return
    event.preventDefault()
    event.stopPropagation()
    const focused = document.activeElement
    const root = focused instanceof Element ? contextEditableRoot(focused) : null
    const rect = button.getBoundingClientRect()
    open(rect.left, rect.bottom, editMenuEntries(), root, false)
  }

  document.addEventListener('click', onTitlebarClick, true)
  document.addEventListener('contextmenu', onContextMenu)
  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('mousedown', onPointerDown, true)
  document.addEventListener('keydown', onKeyDown, true)
  window.addEventListener('blur', close)
  window.addEventListener('resize', close)
  document.addEventListener('scroll', close, true)

  return () => {
    disposed = true
    rootObserver.disconnect()
    close()
    document.removeEventListener('click', onTitlebarClick, true)
    document.removeEventListener('contextmenu', onContextMenu)
    document.removeEventListener('pointerdown', onPointerDown, true)
    document.removeEventListener('mousedown', onPointerDown, true)
    document.removeEventListener('keydown', onKeyDown, true)
    window.removeEventListener('blur', close)
    window.removeEventListener('resize', close)
    document.removeEventListener('scroll', close, true)
  }
}

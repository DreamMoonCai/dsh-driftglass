// @vitest-environment jsdom
/**
 * Native edit menu: the desktop shell's WebContents context menu (Undo / Redo /
 * Cut / Copy / Paste / Select All, greyed out from the edit flags) rebuilt in
 * the page so it wears the glass skin.
 *
 * The main process builds that popup from Electron's `context-menu` event:
 * editable hit → the full list, non-editable hit on selected text → Copy,
 * anything else → no menu. A renderer `contextmenu` listener that calls
 * preventDefault runs before the browser forwards the event, so it can take
 * over that popup without changing what the menu offers.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  CONTEXT_MENU_ATTR,
  CONTEXT_MENU_ITEM_ATTR,
  CONTEXT_MENU_LABELS,
  contextEditableRoot,
  contextEditFlags,
  contextMenuLabels,
  contextMenuEntries,
  editMenuEntries,
  isTitlebarEditButton,
  startNativeContextMenu,
  titlebarMenuButton,
  titlebarMenuLabels,
  trackLexicalHistory,
  CONTEXT_MENU_LABEL_ATTR,
  CONTEXT_MENU_SHORTCUT_ATTR,
  TITLEBAR_MENU_LABELS,
  type ContextEditFlags,
} from '../src/client/context-menu.ts'

const source = readFileSync(resolve(process.cwd(), 'src/client/context-menu.ts'), 'utf8')
const css = readFileSync(resolve(process.cwd(), 'src/client/aqua.module.css'), 'utf8')
const layer = readFileSync(resolve(process.cwd(), 'src/client/theme-layer.ts'), 'utf8')

const flags = (partial: Partial<ContextEditFlags> = {}): ContextEditFlags => ({
  canUndo: false, canRedo: false, canCut: false, canCopy: false, canPaste: false, canSelectAll: false, ...partial,
})

let dispose: (() => void) | undefined

function fireContextMenu(target: Element, x = 100, y = 100): MouseEvent {
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y })
  target.dispatchEvent(event)
  return event
}

afterEach(() => {
  dispose?.()
  dispose = undefined
  document.body.innerHTML = ''
  document.documentElement.lang = ''
  delete (document as unknown as Record<string, unknown>).queryCommandEnabled
  delete (document as unknown as Record<string, unknown>).caretRangeFromPoint
  delete (document as unknown as Record<string, unknown>).execCommand
  vi.restoreAllMocks()
})

describe('the labels are the desktop shell dictionaries', () => {
  it('has all eight languages with the shell wording', () => {
    expect(Object.keys(CONTEXT_MENU_LABELS).sort()).toEqual(['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh'])
    expect(CONTEXT_MENU_LABELS.zh).toEqual({ undo: '撤销', redo: '重做', cut: '剪切', copy: '复制', paste: '粘贴', delete: '删除', selectAll: '全选' })
    expect(CONTEXT_MENU_LABELS.en.undo).toBe('Undo')
    expect(CONTEXT_MENU_LABELS.ja.selectAll).toBe('すべて選択')
    expect(CONTEXT_MENU_LABELS.es.cut).toBe('cortar')
  })

  it('picks the dictionary from the page language', () => {
    expect(contextMenuLabels('zh-CN').paste).toBe('粘贴')
    expect(contextMenuLabels('de-DE').copy).toBe('Kopieren')
    expect(contextMenuLabels('fr').redo).toBe('Refaire')
    expect(contextMenuLabels('xx-YY').undo).toBe('Undo')
  })
})

describe('editability follows Blink\'s hit test', () => {
  it('accepts text controls and contenteditable hosts', () => {
    document.body.innerHTML = '<input id="a" type="text"><textarea id="b"></textarea><div contenteditable id="c"><span id="d">x</span></div>'
    expect(contextEditableRoot(document.getElementById('a'))?.id).toBe('a')
    expect(contextEditableRoot(document.getElementById('b'))?.id).toBe('b')
    expect(contextEditableRoot(document.getElementById('d'))?.id).toBe('c')
  })

  it('rejects disabled, readonly, non-text inputs and plain content', () => {
    document.body.innerHTML = '<input id="a" disabled><input id="b" readonly><input id="c" type="checkbox"><textarea id="d" readonly></textarea><div contenteditable="false" id="e">x</div><p id="f">x</p>'
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) {
      expect(contextEditableRoot(document.getElementById(id))).toBeNull()
    }
  })
})

describe('the rows match the main process', () => {
  it('lists editable hits with the two separators in place', () => {
    const entries = contextMenuEntries(true, '', flags())
    expect(entries).toEqual([
      { command: 'undo', enabled: false },
      { command: 'redo', enabled: false },
      { separator: true },
      { command: 'cut', enabled: false },
      { command: 'copy', enabled: false },
      { command: 'paste', enabled: false },
      { separator: true },
      { command: 'selectAll', enabled: false },
    ])
  })

  it('offers only Copy on selected non-editable text', () => {
    expect(contextMenuEntries(false, 'hello', flags({ canCopy: true }))).toEqual([{ command: 'copy', enabled: true }])
  })

  it('offers nothing when there is no selection', () => {
    expect(contextMenuEntries(false, '', flags())).toEqual([])
  })

  it('derives cut, copy, paste and select-all from the selection', () => {
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    const root = document.getElementById('c')
    expect(contextEditFlags(root, true, 'he')).toMatchObject({ canCut: true, canCopy: true, canPaste: true })
    expect(contextEditFlags(root, true, '')).toMatchObject({ canCut: false, canCopy: false, canPaste: true })
    expect(contextEditFlags(root, false, 'he')).toMatchObject({ canCut: false, canCopy: true, canPaste: false })
  })
})

describe('the menu the module draws', () => {
  it('takes over an editable right-click and builds the glass menu', () => {
    ;(document as unknown as { queryCommandEnabled: unknown }).queryCommandEnabled = (name: string) => name === 'undo' || name === 'selectAll'
    document.documentElement.lang = 'zh-CN'
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    dispose = startNativeContextMenu()
    const event = fireContextMenu(document.getElementById('c')!, 120, 140)
    expect(event.defaultPrevented).toBe(true)
    const menu = document.querySelector(`[${CONTEXT_MENU_ATTR}]`)
    expect(menu).not.toBeNull()
    expect(menu?.getAttribute('role')).toBe('menu')
    const rows = [...menu!.querySelectorAll(`[${CONTEXT_MENU_ITEM_ATTR}]`)]
    expect(rows.map((row) => row.getAttribute(CONTEXT_MENU_ITEM_ATTR))).toEqual(['undo', 'redo', 'cut', 'copy', 'paste', 'selectAll'])
    expect(rows.map((row) => row.textContent)).toEqual(['撤销', '重做', '剪切', '复制', '粘贴', '全选'])
    expect((rows[0] as HTMLButtonElement).disabled).toBe(false)
    expect((rows[1] as HTMLButtonElement).disabled).toBe(true)
    expect(menu!.querySelectorAll('[role="separator"]').length).toBe(2)
  })

  it('offers Copy alone on selected text outside an editable', () => {
    document.body.innerHTML = '<p id="p">hello world</p>'
    const p = document.getElementById('p')!
    const range = document.createRange()
    range.selectNodeContents(p)
    const selection = document.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    ;(document as unknown as { caretRangeFromPoint: unknown }).caretRangeFromPoint = () => {
      const caret = document.createRange()
      caret.setStart(p.firstChild!, 2)
      caret.setEnd(p.firstChild!, 2)
      return caret
    }
    dispose = startNativeContextMenu()
    const event = fireContextMenu(p)
    expect(event.defaultPrevented).toBe(true)
    const rows = [...document.querySelectorAll(`[${CONTEXT_MENU_ITEM_ATTR}]`)]
    expect(rows.map((row) => row.getAttribute(CONTEXT_MENU_ITEM_ATTR))).toEqual(['copy'])
    expect((rows[0] as HTMLButtonElement).disabled).toBe(false)
  })

  it('leaves a right-click with no selection to the shell', () => {
    document.body.innerHTML = '<p id="p">hello</p>'
    document.getSelection()?.removeAllRanges()
    dispose = startNativeContextMenu()
    const event = fireContextMenu(document.getElementById('p')!)
    expect(event.defaultPrevented).toBe(false)
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
  })

  it('never races an already handled context menu', () => {
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    const c = document.getElementById('c')!
    c.addEventListener('contextmenu', (event) => { event.preventDefault() })
    dispose = startNativeContextMenu()
    fireContextMenu(c)
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
  })

  it('runs the command through Blink and closes', () => {
    const exec = vi.fn(() => true)
    ;(document as unknown as { execCommand: unknown }).execCommand = exec
    ;(document as unknown as { queryCommandEnabled: unknown }).queryCommandEnabled = () => true
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    dispose = startNativeContextMenu()
    fireContextMenu(document.getElementById('c')!)
    const undo = document.querySelector(`[${CONTEXT_MENU_ITEM_ATTR}="undo"]`) as HTMLButtonElement
    undo.click()
    expect(exec).toHaveBeenCalledWith('undo', false, undefined)
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
  })

  it('walks the rows with the keyboard and skips the greyed ones', () => {
    ;(document as unknown as { queryCommandEnabled: unknown }).queryCommandEnabled = () => true
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    dispose = startNativeContextMenu()
    fireContextMenu(document.getElementById('c')!)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.querySelector(`[${CONTEXT_MENU_ITEM_ATTR}][data-dsh-context-menu-active]`)?.getAttribute(CONTEXT_MENU_ITEM_ATTR)).toBe('undo')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.querySelector(`[${CONTEXT_MENU_ITEM_ATTR}][data-dsh-context-menu-active]`)?.getAttribute(CONTEXT_MENU_ITEM_ATTR)).toBe('redo')
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
  })

  it('closes when the pointer goes elsewhere, and on dispose', () => {
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    dispose = startNativeContextMenu()
    fireContextMenu(document.getElementById('c')!)
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).not.toBeNull()
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
    fireContextMenu(document.getElementById('c')!)
    dispose()
    dispose = undefined
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
  })
})

describe('the glass sheet', () => {
  it('pins the menu over the page at the portal z-index', () => {
    const at = css.indexOf('[data-dsh-float] [data-dsh-context-menu] {')
    expect(at).toBeGreaterThan(-1)
    const body = css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at))
    expect(body).toContain('position: fixed')
    expect(body).toContain('z-index: 1100')
    expect(body).toContain('min-width: 144px')
  })

  it('keeps the host row metrics: 34px rows, 13px/20px labels, 8px radius', () => {
    expect(css).toMatch(/\[data-dsh-context-menu\] \[data-dsh-context-menu-item\] \{[^}]*min-height: 34px/)
    expect(css).toMatch(/\[data-dsh-context-menu\] \[data-dsh-context-menu-item\] \{[^}]*font-size: 13px/)
    expect(css).toMatch(/\[data-dsh-context-menu\] \[role='separator'\] \{[^}]*height: 0\.5px/)
    expect(css).toContain('opacity: 0.4')
  })

  it('rides the shared menu glass rule', () => {
    expect(source).toContain("setAttribute('role', 'menu')")
    expect(css).toContain("[data-dsh-float] [role='menu']:not([data-menu-material]) {")
  })
})

describe('it is part of the theme lifecycle', () => {
  it('mounts and disposes with the layer', () => {
    expect(layer).toContain('startNativeContextMenu')
    expect(layer).toMatch(/this\.contextMenuDisposer\?\.\(\)/)
  })
})

describe('the Windows caption Edit menu', () => {
  it('builds the main process rows with accelerators and the Delete row', () => {
    const entries = editMenuEntries()
    const commands = entries.filter((entry): entry is Extract<typeof entry, { command: string }> => 'command' in entry)
    expect(commands.map((entry) => entry.command)).toEqual(['undo', 'redo', 'cut', 'copy', 'paste', 'delete', 'selectAll'])
    expect(commands.every((entry) => entry.enabled)).toBe(true)
    expect(commands.map((entry) => entry.shortcut)).toEqual(['Ctrl+Z', 'Ctrl+Y', 'Ctrl+X', 'Ctrl+C', 'Ctrl+V', 'Delete', 'Ctrl+A'])
    expect(entries.filter((entry) => 'separator' in entry).length).toBe(2)
  })

  it('has all eight caption menubar dictionaries', () => {
    expect(Object.keys(TITLEBAR_MENU_LABELS).sort()).toEqual(['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh'])
    expect(TITLEBAR_MENU_LABELS.zh).toEqual({ application: '应用', edit: '编辑' })
    expect(titlebarMenuLabels('zh-CN').edit).toBe('编辑')
    expect(titlebarMenuLabels('xx').application).toBe('Application')
  })

  it('draws the accelerator caption on a row', () => {
    ;(document as unknown as { queryCommandEnabled: unknown }).queryCommandEnabled = () => true
    document.documentElement.lang = 'zh-CN'
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    dispose = startNativeContextMenu()
    fireContextMenu(document.getElementById('c')!)
    const undo = document.querySelector(`[${CONTEXT_MENU_ITEM_ATTR}="undo"]`)!
    expect(undo.querySelector(`[${CONTEXT_MENU_LABEL_ATTR}]`)?.textContent).toBe('撤销')
    // The right-click menu keeps the native popup's shape: no accelerators drawn there.
    expect(undo.querySelector(`[${CONTEXT_MENU_SHORTCUT_ATTR}]`)).toBeNull()
  })

  it('takes over the titlebar Edit button inside the preload shadow root', () => {
    document.documentElement.lang = 'zh-CN'
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    const host = document.createElement('div')
    host.setAttribute('data-windows-menu', '')
    document.body.appendChild(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const bar = document.createElement('div')
    bar.setAttribute('role', 'menubar')
    const application = document.createElement('button')
    application.textContent = '应用'
    const edit = document.createElement('button')
    edit.textContent = '编辑'
    bar.append(application, edit)
    shadow.append(bar)
    expect(isTitlebarEditButton(edit, titlebarMenuLabels('zh-CN'))).toBe(true)
    expect(isTitlebarEditButton(application, titlebarMenuLabels('zh-CN'))).toBe(false)
    // jsdom does not build composedPath on synthetic events across shadow
    // boundaries, so the composed path is supplied the way a real click carries it.
    const routed = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true })
    const path = [edit, bar, shadow, host, document.body, document.documentElement, document]
    Object.defineProperty(routed, 'composedPath', { value: () => path })
    expect(titlebarMenuButton(routed)).toBe(edit)
    dispose = startNativeContextMenu()
    edit.dispatchEvent(routed)
    expect(routed.defaultPrevented).toBe(true)
    const rows = [...document.querySelectorAll(`[${CONTEXT_MENU_ITEM_ATTR}]`)]
    expect(rows.map((row) => row.getAttribute(CONTEXT_MENU_ITEM_ATTR))).toEqual(['undo', 'redo', 'cut', 'copy', 'paste', 'delete', 'selectAll'])
    expect(rows.map((row) => row.textContent)).toEqual(['撤销Ctrl+Z', '重做Ctrl+Y', '剪切Ctrl+X', '复制Ctrl+C', '粘贴Ctrl+V', '删除Delete', '全选Ctrl+A'])
    expect(document.activeElement).toBe(document.body)
  })

  it('leaves the Application button to the shell', () => {
    document.body.innerHTML = '<div contenteditable id="c">hello</div>'
    const host = document.createElement('div')
    host.setAttribute('data-windows-menu', '')
    document.body.appendChild(host)
    const shadow = host.attachShadow({ mode: 'open' })
    const bar = document.createElement('div')
    const application = document.createElement('button')
    application.textContent = '应用'
    const edit = document.createElement('button')
    edit.textContent = '编辑'
    bar.append(application, edit)
    shadow.append(bar)
    dispose = startNativeContextMenu()
    const routed = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true })
    Object.defineProperty(routed, 'composedPath', { value: () => [application, bar, shadow, host, document.body, document.documentElement, document] })
    application.dispatchEvent(routed)
    expect(routed.defaultPrevented).toBe(false)
    expect(document.querySelector(`[${CONTEXT_MENU_ATTR}]`)).toBeNull()
  })
})

describe('a Lexical editor announces its own history stacks', () => {
  /** A stand-in for a Lexical editor: the same dispatchCommand shape, and the
   *  two command objects its history dispatches when a stack changes. */
  function lexicalRoot() {
    const CAN_UNDO = { type: 'CAN_UNDO_COMMAND' }
    const CAN_REDO = { type: 'CAN_REDO_COMMAND' }
    const root = document.createElement('div')
    root.setAttribute('contenteditable', 'true')
    root.setAttribute('data-lexical-editor', 'true')
    const dispatched: unknown[] = []
    const editor = {
      dispatchCommand(command: unknown, ...args: unknown[]) {
        dispatched.push([command, ...args])
        return true
      },
    }
    ;(root as unknown as { __lexicalEditor: unknown }).__lexicalEditor = editor
    document.body.appendChild(root)
    return { root, editor, CAN_UNDO, CAN_REDO, dispatched }
  }

  it('keeps the greyed state instead of asking Blink, which knows nothing of Lexical stacks', () => {
    const { root, editor, CAN_REDO, dispatched } = lexicalRoot()
    ;(document as unknown as { queryCommandEnabled: unknown }).queryCommandEnabled = () => false
    const state = trackLexicalHistory(root)!
    expect(state).toEqual({ canUndo: false, canRedo: false })
    // The editor typing / undoing: its history reports through dispatchCommand.
    editor.dispatchCommand(CAN_REDO, true)
    expect(dispatched).toEqual([[CAN_REDO, true]])
    expect(contextEditFlags(root, true, '').canRedo).toBe(true)
    editor.dispatchCommand(CAN_REDO, false)
    expect(contextEditFlags(root, true, '').canRedo).toBe(false)
  })

  it('answers the menu rows from the tracked stacks', () => {
    const { root, editor, CAN_REDO } = lexicalRoot()
    ;(document as unknown as { queryCommandEnabled: unknown }).queryCommandEnabled = () => false
    dispose = startNativeContextMenu()
    fireContextMenu(root)
    const redo = () => document.querySelector(`[${CONTEXT_MENU_ITEM_ATTR}="redo"]`) as HTMLButtonElement
    expect(redo().disabled).toBe(true)
    editor.dispatchCommand(CAN_REDO, true)
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    fireContextMenu(root)
    expect(redo().disabled).toBe(false)
  })

  it('does not touch an editor twice, and leaves non-Lexical roots on Blink', () => {
    const { root, editor } = lexicalRoot()
    const first = trackLexicalHistory(root)
    const second = trackLexicalHistory(root)
    expect(first).toBe(second)
    const plain = document.createElement('div')
    plain.setAttribute('contenteditable', 'true')
    document.body.appendChild(plain)
    expect(trackLexicalHistory(plain)).toBeNull()
    expect(editor.dispatchCommand({ type: 'UNAFFECTED' }, 1)).toBe(true)
  })
})
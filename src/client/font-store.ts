/**
 * Imported fonts: the bytes live in IndexedDB, the page gets an `@font-face`.
 *
 * A CJK face runs 8–24 MB, far past localStorage's ~5 MB quota, so the blob goes
 * to IndexedDB and only its id is stored in the settings. Each stored file is
 * injected as one `@font-face` rule whose family is the name read out of the
 * font's own `name` table, which is what the picker offers.
 *
 * Three failure modes shaped this module, all of them silent in the first
 * version:
 *
 * - One unreadable record aborted the whole injection pass, which left every
 *   imported face unregistered while the panel's `catch` swallowed the error —
 *   the list went empty and there was no row left to delete the bad record.
 *   A broken record is pruned individually now.
 * - The family name is text from the file that gets spliced into CSS. It is
 *   sanitised before it reaches the stylesheet.
 * - Removing a font left its object URL allocated forever; it is revoked.
 */
import type { ImportedFont } from './typography.ts'

const DB_NAME = 'dsh-aqua-fonts'
const STORE = 'fonts'
const DB_VERSION = 1

/** Largest font file accepted. A full CJK face is 8–24 MB; past that it is a mis-pick. */
const MAX_FONT_BYTES = 24 * 1024 * 1024

/** sfnt / woff magic numbers `@font-face` can take. */
const SFNT_TRUETYPE = 0x00010000
const SFNT_TRUE = 0x74727565
const SFNT_OTTO = 0x4f54544f
const SFNT_TTCF = 0x74746366
const WOFF = 0x774f4646
const WOFF2 = 0x774f4632

/** Why an import was rejected, so the panel can say something useful. */
export type FontImportFailure = 'empty' | 'too-large' | 'not-a-font' | 'collection'

/** Raised by {@link saveImportedFont} with a machine-readable reason. */
export class FontImportError extends Error {
  readonly reason: FontImportFailure

  constructor(reason: FontImportFailure) {
    super(`font import rejected: ${reason}`)
    this.name = 'FontImportError'
    this.reason = reason
  }
}

/** One record as stored: metadata plus the bytes. */
interface FontRecord extends ImportedFont {
  data: ArrayBuffer
}

/** A record that survived validation, with its magic already read. */
interface LoadedFont {
  meta: ImportedFont
  data: ArrayBuffer
  signature: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' })
    }
    request.onsuccess = () => { resolve(request.result) }
    // A write on the error path must not reject with `null`.
    request.onerror = () => { reject(request.error ?? new Error('indexedDB open failed')) }
    // Another tab on an older version would hang this promise forever.
    request.onblocked = () => { reject(new Error('indexedDB open blocked by another tab')) }
  })
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => { resolve(request.result) }
    request.onerror = () => { reject(request.error ?? new Error('indexedDB request failed')) }
  })
}

/** Normalise whatever IndexedDB handed back into a standalone buffer. */
function toArrayBuffer(value: unknown): ArrayBuffer | null {
  if (value instanceof ArrayBuffer) return value
  if (ArrayBuffer.isView(value)) {
    const view = value as ArrayBufferView
    return new Uint8Array(view.buffer, view.byteOffset, view.byteLength).slice().buffer
  }
  return null
}

/** Read the sfnt/woff magic; null when the payload is too short to be a font. */
function fontSignature(buffer: ArrayBuffer): number | null {
  if (buffer.byteLength < 4) return null
  try {
    return new DataView(buffer).getUint32(0, false)
  } catch {
    return null
  }
}

/** Map a magic onto the `@font-face` format hint and the blob MIME type. */
function fontFormat(signature: number): { format: string, mime: string } {
  if (signature === SFNT_OTTO) return { format: 'opentype', mime: 'font/otf' }
  if (signature === WOFF) return { format: 'woff', mime: 'font/woff' }
  if (signature === WOFF2) return { format: 'woff2', mime: 'font/woff2' }
  return { format: 'truetype', mime: 'font/ttf' }
}

/** Decode a UTF-16BE string out of the name table. */
function readUtf16be(view: DataView, offset: number, length: number): string {
  let out = ''
  for (let i = 0; i + 1 < length; i += 2) out += String.fromCharCode(view.getUint16(offset + i, false))
  return out
}

/** Decode a Mac Roman string (single byte, platform 1 records). */
function readMacRoman(view: DataView, offset: number, length: number): string {
  let out = ''
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(view.getUint8(offset + i))
  return out
}

/**
 * Strip everything that could close the `@font-face` string or rule early.
 *
 * The family name comes from the file, i.e. from whoever produced it. Without
 * this a crafted font could inject arbitrary CSS into the page.
 * @param raw - the name as read from the font.
 * @returns the sanitised family, possibly empty.
 */
function sanitizeFamily(raw: string): string {
  return raw
    .replace(/["'\\{};()<>/,]/g, ' ')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)
}

/**
 * Pull the family name out of a TrueType/OpenType `name` table, falling back to
 * the file name when the binary cannot be read.
 * @param buffer - the raw font bytes.
 * @param fallback - name to use when parsing fails.
 * @returns the sanitised family name.
 */
function readFamilyName(buffer: ArrayBuffer, fallback: string): string {
  try {
    const view = new DataView(buffer)
    let base = 0
    if (fontSignature(buffer) === SFNT_TTCF) base = view.getUint32(12, false)
    const numTables = view.getUint16(base + 4, false)
    for (let i = 0; i < numTables; i += 1) {
      const record = base + 12 + i * 16
      if (view.getUint32(record, false) !== 0x6e616d65) continue // 'name'
      const tableOffset = view.getUint32(record + 8, false)
      const count = view.getUint16(tableOffset + 2, false)
      const strings = tableOffset + view.getUint16(tableOffset + 4, false)
      let preferred = ''
      let preferredAny = ''
      let legacy = ''
      let legacyAny = ''
      for (let j = 0; j < count; j += 1) {
        const entry = tableOffset + 6 + j * 12
        const platform = view.getUint16(entry, false)
        const encoding = view.getUint16(entry + 2, false)
        const language = view.getUint16(entry + 4, false)
        const nameId = view.getUint16(entry + 6, false)
        const length = view.getUint16(entry + 8, false)
        const offset = strings + view.getUint16(entry + 10, false)
        // nameID 16 = typographic family, 1 = legacy family.
        if (nameId !== 1 && nameId !== 16) continue
        // Windows BMP (UCS-2) or Mac Roman. UCS-4 would need another decoder, so
        // it is skipped rather than mis-decoded.
        const windows = platform === 3 && encoding === 1
        const mac = platform === 1 && encoding === 0
        if (!windows && !mac) continue
        const raw = windows ? readUtf16be(view, offset, length) : readMacRoman(view, offset, length)
        const text = raw.trim()
        if (text === '') continue
        // en-US wins, but a face localised only to zh-CN must still get its name
        // — otherwise every CJK system font fell back to its file name.
        if (nameId === 16) {
          if (language === 0x409 && preferred === '') preferred = text
          if (preferredAny === '') preferredAny = text
        } else {
          if (language === 0x409 && legacy === '') legacy = text
          if (legacyAny === '') legacyAny = text
        }
      }
      const name = sanitizeFamily(preferred || legacy || preferredAny || legacyAny)
      if (name !== '') return name
      break
    }
  } catch {
    /* fall through to the file name */
  }
  const sanitized = sanitizeFamily(fallback)
  return sanitized !== '' ? sanitized : 'Imported font'
}

/** Strip the extension so the fallback family reads cleanly. */
function baseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '')
}

/** Parsed records, cached so a knob tweak never re-reads every font binary. */
let cache: LoadedFont[] | null = null

/** Drop records whose payload cannot become an `@font-face`. */
async function pruneRecords(ids: readonly string[]): Promise<void> {
  if (ids.length === 0) return
  const db = await openDb()
  try {
    const transaction = db.transaction(STORE, 'readwrite')
    const store = transaction.objectStore(STORE)
    for (const id of ids) store.delete(id)
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => { resolve() }
      transaction.onerror = () => { reject(transaction.error ?? new Error('font prune failed')) }
      transaction.onabort = () => { reject(transaction.error ?? new Error('font prune aborted')) }
    })
  } finally {
    db.close()
  }
}

/**
 * Read every stored font once, skipping (and cleaning up) unreadable records.
 * @returns usable records, oldest first.
 */
async function loadFonts(): Promise<LoadedFont[]> {
  if (cache !== null) return cache
  const db = await openDb()
  let records: FontRecord[] = []
  try {
    const store = db.transaction(STORE, 'readonly').objectStore(STORE)
    records = await requestToPromise(store.getAll() as IDBRequest<FontRecord[]>)
  } finally {
    db.close()
  }
  const loaded: LoadedFont[] = []
  const broken: string[] = []
  for (const record of records) {
    const data = toArrayBuffer(record.data)
    const signature = data === null ? null : fontSignature(data)
    if (data === null || signature === null) {
      // One bad payload must not take the whole list down with it.
      broken.push(record.id)
      continue
    }
    loaded.push({
      meta: { id: record.id, family: record.family, fileName: record.fileName, addedAt: record.addedAt },
      data,
      signature,
    })
  }
  loaded.sort((a, b) => a.meta.addedAt - b.meta.addedAt)
  // One family can only carry one `@font-face` we can address: a second record
  // with the same name was unreachable in the picker, because both rows share a
  // stack and the lookup always answered the first. Keep the newest.
  const byFamily = new Map<string, LoadedFont>()
  const superseded: string[] = []
  for (const item of loaded) {
    const previous = byFamily.get(item.meta.family)
    if (previous !== undefined) superseded.push(previous.meta.id)
    byFamily.set(item.meta.family, item)
  }
  cache = [...byFamily.values()]
  // Housekeeping is best-effort: a failed prune must not fail the injection.
  void pruneRecords([...broken, ...superseded]).catch(() => { /* keep the good records */ })
  return cache
}

/**
 * Persist one picked font file and report the family it carries.
 *
 * A file whose family is already imported replaces that entry instead of
 * producing a second, unreachable row with the same stack.
 * @param file - the picked file.
 * @returns the stored font's metadata.
 * @throws FontImportError when the file is empty, oversized, not a font, or a collection.
 */
export async function saveImportedFont(file: File): Promise<ImportedFont> {
  if (file.size === 0) throw new FontImportError('empty')
  if (file.size > MAX_FONT_BYTES) throw new FontImportError('too-large')
  const data = await file.arrayBuffer()
  const signature = fontSignature(data)
  if (signature === null) throw new FontImportError('not-a-font')
  // A `.ttc` bundles several faces; `@font-face` cannot address one of them.
  if (signature === SFNT_TTCF) throw new FontImportError('collection')
  if (signature !== SFNT_TRUETYPE && signature !== SFNT_TRUE && signature !== SFNT_OTTO
    && signature !== WOFF && signature !== WOFF2) {
    throw new FontImportError('not-a-font')
  }

  const family = readFamilyName(data, baseName(file.name))
  const existing = (await loadFonts()).find(item => item.meta.family === family)
  const meta: ImportedFont = {
    id: existing?.meta.id ?? `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    family,
    fileName: file.name,
    addedAt: existing?.meta.addedAt ?? Date.now(),
  }
  const db = await openDb()
  try {
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE)
    await requestToPromise(store.put({ ...meta, data } satisfies FontRecord))
  } finally {
    db.close()
  }
  cache = null
  return meta
}

/** Delete one stored font (its object URL is released by {@link releaseImportedFont}). */
export async function deleteImportedFont(id: string): Promise<void> {
  const db = await openDb()
  try {
    const store = db.transaction(STORE, 'readwrite').objectStore(STORE)
    await requestToPromise(store.delete(id))
  } finally {
    db.close()
  }
  cache = null
}

/** Live object URLs, so a re-injection can revoke the previous ones. */
const objectUrls = new Map<string, string>()

/** Revoke one font's object URL; nothing else frees that memory. */
export function releaseImportedFont(id: string): void {
  const url = objectUrls.get(id)
  if (url === undefined) return
  URL.revokeObjectURL(url)
  objectUrls.delete(id)
}

/** The `<style>` element carrying every imported `@font-face`. */
function styleElement(): HTMLStyleElement {
  const existing = document.querySelector<HTMLStyleElement>('style[data-dsh-aqua-fonts]')
  if (existing !== null) return existing
  const style = document.createElement('style')
  style.dataset.dshAquaFonts = ''
  document.head.appendChild(style)
  return style
}

/** In-flight injection, so two callers cannot interleave style rewrites. */
let pending: Promise<ImportedFont[]> | null = null

/**
 * Read every stored font, inject one `@font-face` per family and return the list
 * the panel offers. Safe to call on every boot.
 * @returns the imported fonts, oldest first.
 */
export function ensureImportedFontFaces(): Promise<ImportedFont[]> {
  if (pending !== null) return pending
  pending = (async (): Promise<ImportedFont[]> => {
    let loaded: LoadedFont[] = []
    try {
      loaded = await loadFonts()
    } catch {
      // No IndexedDB (private mode, quota): the import entry stays inert.
      return []
    }
    const rules: string[] = []
    const live = new Set<string>()
    for (const { meta, data, signature } of loaded) {
      live.add(meta.id)
      let url = objectUrls.get(meta.id)
      if (url === undefined) {
        const { mime } = fontFormat(signature)
        url = URL.createObjectURL(new Blob([data], { type: mime }))
        objectUrls.set(meta.id, url)
      }
      const { format } = fontFormat(signature)
      const safeFamily = sanitizeFamily(meta.family)
      if (safeFamily === '') continue
      rules.push(`@font-face{font-family:"${safeFamily}";src:url("${url}") format("${format}");font-display:swap;}`)
    }
    // Release the URLs of records that are gone; the map used to grow forever.
    for (const id of [...objectUrls.keys()]) {
      if (!live.has(id)) releaseImportedFont(id)
    }
    styleElement().textContent = rules.join('\n')
    return loaded.map(item => item.meta)
  })().finally(() => { pending = null })
  return pending
}

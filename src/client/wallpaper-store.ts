/**
 * Large wallpaper storage: videos too big for localStorage (its ~5MB quota)
 * go into IndexedDB as raw blobs, while the setting keeps a tiny `idb:<id>`
 * marker. On boot the layer loads the blob, wraps it in an object URL and
 * hands it to the <video> element — no quota trouble, survives restarts.
 */

const DB_NAME = 'dsh-aqua-media'
const STORE = 'wallpaper'

/** Key prefix for the File System Access handles (the browser's remembered
 *  file authorization — the closest the web allows to "remember the path").
 *  One handle per color scheme: light and dark may remember different files. */
const HANDLE_KEY = 'videoHandle'

declare global {
  interface Window {
    /** Chromium-only File System Access picker (absent elsewhere). */
    showOpenFilePicker?: (options?: {
      multiple?: boolean
      types?: Array<{ description?: string, accept: Record<string, string[]> }>
    }) => Promise<FileSystemFileHandle[]>
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    // No version at all: open whatever version the origin already has.
    //
    // This database is named `dsh-aqua-media`, which is the same name the
    // community fork of this plugin uses, and that fork opens it at version 2 to add
    // an `images` store. Asking for version 1 on a v2 database throws VersionError
    // immediately — every write failed and every read returned null, so imports did
    // nothing and the pictures already there went black. An unversioned open takes
    // the current version, whatever it is, and only upgrades when the store is
    // missing, which is the one case that needs it.
    const probe = indexedDB.open(DB_NAME)
    const request = probe
    let settled = false
    // A blocked open never settles: another window holds an older version, or the
    // origin's storage is unavailable and the request simply queues. Without this the
    // caller awaited forever, so the import button stayed disabled and pressing it
    // did nothing visible — the failure read as "adding a picture does not work" with
    // no error anywhere. Failing here is what hands the caller its fallback.
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      reject(new Error('indexedDB open timed out'))
    }, 4000)
    /** Settle exactly once, whichever event arrives first. */
    const done = (fn: () => void): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn()
    }
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => {
      done(() => {
        const db = request.result
        // An existing database at a later version never fires `upgradeneeded`, so a
        // store this module needs but that version does not have would be missing.
        // Bumping the version is the only way to add one; the other stores are left
        // alone, so whoever created them keeps working.
        if (db.objectStoreNames.contains(STORE)) { resolve(db); return }
        const next = db.version + 1
        db.close()
        const bump = indexedDB.open(DB_NAME, next)
        bump.onupgradeneeded = () => {
          const opened = bump.result
          if (!opened.objectStoreNames.contains(STORE)) opened.createObjectStore(STORE)
        }
        bump.onsuccess = () => { resolve(bump.result) }
        bump.onerror = () => { reject(bump.error ?? new Error('indexedDB store missing')) }
      })
    }
    request.onerror = () => { done(() => { reject(request.error ?? new Error('indexedDB open failed')) }) }
    request.onblocked = () => { done(() => { reject(new Error('indexedDB open blocked')) }) }
  })
}

function tx(db: IDBDatabase, mode: IDBTransactionMode): IDBObjectStore {
  return db.transaction(STORE, mode).objectStore(STORE)
}

/** Store a blob and return its `idb:<id>` marker ('' on failure → caller
 *  falls back to the data-URL path). */
/**
 * Store any media blob under a caller-chosen id.
 *
 * The library needs a stable id it can put in a marker, rather than a generated one
 * it would have to remember: `lib:<id>` is the marker, this is the byte store.
 * @param id - the entry id.
 * @param blob - the picture or film.
 * @returns true when it was written.
 */
export async function putMediaBlob(id: string, blob: Blob): Promise<boolean> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const request = tx(db, 'readwrite').put(blob, `media:${id}`)
      request.onsuccess = () => { resolve() }
      request.onerror = () => { reject(request.error ?? new Error('blob put failed')) }
    })
    db.close()
    return true
  } catch {
    return false
  }
}

/** Read one library entry's bytes (null when absent). */
export async function loadMediaBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDb()
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const request = tx(db, 'readonly').get(`media:${id}`) as IDBRequest<Blob | undefined>
      request.onsuccess = () => { resolve(request.result) }
      request.onerror = () => { reject(request.error ?? new Error('blob get failed')) }
    })
    db.close()
    return blob ?? null
  } catch {
    return null
  }
}

/** Drop one library entry's bytes (ignores failures). */
export async function deleteMediaBlob(id: string): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const request = tx(db, 'readwrite').delete(`media:${id}`)
      request.onsuccess = () => { resolve() }
      request.onerror = () => { resolve() }
    })
    db.close()
  } catch {
    /* nothing to clean */
  }
}

export async function saveVideoBlob(blob: Blob): Promise<string> {
  try {
    const db = await openDb()
    const id = `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
    await new Promise<void>((resolve, reject) => {
      const request = tx(db, 'readwrite').put(blob, id)
      request.onsuccess = () => { resolve() }
      request.onerror = () => { reject(request.error ?? new Error('blob put failed')) }
    })
    db.close()
    return `idb:${id}`
  } catch {
    return ''
  }
}

/** Load a stored blob by id (null when absent). */
export async function loadVideoBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openDb()
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const request = tx(db, 'readonly').get(id) as IDBRequest<Blob | undefined>
      request.onsuccess = () => { resolve(request.result) }
      request.onerror = () => { reject(request.error ?? new Error('blob get failed')) }
    })
    db.close()
    return blob ?? null
  } catch {
    return null
  }
}

/** Drop a stored blob (ignores failures). */
export async function deleteVideoBlob(id: string): Promise<void> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve) => {
      const request = tx(db, 'readwrite').delete(id)
      request.onsuccess = () => { resolve() }
      request.onerror = () => { resolve() }
    })
    db.close()
  } catch {
    /* nothing to clean */
  }
}

/** Storage key of one scheme's remembered handle. */
function handleKey(scheme: 'light' | 'dark'): string {
  return `${HANDLE_KEY}:${scheme}`
}

/** Persist a File System Access handle so the next visit can re-read the
 *  ORIGINAL file without the user picking it again. */
export async function saveVideoHandle(handle: FileSystemFileHandle, scheme: 'light' | 'dark'): Promise<boolean> {
  try {
    const db = await openDb()
    await new Promise<void>((resolve, reject) => {
      const request = tx(db, 'readwrite').put(handle, handleKey(scheme))
      request.onsuccess = () => { resolve() }
      request.onerror = () => { reject(request.error ?? new Error('handle put failed')) }
    })
    db.close()
    return true
  } catch {
    return false
  }
}

/** Load one scheme's remembered file handle (null when absent or storage fails). */
export async function loadVideoHandle(scheme: 'light' | 'dark'): Promise<FileSystemFileHandle | null> {
  try {
    const db = await openDb()
    const read = async (key: string): Promise<FileSystemFileHandle | null> => {
      const handle = await new Promise<FileSystemFileHandle | undefined>((resolve, reject) => {
        const request = tx(db, 'readonly').get(key) as IDBRequest<FileSystemFileHandle | undefined>
        request.onsuccess = () => { resolve(request.result) }
        request.onerror = () => { reject(request.error ?? new Error('handle get failed')) }
      })
      return handle ?? null
    }
    const stored = await read(handleKey(scheme))
    if (stored !== null) {
      db.close()
      return stored
    }
    // Pre-split installs kept a single handle. The migration copies that
    // wallpaper into both slots, so either scheme may resolve the old key
    // until it picks its own file (which then writes the per-scheme key).
    const legacy = await read(HANDLE_KEY)
    db.close()
    return legacy
  } catch {
    return null
  }
}

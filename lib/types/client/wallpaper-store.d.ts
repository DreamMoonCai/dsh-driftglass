/**
 * Large wallpaper storage: videos too big for localStorage (its ~5MB quota)
 * go into IndexedDB as raw blobs, while the setting keeps a tiny `idb:<id>`
 * marker. On boot the layer loads the blob, wraps it in an object URL and
 * hands it to the <video> element — no quota trouble, survives restarts.
 */
declare global {
    interface Window {
        /** Chromium-only File System Access picker (absent elsewhere). */
        showOpenFilePicker?: (options?: {
            multiple?: boolean;
            types?: Array<{
                description?: string;
                accept: Record<string, string[]>;
            }>;
        }) => Promise<FileSystemFileHandle[]>;
    }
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
export declare function putMediaBlob(id: string, blob: Blob): Promise<boolean>;
/** Read one library entry's bytes (null when absent). */
export declare function loadMediaBlob(id: string): Promise<Blob | null>;
/** Drop one library entry's bytes (ignores failures). */
export declare function deleteMediaBlob(id: string): Promise<void>;
export declare function saveVideoBlob(blob: Blob): Promise<string>;
/** Load a stored blob by id (null when absent). */
export declare function loadVideoBlob(id: string): Promise<Blob | null>;
/** Drop a stored blob (ignores failures). */
export declare function deleteVideoBlob(id: string): Promise<void>;
/** Persist a File System Access handle so the next visit can re-read the
 *  ORIGINAL file without the user picking it again. */
export declare function saveVideoHandle(handle: FileSystemFileHandle, scheme: 'light' | 'dark'): Promise<boolean>;
/** Load one scheme's remembered file handle (null when absent or storage fails). */
export declare function loadVideoHandle(scheme: 'light' | 'dark'): Promise<FileSystemFileHandle | null>;

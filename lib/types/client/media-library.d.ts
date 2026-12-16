/**
 * The backdrop library: every picture and film the reader has brought in, plus a
 * few presets that are generated rather than shipped.
 *
 * Four things shape this module.
 *
 * 1. BYTES DO NOT GO IN localStorage. Its quota is about 5 MB and a single photo
 *    is most of that, so only a marker is stored there and the bytes live in
 *    IndexedDB. The marker is `lib:<id>`.
 *
 * 2. THE LIBRARY IS PER SCHEME. A picture that reads on the light board is usually
 *    wrong on the dark one, and the app already keeps its backdrops per scheme
 *    everywhere else. So an entry records the scheme it was added under, and each
 *    board lists only its own. Same for the presets: they are a light set and a
 *    dark set, not one set tinted twice.
 *
 * 3. PRESETS ARE DRAWN, NOT BUNDLED. A gradient is a hundred bytes of SVG and needs
 *    no build step, so the presets here are generated gradients rather than six
 *    base64 WebP files.
 *
 * 4. A DELETED ENTRY MUST NOT LEAK. Every record is deleted from IndexedDB AND from
 *    the list; an entry whose marker no longer resolves silently falls back to the
 *    fluid board, which reads as "my wallpaper disappeared" rather than as an
 *    error. Keeping the two in step is this module's whole job.
 */
/** Which kind of media one library entry is. */
export type MediaKind = 'image' | 'video';
/** Which board an entry belongs to. */
export type MediaScheme = 'light' | 'dark';
/** One entry in the library. */
export interface MediaEntry {
    /** Stable id; the marker is `lib:<id>`. */
    id: string;
    /** What the reader called it (the file name, trimmed). */
    name: string;
    /** Picture or film. */
    kind: MediaKind;
    /** Which board it was added under. */
    scheme: MediaScheme;
    /** ms since epoch, for the order they are listed in. */
    addedAt: number;
}
/** The library as stored. */
export interface MediaLibrary {
    images: MediaEntry[];
    videos: MediaEntry[];
}
/** Nothing imported yet. */
export declare const LIBRARY_EMPTY: MediaLibrary;
/** Marker prefix of a library entry. */
export declare const LIB_MARKER = "lib:";
/** Marker prefix of a generated preset. */
export declare const PRESET_MARKER = "preset:";
/** The two stops of a generated gradient. */
export interface PresetStops {
    /** Upper-left stop. */
    from: string;
    /** An optional middle stop, so the board has a direction. */
    mid?: string;
    /** Lower-right stop. */
    to: string;
}
/**
 * A generated preset.
 *
 * `scheme` rather than a pair of stop sets: a wash built to glow under light text
 * is not the same picture darkened, and offering a dark preset on the light board
 * was exactly the mismatch this split removes.
 */
export interface WallpaperPreset extends PresetStops {
    id: string;
    label: string;
    scheme: MediaScheme;
}
/**
 * The shipped gradients.
 *
 * Light presets are pale and open, because the glass on that board is a white
 * frost and a dark picture would show through it as a grey smear. Dark presets are
 * deep and saturated for the same reason in reverse.
 */
export declare const WALLPAPER_PRESETS: readonly WallpaperPreset[];
/**
 * The presets that belong to one board.
 * @param scheme - which board.
 * @returns that board's presets, in table order.
 */
export declare function presetsFor(scheme: MediaScheme): readonly WallpaperPreset[];
/**
 * An SVG data URL for one preset.
 *
 * Authored at 1600x900 with `preserveAspectRatio="xMidYMid slice"` so it fills any
 * window the way a photograph would, and with a soft radial on top for the same
 * reason: a flat linear ramp reads as a CSS bug.
 * @param id - the preset id.
 * @returns the data URL, or '' when the id is unknown.
 */
export declare function presetWallpaperUrl(id: string): string;
/**
 * Read the library, filling anything missing.
 *
 * Records written before the split have no `scheme`. They were added on whichever
 * board was active at the time and there is no way to tell now, so they default to
 * light — the board the era-one page opened on.
 * @returns the stored list, cleaned.
 */
export declare function readLibrary(): MediaLibrary;
/** Store the library list (the bytes are elsewhere). */
export declare function writeLibrary(value: MediaLibrary): void;
/**
 * One board's entries of one kind.
 * @param library - the whole list.
 * @param kind - pictures or films.
 * @param scheme - which board.
 * @returns that board's rows, oldest first.
 */
export declare function entriesFor(library: MediaLibrary, kind: MediaKind, scheme: MediaScheme): MediaEntry[];
/**
 * Whether a marker names a library entry.
 * @param marker - a stored wallpaper marker.
 * @returns true for `lib:<id>`.
 */
export declare function isLibraryMarker(marker: string): boolean;
/**
 * The library entry id inside a marker.
 * @param marker - a stored wallpaper marker.
 * @returns the id, or '' when it is not a library marker.
 */
export declare function libraryIdOf(marker: string): string;
/**
 * Resolve a marker to a URL that needs no asynchronous work.
 *
 * Only the presets: everything else is a blob and has to be read first, which is
 * the layer's job. Kept separate so the layer can decide before it awaits.
 * @param marker - a stored wallpaper marker.
 * @returns a data URL, or ''.
 */
export declare function syncWallpaperUrl(marker: string): string;
/**
 * Collect the old single-slot pictures into the library on first run.
 *
 * The picture was a data URL in localStorage with no name and no id. Wrapping each
 * one in an entry is what lets the library manage it — otherwise the first
 * wallpaper a reader ever chose would be the one entry they could not delete. Both
 * legacy keys are read, because the two eras wrote different ones.
 * @param existing - the library already read, so a second run adds nothing.
 * @returns the entries to import, newest last.
 */
export declare function legacyImageEntries(existing: MediaLibrary): Array<{
    entry: MediaEntry;
    dataUrl: string;
}>;

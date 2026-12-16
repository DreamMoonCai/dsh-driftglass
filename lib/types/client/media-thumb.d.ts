import type { ReactElement } from 'react';
import css from './page.module.css';
/** Which element a marker needs. */
export type MediaKindLike = 'image' | 'video';
/** What the caller draws it as. */
export interface MediaThumbProps {
    /** The stored marker: a preset, a library entry, a data URL, or ''. */
    marker: string;
    /** Picture or film, decided by the caller from the marker's own prefix. */
    kind: MediaKindLike;
    /** Class for the drawn element. */
    className: string;
    /** Class for the stand-in plate, drawn until the bytes resolve. */
    plateClassName: string;
    /** Alt text; the cards pass '' because the name is printed beside them. */
    alt?: string;
    /** Muted playback for films. */
    muted?: boolean;
}
/**
 * Resolve one marker to a URL.
 *
 * A preset needs no read; a library entry does. `''` means "nothing to draw", and
 * the caller gets a plate instead — never a blank box, because an empty box reads as
 * a failed load.
 * @param marker - the stored marker.
 * @returns the URL, or '' while unknown.
 */
export declare function useMediaUrl(marker: string): string;
/**
 * Draw one marker.
 * @param props - the marker, its kind and the two class names.
 * @returns the element, or the stand-in plate while it is unresolved.
 */
export declare function MediaThumb({ marker, kind, className, plateClassName, alt, muted, }: MediaThumbProps): ReactElement;
/** Whether a marker names a film that this component can draw. */
export declare function drawableKind(marker: string): MediaKindLike;
export { css as mediaCss };

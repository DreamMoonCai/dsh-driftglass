/**
 * The second map on the text page: the two scopes that sit outside the window's
 * layer tree — the code surfaces in the transcript and the terminal in the rail.
 *
 * They are not panes of the window (a code block lives inside the transcript, a
 * terminal lives inside the workbench), so the window map cannot point at them.
 * This one can: each half of the picture is the thing it configures, and one
 * press opens that scope's own settings.
 */
import type { ReactElement } from 'react';
import type { ScopeId } from './text-tuning.ts';
/** Props of the scope map. */
export interface ScopeMapProps {
    /** Names of the two blocks. */
    label: (id: ScopeId) => string;
    /** Called when a block is chosen. */
    onPick: (id: ScopeId) => void;
}
/**
 * Draw the two scopes.
 * @param props - the label resolver and the picker.
 * @returns the map.
 */
export declare function ScopeMap({ label, onPick }: ScopeMapProps): ReactElement;

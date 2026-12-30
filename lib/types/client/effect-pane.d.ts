/**
 * One pane body, shared by the four effects that have one.
 *
 * All four answer the same two questions — which colour, and how big/how many —
 * and every one of them is tuned against a different board per scheme. So the
 * pane is written once and given the effect's id, copy and ranges; the whale
 * started it, and the critters, the grid and the glow are the same shape.
 *
 * The colour row is deliberately single: the two colours are stored apart because
 * one colour cannot read on both boards, but showing both at once means one row
 * whose effect the user cannot see. The row edits the scheme on screen.
 */
import type { ReactElement } from 'react';
import type { EffectId } from './effect-tuning.ts';
import type { AquaPageComponentProps } from './page-props.ts';
import type { SampleTuning } from './live-samples.tsx';
/** What one effect's pane needs beyond the page's own props. */
export interface EffectPaneProps extends AquaPageComponentProps {
    /** Which effect this pane tunes. */
    id: EffectId;
    /** Whether the pane is showing. */
    open: boolean;
    /** Close it. */
    onClose: () => void;
    /** Title of the effect, and the pane's accessible name. */
    title: string;
    /** One line under the title. */
    hint: string;
    /** Whether this effect has an ink of its own; false hides the colour row. */
    showColour?: boolean;
    /** Label of the size knob. */
    scaleLabel: string;
    /** Range of the size knob. */
    scaleRange: {
        min: number;
        max: number;
        step: number;
        unit: string;
    };
    /** Label of the density knob. */
    densityLabel: string;
    /** Range of the density knob. */
    densityRange: {
        min: number;
        max: number;
        step: number;
        unit: string;
    };
    /**
     * The live sample for this effect, given the values the knobs are on.
     *
     * The scheme is passed rather than read inside: this is a render prop, so a hook
     * called in it would run outside the component that owns it.
     */
    sample: (tuning: SampleTuning, dark: boolean) => ReactElement;
    /**
     * A control that belongs to the effect but not to 自定义.
     *
     * The press has one: the still-cancel switch and its rest-time knob. It applies
     * whichever source the pane's angle comes from, so it has to be reachable
     * without first choosing 自定义 here.
     */
    extra?: ReactElement;
    /**
     * A control that belongs to 自定义 only.
     *
     * The critters' fish rim glow is one: it is a custom-only option, hidden while
     * the effect follows the preset, so it lives inside the custom card instead of
     * under the card like the press's still-cancel switch.
     */
    customExtra?: ReactElement;
}
/**
 * Render one effect's pane.
 * @param props - the page's injected face, the effect id and its copy.
 * @returns the pane.
 */
export declare function EffectPane(props: EffectPaneProps): ReactElement;

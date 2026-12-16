/** One slider + number box, wired to a single value. */
export interface KnobProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit: string;
    onChange: (value: number) => void;
    /**
     * Lock the control while something else owns the value.
     *
     * A knob that stays live under a followed theme moves a number nothing reads,
     * which reads as a broken slider rather than as a setting that is outranked. The
     * row keeps its place so the reader can still see what the follow decision is
     * between.
     */
    disabled?: boolean;
}
/** Render one knob row. */
export declare function Knob({ label, value, min, max, step, unit, onChange, disabled }: KnobProps): import("react/jsx-runtime").JSX.Element;
/**
 * One row of a role's type: a slider, a number box, its unit, and the follow button.
 *
 * The follow decision used to be one switch for the whole role, which meant a reader
 * who wanted the palette's weight but a size of their own had to copy a number out of
 * the palette to get it. Every part answers that question separately now, and the
 * answer is carried by the VALUE: `null` is "follow", a number is the reader's own.
 *
 * While following, the track starts on the value the palette actually paints rather
 * than at its left end — a grip parked at the minimum reads as "set to nothing", and
 * the first move has to be away from where the reader already is.
 */
export interface PartSliderProps {
    label: string;
    /** The value in force; `null` while the row follows. */
    value: number | null;
    /** What the palette paints for this part, shown while following. */
    palette: number;
    min: number;
    max: number;
    step: number;
    unit: string;
    /** The row follows the palette right now. */
    following: boolean;
    /** A number the reader moved to. */
    onChange: (value: number) => void;
    /** The follow button. */
    onToggleFollow: () => void;
    followingOnLabel: string;
    followingOffLabel: string;
    disabled?: boolean;
    /** A DELTA row: show a sign in the number box and centre the track on 0. */
    signed?: boolean;
}
/**
 * Render one part row.
 *
 * While the row follows, the slider and the number box are LOCKED, not merely
 * overridden: a control that looks live but writes a value the palette then paints over
 * reads as a broken slider. The lock is also what makes the follow button the only way
 * in, so "make this mine" is one deliberate press instead of an accidental drag.
 */
export declare function PartSlider({ label, value, palette, min, max, step, unit, following, onChange, onToggleFollow, followingOnLabel, followingOffLabel, disabled, signed, }: PartSliderProps): import("react/jsx-runtime").JSX.Element;
/**
 * A dropdown of font families.
 *
 * Native `<select>` on purpose: the list is long, it has to be filterable by
 * typing, and the platform already does both. Imported families are marked so the
 * list says where each one came from.
 */
export interface FontPickerProps {
    label: string;
    value: string;
    options: ReadonlyArray<{
        id: string;
        label: string;
        source: string;
    }>;
    onChange: (value: string) => void;
}
/** Render one font picker row. */
export declare function FontPicker({ label, value, options, onChange }: FontPickerProps): import("react/jsx-runtime").JSX.Element;
/** Read a file without changing its media type. */
export declare function readFileAsDataUrl(file: File): Promise<string>;
/** Read an image, downscale to ≤1920px, and return a compact JPEG data URL. */
export declare function fileToDataUrl(file: File): Promise<string>;
/**
 * The follow control every colour row uses, in place of a switch.
 *
 * A switch beside a colour picker reads as a second setting whose two ends are
 * unspecified. This one says what it will do: while the theme owns the colour it
 * reads 取消跟随, the picker beside it is locked, and one press hands the colour
 * back; while the colour is the reader's own it reads 跟随主题 and one press hands
 * it over. The picker is locked while following rather than hidden, so the row keeps
 * one shape and the reader can see which colour is being overridden.
 */
export interface FollowButtonProps {
    /** Whether the theme owns the colour right now. */
    following: boolean;
    /** What it says while the theme owns the colour, i.e. the way out. */
    followingLabel: string;
    /** What it says while the colour is the reader's own, i.e. the way back. */
    followingOffLabel: string;
    /** Press it. */
    onToggle: () => void;
    /**
     * False when there is nothing to follow: no theme chosen, or no channel for this
     * row. A press would then write a value nothing reads, so it is disabled.
     */
    available?: boolean;
}
/** Render the follow control. */
export declare function FollowButton({ following, followingLabel, followingOffLabel, onToggle, available, }: FollowButtonProps): import("react/jsx-runtime").JSX.Element;
/**
 * One colour, its picker, and its own follow button.
 *
 * Every colour in the app is one row of this shape, which is the rule the theme
 * page exists to enforce: one switch, one colour. A picker without a follow button
 * beside it is a colour that can only be changed by hand, and a follow button that
 * drives several pickers is one switch over several colours — both are what made
 * the old page impossible to reason about.
 *
 * While following, the picker is disabled AND visibly so: it keeps the colour it
 * will fall back to (so the row still says what the theme overrode) but loses its
 * saturation, which is the difference between "locked" and "broken".
 */
export interface ColourRowProps {
    /** What the row is called. */
    label: string;
    /** The colour the picker currently shows. */
    value: string;
    /** Whether the theme owns this colour right now. */
    following: boolean;
    /** Written when the picker moves; not called while following. */
    onChange: (value: string) => void;
    /** Flip the follow decision. */
    onToggleFollow: () => void;
    /** False when there is nothing to follow (no theme, or the master is off). */
    followable?: boolean;
    /** Copy for the two states of the button. */
    followingLabel: string;
    followingOffLabel: string;
    /** A note under the row, when it has one. */
    hint?: string;
}
/** Render one colour row. */
export declare function ColourRow({ label, value, following, onChange, onToggleFollow, followable, followingLabel, followingOffLabel, hint, }: ColourRowProps): import("react/jsx-runtime").JSX.Element;
/** Tick mark inside a switch pill. */
export declare function CheckIcon(): import("react/jsx-runtime").JSX.Element;

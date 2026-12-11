/**
 * The live samples the theme page draws inside its cards.
 *
 * Each one mounts the REAL renderer — the same `mountWhale` / `mountMesh` the
 * ambient scene uses, the same brand-fish path the critters drift with, the same
 * glow and press recipes the panes answer the pointer with — at small scale. A
 * static picture of an effect drifts away from the effect the moment either is
 * tuned; these cannot.
 *
 * Everything is driven by CSS custom properties (`effect-params.ts`), so when the
 * page grows a slider for the grid's spacing or the whale's opacity, the real
 * scene and every sample follow it live through the same property.
 */
import { useEffect, useRef } from 'react'
import { FISH_PATH } from './critters.ts'
import { mountMesh } from './mesh.ts'
import { mountWhale } from './whale.ts'
import css from './page.module.css'

/** Props of the whale sample: everything the real engine can be told to change. */
export interface WhaleSampleProps {
  /** Resolved scheme; the engine mounts with it and follows it. */
  dark: boolean
  /** Ink mode: follow the scheme, or the two colours below. */
  ink: 'scheme' | 'custom'
  /** Custom ink on the light board (`#rrggbb`). */
  inkLight: string
  /** Custom ink on the dark board (`#rrggbb`). */
  inkDark: string
}

/**
 * The particle whale, live.
 *
 * `preview` keeps the engine from centring itself on the conversation column and
 * from the `screen` blend the ambient copy uses — inside a card both of those
 * would throw the particles out of the frame.
 *
 * The ink is pushed through the handle rather than into the mount effect's
 * dependency list: re-mounting to change a colour would discard the assembled
 * particles and replay the entrance, which is a much bigger change than the one
 * the user asked for.
 * @param props - the resolved scheme and the ink settings.
 * @returns the sample frame.
 */
export function WhaleSample({ dark, ink, inkLight, inkDark }: WhaleSampleProps) {
  const host = useRef<HTMLDivElement | null>(null)
  const handle = useRef<ReturnType<typeof mountWhale> | null>(null)

  useEffect(() => {
    const node = host.current
    if (node === null) return
    const mounted = mountWhale(node, dark, true)
    handle.current = mounted
    return () => {
      handle.current = null
      mounted.dispose()
    }
  }, [dark])

  // Colour is a live property of the running engine, so a change lands on the
  // next frame it draws instead of needing a new mount.
  useEffect(() => {
    const mounted = handle.current
    if (mounted === null) return
    if (ink === 'custom') mounted.setInk(inkLight, inkDark)
    else mounted.setInk(null, null)
  }, [ink, inkLight, inkDark, dark])

  return <div ref={host} className={css.liveSample} data-dsh-aqua-whale-slot />
}

/**
 * The interactive grid, live.
 *
 * This one IS pointer-aware, and deliberately: the effect is "the pointer pushes
 * the grid away", so a sample that ignores the pointer shows half of it. It is
 * the real renderer, so it costs exactly what one more ambient canvas costs — and
 * only while its card is on screen (the renderer pauses itself when idle).
 * @param props - the resolved scheme.
 * @returns the sample frame.
 */
/** Five lanes the critter sample draws from, densest first. */
const FISH_LANES = [
  { width: 26, top: '18%', left: '8%', duration: '9s', delay: '0s' },
  { width: 18, top: '54%', left: '26%', duration: '14s', delay: '-4s' },
  { width: 13, top: '76%', left: '62%', duration: '19s', delay: '-9s' },
  { width: 20, top: '38%', left: '70%', duration: '11s', delay: '-6s' },
  { width: 15, top: '84%', left: '14%', duration: '16s', delay: '-2s' },
]

/** Bubble lanes: where they start and how long they take to rise. */
const BUBBLE_LANES = [
  { left: '44%', bottom: '6%', animationDuration: '8s' },
  { left: '52%', bottom: '2%', animationDuration: '10s', animationDelay: '2.5s' },
  { left: '80%', bottom: '10%', animationDuration: '11s', animationDelay: '1.5s' },
]

/** Plankton lanes: the four drifting motes. */
const PLANKTON_LANES = [
  { left: '34%', top: '22%', animationDelay: '-1s' },
  { left: '70%', top: '34%', animationDelay: '-3s' },
  { left: '88%', top: '62%', animationDelay: '-2s' },
]

export function MeshSample({ dark, tuning }: { dark: boolean; tuning?: SampleTuning }) {
  const host = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = host.current
    if (node === null) return
    // A 70px window cannot show a 90px grid: the sample sets its own spacing and
    // radius tight enough that two rows and one repel are visible at this size.
    const handle = mountMesh(node, dark)
    return () => { handle.dispose() }
  }, [dark])
  const values = tuning ?? { scale: 1, density: 1, colour: null }
  // The renderer reads its geometry off this element every frame, so the sample
  // feeds it the same way the layer feeds the real scene — relative to the
  // sample's own baseline, which is tighter than the full-page grid.
  return (
    <div
      ref={host}
      className={css.liveSample}
      data-dsh-aqua-mesh-slot
      style={{
        ['--dsh-aqua-mesh-spacing' as string]: `${Math.round(26 / values.density)}px`,
        ['--dsh-aqua-mesh-repel-radius' as string]: `${Math.round(46 * values.scale)}px`,
        ['--dsh-aqua-mesh-dot-radius' as string]: `${(1.6 * values.scale).toFixed(2)}px`,
        ['--dsh-aqua-mesh-line-width' as string]: `${(0.7 * values.scale).toFixed(2)}px`,
        ...(values.colour === null ? {} : {
          ['--dsh-aqua-mesh-color' as string]: values.colour,
        }),
      }}
    />
  )
}

/**
 * One drift line of the real brand fish, scaled for a sample.
 *
 * `data-aqua-critter` is what the skin's stylesheet keys the colour, the opacity
 * and the swim off, so the sample runs the real keyframes. The `--w` property is
 * the size hook that sheet multiplies by the scale knob.
 * @param kind - which critter it is, in the direction it faces.
 * @param lane - position, width and tempo.
 * @param index - list key.
 * @returns the glyph.
 */
function fishAt(kind: string, lane: (typeof FISH_LANES)[number], index: number) {
  return (
    <svg
      key={`fish-${index}`}
      data-aqua-critter={kind}
      viewBox="0 0 23.16 17.04"
      width={lane.width}
      aria-hidden="true"
      style={{
        '--w': `${lane.width}px`,
        top: lane.top,
        left: lane.left,
        animationDuration: lane.duration,
        animationDelay: lane.delay,
      } as React.CSSProperties}
    >
      <path d={FISH_PATH} fill="currentColor" />
    </svg>
  )
}

/**
 * The critters, live.
 *
 * Not a canvas: the real decoration is markup plus keyframes, so the sample is
 * the same markup at a third of the size with the same animation classes. That
 * also means the swim tempo, the bubble rise and the plankton blink are the
 * real ones rather than an imitation of them.
 * @returns the sample frame.
 */
/** Props every sample accepts: the effect's tuning for the scheme on screen. */
export interface SampleTuning {
  /** Size multiplier. */
  scale: number
  /** Density multiplier; 1 is the shipped look. */
  density: number
  /** Custom colour, or null to use the shipped per-scheme ink. */
  colour: string | null
}

/** How many fish the critter sample draws at the shipped density. */
const SAMPLE_FISH = 3

/**
 * Turn a tuning into the custom properties the sample's own stylesheet reads.
 *
 * The real scene and the sample share those properties, so a knob has one
 * meaning in both places — a sample that invented its own scaling would drift
 * from the thing it claims to show.
 * @param tuning - the effect's values for the scheme on screen.
 * @param extra - properties specific to one sample.
 * @returns an inline style object.
 */
function tuningVars(tuning: SampleTuning, extra: Record<string, string> = {}): Record<string, string> {
  return {
    '--dsh-aqua-critter-scale': String(tuning.scale),
    ...(tuning.colour === null ? {} : {
      '--dsh-aqua-critter-color': tuning.colour,
      '--dsh-aqua-glow-color': tuning.colour,
      '--dsh-aqua-spot-color': tuning.colour,
    }),
    ...extra,
  }
}

export function CrittersSample({ tuning }: { tuning?: SampleTuning }) {
  const values = tuning ?? { scale: 1, density: 1, colour: null }
  // Density is a COUNT here, exactly as it is in the real scene: a multiplier on
  // the element count cannot be expressed in CSS.
  const fishCount = Math.max(1, Math.round(SAMPLE_FISH * values.density))
  const lines = FISH_LANES.slice(0, fishCount)
  return (
    <div className={css.critterScene} style={tuningVars(values)}>
      {lines.map((lane, index) => fishAt(
        index % 2 === 1 ? 'fish-left' : 'fish',
        lane,
        index,
      ))}
      {BUBBLE_LANES.map((lane, index) => (
        <span
          key={`bubble-${index}`}
          data-aqua-critter="bubble"
          style={{ ...lane, width: 6, height: 6 }}
        />
      ))}
      {PLANKTON_LANES.map((lane, index) => (
        <span
          key={`plankton-${index}`}
          data-aqua-critter="plankton"
          style={{ ...lane, width: 3, height: 3 }}
        />
      ))}
    </div>
  )
}

/**
 * The cursor glow, driven by a scripted pointer.
 *
 * The real effect is a `radial-gradient` written at the pointer's pixel position
 * inside a pane, at `GLOW_RADIUS` = 180px. Reproducing it with a keyframed custom
 * property means the sample is the same gradient, the same radius and the same
 * `--dsh-aqua-spot-color`, just with the position coming from an animation
 * instead of a mouse — so it still follows a theme change, and it does not
 * respond to the real pointer (which would fight the loop).
 * @returns the sample frame.
 */
export function SpotlightSample({ tuning }: { tuning?: SampleTuning }) {
  const values = tuning ?? { scale: 1, density: 1, colour: null }
  // Radius and colour come straight from the properties the real controller
  // reads; strength is the alpha, expressed as a mix so any colour works.
  return (
    <div
      className={css.glowStage}
      style={{
        ['--dsh-aqua-glow-radius' as string]: `${Math.round(180 * values.scale)}px`,
        // The same strength property the real controller reads, clamped so the mix
        // stays valid — an invalid gradient paints nothing.
        ['--dsh-aqua-glow-strength' as string]: `${Math.min(100, Math.round(values.density * 100))}%`,
        ...(values.colour === null ? {} : {
          ['--dsh-aqua-glow-color' as string]: values.colour,
        }),
      }}
    >
      <div className={css.glowPane}>
        {/* A card in this app holds a short paragraph, so the light travels
            over one: a heading and four lines, at the weight the real
            transcript uses. */}
        <span className={css.glowTitle} />
        <span className={css.glowLine} />
        <span className={css.glowLine} />
        <span className={css.glowLine} />
        <span className={css.glowLine} />
      </div>
    </div>
  )
}

/**
 * The hover press, driven by a scripted pointer.
 *
 * The real press writes
 * `perspective(800px) rotateX(-2*dy*TILT_MAX) rotateY(2*dx*TILT_MAX)` about the
 * pane's own centre, with `TILT_MAX` = 0.0175 rad. The keyframes below carry that
 * exact formula with `dx`/`dy` sweeping the way a pointer would, so the sample
 * tips and settles as the real card does — and it keeps the perspective, so the
 * far edge lifts while the near edge sinks.
 * @returns the sample frame.
 */
export function PressSample({ tuning }: { tuning?: SampleTuning }) {
  const values = tuning ?? { scale: 1, density: 1, colour: null }
  // The keyframes read `--press-angle`, the tip in degrees, and the strength is
  // the share of the sweep they travel through. Both are the numbers the real
  // controller reads off the page, so the sample cannot show a constant while the
  // gesture next door obeys the knobs.
  return (
    <div
      className={css.pressStage}
      style={{
        ['--press-angle' as string]: String(values.scale),
        ['--press-strength' as string]: String(values.density),
      }}
    >
      <div className={css.pressGhost} />
      <div className={css.pressPane}>
        {/* The same paragraph shape as the glow sample, so the tilt is read
            against content rather than against an empty pane. */}
        <span className={css.pressText} />
        <span className={css.pressText} />
        <span className={css.pressText} />
      </div>
    </div>
  )
}

/**
 * The submenu hold, driven by a scripted pointer.
 *
 * What the switch changes is a click, and a still picture cannot show a click.
 * The sample therefore replays the whole sequence on a loop: the pointer drifts
 * onto a closed row, the row opens, the pointer presses it, and the panel STAYS
 * open — which is the only part that differs from the host's own behaviour.
 *
 * The row reads its own states from CSS, so the animation is declared once in the
 * sheet and there is no timer state to keep in sync here.
 * @returns the sample frame.
 */
export function SubmenuSample() {
  return (
    <div className={css.submenuStage}>
      <div className={css.submenuRow}>
        <span className={css.submenuRowText} />
        <span className={css.submenuCaret} />
      </div>
      {/* The panel: absolutely placed so it opens UNDER the row the way a real
          one does, without pushing the row around. */}
      <div className={css.submenuPanel}>
        <span className={css.submenuItem} />
        <span className={css.submenuItem} />
        <span className={css.submenuItem} />
      </div>
      {/* The pointer, drawn: the sequence is about where it is, and a sample
          without it reads as a menu opening by itself. */}
      <span className={css.submenuPointer} />
      {/* The press: one expanding ring at the moment of the click, then gone. */}
      <span className={css.submenuRipple} />
    </div>
  )
}

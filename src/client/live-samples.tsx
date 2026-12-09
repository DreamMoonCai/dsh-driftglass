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
export function MeshSample({ dark }: { dark: boolean }) {
  const host = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const node = host.current
    if (node === null) return
    // A 70px window cannot show a 90px grid: the sample sets its own spacing and
    // radius tight enough that two rows and one repel are visible at this size.
    const handle = mountMesh(node, dark)
    return () => { handle.dispose() }
  }, [dark])
  return <div ref={host} className={css.liveSample} data-dsh-aqua-mesh-slot />
}

/** One drift line of the real brand fish, scaled for a sample. */
function fishAt(
  className: string,
  width: number,
  style: Record<string, string | number>,
  flip = false,
) {
  return (
    <svg
      className={className}
      viewBox="0 0 23.16 17.04"
      width={width}
      aria-hidden="true"
      style={flip ? { ...style, transform: 'scaleX(-1)' } : style}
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
export function CrittersSample() {
  return (
    <div className={css.critterScene}>
      {fishAt(css.critterFish, 26, { top: '18%', left: '8%', animationDuration: '9s' })}
      {fishAt(css.critterFish, 18, { top: '54%', left: '26%', animationDuration: '14s', animationDelay: '-4s' }, true)}
      {fishAt(css.critterFish, 13, { top: '76%', left: '62%', animationDuration: '19s', animationDelay: '-9s' })}
      <span className={css.critterBubble} style={{ left: '44%', bottom: '6%', animationDuration: '8s' }} />
      <span className={css.critterBubble} style={{ left: '52%', bottom: '2%', animationDuration: '10s', animationDelay: '2.5s' }} />
      <span className={css.critterBubble} style={{ left: '80%', bottom: '10%', animationDuration: '11s', animationDelay: '1.5s' }} />
      <span className={css.critterPlankton} style={{ left: '34%', top: '22%', animationDelay: '-1s' }} />
      <span className={css.critterPlankton} style={{ left: '70%', top: '34%', animationDelay: '-3s' }} />
      <span className={css.critterPlankton} style={{ left: '88%', top: '62%', animationDelay: '-2s' }} />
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
export function SpotlightSample() {
  return (
    <div className={css.glowStage}>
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
export function PressSample() {
  return (
    <div className={css.pressStage}>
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

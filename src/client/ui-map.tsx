/**
 * The whole-window map: six panes, drawn to scale, and a way into each one.
 *
 * A settings pane that lists "sidebar / right rail / composer / header /
 * environment" in words asks the reader to translate every row back into a
 * location. The map does that translation once: it is the window with the glass
 * panes in place, so "the hover press on the composer" is a thing you point at.
 *
 * Geometry is expressed as percentages of a 1000 x 640 frame, which is the
 * window's own ratio. The blocks are not to scale for any particular window size
 * — they are to scale relative to each other, which is what makes them
 * recognisable.
 */
import { useState } from 'react'
import type { ReactElement } from 'react'
import type { PressRegion } from './region-tuning.ts'
import css from './page.module.css'

/** One block of the map. */
interface RegionBlock {
  id: PressRegion
  /** Label, already translated. */
  label: string
  /** Left / top / width / height, in percent of the frame. */
  box: { left: number; top: number; width: number; height: number }
}

/**
 * Where each pane sits.
 *
 * The order is the visual order, so the DOM reads left-to-right, top-to-bottom
 * and a keyboard walk over the map matches what the eye does.
 */
const BLOCKS: readonly RegionBlock[] = [
  { id: 'header', label: '', box: { left: 21, top: 2, width: 58, height: 9 } },
  { id: 'sidebar', label: '', box: { left: 1, top: 2, width: 19, height: 96 } },
  { id: 'rightbar', label: '', box: { left: 80, top: 2, width: 19, height: 96 } },
  { id: 'composer', label: '', box: { left: 21, top: 76, width: 58, height: 12 } },
  { id: 'env', label: '', box: { left: 60, top: 14, width: 18, height: 22 } },
]

/** Props of the map. */
export interface UiMapProps {
  /** Resolve a region's label. */
  label: (id: PressRegion) => string
  /** The region whose settings are open, if any. */
  selected?: PressRegion | null
  /** Called when a block is chosen. Omitted makes the map a picture. */
  onPick?: (id: PressRegion) => void
}

/**
 * Draw the window with its glass panes.
 * @param props - the label resolver, the current region and the picker.
 * @returns the map.
 */
export function UiMap({ label, selected = null, onPick }: UiMapProps): ReactElement {
  const interactive = onPick !== undefined
  return (
    <div
      className={css.uiMap}
      role={interactive ? 'group' : undefined}
      aria-hidden={interactive ? undefined : 'true'}
    >
      {/* The transcript: not a region of its own, but the map needs it or the
          panes float in an empty frame and the picture stops reading as a window. */}
      <div className={css.uiMapBody} aria-hidden="true">
        <span className={css.uiMapLine} />
        <span className={css.uiMapLine} />
        <span className={css.uiMapLine} />
      </div>
      {BLOCKS.map(block => {
        const style = {
          left: `${block.box.left}%`,
          top: `${block.box.top}%`,
          width: `${block.box.width}%`,
          height: `${block.box.height}%`,
        }
        const active = selected === block.id
        if (!interactive) {
          return (
            <div
              key={block.id}
              className={active ? `${css.uiMapBlock} ${css.uiMapBlockOn}` : css.uiMapBlock}
              style={style}
              aria-hidden="true"
            />
          )
        }
        return (
          <button
            key={block.id}
            type="button"
            className={active ? `${css.uiMapBlock} ${css.uiMapBlockOn}` : css.uiMapBlock}
            style={style}
            aria-pressed={active}
            onClick={() => { onPick(block.id) }}
          >
            <span className={css.uiMapLabel}>{label(block.id)}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Props of the collapsed map card. */
export interface UiMapCardProps {
  /** Resolve a region's label. */
  label: (id: PressRegion) => string
  /** Heading over the map. */
  title: string
  /** One line under the heading. */
  hint: string
  /** Label of the expand button. */
  openLabel: string
  /** Label of the collapse button. */
  collapseLabel: string
  /** Called when a block is chosen. */
  onPick: (id: PressRegion) => void
}

/**
 * The map, collapsed to a corner by default.
 *
 * Collapsed it is a miniature with one button beside it: the pane's own content
 * stays the first thing read, and the map is there for whoever wants to point at a
 * pane instead of reading a list. Expanded it takes the pane's width, and a block
 * becomes a button that opens that region.
 * @param props - the labels and the picker.
 * @returns the card.
 */
export function UiMapCard({ label, title, hint, openLabel, collapseLabel, onPick }: UiMapCardProps): ReactElement {
  const [open, setOpen] = useState(false)
  return (
    <section className={css.mapCard} data-dsh-theme-card aria-label={title}>
      <div className={css.mapCardHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{title}</div>
          {open && <div className={css.sectionHint}>{hint}</div>}
        </div>
        <button
          type="button"
          className={css.mapCornerOpen}
          aria-expanded={open}
          aria-label={open ? collapseLabel : openLabel}
          title={open ? collapseLabel : openLabel}
          onClick={() => { setOpen(current => !current) }}
        >
          {open ? <CollapseIcon /> : <ExpandIcon />}
        </button>
      </div>
      <div className={css.mapCornerMini}>
        <UiMap
          label={label}
          onPick={open ? onPick : undefined}
          selected={null}
        />
      </div>
    </section>
  )
}

/** A chevron pointing out: the map grows. */
function ExpandIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M6.4 3.2H3.2v3.2M9.6 12.8h3.2V9.6M3.2 3.2l4 4M12.8 12.8l-4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A chevron pointing in: the map shrinks back to the corner. */
function CollapseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
      <path d="M7.2 3.2v4H3.2M8.8 12.8v-4h4M7.2 7.2L3.2 3.2M12.8 12.8L8.8 8.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** Label of a region in the current language. */
export function regionLabelKey(id: PressRegion): string {
  return `aqua.region${id.charAt(0).toUpperCase()}${id.slice(1)}`
}

/** Hint of a region in the current language. */
export function regionHintKey(id: PressRegion): string {
  return `aqua.region${id.charAt(0).toUpperCase()}${id.slice(1)}Hint`
}
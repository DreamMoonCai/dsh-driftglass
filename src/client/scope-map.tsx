/**
 * The second map on the text page: the two scopes that sit outside the window's
 * layer tree — the code surfaces in the transcript and the terminal in the rail.
 *
 * They are not panes of the window (a code block lives inside the transcript, a
 * terminal lives inside the workbench), so the window map cannot point at them.
 * This one can: each half of the picture is the thing it configures, and one
 * press opens that scope's own settings.
 */
import type { ReactElement } from 'react'
import type { ScopeId } from './text-tuning.ts'
import css from './page.module.css'

/** Props of the scope map. */
export interface ScopeMapProps {
  /** Names of the two blocks. */
  label: (id: ScopeId) => string
  /** Called when a block is chosen. */
  onPick: (id: ScopeId) => void
}

/** One block's position in the frame, in percent. */
const BLOCKS: ReadonlyArray<{ id: ScopeId; left: number; top: number; width: number; height: number }> = [
  { id: 'code', left: 4, top: 8, width: 52, height: 84 },
  { id: 'terminal', left: 60, top: 8, width: 36, height: 84 },
]

/**
 * Draw the two scopes.
 * @param props - the label resolver and the picker.
 * @returns the map.
 */
export function ScopeMap({ label, onPick }: ScopeMapProps): ReactElement {
  return (
    <div className={css.scopeMap} role="group">
      {BLOCKS.map(block => (
        <button
          key={block.id}
          type="button"
          className={css.scopeBlock}
          style={{
            left: `${block.left}%`,
            top: `${block.top}%`,
            width: `${block.width}%`,
            height: `${block.height}%`,
          }}
          aria-label={label(block.id)}
          title={label(block.id)}
          onClick={() => { onPick(block.id) }}
        >
          <span className={css.scopeInside} aria-hidden="true">
            {block.id === 'code' ? (
              <>
                <span className={css.scopeCodeLine} />
                <span className={css.scopeCodeLineShort} />
                <span className={css.scopeCodeLine} />
                <span className={css.scopeRow}>
                  <span className={css.scopeChip} />
                  <span className={css.scopeCodeLineShort} />
                </span>
                <span className={css.scopeToolRow} />
              </>
            ) : (
              <>
                <span className={css.scopeTermLine}>
                  <span className={css.scopePrompt} />
                  <span className={css.scopeTermBar} />
                </span>
                <span className={css.scopeTermLine}>
                  <span className={css.scopeTermBarShort} />
                </span>
                <span className={css.scopeTermLine}>
                  <span className={css.scopePrompt} />
                  <span className={css.scopeTermBar} />
                </span>
              </>
            )}
          </span>
          <span className={css.scopeLabel}>{label(block.id)}</span>
        </button>
      ))}
    </div>
  )
}

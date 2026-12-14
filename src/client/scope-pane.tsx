/**
 * One scope's own settings, opened from the scope map on the text page.
 *
 * The face and the size ride the host theme — it owns `setFontFamily` and
 * `setFontSize` for code and terminal — while the weight, colour and strength
 * are stored in the plugin's own scope record. Each control writes where the
 * property belongs, so the page stays a mirror of the host's own font settings.
 */
import { useEffect, useState } from 'react'
import type { ReactElement } from 'react'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaPageComponentProps } from './page-props.ts'
import type { FontImportFailure } from './font-store.ts'
import type { FontRole, ImportedFont } from './typography.ts'
import {
  FONT_SIZE_SPECS,
  presetsFor,
} from './typography.ts'
import {
  SCOPE_PALETTE_HEX,
  TEXT_DEFAULTS,
  type ScopeId,
} from './text-tuning.ts'
import {
  STRENGTH_AXIS,
  WEIGHT_AXIS,
} from './ink-tree.ts'
import { ensureImportedFontFaces } from './font-store.ts'
import { FontPicker, FollowButton, Knob, PartSlider } from './AquaControls.tsx'
import { SideSheet } from './side-sheet.tsx'
import css from './page.module.css'

/** What the pane needs beyond the page's own props. */
export interface ScopePaneProps extends AquaPageComponentProps {
  /** Which scope. */
  id: ScopeId
  /** Whether it is showing. */
  open: boolean
  /** Close it. */
  onClose: () => void
  /** The scope's name, translated. */
  title: string
  /** One line under the title. */
  hint: string
}

/** A closing cross. */
function CloseIcon(): ReactElement {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none">
      <path d="M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

/** Copy keys for each half of the map. */
const SCOPE_LABEL: Readonly<Record<ScopeId, string>> = {
  code: 'aqua.scopeCode',
  terminal: 'aqua.scopeTerminal',
}

/** The role a scope edits in the host's font settings. */
const SCOPE_ROLE: Readonly<Record<ScopeId, FontRole>> = {
  code: 'code',
  terminal: 'terminal',
}

/** Unused-import guard: the failure type is part of the shared font plumbing. */
export type ScopePaneFailure = FontImportFailure

/**
 * Render one scope's settings.
 * @param props - the page's injected setters and store, the scope id and its copy.
 * @returns the pane.
 */
export function ScopePane(props: ScopePaneProps): ReactElement {
  const {
    t, useStore, open, onClose, id, title, hint,
    setScopeInk, setFontPick, setFontSize,
  } = props
  const dark = useStore(s => s.dark)
  const fonts = useStore(s => s.fonts)
  const fontSizes = useStore(s => s.fontSizes)
  const stored = useStore(s => s.text.scopes[id])
  const scope = stored ?? TEXT_DEFAULTS.scopes[id]
  const scheme: EffectScheme = dark ? 'dark' : 'light'
  const role = SCOPE_ROLE[id]
  const [imported, setImported] = useState<readonly ImportedFont[]>([])

  useEffect(() => {
    if (!open) return
    let live = true
    void ensureImportedFontFaces().then((list) => {
      if (live) setImported(list)
    }, () => { /* no IndexedDB: the preset list still works */ })
    return () => { live = false }
  }, [open])

  const colour = scheme === 'dark' ? scope.dark : scope.light
  const spec = FONT_SIZE_SPECS[role]
  const options = [
    ...presetsFor(role).map(preset => ({ id: preset.id, label: preset.label, source: preset.source })),
    ...imported.map(font => ({ id: `imported:${font.id}`, label: font.family, source: 'imported' })),
  ]

  return (
    <SideSheet open={open} onClose={onClose} label={title}>
      <div className={css.paneHead}>
        <div className={css.cardHeadText}>
          <div className={css.sectionTitle}>{title}</div>
          <div className={css.sectionHint}>{hint}</div>
        </div>
        <button type="button" className={css.paneClose} aria-label={t('aqua.paneClose')} onClick={onClose}>
          <CloseIcon />
        </button>
      </div>

      <div className={css.paneSection} aria-label={title}>
        <div className={css.sectionHint}>{t(SCOPE_LABEL[id] as 'aqua.scopeCode')}</div>
        <FontPicker
          label={t('aqua.inkFace')}
          value={fonts[role]}
          options={options}
          onChange={(value) => { setFontPick(role, value, imported) }}
        />
        <Knob
          label={t('aqua.inkSize')}
          value={fontSizes[role]}
          min={spec.min}
          max={spec.max}
          step={1}
          unit="px"
          onChange={(value) => { setFontSize(role, value) }}
        />
        <div className={css.inkRow}>
          <span className={css.inkLabel}>{t('aqua.inkColour')}</span>
          <input
            type="color"
            className={css.inkSwatch}
            aria-label={`${title} ${t('aqua.inkColour')}`}
            value={colour === '' ? SCOPE_PALETTE_HEX[scheme] : colour}
            disabled={colour === ''}
            onChange={(event) => { setScopeInk(id, { [scheme]: event.target.value }) }}
          />
          <FollowButton
            following={colour === ''}
            followingLabel={t('aqua.unfollowColour')}
            followingOffLabel={t('aqua.followColour')}
            onToggle={() => {
              setScopeInk(id, { [scheme]: colour === '' ? SCOPE_PALETTE_HEX[scheme] : '' })
            }}
          />
        </div>
        <PartSlider
          label={t('aqua.inkWeight')}
          signed
          value={scope.weight}
          palette={0}
          min={WEIGHT_AXIS.min}
          max={WEIGHT_AXIS.max}
          step={WEIGHT_AXIS.step}
          unit=""
          following={false}
          followingOnLabel={t('aqua.unfollowWeight')}
          followingOffLabel={t('aqua.followWeight')}
          onChange={(value) => { setScopeInk(id, { weight: value }) }}
          onToggleFollow={() => { setScopeInk(id, { weight: 0 }) }}
        />
        <PartSlider
          label={t('aqua.inkStrength')}
          signed
          value={scope.opacity}
          palette={0}
          min={STRENGTH_AXIS.min}
          max={STRENGTH_AXIS.max}
          step={STRENGTH_AXIS.step}
          unit="%"
          following={false}
          followingOnLabel={t('aqua.unfollowStrength')}
          followingOffLabel={t('aqua.followStrength')}
          onChange={(value) => { setScopeInk(id, { opacity: value }) }}
          onToggleFollow={() => { setScopeInk(id, { opacity: 0 }) }}
        />
      </div>
    </SideSheet>
  )
}

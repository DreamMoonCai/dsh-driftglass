/**
 * The font sections: the faces this machine can draw, the weights, and the one hint
 * knob that belongs to no single role.
 *
 * Only the two monospace roles are here — 代码 and 终端 — because a face is a
 * per-role answer and the two prose roles take theirs from the 文字 page, where every
 * role's card carries its own family, weight, size and ink strength next to its colour.
 * What stays here is what no single role owns: a weight channel (a body weight and a
 * heading weight count for the whole document) and the explanatory copy's opacity.
 *
 * A family still belongs to the host: its theme service owns `setFontFamily`, and the
 * stack this page writes is the same value 设置 → 外观 edits.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import type { AquaPageComponentProps } from './page-props.ts'
import type { EffectScheme } from './effect-tuning.ts'
import type { AquaLocaleKey } from './locales.ts'
import {
  FONT_ROLES,
  FONT_SIZE_SPECS,
  HINT_OPACITY,
  WEIGHT_ROLES,
  WEIGHT_SPECS,
  clampWeight,
  presetsFor,
  weightStops,
  type FontRole,
  type ImportedFont,
  type WeightRole,
} from './typography.ts'
import { FontPicker, Knob, StopKnob } from './AquaControls.tsx'
import {
  FontImportError,
  deleteImportedFont,
  ensureImportedFontFaces,
  saveImportedFont,
  type FontImportFailure,
} from './font-store.ts'
import css from './page.module.css'

/** What each role is called, and the two copy keys that name it. */
const ROLE_COPY: Record<FontRole, { label: AquaLocaleKey; hint: AquaLocaleKey }> = {
  text: { label: 'aqua.fontText', hint: 'aqua.fontTextHint' },
  code: { label: 'aqua.fontCode', hint: 'aqua.fontCodeHint' },
  terminal: { label: 'aqua.fontTerminal', hint: 'aqua.fontTerminalHint' },
}

/** What each weight channel is called. */
const WEIGHT_COPY: Record<WeightRole, AquaLocaleKey> = {
  body: 'aqua.weightBody',
  heading: 'aqua.weightHeading',
  hint: 'aqua.weightHint',
}

/** What each size role is called. */
const SIZE_COPY: Record<FontRole, AquaLocaleKey> = {
  text: 'aqua.sizeText',
  code: 'aqua.sizeCode',
  terminal: 'aqua.sizeTerminal',
}

/** Why an import failed, in words the reader can act on. */
const FAILURE_COPY: Record<FontImportFailure, AquaLocaleKey> = {
  empty: 'aqua.fontImportEmpty',
  'too-large': 'aqua.fontImportTooLarge',
  'not-a-font': 'aqua.fontImportNotAFont',
  collection: 'aqua.fontImportCollection',
}

/**
 * Render the font sections.
 *
 * A fragment of cards rather than a page of its own: the faces, the weights and the
 * explanatory copy all answer "what does the text look like", and a separate tab for
 * the faces split one question in two.
 * @param props - the page's injected setters and store.
 * @returns the cards.
 */
export function FontSections(props: AquaPageComponentProps): ReactElement {
  const { t, useStore, setFontPick, setFontSize, setWeight, setHintOpacity } = props
  const fonts = useStore(s => s.fonts)
  const fontSizes = useStore(s => s.fontSizes)
  const typography = useStore(s => s.typography)
  const dark = useStore(s => s.dark)
  const scheme: EffectScheme = dark ? 'dark' : 'light'

  const [imported, setImported] = useState<readonly ImportedFont[]>([])
  const [failure, setFailure] = useState<FontImportFailure | null>(null)
  const [busy, setBusy] = useState(false)
  const fileInput = useRef<HTMLInputElement | null>(null)

  // The stored faces have to be re-registered on every visit: the `<style>`
  // element survives, but the panel's list is what the pickers read.
  useEffect(() => {
    let live = true
    void ensureImportedFontFaces().then((list) => {
      if (live) setImported(list)
    }, () => { /* no IndexedDB: the import row stays inert */ })
    return () => { live = false }
  }, [])

  /** Offer one file, keeping the failure reason for the inline notice. */
  const onFile = useCallback(async (file: File): Promise<void> => {
    setBusy(true)
    setFailure(null)
    try {
      await saveImportedFont(file)
      const list = await ensureImportedFontFaces()
      setImported(list)
      // Selecting the new face on the body role is what was wanted when the file
      // was picked: importing a font and not seeing it applied reads as a failure.
      const newest = list[list.length - 1]
      if (newest !== undefined) setFontPick('text', `imported:${newest.id}`, list)
    } catch (error) {
      setFailure(error instanceof FontImportError ? error.reason : 'not-a-font')
    } finally {
      setBusy(false)
    }
  }, [setFontPick])

  /** Drop one imported face, and any pick that pointed at it. */
  const onRemove = useCallback(async (font: ImportedFont): Promise<void> => {
    setBusy(true)
    try {
      await deleteImportedFont(font.id)
      const list = await ensureImportedFontFaces()
      setImported(list)
      // A pick pointing at a deleted face would resolve to the fallback stack with
      // no way to see why, so it goes back to 跟随主题 with the record.
      for (const role of FONT_ROLES) {
        if (fonts[role] === `imported:${font.id}`) setFontPick(role, 'theme', list)
      }
    } finally {
      setBusy(false)
    }
  }, [fonts, setFontPick])

  return (
    <>
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.fontFamilies')}</div>
        <div className={css.sectionHint}>{t('aqua.fontFamiliesHintCode')}</div>
        {FONT_ROLES.filter(role => role !== 'text').map(role => {
          const options = [
            ...presetsFor(role).map(preset => ({ id: preset.id, label: preset.label, source: preset.source })),
            ...imported.map(font => ({ id: `imported:${font.id}`, label: font.family, source: 'imported' })),
          ]
          return (
            <div key={role} className={css.fontPickBlock}>
              <FontPicker
                label={t(ROLE_COPY[role].label)}
                value={fonts[role]}
                options={options}
                onChange={(value) => { setFontPick(role, value, imported) }}
              />
              <div className={css.sectionHint}>{t(ROLE_COPY[role].hint)}</div>
            </div>
          )
        })}

        <div className={css.importRow}>
          <button
            type="button"
            className={css.footToggle}
            disabled={busy}
            onClick={() => { fileInput.current?.click() }}
          >
            {t('aqua.fontImport')}
          </button>
          <span className={css.sectionHint}>{t('aqua.fontImportHint')}</span>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
          className={css.hiddenInput}
          onChange={(event) => {
            const file = event.target.files?.[0]
            // Clearing the input is what lets the same file be re-picked after a
            // rejection; without it the change event never fires twice.
            event.target.value = ''
            if (file !== undefined) void onFile(file)
          }}
        />
        {failure !== null && (
          <div className={css.importFailure}>{t(FAILURE_COPY[failure])}</div>
        )}

        {imported.length > 0 && (
          <ul className={css.importList}>
            {imported.map(font => (
              <li key={font.id} className={css.importItem}>
                <span className={css.importName}>{font.family}</span>
                <button
                  type="button"
                  className={css.importRemove}
                  aria-label={`${t('aqua.fontRemove')} ${font.family}`}
                  disabled={busy}
                  onClick={() => { void onRemove(font) }}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* The sizes. They ride the host, so this card and 设置 → 外观 are one value, not
          two: the knob calls `setFontSize` and the store mirrors what the host answered.
          A role's own card on the 文字 page carries a size too, and that one is the
          role's, not the host's — a heading that has to be larger than the prose it leads
          cannot be expressed by a document-wide number. */}
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.fontSizes')}</div>
        <div className={css.sectionHint}>{t('aqua.fontSizesHint')}</div>
        {FONT_ROLES.map(role => {
          const spec = FONT_SIZE_SPECS[role]
          return (
            <Knob
              key={role}
              label={t(SIZE_COPY[role])}
              value={fontSizes[role]}
              min={spec.min}
              max={spec.max}
              step={1}
              unit="px"
              onChange={(value) => { setFontSize(role, value) }}
            />
          )
        })}
      </section>

      {/* The weights, as sliders over the six stops a face actually has. A weight is the
          document's, not a role's: the body weight and the heading weight are what the
          host's markdown shorthands carry, and a per-role weight on the 文字 page is the
          narrower answer for one card. The stop row is what makes the axis legible —
          dragging between 400 and 500 would otherwise look like it did something. */}
      <section className={css.section} data-dsh-theme-card>
        <div className={css.sectionTitle}>{t('aqua.weights')}</div>
        <div className={css.sectionHint}>{t('aqua.weightsHint')}</div>
        {WEIGHT_ROLES.map(role => {
          const spec = WEIGHT_SPECS[role]
          return (
            <StopKnob
              key={role}
              label={t(WEIGHT_COPY[role])}
              value={typography.weight[role][scheme]}
              stops={weightStops(spec)}
              unit=""
              onChange={(value) => { setWeight(role, clampWeight(value, spec), scheme) }}
            />
          )
        })}
        {/* The one knob that belongs to no single role: how strongly the explanatory copy
            is dimmed. It is a document-wide `opacity` on the skin's own hint style, so it
            composes with whatever colour a role or a theme gave that copy. */}
        <Knob
          label={t('aqua.hintOpacity')}
          value={typography.hintOpacity[scheme]}
          min={HINT_OPACITY.min}
          max={HINT_OPACITY.max}
          step={HINT_OPACITY.step}
          unit="%"
          onChange={(value) => { setHintOpacity(value, scheme) }}
        />
      </section>
    </>
  )
}

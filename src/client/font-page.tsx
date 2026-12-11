/**
 * The font sections.
 *
 * Three roles, each with a family picker and a size knob; three weight channels
 * plus the explanatory-text opacity; the imported-font list with its import button.
 *
 * The split of ownership is the design here. Font SIZES and the family LIST belong
 * to the host — its theme service owns `setFontSize` and `setFontFamily`, and the
 * same two values are what 设置 → 外观 edits. This page therefore keeps no second
 * copy of the sizes: a size knob calls the host, and the store mirrors what the
 * host answered. The WEIGHTS have no host equivalent, so they live here and land as
 * custom properties the skin reads.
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
 * A fragment of three cards rather than a page of its own: the family, the size
 * and the weight belong under the ink on the same page, and a separate tab for
 * them made two halves of one question.
 * @param props - the page's injected setters and store.
 * @returns the cards.
 */
export function FontSections(props: AquaPageComponentProps): ReactElement {
  const { t, useStore, setFontSize, setFontPick, setWeight, setHintOpacity } = props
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
        <div className={css.sectionHint}>{t('aqua.fontFamiliesHint')}</div>
        {FONT_ROLES.map(role => {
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
              min={spec.min}
              max={spec.max}
              step={spec.step}
              unit=""
              stops={weightStops(spec)}
              onChange={(value) => { setWeight(role, clampWeight(value, spec), scheme) }}
            />
          )
        })}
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

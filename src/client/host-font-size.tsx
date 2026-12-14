/**
 * The row that replaces the host's own 字号大小 setting in 通用设置.
 *
 * The glass theme takes the host's font settings over: every role's size,
 * weight, face and ink now live on the text page, so leaving a second set of
 * controls in the host's general settings would be two answers to one question.
 * The registration uses the same `id` as the host's entry with a lower priority,
 * which is the slot's shadowing mechanism for a list cell, and renders the note
 * in its place.
 */
import type { ReactElement } from 'react'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots'
import type { AquaLocaleKey } from './locales.ts'
import css from './page.module.css'

/** Full component props: the settings row contract plus our locale seat. */
export type HostFontSizeNoticeProps = PropsRuntime<'settings.general.item'> & PropsLocale<'settings.aqua'>

/**
 * Render the notice row.
 * @param props - composed slot props.
 * @returns the row.
 */
export function HostFontSizeNotice({ t }: HostFontSizeNoticeProps): ReactElement {
  return (
    <div className={css.hostFontRow}>
      <div className={css.hostFontText}>
        <div className={css.hostFontTitle}>{t('aqua.hostFontSize' as AquaLocaleKey)}</div>
        <div className={css.hostFontDesc}>{t('aqua.hostFontSizeTaken' as AquaLocaleKey)}</div>
      </div>
    </div>
  )
}

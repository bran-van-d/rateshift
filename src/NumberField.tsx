import { Pencil } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { percent } from './format'
import { finishEdit, type NumberRange, parseNumber } from './numberEdit'
import styles from './RateControls.module.css'

type FieldProps = NumberRange & {
  label: string
  value: number
  onChange: (value: number) => void
}

export function NumberField({ label, value, onChange, ...range }: FieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [rejectedAt, setRejectedAt] = useState<number | null>(null)
  const edit = useRef({ original: value, cancelled: false })
  const errorId = useId()
  const isRate = range.unit === '%'
  const formatted = isRate ? percent(value) : value.toLocaleString('en-US')
  const text = draft ?? formatted
  // Allow a temporary empty field or decimal separator while typing. Blur still validates the entire draft.
  const pending =
    draft === '' ||
    (isRate && draft?.endsWith('.') && parseNumber(draft.slice(0, -1), range) !== null)
  const invalid = draft !== null && !pending && parseNumber(draft, range) === null
  const showError = invalid || rejectedAt === value
  // A slider or preset change dismisses the message, even if the user later
  // returns to the same rate without focusing this input.
  if (rejectedAt !== null && rejectedAt !== value) setRejectedAt(null)

  return (
    <label className={isRate ? styles.rate : styles.budget}>
      <span className={styles.caption}>{label}</span>
      <span className={styles.amount}>
        {!isRate && range.unit}
        <span className={styles.editor}>
          <span aria-hidden="true">{text || '0'}</span>
          <input
            aria-label={label}
            aria-invalid={invalid}
            aria-describedby={showError ? errorId : undefined}
            inputMode={isRate ? 'decimal' : 'numeric'}
            value={text}
            onFocus={(event) => {
              edit.current = { original: value, cancelled: false }
              setRejectedAt(null)
              event.currentTarget.select()
            }}
            onChange={(event) => {
              const next = event.currentTarget.value
              setDraft(next)
              const parsed = parseNumber(next, range)
              if (parsed !== null) onChange(parsed)
            }}
            onBlur={() => {
              if (draft === null) return
              const { original, cancelled } = edit.current
              const result = finishEdit(original, parseNumber(draft, range), cancelled)
              onChange(result.value)
              setRejectedAt(result.rejected ? original : null)
              setDraft(null)
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' && event.key !== 'Escape') return
              edit.current.cancelled = event.key === 'Escape'
              event.currentTarget.blur()
            }}
          />
        </span>
        {isRate ? range.unit : <Pencil size={14} aria-hidden="true" />}
      </span>
      {!isRate && <span className={styles.subtitle}>Principal &amp; interest</span>}
      {showError && (
        <small className={styles.error} role="alert" id={errorId}>
          {!invalid && 'Previous value restored. '}
          {isRate ? 'Enter 0–12% to two decimal places.' : 'Enter $1–$100,000 in whole dollars.'}
        </small>
      )}
    </label>
  )
}

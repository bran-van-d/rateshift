import { useState } from 'react'
import styles from './App.module.css'
import { percent } from './format'

type FieldProps = {
  label: string
  value: number
  unit: '$' | '%'
  min: number
  max: number
  onChange: (value: number) => void
}

// While a number is incomplete the projection keeps the last valid scenario.
export function NumberField({ label, value, unit, min, max, onChange }: FieldProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const isRate = unit === '%'
  const formatted = isRate ? percent(value) : value.toLocaleString('en-US')
  function parse(text: string) {
    const pattern = isRate ? /^\d+(\.\d{0,2})?$/ : /^(?:\d+|\d{1,3}(?:,\d{3})+)$/
    if (!pattern.test(text)) return null
    const result = isRate ? Math.round(Number(text) * 100) : Number(text.replaceAll(',', ''))
    return result >= min && result <= max ? result : null
  }

  const invalid = draft !== null && parse(draft) === null

  return (
    <label className={styles.field}>
      {label}
      <span>
        {!isRate && unit}
        <input
          aria-label={label}
          aria-invalid={invalid}
          inputMode={isRate ? 'decimal' : 'numeric'}
          value={draft ?? formatted}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const text = event.currentTarget.value
            setDraft(text)
            const parsed = parse(text)
            if (parsed !== null) onChange(parsed)
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur()
          }}
        />
        {isRate && unit}
      </span>
      {invalid && (
        <small role="alert">
          {isRate ? 'Enter 0–12% to two decimal places.' : 'Enter $1–$100,000 in whole dollars.'}
        </small>
      )}
    </label>
  )
}

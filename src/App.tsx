import { ArrowUpRight, MapPin, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import styles from './App.module.css'
import { dorchester as area } from './data/dorchester'
import { highestFittingRate, MAX_RATE_BPS, paymentCents, principalCents } from './domain/mortgage'

const loan = principalCents(area.medianCents, 2000)
const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})
const exact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const percent = (bps: number) => (bps / 100).toFixed(2)
const date = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

type FieldProps = {
  label: string
  value: number
  unit: '$' | '%'
  min: number
  max: number
  onChange: (value: number) => void
}

// While a number is incomplete the projection keeps the last valid scenario.
function NumberField({ label, value, unit, min, max, onChange }: FieldProps) {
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

export function App() {
  const [rate, setRate] = useState(700)
  const [budget, setBudget] = useState(4000)
  const payment = paymentCents(loan, rate)
  const budgetCents = budget * 100
  const gap = payment - budgetCents
  const limit = highestFittingRate(loan, budgetCents)
  const status =
    gap === 0
      ? 'Exactly on budget'
      : `${exact.format(Math.abs(gap) / 100)} ${gap > 0 ? 'over' : 'under'} budget`
  const band =
    payment <= budgetCents * 0.75
      ? 'teal'
      : gap <= 0
        ? 'mint'
        : payment <= budgetCents * 1.25
          ? 'apricot'
          : 'coral'

  return (
    <>
      <header className={styles.header}>
        <div className={styles.brand}>
          <img src="/mark.svg" width="36" height="36" alt="" />
          RateShift
        </div>
        <a href={area.source} target="_blank" rel="noreferrer">
          Sales data <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      <main className={styles.main}>
        <div className={styles.heading}>
          <div>
            <p>
              <MapPin size={16} aria-hidden="true" /> Boston, MA
            </p>
            <h1>{area.name}</h1>
          </div>
          <div className={styles.history}>
            <strong>{area.sales} single-family sales</strong>
            {date.formatRange(new Date(area.periodStart), new Date(area.periodEnd))}
          </div>
        </div>
        <section className={styles.explorer} aria-label="Mortgage calculator" data-band={band}>
          <div className={styles.map} aria-hidden="true">
            <div className={styles.district} />
            <div className={styles.tag}>
              {area.name}
              <strong>
                {dollars.format(payment / 100)}
                <span>/mo</span>
              </strong>
            </div>
          </div>
          <div className={styles.controls}>
            <div className={styles.summary}>
              <span>Monthly principal &amp; interest</span>
              <button
                type="button"
                onClick={() => {
                  setRate(700)
                  setBudget(4000)
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                Reset
              </button>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <p className={styles.payment}>{exact.format(payment / 100)}</p>
              <p className={styles.delta}>{status}</p>
            </div>
            <div className={styles.adjust}>
              <NumberField
                label="Interest rate"
                unit="%"
                value={rate}
                min={0}
                max={MAX_RATE_BPS}
                onChange={setRate}
              />
              <input
                className={styles.slider}
                aria-label="Adjust interest rate"
                type="range"
                min={0}
                max={MAX_RATE_BPS / 100}
                step={0.01}
                value={rate / 100}
                aria-valuetext={`${percent(rate)} percent`}
                onChange={(event) => setRate(Math.round(event.currentTarget.valueAsNumber * 100))}
                style={{ backgroundSize: `${(rate / MAX_RATE_BPS) * 100}% 5px, 100% 5px` }}
              />
              <div className={styles.presets}>
                {[325, 700].map((bps) => (
                  <button
                    type="button"
                    key={bps}
                    aria-pressed={rate === bps}
                    onClick={() => setRate(bps)}
                  >
                    {percent(bps)}%
                  </button>
                ))}
              </div>
              <NumberField
                label="Monthly budget"
                unit="$"
                min={1}
                max={100000}
                value={budget}
                onChange={setBudget}
              />
            </div>
            <div className={styles.fit}>
              {limit === null ? (
                'Above budget even at 0%.'
              ) : (
                <>
                  <span>
                    {limit === MAX_RATE_BPS
                      ? 'Fits through the maximum rate'
                      : 'Highest rate within budget'}
                  </span>
                  <button
                    type="button"
                    aria-label={`Try ${percent(limit)}%`}
                    onClick={() => setRate(limit)}
                  >
                    {percent(limit)}%<ArrowUpRight size={18} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
          <dl className={styles.loan}>
            <div>
              <dt>Median sale price</dt>
              <dd>{dollars.format(area.medianCents / 100)}</dd>
            </div>
            <div>
              <dt>20% down</dt>
              <dd>{dollars.format((area.medianCents - loan) / 100)}</dd>
            </div>
            <div>
              <dt>Loan amount</dt>
              <dd>{dollars.format(loan / 100)}</dd>
            </div>
            <div>
              <dt>Loan term</dt>
              <dd>30-year fixed</dd>
            </div>
          </dl>
        </section>
        <footer>
          Estimates use historical sale prices and exclude taxes, insurance and association dues.
        </footer>
      </main>
    </>
  )
}

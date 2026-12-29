import { ArrowRight, Pin } from 'lucide-react'
import { MAX_RATE_BPS } from './domain/mortgage'
import { percent } from './format'
import { NumberField } from './NumberField'
import styles from './RateControls.module.css'

type Props = {
  rate: number
  pinned: number
  budget: number
  onRate: (rate: number) => void
  onBudget: (budget: number) => void
  onPin: () => void
}

const position = (bps: number) => `${(100 * bps) / MAX_RATE_BPS}%`

export function RateControls({ rate, pinned, budget, onRate, onBudget, onPin }: Props) {
  return (
    <section
      className={styles.controls}
      aria-label="Compare mortgage rates"
      data-wide={budget >= 10000 || rate >= 1000 || pinned >= 1000}
    >
      <div className={styles.pair}>
        <div className={styles.pinned}>
          <span className={styles.caption}>
            <Pin size={14} aria-hidden="true" />
            Pinned rate
          </span>
          <strong>{percent(pinned)}%</strong>
        </div>
        <ArrowRight className={styles.arrow} size={22} aria-hidden="true" />
        <NumberField
          label="Test rate"
          unit="%"
          value={rate}
          min={0}
          max={MAX_RATE_BPS}
          onChange={onRate}
        />
      </div>
      <div className={styles.range}>
        <div className={styles.track}>
          <div className={styles.rail} aria-hidden="true">
            <span
              style={{
                left: position(Math.min(rate, pinned)),
                width: position(Math.abs(rate - pinned)),
              }}
            />
            <b style={{ left: position(pinned) }} />
          </div>
          <input
            className={styles.slider}
            type="range"
            min="0"
            max={MAX_RATE_BPS / 100}
            step="0.01"
            value={rate / 100}
            aria-label="Adjust interest rate"
            aria-valuetext={`${percent(rate)} percent, pinned at ${percent(pinned)} percent`}
            onChange={(event) => onRate(Math.round(event.currentTarget.valueAsNumber * 100))}
          />
          <div className={styles.axis} aria-hidden="true">
            {[0, 3, 6, 9, 12].map((value) => (
              <span key={value}>{value}%</span>
            ))}
          </div>
        </div>
        <fieldset className={styles.quick} aria-label="Example rates">
          <span>Try</span>
          {[325, 700].map((bps) => (
            <button key={bps} type="button" aria-pressed={rate === bps} onClick={() => onRate(bps)}>
              {percent(bps)}%
            </button>
          ))}
          <button type="button" className={styles.pin} disabled={rate === pinned} onClick={onPin}>
            <Pin size={15} aria-hidden="true" />
            {rate === pinned ? 'Rate pinned' : 'Pin test rate'}
          </button>
        </fieldset>
      </div>
      <NumberField
        label="Monthly budget"
        unit="$"
        value={budget}
        min={1}
        max={100000}
        onChange={onBudget}
      />
    </section>
  )
}

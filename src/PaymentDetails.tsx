import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { MIN_SALES, neighborhoods } from './data/boston'
import { describeSales, explore, type Result } from './domain/explore'
import { MAX_RATE_BPS } from './domain/mortgage'
import { dollars, exact, gapLabel, percent } from './format'
import styles from './PaymentDetails.module.css'

type Props = {
  area: Result
  rate: number
  pinned: number
  budget: number
  onSelect: (id: string) => void
  onRate: (rate: number) => void
}

function Example({ rate, budget, onRate }: Pick<Props, 'rate' | 'budget' | 'onRate'>) {
  const example = rate === 325 ? 700 : 325
  const { fitting, total } = explore(example, budget * 100)
  const Trend = example < rate ? TrendingDown : TrendingUp
  return (
    <button type="button" className={styles.example} onClick={() => onRate(example)}>
      <Trend size={21} aria-hidden="true" />
      <span>
        <strong>Compare with {percent(example)}%</strong>
        <small>
          {fitting} of {total} medians would fit your budget
        </small>
      </span>
      <ArrowRight size={20} aria-hidden="true" />
    </button>
  )
}

function PaymentBar({
  label,
  rate,
  payment,
  max,
}: {
  label: string
  rate: number
  payment: number
  max: number
}) {
  return (
    <div className={styles.bar}>
      <div>
        <span>
          <span className={styles.label}>{label} · </span>
          {percent(rate)}%
        </span>
        <b>{exact.format(payment / 100)}</b>
      </div>
      <div className={styles.meter} aria-hidden="true">
        <span style={{ width: `${(100 * payment) / max}%` }} />
      </div>
    </div>
  )
}

export function PaymentDetails({ area, rate, pinned, budget, onSelect, onRate }: Props) {
  const sheet = useRef<HTMLDialogElement>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const { estimate, limit, pinnedPayment } = area
  const select = (
    <label className={styles.selector}>
      <strong>{area.name}</strong>
      <ChevronDown size={22} aria-hidden="true" />
      <select
        aria-label="Neighborhood"
        value={area.id}
        onChange={(e) => onSelect(e.currentTarget.value)}
      >
        {neighborhoods.map((row) => (
          <option key={row.id} value={row.id}>
            {row.name}
            {row.sales < MIN_SALES ? ` — fewer than ${MIN_SALES} sales` : ''}
          </option>
        ))}
      </select>
    </label>
  )
  if (!estimate || pinnedPayment === null) {
    return (
      <section className={styles.details} aria-label="Neighborhood details">
        {select}
        <p className={styles.meta}>{describeSales(area.sales)} in 2025</p>
        <div className={styles.impact}>
          <strong>No estimate</strong>
          <p>
            {area.sales === 0
              ? 'No single-family sales were recorded.'
              : `At least ${MIN_SALES} single-family sales are needed to show a median.`}
          </p>
        </div>
      </section>
    )
  }

  const { payment, price, loan, gap } = estimate
  const diff = payment - pinnedPayment
  const same = rate === pinned
  const max = Math.max(payment, pinnedPayment)
  function tryRate(value: number) {
    sheet.current?.close()
    onRate(value)
  }
  const meta = (
    <p className={styles.meta}>
      {dollars.format(price / 100)} median · {area.sales}{' '}
      <span className={styles.label}>single-family </span>sales
      <span className={styles.year}> in 2025</span>
    </p>
  )
  const comparison = (
    <>
      <div className={styles.impact}>
        <div className={styles.amount} data-direction={same ? 'same' : diff > 0 ? 'up' : 'down'}>
          <strong>{exact.format((same ? payment : Math.abs(diff)) / 100)}</strong>
          <span>{same ? 'per month' : diff > 0 ? 'more per month' : 'less per month'}</span>
        </div>
        <p className={styles.context}>
          {same
            ? 'Monthly principal and interest only.'
            : `Compared with ${percent(pinned)}% on the same loan.`}
        </p>
      </div>
      {!same && (
        <div className={styles.bars}>
          <PaymentBar label="Pinned" rate={pinned} payment={pinnedPayment} max={max} />
          <PaymentBar label="Test" rate={rate} payment={payment} max={max} />
        </div>
      )}
      <p className={styles.gap} data-over={gap > 0}>
        {gapLabel(gap)} at {percent(rate)}%
      </p>
      {same && <Example rate={rate} budget={budget} onRate={tryRate} />}
    </>
  )
  const loanDetails = (
    <div className={styles.loan}>
      <dl>
        <div>
          <dt>20% down</dt>
          <dd>{dollars.format((price - loan) / 100)}</dd>
        </div>
        <div>
          <dt>30-year fixed loan</dt>
          <dd>{dollars.format(loan / 100)}</dd>
        </div>
      </dl>
      {limit === null ? (
        <p className={styles.note}>Above budget even at 0%.</p>
      ) : (
        <button
          type="button"
          className={styles.limit}
          onClick={() => tryRate(limit)}
          aria-label={`Try ${percent(limit)}%, highest rate within budget`}
        >
          <span>
            {limit === MAX_RATE_BPS
              ? 'Fits through the maximum rate'
              : limit === 0
                ? 'Fits only at zero interest'
                : 'Highest rate within budget'}
          </span>
          <strong>{percent(limit)}%</strong>
          <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  )
  return (
    <section className={styles.details} aria-label="Neighborhood details">
      <div className={styles.heading}>
        {select}
        <button
          className={styles.more}
          type="button"
          aria-label="Open payment details"
          aria-haspopup="dialog"
          onClick={() => {
            sheet.current?.showModal()
            setSheetOpen(true)
          }}
        >
          <ChevronUp size={21} aria-hidden="true" />
        </button>
      </div>
      {meta}
      {comparison}
      {loanDetails}
      <dialog
        ref={sheet}
        className={styles.sheet}
        aria-label={`${area.name} payment details`}
        onClose={(event) => setSheetOpen(event.currentTarget.open)}
      >
        <form method="dialog" className={styles.heading}>
          <h2>{area.name}</h2>
          <button type="submit" aria-label="Close payment details">
            <ChevronDown size={22} />
          </button>
        </form>
        {sheetOpen && (
          <>
            {meta}
            {comparison}
            {loanDetails}
          </>
        )}
      </dialog>
    </section>
  )
}

import { Map as MapIcon } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { MIN_SALES } from './data/boston'
import { describeSales, type Result, resultColor } from './domain/explore'
import { exact, gapLabel, percent } from './format'
import styles from './ResultsList.module.css'

type Props = {
  rows: Result[]
  selected: string
  onSelect: (id: string) => void
  rate: number
  pinned: number
  filtered: boolean
  onBack?: () => void
}

export function ResultsList({ rows, selected, onSelect, rate, pinned, filtered, onBack }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const compare = rate !== pinned
  const title = filtered
    ? rate < pinned
      ? 'Newly within budget'
      : 'Newly over budget'
    : 'Monthly payments'
  useEffect(() => {
    const container = list.current
    const button = container?.querySelector<HTMLButtonElement>(`button[data-area="${selected}"]`)
    if (!button || !container) return
    const rect = button.getBoundingClientRect()
    const frame = container.getBoundingClientRect()
    if (rect.top < frame.top || rect.bottom > frame.bottom) {
      container.scrollTop += rect.top - frame.top - (frame.height - rect.height) / 2
    }
  }, [selected])
  return (
    <div className={styles.list}>
      <div className={styles.top}>
        <h2>{title}</h2>
        {onBack && (
          <button type="button" onClick={onBack}>
            <MapIcon size={16} aria-hidden="true" />
            Back to map
          </button>
        )}
      </div>
      <div className={styles.columns}>
        <span>Neighborhood</span>
        {compare && <span>{percent(pinned)}%</span>}
        <span>{percent(rate)}%</span>
        {!compare && <span>Budget gap</span>}
        <span className={styles.limit}>Fits through</span>
      </div>
      <div className={styles.scroller} ref={list}>
        <ul>
          {rows.map((row) => {
            const { id, name, estimate, pinnedPayment, limit, shift } = row
            if (!estimate || pinnedPayment === null) return null
            const gap = gapLabel(estimate.gap)
            const status =
              shift === 'entered'
                ? 'Newly within budget. '
                : shift === 'left'
                  ? 'Newly over budget. '
                  : ''
            const pinnedText = compare
              ? `Pinned ${percent(pinned)}%, ${exact.format(pinnedPayment / 100)}. `
              : ''
            const threshold =
              limit === null ? 'Above budget at all rates' : `Fits through ${percent(limit)}%.`
            return (
              <li key={id}>
                <button
                  type="button"
                  className={styles.row}
                  data-area={id}
                  aria-pressed={id === selected}
                  aria-label={`${name}. ${status}${pinnedText}At ${percent(rate)}%, ${exact.format(estimate.payment / 100)}. ${gap}. ${threshold}`}
                  onClick={() => onSelect(id)}
                >
                  <span className={styles.name}>
                    <i style={{ background: resultColor(row) }} aria-hidden="true">
                      {shift ? (shift === 'entered' ? '+' : '−') : null}
                    </i>
                    {name}
                  </span>
                  {compare && <span>{exact.format(pinnedPayment / 100)}</span>}
                  <strong>{exact.format(estimate.payment / 100)}</strong>
                  {!compare && (
                    <span data-over={estimate.gap > 0}>
                      {estimate.gap > 0 ? '+' : estimate.gap < 0 ? '−' : ''}
                      {exact.format(Math.abs(estimate.gap) / 100)}
                    </span>
                  )}
                  <span className={styles.limit}>
                    {limit === null ? '—' : `${percent(limit)}%`}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {!filtered && (
          <>
            <h3>Fewer than {MIN_SALES} sales</h3>
            <ul>
              {rows
                .filter((row) => !row.estimate)
                .map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      className={styles.sparse}
                      data-area={row.id}
                      aria-pressed={row.id === selected}
                      onClick={() => onSelect(row.id)}
                    >
                      <span className={styles.name}>
                        <i style={{ background: resultColor(row) }} />
                        {row.name}
                      </span>
                      <span>{describeSales(row.sales)} · No estimate</span>
                    </button>
                  </li>
                ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}

import { type CSSProperties, useEffect, useRef } from 'react'
import styles from './App.module.css'
import { MIN_SALES } from './data/boston'
import { colors, describeSales, type Result } from './domain/explore'
import { exact, gapLabel } from './format'

type Props = {
  rows: Result[]
  selected: string
  onSelect: (id: string) => void
}

export function ResultsList({ rows, selected, onSelect }: Props) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const active = list.current?.querySelector<HTMLButtonElement>(`button[data-area="${selected}"]`)
    if (!active || !list.current) return
    const rect = active.getBoundingClientRect()
    const container = list.current.getBoundingClientRect()
    if (rect.top < container.top || rect.bottom > container.bottom) {
      list.current.scrollTop += rect.top - container.top - (container.height - rect.height) / 2
    }
  }, [selected])

  return (
    <div ref={list} className={styles.list}>
      {[true, false].map((eligible) => (
        <section key={String(eligible)}>
          <h2>{eligible ? 'Monthly principal & interest' : `Fewer than ${MIN_SALES} sales`}</h2>
          <ul>
            {rows
              .filter((row) => Boolean(row.estimate) === eligible)
              .map(({ id, name, sales, estimate }) => (
                <li key={id}>
                  <button
                    type="button"
                    className={styles.row}
                    data-area={id}
                    aria-pressed={id === selected}
                    onClick={() => onSelect(id)}
                    style={{ '--swatch': colors[estimate?.band ?? 'sparse'] } as CSSProperties}
                  >
                    <span>
                      {name}
                      <small>{describeSales(sales)}</small>
                    </span>
                    {estimate ? (
                      <span>
                        {exact.format(estimate.payment / 100)}
                        <small className={estimate.gap > 0 ? styles.over : styles.under}>
                          {gapLabel(estimate.gap)}
                        </small>
                      </span>
                    ) : (
                      <small>No estimate</small>
                    )}
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

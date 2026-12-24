import { ArrowUpRight, ChevronDown, List, Map as MapIcon, MapPin, RotateCcw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import styles from './App.module.css'
import { MIN_SALES, salesPeriod } from './data/boston'
import { colors, explore } from './domain/explore'
import { highestFittingRate, MAX_RATE_BPS } from './domain/mortgage'
import { date, dollars, exact, gapLabel, percent } from './format'
import { BostonMap } from './map/BostonMap'
import { NumberField } from './NumberField'
import { ResultsList } from './ResultsList'

const period = date.formatRange(new Date(salesPeriod.start), new Date(salesPeriod.end))

function Legend({ budget }: { budget: number }) {
  const target = dollars.format(budget)
  const low = exact.format(budget * 0.75)
  const high = exact.format(budget * 1.25)
  return (
    <div className={styles.legend}>
      <span title={`Teal up to ${low}, mint above ${low} through ${target}`}>
        <i style={{ backgroundColor: colors.teal }} />
        <i style={{ backgroundColor: colors.mint }} />
        Within {target}
      </span>
      <span title={`Apricot above ${target} through ${high}, coral above ${high}`}>
        <i style={{ backgroundColor: colors.apricot }} />
        <i style={{ backgroundColor: colors.coral }} />
        Over {target}
      </span>
      <span>
        <i style={{ backgroundColor: colors.sparse }} />
        {`<${MIN_SALES} sales`}
      </span>
    </div>
  )
}

// Announce one settled result instead of queuing speech for every slider step.
function Announcement({ text }: { text: string }) {
  const [message, setMessage] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setMessage(text), 300)
    return () => clearTimeout(timer)
  }, [text])
  return (
    <span className={styles.srOnly} role="status">
      {message}
    </span>
  )
}

export function App() {
  const [rate, setRate] = useState(700)
  const [budget, setBudget] = useState(4000)
  const [selected, setSelected] = useState('dorchester')
  const [showList, setShowList] = useState(false)
  const [mapFailed, setMapFailed] = useState(false)
  const onMapFailure = useCallback(() => {
    setMapFailed(true)
    setShowList(true)
  }, [])
  const { results, total, fitting } = explore(rate, budget * 100)
  const area = results.find((row) => row.id === selected)
  if (!area) throw new Error('Unknown Boston neighborhood')
  const estimate = area.estimate
  const limit = estimate ? highestFittingRate(estimate.loan, budget * 100) : null
  const detail = estimate
    ? `${exact.format(estimate.payment / 100)}. ${gapLabel(estimate.gap)}.`
    : 'Too few sales for a payment estimate.'

  return (
    <>
      <header className={styles.header}>
        <div className={styles.brand}>
          <img src="/mark.svg" width="36" height="36" alt="" />
          RateShift
        </div>
        <a href={salesPeriod.source} target="_blank" rel="noreferrer">
          Sales data <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </header>
      <main className={styles.main}>
        <div className={styles.heading}>
          <div>
            <p>
              <MapPin size={16} aria-hidden="true" /> Boston, MA
            </p>
            <div className={styles.selector}>
              <h1>{area.name}</h1>
              <ChevronDown size={26} aria-hidden="true" />
              <select
                aria-label="Neighborhood"
                value={selected}
                onChange={(event) => setSelected(event.currentTarget.value)}
              >
                {results.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                    {row.estimate ? '' : ` — fewer than ${MIN_SALES} sales`}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={styles.history}>
            <strong>
              {area.sales} single-family {area.sales === 1 ? 'sale' : 'sales'}
            </strong>
            {period}
          </div>
        </div>
        <section
          className={styles.explorer}
          aria-label="Mortgage calculator"
          data-band={estimate?.band ?? 'sparse'}
        >
          <div className={styles.results}>
            <div className={styles.toolbar}>
              <div className={styles.switch}>
                <button
                  type="button"
                  aria-pressed={!showList}
                  disabled={mapFailed}
                  onClick={() => setShowList(false)}
                >
                  <MapIcon size={16} aria-hidden="true" /> Map
                </button>
                <button type="button" aria-pressed={showList} onClick={() => setShowList(true)}>
                  <List size={17} aria-hidden="true" /> List
                </button>
              </div>
              <span className={styles.count}>
                <b>
                  {fitting} of {total}
                </b>{' '}
                within budget
              </span>
            </div>
            {mapFailed && (
              <p className={styles.notice} role="status">
                The map is unavailable. All neighborhoods are in the list.
              </p>
            )}
            <div className={styles.surface}>
              {!mapFailed && (
                <div
                  className={styles.mapPane}
                  style={{ visibility: showList ? 'hidden' : 'visible' }}
                >
                  <BostonMap
                    results={results}
                    selected={selected}
                    onSelect={setSelected}
                    onUnavailable={onMapFailure}
                  />
                </div>
              )}
              {showList && (
                <ResultsList rows={results} selected={selected} onSelect={setSelected} />
              )}
            </div>
            <Legend budget={budget} />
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
                <RotateCcw size={15} aria-hidden="true" /> Reset
              </button>
            </div>
            {estimate ? (
              <div>
                <p className={styles.payment}>{exact.format(estimate.payment / 100)}</p>
                <p className={styles.delta}>{gapLabel(estimate.gap)}</p>
              </div>
            ) : (
              <div className={styles.unavailable}>
                <strong>No estimate</strong>
                <p>
                  {area.sales === 0
                    ? 'No single-family sales were recorded.'
                    : `At least ${MIN_SALES} sales are needed to show a median.`}
                </p>
              </div>
            )}
            <Announcement text={`${area.name}. ${detail} ${fitting} of ${total} within budget.`} />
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
              {!estimate ? (
                `Choose a neighborhood with at least ${MIN_SALES} sales.`
              ) : limit === null ? (
                'Above budget even at 0%.'
              ) : (
                <>
                  <span>
                    {limit === MAX_RATE_BPS
                      ? 'Fits through the maximum rate'
                      : limit === 0
                        ? 'Fits only at zero interest'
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
              <dd>{estimate ? dollars.format(estimate.price / 100) : '—'}</dd>
            </div>
            <div>
              <dt>20% down</dt>
              <dd>{estimate ? dollars.format((estimate.price - estimate.loan) / 100) : '—'}</dd>
            </div>
            <div>
              <dt>Loan amount</dt>
              <dd>{estimate ? dollars.format(estimate.loan / 100) : '—'}</dd>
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

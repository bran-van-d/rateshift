import {
  ArrowUpRight,
  ChevronRight,
  Info,
  List,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import styles from './App.module.css'
import { MIN_SALES, salesPeriod } from './data/boston'
import { comparisonColors, explore } from './domain/explore'
import { date, exact, gapLabel, percent } from './format'
import { BostonMap } from './map/BostonMap'
import { PaymentDetails } from './PaymentDetails'
import { RateControls } from './RateControls'
import { ResultsList } from './ResultsList'

const period = date.formatRange(new Date(salesPeriod.start), new Date(salesPeriod.end))
const initialRate = 700
const initialBudget = 4000

type View = 'map' | 'list' | 'changes'

function Legend({ change }: { change: number }) {
  const lower = change > 0
  return (
    <div className={styles.legend}>
      {change !== 0 && (
        <span>
          <i style={{ background: lower ? comparisonColors.entered : comparisonColors.left }} />
          {lower ? 'Newly within' : 'Newly over'}
        </span>
      )}
      <span>
        <i style={{ background: comparisonColors.within }} />
        {lower ? 'Already within' : 'Within'}
      </span>
      <span>
        <i style={{ background: comparisonColors.over }} />
        {change < 0 ? 'Already over' : 'Over'}
      </span>
      <span>
        <i style={{ background: comparisonColors.sparse }} />
        &lt;{MIN_SALES} sales
      </span>
    </div>
  )
}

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
  const [rate, setRate] = useState(initialRate)
  const [pinned, setPinned] = useState(initialRate)
  const [budget, setBudget] = useState(initialBudget)
  const [selected, setSelected] = useState('dorchester')
  const [view, setView] = useState<View>('map')
  const [editSession, setEditSession] = useState(0)
  const [mapFailed, setMapFailed] = useState(false)
  const info = useRef<HTMLDialogElement>(null)
  const mapButton = useRef<HTMLButtonElement>(null)
  const onMapFailure = useCallback(() => setMapFailed(true), [])
  const { results, fitting, total, changed, pinnedFitting } = explore(rate, budget * 100, pinned)
  const area = results.find((row) => row.id === selected)
  if (!area) throw new Error('Unknown Boston neighborhood')
  const { estimate, pinnedPayment } = area
  const delta = fitting - pinnedFitting
  const showChanges = view === 'changes' && changed.length > 0
  const showMap = !mapFailed && !showChanges && view !== 'list'
  const detail =
    estimate && pinnedPayment !== null
      ? `${exact.format(estimate.payment / 100)}. ${gapLabel(estimate.gap)}. Pinned payment ${exact.format(pinnedPayment / 100)} at ${percent(pinned)}%.`
      : 'Too few sales for a payment estimate.'

  function reset() {
    // Clear unfinished drafts and validation alerts even when the values already match.
    setEditSession((value) => value + 1)
    setRate(initialRate)
    setPinned(initialRate)
    setBudget(initialBudget)
    if (view === 'changes') setView('map')
  }

  function pin() {
    setPinned(rate)
    if (view === 'changes') setView('map')
  }

  return (
    <>
      <header className={styles.header}>
        <div className={styles.brand}>
          <img src="/mark.svg" width="36" height="36" alt="" />
          RateShift
        </div>
        <span className={styles.city}>
          <MapPin size={16} aria-hidden="true" />
          Boston, MA
        </span>
        <button
          type="button"
          className={styles.source}
          aria-label="2025 single-family sales, data and assumptions"
          onClick={() => info.current?.showModal()}
        >
          <span>2025 single-family sales</span>
          <Info size={17} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Reset" className={styles.reset} onClick={reset}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Reset</span>
        </button>
      </header>
      <main className={styles.main}>
        <h1 className={styles.srOnly}>Compare mortgage rates across Boston neighborhoods</h1>
        <RateControls
          key={editSession}
          rate={rate}
          pinned={pinned}
          budget={budget}
          onRate={setRate}
          onBudget={setBudget}
          onPin={pin}
        />
        <div className={styles.explorer}>
          <section className={styles.results} aria-label="Boston neighborhoods">
            <div className={styles.toolbar}>
              <div className={styles.switch}>
                <button
                  ref={mapButton}
                  type="button"
                  aria-label="Map"
                  aria-pressed={showMap}
                  disabled={mapFailed}
                  onClick={() => setView('map')}
                >
                  <MapIcon size={17} aria-hidden="true" />
                  <span>Map</span>
                </button>
                <button
                  type="button"
                  aria-label="List"
                  aria-pressed={!showMap && !showChanges}
                  onClick={() => setView('list')}
                >
                  <List size={18} aria-hidden="true" />
                  <span>List</span>
                </button>
              </div>
              <button type="button" className={styles.count} onClick={() => setView('list')}>
                <b>
                  {fitting} of {total}
                </b>{' '}
                within budget
              </button>
              {delta !== 0 && (
                <button
                  type="button"
                  className={styles.change}
                  aria-pressed={showChanges}
                  aria-label={`${Math.abs(delta)} ${Math.abs(delta) === 1 ? 'neighborhood' : 'neighborhoods'} newly ${delta > 0 ? 'within' : 'over'} budget compared with ${percent(pinned)}%`}
                  onClick={() => setView(showChanges ? 'map' : 'changes')}
                >
                  {delta > 0 ? '+' : '−'}
                  {Math.abs(delta)} vs {percent(pinned)}%{' '}
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              )}
            </div>
            {mapFailed && (
              <p className={styles.notice} role="status">
                The map is unavailable. You can still compare neighborhoods in the list.
              </p>
            )}
            <div className={styles.surface}>
              {!mapFailed && (
                <div
                  className={styles.mapPane}
                  style={{ visibility: showMap ? 'visible' : 'hidden' }}
                >
                  <BostonMap
                    active={showMap}
                    results={results}
                    selected={selected}
                    onSelect={setSelected}
                    onUnavailable={onMapFailure}
                  />
                </div>
              )}
              {showMap && <Legend change={delta} />}
              {!showMap && (
                <ResultsList
                  key={showChanges ? 'changes' : 'all'}
                  rows={showChanges ? changed : results}
                  selected={selected}
                  onSelect={setSelected}
                  rate={rate}
                  pinned={pinned}
                  filtered={showChanges}
                  onBack={
                    mapFailed
                      ? undefined
                      : () => {
                          setView('map')
                          mapButton.current?.focus()
                        }
                  }
                />
              )}
            </div>
          </section>
          <PaymentDetails
            area={area}
            rate={rate}
            pinned={pinned}
            budget={budget}
            onSelect={setSelected}
            onRate={setRate}
          />
          <Announcement
            text={`${area.name} at ${percent(rate)}%. ${detail} ${fitting} of ${total} within budget.`}
          />
        </div>
        <footer className={styles.footer}>
          <span>
            Monthly principal &amp; interest only.{' '}
            <span className={styles.extra}>Excludes taxes, insurance and dues.</span>
          </span>
          <button type="button" onClick={() => info.current?.showModal()}>
            Data &amp; assumptions
          </button>
        </footer>
      </main>
      <dialog ref={info} aria-labelledby="data-title" className={styles.dialog}>
        <form method="dialog">
          <button type="submit" aria-label="Close">
            <X size={20} aria-hidden="true" />
          </button>
        </form>
        <h2 id="data-title">Data &amp; assumptions</h2>
        <p>
          RateShift compares historical median single-family sale prices in Boston for {period}. The
          map shows payments for the {total} neighborhoods with at least {MIN_SALES} sales.
        </p>
        <p>
          Both examples use the same price, 20% down and a 30-year fixed loan. The budget covers
          monthly principal and interest only. It excludes property taxes, insurance and association
          dues.
        </p>
        <p>
          The rates are hypothetical. A median within budget does not mean a home is available at
          that price today.
        </p>
        <a href={salesPeriod.source} target="_blank" rel="noreferrer">
          City of Boston sales data · Table 16 <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        <small>
          Sales from the Mayor’s Office of Housing using Warren Group data. Map data from Boston
          Planning, Boston Open Space, the Bureau of Geographic Information (MassGIS), Commonwealth
          of Massachusetts, Executive Office of Technology and Security Services, and the U.S.
          Census Bureau (TIGER/Line 2025).
        </small>
        {import.meta.env.PROD && (
          <a href="/third-party-notices.txt" target="_blank" rel="noreferrer">
            Third-party notices <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        )}
      </dialog>
    </>
  )
}

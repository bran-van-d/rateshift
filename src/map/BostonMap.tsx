import { LocateFixed, Minus, Plus } from 'lucide-react'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MIN_SALES, neighborhoods } from '../data/boston'
import { describeSales, type Result, resultColor } from '../domain/explore'
import { gapLabel, mapPayment } from '../format'
import styles from './BostonMap.module.css'
import { layoutLabels } from './labels'
import { OverviewMap } from './OverviewMap'
import {
  type Camera,
  center,
  home,
  loadMap,
  type MapData,
  move,
  overview,
  reveal,
  type Size,
} from './overview'
import { fitPadding as padding } from './style'
import { fitCity, useMapLibre } from './useMapLibre'

type Props = {
  active: boolean
  results: Result[]
  selected: string
  onSelect: (id: string) => void
  onUnavailable: () => void
}

const eligible = neighborhoods.filter(({ sales }) => sales >= MIN_SALES).map(({ id }) => id)
const changes = {
  entered: { symbol: '+', description: 'newly within budget' },
  left: { symbol: '−', description: 'newly over budget' },
}

// Leave the map mounted to preserve its camera. List-only edits are applied in
// one pass when the map becomes visible again.
export const BostonMap = memo(
  function BostonMap({ results, selected, onSelect, onUnavailable }: Props) {
    const [data, setData] = useState<MapData | null>(null)
    const [size, setSize] = useState<Size | null>(null)
    const [camera, setCamera] = useState<Camera | null>(null)
    const [gesturing, setGesturing] = useState(false)
    const transferFocus = useRef(false)
    const overviewRef = useCallback((node: SVGSVGElement | null) => {
      if (!node) return
      return () => {
        transferFocus.current = document.activeElement === node
      }
    }, [])
    const { host, ready, view } = useMapLibre(camera ? data : null, onSelect, onUnavailable)
    const live = ready && !gesturing ? ready : null

    useEffect(() => {
      const node = host.current
      if (!node || live) return
      const measure = () => {
        const width = node.clientWidth,
          height = node.clientHeight
        if (width > 2 * padding && height > 2 * padding) setSize({ width, height })
      }
      measure()
      const observer = new ResizeObserver(measure)
      observer.observe(node)
      return () => observer.disconnect()
    }, [host, live])

    useEffect(() => {
      const abort = new AbortController()
      loadMap(abort.signal)
        .then((loaded) => {
          if (!abort.signal.aborted) setData(loaded)
        })
        .catch(() => {
          if (!abort.signal.aborted) onUnavailable()
        })
      return () => abort.abort()
    }, [onUnavailable])

    useLayoutEffect(() => {
      if (!live) return
      for (const row of results) {
        const key = { source: 'areas', id: row.id }
        const color = resultColor(row)
        const state = live.getFeatureState(key)
        const active = row.id === selected
        if (state.color !== color || state.selected !== active) {
          live.setFeatureState(key, { color, selected: active })
        }
      }
    }, [live, results, selected])

    // Apply the latest camera once, after the local renderer has finished the
    // first gesture. Subsequent input goes directly to MapLibre.
    useLayoutEffect(() => {
      if (!live || !camera) return
      live.jumpTo({ center: center(camera), zoom: live.getMinZoom() + camera.zoomDelta })
      if (transferFocus.current) live.getCanvas().focus({ preventScroll: true })
    }, [live, camera])

    // Only a new selection should recenter the map, including while the engine loads.
    const previousSelection = useRef(selected)
    useLayoutEffect(() => {
      if (previousSelection.current === selected) return
      previousSelection.current = selected
      const area = data?.areas.find((area) => area.id === selected)
      if (!area) return
      if (!live) {
        if (size) setCamera((c) => c && reveal(size, c, area.point))
        return
      }
      const { x, y } = live.project(area.anchor)
      const { clientWidth, clientHeight } = live.getContainer()
      if (x < 12 || y < 12 || x > clientWidth - 12 || y > clientHeight - 12) {
        live.jumpTo({ center: area.anchor })
      }
    }, [live, selected, data, size])

    const preview = useMemo(
      () => (!live && data && size ? overview(data, size, camera ?? home) : null),
      [live, data, size, camera],
    )
    const viewport = live ? view : preview
    const rows = new Map(results.map((row) => [row.id, row]))
    const labels = useMemo(
      () => (viewport ? layoutLabels(viewport, eligible, selected) : []),
      [viewport, selected],
    )
    function changeCamera(action: (current: Camera) => Camera) {
      setCamera((current) => {
        const next = action(current ?? home)
        return !current && !next.zoomDelta && !next.x && !next.y ? null : next
      })
    }
    function zoom(step: number) {
      if (live) live.zoomTo(live.getZoom() + step, { duration: 0 })
      else if (size && (camera || step > 0)) changeCamera((c) => move(size, c, 0, 0, step))
    }

    return (
      <div className={styles.frame}>
        <div className={styles.host} ref={host} aria-hidden={!live} inert={!live} />
        {preview && size && data && (
          <OverviewMap
            ref={overviewRef}
            data={data}
            size={size}
            viewBox={preview.viewBox}
            rows={rows}
            selected={selected}
            onSelect={onSelect}
            onMove={changeCamera}
            onGesture={setGesturing}
          />
        )}
        {!viewport && (
          <div className={styles.loading} role="status">
            Loading Boston map…
          </div>
        )}
        <svg aria-hidden="true" className={styles.lines}>
          {labels.map(({ id, anchor, x, y }) => (
            <g key={id} data-neighborhood={id}>
              <line x1={anchor.x} y1={anchor.y} x2={x} y2={y} />
              <circle cx={anchor.x} cy={anchor.y} r={id === selected ? 3.4 : 2.5} />
            </g>
          ))}
        </svg>
        {labels.map(({ id, x, y }) => {
          const row = rows.get(id)
          if (!row) return null
          const value = row.estimate ? mapPayment(row.estimate) : describeSales(row.sales)
          const change = row.shift && changes[row.shift]
          const detail = row.estimate
            ? `${value} per month, ${gapLabel(row.estimate.gap)}`
            : `${value}, no estimate`
          return (
            <button
              type="button"
              key={id}
              style={{ left: x, top: y }}
              aria-label={`${row.name}, ${detail}${change ? `, ${change.description}` : ''}`}
              aria-pressed={id === selected}
              className={styles.label}
              onClick={() => onSelect(id)}
            >
              {change && (
                <span className={styles.marker} data-shift={row.shift} aria-hidden="true">
                  {change.symbol}
                </span>
              )}
              {row.name}
              <strong>{value}</strong>
            </button>
          )
        })}
        {viewport && (
          <div className={styles.zoom}>
            <button type="button" aria-label="Zoom in" onClick={() => zoom(1)}>
              <Plus size={18} />
            </button>
            <button type="button" aria-label="Zoom out" onClick={() => zoom(-1)}>
              <Minus size={18} />
            </button>
            <button
              type="button"
              aria-label="Fit all of Boston"
              onClick={() => {
                if (live) fitCity(live)
                else if (camera) setCamera(home)
              }}
            >
              <LocateFixed size={18} />
            </button>
          </div>
        )}
      </div>
    )
  },
  (prev, next) =>
    !next.active &&
    !prev.active &&
    prev.onSelect === next.onSelect &&
    prev.onUnavailable === next.onUnavailable,
)

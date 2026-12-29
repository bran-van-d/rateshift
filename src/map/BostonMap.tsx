import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import 'maplibre-gl/dist/maplibre-gl.css'
import { MIN_SALES, neighborhoods } from '../data/boston'
import { describeSales, type Result, resultColor } from '../domain/explore'
import { gapLabel, mapPayment } from '../format'
import styles from './BostonMap.module.css'
import { layoutLabels, type Viewport } from './labels'
import { bostonStyle, bounds, fitPadding as padding } from './style'

type Props = {
  results: Result[]
  selected: string
  onSelect: (id: string) => void
  onUnavailable: () => void
}

type Districts = FeatureCollection<Polygon | MultiPolygon, { id: string; anchor: [number, number] }>

const fitCity = (map: MapLibreMap) => map.fitBounds(bounds, { padding, duration: 0 })
const eligible = neighborhoods.filter(({ sales }) => sales >= MIN_SALES).map(({ id }) => id)
const changes = {
  entered: { symbol: '+', description: 'newly within budget' },
  left: { symbol: '−', description: 'newly over budget' },
}

export function BostonMap({ results, selected, onSelect, onUnavailable }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const anchors = useRef(new Map<string, [number, number]>())
  const [ready, setReady] = useState<MapLibreMap | null>(null)
  const [view, setView] = useState<Viewport | null>(null)

  useEffect(() => {
    const container = host.current
    if (!container) return
    const abort = new AbortController()
    let map: MapLibreMap | undefined
    let resize: ResizeObserver | undefined

    async function start(element: HTMLDivElement) {
      const [{ Map: CityMap }, areas] = await Promise.all([
        import('maplibre-gl'),
        fetch('/geo/neighborhoods.geojson', { signal: abort.signal }).then(async (response) => {
          if (!response.ok) throw new Error('Missing neighborhood boundaries')
          return (await response.json()) as Districts
        }),
      ])
      if (abort.signal.aborted) return
      const locations = new Map(
        areas.features.map(({ properties: area }) => [area.id, area.anchor]),
      )
      if (
        areas.features.length !== neighborhoods.length ||
        neighborhoods.some((a) => !locations.has(a.id))
      ) {
        throw new Error('Sales and boundary IDs disagree')
      }

      anchors.current = locations
      const city = new CityMap({
        container: element,
        style: bostonStyle(areas),
        bounds,
        fitBoundsOptions: { padding },
        trackResize: false,
        attributionControl: false,
        scrollZoom: false,
        dragRotate: false,
        touchPitch: false,
        pitchWithRotate: false,
        maxPitch: 0,
        maxZoom: 14,
        maxBounds: [
          [-71.32, 42.19],
          [-70.86, 42.436],
        ],
        renderWorldCopies: false,
      })
      map = city
      city.touchZoomRotate.disableRotation()
      city.keyboard.disableRotation()
      city
        .getCanvas()
        .setAttribute('aria-label', 'Boston neighborhoods. Use the list for keyboard selection.')

      const update = () => {
        const width = element.clientWidth
        const height = element.clientHeight
        if (!width || !height) return
        const points = Object.fromEntries(
          areas.features.map(({ properties }) => [properties.id, city.project(properties.anchor)]),
        )
        setView({ width, height, points, zoomDelta: city.getZoom() - city.getMinZoom() })
      }

      // Ignore hidden panes and keep a visitor's zoom and pan through layout changes.
      let fittedCenter: ReturnType<MapLibreMap['getCenter']> | undefined
      const resizeMap = () => {
        if (!element.clientWidth || !element.clientHeight) return
        const center = city.getCenter()
        const zoom = city.getZoom()
        const moved =
          fittedCenter && (zoom > city.getMinZoom() || center.distanceTo(fittedCenter) > 1)
        city.resize()
        city.setMinZoom(0)
        fitCity(city)
        fittedCenter = city.getCenter()
        city.setMinZoom(city.getZoom())
        if (moved) city.jumpTo({ center, zoom })
        update()
      }
      city.on('error', onUnavailable)
      city.on('webglcontextlost', onUnavailable)
      city.on('load', () => {
        if (abort.signal.aborted) return
        resize = new ResizeObserver(resizeMap)
        resize.observe(element)
        city.on('move', update)
        resizeMap()
        setReady(city)
      })
      city.on('click', 'district', (event) => {
        const id = event.features?.[0]?.id
        if (typeof id === 'string') onSelect(id)
      })

      let hovered: string | undefined
      function hover(id?: string) {
        if (id === hovered) return
        if (hovered) city.setFeatureState({ source: 'areas', id: hovered }, { hover: false })
        if (id) city.setFeatureState({ source: 'areas', id }, { hover: true })
        hovered = id
        city.getCanvas().style.cursor = id ? 'pointer' : ''
      }
      city.on('mousemove', 'district', (event) => hover(event.features?.[0]?.properties.id))
      city.on('mouseleave', 'district', () => hover())
    }

    start(container).catch(() => {
      if (!abort.signal.aborted) onUnavailable()
    })
    return () => {
      abort.abort()
      resize?.disconnect()
      map?.remove()
    }
  }, [onSelect, onUnavailable])

  useEffect(() => {
    if (!ready) return
    for (const row of results) {
      const key = { source: 'areas', id: row.id }
      const color = resultColor(row)
      const state = ready.getFeatureState(key)
      const active = row.id === selected
      if (state.color !== color || state.selected !== active) {
        ready.setFeatureState(key, { color, selected: active })
      }
    }
  }, [ready, results, selected])

  useEffect(() => {
    if (!ready) return
    // A selection made in the list or menu may be outside the zoomed viewport.
    const anchor = anchors.current.get(selected)
    if (!anchor) return
    const { x, y } = ready.project(anchor)
    const { clientWidth, clientHeight } = ready.getContainer()
    if (x < 12 || y < 12 || x > clientWidth - 12 || y > clientHeight - 12) {
      ready.jumpTo({ center: anchor })
    }
  }, [ready, selected])

  const rows = new Map(results.map((row) => [row.id, row]))
  const labels = useMemo(
    () => (view ? layoutLabels(view, eligible, selected) : []),
    [view, selected],
  )

  return (
    <div className={styles.frame}>
      <div className={styles.host} ref={host} />
      {!ready && (
        <div className={styles.loading} role="status">
          Loading Boston map…
        </div>
      )}
      <svg aria-hidden="true" className={styles.lines}>
        {labels.map(({ id, anchor, x, y }) => (
          <g key={id}>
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
      {ready && (
        <div className={styles.zoom}>
          <button type="button" aria-label="Zoom in" onClick={() => ready.zoomIn({ duration: 0 })}>
            <Plus size={18} />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => ready.zoomOut({ duration: 0 })}
          >
            <Minus size={18} />
          </button>
          <button type="button" aria-label="Fit all of Boston" onClick={() => fitCity(ready)}>
            <LocateFixed size={18} />
          </button>
        </div>
      )}
    </div>
  )
}

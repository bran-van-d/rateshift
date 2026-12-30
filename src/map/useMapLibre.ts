import type { Map as MapLibreMap } from 'maplibre-gl'
import mapUrl from 'maplibre-gl/dist/maplibre-gl.js?url'
import { useEffect, useRef, useState } from 'react'
import type { Viewport } from './labels'
import type { MapData } from './overview'
import { bostonStyle, bounds, maxBounds, maxZoom, fitPadding as padding } from './style'

// MapLibre 5 publishes a standalone UMD file with an embedded worker. Vite
// fingerprints that local asset. Load it and its CSS only on camera movement.
async function loadEngine() {
  await Promise.all([import(/* @vite-ignore */ mapUrl), import('maplibre-gl/dist/maplibre-gl.css')])
  if (!window.maplibregl?.Map) throw new Error('Missing MapLibre export')
  return window.maplibregl
}

export const fitCity = (map: MapLibreMap) => map.fitBounds(bounds, { padding, duration: 0 })

// Mount one WebGL map on first camera input. Changes to rates, budget and
// selection must not recreate the map, worker or GeoJSON sources.
export function useMapLibre(
  data: MapData | null,
  onSelect: (id: string) => void,
  onUnavailable: () => void,
) {
  const host = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState<MapLibreMap | null>(null)
  const [view, setView] = useState<Viewport | null>(null)

  useEffect(() => {
    const container = host.current
    if (!container || !data) return
    let disposed = false
    let map: MapLibreMap | undefined
    let resize: ResizeObserver | undefined

    async function start(element: HTMLDivElement, layers: MapData) {
      const { Map: CityMap } = await loadEngine()
      if (disposed) return
      const areas = layers.districts
      const city = new CityMap({
        container: element,
        style: bostonStyle(areas, layers.context),
        bounds,
        fitBoundsOptions: { padding },
        trackResize: false,
        attributionControl: false,
        scrollZoom: false,
        dragRotate: false,
        touchPitch: false,
        pitchWithRotate: false,
        maxPitch: 0,
        maxZoom,
        maxBounds,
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
        if (disposed) return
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

    start(container, data).catch(() => {
      if (!disposed) onUnavailable()
    })
    return () => {
      disposed = true
      resize?.disconnect()
      map?.remove()
    }
  }, [data, onSelect, onUnavailable])

  return { host, ready, view }
}

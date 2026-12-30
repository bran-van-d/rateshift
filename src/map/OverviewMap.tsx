import { type PointerEvent, type Ref, useRef } from 'react'
import { type Result, resultColor } from '../domain/explore'
import styles from './BostonMap.module.css'
import { type Camera, type MapData, move, type Size } from './overview'
import { paint } from './style'

type Props = {
  ref: Ref<SVGSVGElement>
  data: MapData
  size: Size
  viewBox: string
  rows: Map<string, Result>
  selected: string
  onSelect: (id: string) => void
  onMove: (action: (camera: Camera) => Camera) => void
  onGesture: (active: boolean) => void
}

type Point = { x: number; y: number }
function gesture(points: Map<number, Point>) {
  const [a, b] = points.values()
  if (!a) return null
  if (!b) return { ...a, distance: 0 }
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
}

const directions: Record<string, [number, number, number]> = {
  ArrowLeft: [90, 0, 0],
  ArrowRight: [-90, 0, 0],
  ArrowUp: [0, 90, 0],
  ArrowDown: [0, -90, 0],
  '+': [0, 0, 1],
  '=': [0, 0, 1],
  '-': [0, 0, -1],
}

// Keep the first gesture under the pointer until MapLibre can take over.
export function OverviewMap({
  ref,
  data,
  size,
  viewBox,
  rows,
  selected,
  onSelect,
  onMove,
  onGesture,
}: Props) {
  const pointers = useRef(new Map<number, Point>())
  const tap = useRef<string | undefined>(undefined)
  const dragging = useRef(false)
  function point(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: e.clientX - rect.left - rect.width / 2, y: e.clientY - rect.top - rect.height / 2 }
  }
  function start(e: PointerEvent<SVGSVGElement>) {
    if (e.button !== 0) return
    const touches = pointers.current
    if (!touches.size) {
      dragging.current = false
      tap.current = e.target instanceof SVGElement ? e.target.dataset.district : undefined
      onGesture(true)
    } else tap.current = undefined
    touches.set(e.pointerId, point(e))
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  function drag(e: PointerEvent<SVGSVGElement>) {
    const touches = pointers.current
    if (!touches.has(e.pointerId)) return
    const previous = gesture(touches)
    if (!previous) return
    const next = point(e)
    if (
      !dragging.current &&
      touches.size === 1 &&
      Math.hypot(next.x - previous.x, next.y - previous.y) < 4
    )
      return
    dragging.current = true
    tap.current = undefined
    touches.set(e.pointerId, next)
    const current = gesture(touches)
    if (!current) return
    const dz =
      previous.distance && current.distance ? Math.log2(current.distance / previous.distance) : 0
    onMove((camera) =>
      move(
        size,
        camera,
        current.x - previous.x,
        current.y - previous.y,
        dz,
        previous.x,
        previous.y,
      ),
    )
  }

  function end(e: PointerEvent<SVGSVGElement>) {
    const touches = pointers.current
    if (!touches.delete(e.pointerId) || touches.size) return
    if (e.type === 'pointerup' && tap.current) onSelect(tap.current)
    onGesture(false)
  }

  return (
    <svg
      ref={ref}
      viewBox={viewBox}
      fillRule="evenodd"
      strokeLinejoin="round"
      className={styles.overview}
      role="application"
      aria-label="Boston neighborhoods. Use arrow keys to pan, plus or minus to zoom, or use the list to select."
      // biome-ignore lint/a11y/noNoninteractiveTabindex: This keyboard-operated map supports arrow keys and +/- before WebGL starts.
      tabIndex={0}
      onPointerDown={start}
      onPointerMove={drag}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onKeyDown={(event) => {
        const direction = directions[event.key]
        if (!direction || event.altKey || event.ctrlKey || event.metaKey) return
        event.preventDefault()
        onMove((camera) => move(size, camera, ...direction))
      }}
      onDoubleClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect()
        const x = e.clientX - rect.left - rect.width / 2,
          y = e.clientY - rect.top - rect.height / 2
        onMove((camera) => move(size, camera, 0, 0, e.shiftKey ? -1 : 1, x, y))
      }}
    >
      {data.background.map(({ kind, d }) => {
        const road = kind === 'road' || kind === 'highway'
        return (
          <path
            key={kind}
            d={d}
            fill={road ? 'none' : paint[kind]}
            stroke={road ? paint.line : 'none'}
            strokeWidth={kind === 'highway' ? 2.7 : 1.3}
          />
        )
      })}
      {data.areas.map(({ id, d }) => {
        const row = rows.get(id)
        return (
          row && (
            <path
              key={id}
              data-district={id}
              d={d}
              fill={resultColor(row)}
              stroke={paint.line}
              strokeWidth={1.5}
            />
          )
        )
      })}
      <path
        d={data.areas.find((a) => a.id === selected)?.d}
        fill="none"
        stroke={paint.selected}
        strokeWidth={2.75}
        pointerEvents="none"
      />
    </svg>
  )
}

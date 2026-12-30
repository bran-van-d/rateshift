import type { FeatureCollection, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson'
import { neighborhoods } from '../data/boston'
import type { Viewport } from './labels'
import { bounds, fitPadding, maxBounds, maxZoom } from './style'

export type Districts = FeatureCollection<
  Polygon | MultiPolygon,
  { id: string; anchor: [number, number] }
>
type Context = FeatureCollection<
  MultiLineString | MultiPolygon,
  { kind: 'park' | 'water' | 'highway' | 'road' }
>
export type Size = Pick<Viewport, 'width' | 'height'>

// The same unrotated Web Mercator camera as MapLibre. Store paths relative to
// Boston, in 1/100,000 degree units, so a resize only changes the SVG viewBox.
const rad = Math.PI / 180
const units = 100_000
function mercatorY(lat: number) {
  return Math.asinh(Math.tan(lat * rad)) / rad
}
const [[west, south], [east, north]] = bounds
const originX = (west + east) / 2
const originY = (mercatorY(south) + mercatorY(north)) / 2
function project([lng, lat]: Position) {
  if (lng === undefined || lat === undefined) throw new Error('Missing coordinates')
  return { x: (lng - originX) * units, y: (originY - mercatorY(lat)) * units }
}
function line(points: Position[]) {
  return points
    .map((point, i) => {
      const { x, y } = project(point)
      return `${i === 0 ? 'M' : 'L'}${Math.round(x)},${Math.round(y)}`
    })
    .join('')
}
function polygon(rings: Position[][]) {
  return rings.map((ring) => `${line(ring)}Z`).join('')
}
function path(geometry: MultiLineString | MultiPolygon | Polygon) {
  switch (geometry.type) {
    case 'Polygon':
      return polygon(geometry.coordinates)
    case 'MultiPolygon':
      return geometry.coordinates.map(polygon).join('')
    case 'MultiLineString':
      return geometry.coordinates.map(line).join('')
  }
}

export function prepareMap(districts: Districts, context: Context) {
  const areas = districts.features.map(({ properties, geometry }) => ({
    ...properties,
    point: project(properties.anchor),
    d: path(geometry),
  }))
  if (
    areas.length !== neighborhoods.length ||
    neighborhoods.some((a) => !areas.some((b) => b.id === a.id))
  ) {
    throw new Error('Sales and boundary IDs disagree')
  }
  return {
    districts,
    context,
    areas,
    background: context.features.map(({ properties, geometry }) => ({
      kind: properties.kind,
      d: path(geometry),
    })),
  }
}
export type MapData = ReturnType<typeof prepareMap>

async function read<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('Missing local map data')
  return response.json()
}
export async function loadMap(signal: AbortSignal) {
  const [districts, context] = await Promise.all([
    read<Districts>('/geo/neighborhoods.geojson', signal),
    read<Context>('/geo/context.geojson', signal),
  ])
  return prepareMap(districts, context)
}

export const home = { x: 0, y: 0, zoomDelta: 0 }
export type Camera = typeof home

const topLeft = project([maxBounds[0][0], maxBounds[1][1]])
const bottomRight = project([maxBounds[1][0], maxBounds[0][1]])
function fitScale({ width, height }: Size) {
  const city = Math.min(
    (width - 2 * fitPadding) / ((east - west) * units),
    (height - 2 * fitPadding) / ((mercatorY(north) - mercatorY(south)) * units),
  )
  return Math.max(city, width / (bottomRight.x - topLeft.x), height / (bottomRight.y - topLeft.y))
}

// Match MapLibre's maxBounds constraint on the whole visible rectangle.
function constrain(size: Size, camera: Camera) {
  const scale = fitScale(size) * 2 ** camera.zoomDelta
  const halfWidth = size.width / (2 * scale)
  const halfHeight = size.height / (2 * scale)
  return {
    x: Math.max(topLeft.x + halfWidth, Math.min(bottomRight.x - halfWidth, camera.x)),
    y: Math.max(topLeft.y + halfHeight, Math.min(bottomRight.y - halfHeight, camera.y)),
    zoomDelta: camera.zoomDelta,
  }
}

// Keep the first gesture responsive while the on-demand map engine downloads.
export function move(
  size: Size,
  camera: Camera,
  dx: number,
  dy: number,
  zoom: number,
  atX = 0,
  atY = 0,
) {
  const base = fitScale(size)
  const maxDelta = maxZoom - Math.log2((base * units * 360) / 512)
  const zoomDelta = Math.max(0, Math.min(maxDelta, camera.zoomDelta + zoom))
  const before = base * 2 ** camera.zoomDelta
  const after = base * 2 ** zoomDelta
  const current = constrain(size, camera)
  const x = current.x + atX / before - (atX + dx) / after
  const y = current.y + atY / before - (atY + dy) / after
  return constrain(size, { x, y, zoomDelta })
}

export function reveal(size: Size, camera: Camera, point: { x: number; y: number }) {
  const current = constrain(size, camera)
  const scale = fitScale(size) * 2 ** current.zoomDelta
  if (
    Math.abs(point.x - current.x) * scale > size.width / 2 - 12 ||
    Math.abs(point.y - current.y) * scale > size.height / 2 - 12
  ) {
    return constrain(size, { ...point, zoomDelta: current.zoomDelta })
  }
  return camera
}

export function center({ x, y }: Camera): [number, number] {
  return [originX + x / units, Math.atan(Math.sinh((originY - y / units) * rad)) / rad]
}

export function overview(data: MapData, size: Size, requested: Camera) {
  const camera = constrain(size, requested)
  const { width, height } = size
  const scale = fitScale(size) * 2 ** camera.zoomDelta
  const left = camera.x - width / (2 * scale)
  const top = camera.y - height / (2 * scale)
  const points = Object.fromEntries(
    data.areas.map(({ id, point }) => [
      id,
      { x: (point.x - left) * scale, y: (point.y - top) * scale },
    ]),
  )
  return {
    width,
    height,
    points,
    zoomDelta: camera.zoomDelta,
    viewBox: [left, top, width / scale, height / scale].join(' '),
  }
}

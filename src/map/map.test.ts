import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { MIN_SALES, neighborhoods } from '../data/boston'
import { layoutLabels } from './labels'
import { center, type Districts, home, move, overview, prepareMap, reveal } from './overview'
import { bounds, fitPadding } from './style'

const districts: Districts = JSON.parse(
  readFileSync(new URL('../../public/geo/neighborhoods.geojson', import.meta.url), 'utf8'),
)
const context = JSON.parse(
  readFileSync(new URL('../../public/geo/context.geojson', import.meta.url), 'utf8'),
)
const data = prepareMap(districts, context)
const ids = neighborhoods.filter((row) => row.sales >= MIN_SALES).map((row) => row.id)

it('joins every sales row to one polygon with an anchor inside the Boston viewport', () => {
  expect(districts.features.map((f) => f.properties.id).sort()).toEqual(
    neighborhoods.map((n) => n.id).sort(),
  )
  const [[west, south], [east, north]] = bounds
  for (const { properties, geometry } of districts.features) {
    expect(['Polygon', 'MultiPolygon']).toContain(geometry.type)
    const [lng, lat] = properties.anchor
    expect(lng).toBeGreaterThan(west)
    expect(lng).toBeLessThan(east)
    expect(lat).toBeGreaterThan(south)
    expect(lat).toBeLessThan(north)
  }
})

// Project the checked-in points at the initial fit, independent of WebGL.
function project(width: number, height: number) {
  const [[west, south], [east, north]] = bounds
  const y = (lat: number) => (180 * Math.asinh(Math.tan((lat * Math.PI) / 180))) / Math.PI
  const scale = Math.min(
    (width - 2 * fitPadding) / (east - west),
    (height - 2 * fitPadding) / (y(north) - y(south)),
  )
  const points = Object.fromEntries(
    districts.features.map(
      ({
        properties: {
          id,
          anchor: [lng, lat],
        },
      }) => [
        id,
        {
          x: width / 2 + (lng - (west + east) / 2) * scale,
          y: height / 2 + ((y(north) + y(south)) / 2 - y(lat)) * scale,
        },
      ],
    ),
  )
  return { width, height, points, zoomDelta: 0 }
}

it.each([
  [298, 318],
  [298, 324],
  [320, 320],
  [365, 372],
  [390, 320],
  [412, 436],
  [510, 390],
  [670, 430],
  [738, 436],
  [768, 445],
])('fits all payments and change markers at %i × %i for every selection', (width, height) => {
  const view = project(width, height)
  const compact = width < 510 || height < 390
  const controls = { left: width - (compact ? 44 : 52), top: height - (compact ? 112 : 128) }
  for (const { id: selected } of neighborhoods) {
    const placements = layoutLabels(view, ids, selected)
    const expected = [...new Set([...ids, selected])]
    expect(placements.map((p) => p.id).sort()).toEqual(expected.sort())
    for (const { id, rect } of placements) {
      const { left, right, top, bottom } = rect
      expect(left >= 0 && right <= width && top >= 0 && bottom <= height).toBe(true)
      expect(right <= controls.left || bottom <= controls.top).toBe(true)
      const collisions = placements.filter(
        ({ id: other, rect: r }) =>
          other !== id && left < r.right && right > r.left && top < r.bottom && bottom > r.top,
      )
      expect(collisions).toEqual([])
    }
  }
})

it.each([
  [320, 320],
  [390, 320],
  [670, 430],
])('keeps the initial anchors clear of the callouts at %i × %i', (width, height) => {
  const placements = layoutLabels(project(width, height), ids, 'dorchester')
  for (const {
    anchor: { x, y },
  } of placements) {
    const covered = placements.some(
      ({ rect }) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
    )
    expect(covered).toBe(false)
  }
})

it.each([
  [390, 320],
  [670, 430],
])('projects the same anchors in the SVG at %i × %i', (width, height) => {
  const initial = overview(data, { width, height }, home)
  for (const [id, expected] of Object.entries(project(width, height).points)) {
    expect(initial.points[id]?.x).toBeCloseTo(expected.x, 5)
    expect(initial.points[id]?.y).toBeCloseTo(expected.y, 5)
  }
})

it('rejects a map that cannot join all sales rows', () => {
  expect(() =>
    prepareMap({ ...districts, features: districts.features.slice(1) }, context),
  ).toThrow(/IDs disagree/)
})

it('keeps the first pinch centered on its focal point, including translation', () => {
  const size = { width: 390, height: 320 }
  const target = data.areas.find((a) => a.id === 'dorchester')
  if (!target) throw new Error('Missing Dorchester')
  const initial = overview(data, size, home).points[target.id]
  if (!initial) throw new Error('Missing anchor')
  const camera = move(
    size,
    home,
    12,
    -8,
    1.25,
    initial.x - size.width / 2,
    initial.y - size.height / 2,
  )
  const point = overview(data, size, camera).points[target.id]
  expect(point?.x).toBeCloseTo(initial.x + 12)
  expect(point?.y).toBeCloseTo(initial.y - 8)
  expect(move(size, camera, 0, 0, -10).zoomDelta).toBe(0)
})

it('limits a wide-screen pan to the visible part of the MapLibre bounds', () => {
  const size = { width: 760, height: 440 }
  const right = move(size, home, -90, 0, 0)
  expect(right).toEqual(move(size, home, -1200, 0, 0))
  expect(center(right)[0]).toBeGreaterThan(center(home)[0])
  const before = overview(data, size, home).points.dorchester
  const after = overview(data, size, right).points.dorchester
  if (!before || !after) throw new Error('Missing anchor')
  expect(before.x - after.x).toBeLessThan(25)
})

it('reveals an offscreen selection before the engine finishes loading', () => {
  const size = { width: 390, height: 320 }
  const camera = move(size, home, 0, 0, 2)
  const area = data.areas.find((a) => a.id === 'hyde-park')
  if (!area) throw new Error('Missing Hyde Park')
  const next = reveal(size, camera, area.point)
  expect(center(next)[0]).toBeCloseTo(area.anchor[0], 5)
  expect(center(next)[1]).toBeCloseTo(area.anchor[1], 5)
  expect(next.zoomDelta).toBe(camera.zoomDelta)
  expect(reveal(size, next, area.point)).toBe(next)
})

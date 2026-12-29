import { readFileSync } from 'node:fs'
import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import { expect, it } from 'vitest'
import { MIN_SALES, neighborhoods } from '../data/boston'
import { layoutLabels } from './labels'
import { bounds, fitPadding } from './style'

const districts: FeatureCollection<
  Polygon | MultiPolygon,
  { id: string; anchor: [number, number] }
> = JSON.parse(
  readFileSync(new URL('../../public/geo/neighborhoods.geojson', import.meta.url), 'utf8'),
)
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

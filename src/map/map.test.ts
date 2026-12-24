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
it.each([
  [298, 324],
  [365, 372],
  [412, 436],
  [738, 436],
])('places all 14 payments at %i × %i for every eligible selection', (width, height) => {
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
  for (const selected of ids) {
    const placements = layoutLabels({ width, height, points, zoomDelta: 0 }, ids, selected)
    expect(placements.map((p) => p.id).sort()).toEqual([...ids].sort())
  }
})

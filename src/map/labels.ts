// Callouts at the citywide scale keep the small central neighborhoods readable.
// Offsets shrink while zooming in. They never depend on payments or map colors.
const offsets: Record<string, [number, number]> = {
  allston: [-39, -26],
  'beacon-hill': [-56, -8],
  brighton: [-57, 16],
  charlestown: [-44, -33],
  dorchester: [61, 8],
  'east-boston': [57, -15],
  'hyde-park': [-22, 26],
  'jamaica-plain': [-66, -1],
  mattapan: [62, 31],
  roslindale: [-2, 36],
  roxbury: [-42, -8],
  'south-boston': [89, 19],
  'south-end': [67, -21],
  'west-roxbury': [-61, 4],
}

// Leave room beside the zoom controls and stack the three southwest callouts on small phones.
const narrowOffsets: typeof offsets = {
  ...offsets,
  'jamaica-plain': [-66, -13],
  'west-roxbury': [-61, -15],
  roslindale: [2, 33],
  roxbury: [-7, 2],
  dorchester: [30, 12],
  'south-boston': [89, 1],
  'south-end': [67, -32],
}
const adjustments = [0, ...[5, 10, 15, 20, 25, 30, 35, 40].flatMap((d) => [-d, d])]

type Point = { x: number; y: number }
type Rect = { left: number; top: number; right: number; bottom: number }
function overlaps(a: Rect, b: Rect) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

export type Viewport = {
  width: number
  height: number
  zoomDelta: number
  points: Record<string, Point>
}

export function layoutLabels(view: Viewport, ids: string[], selected: string) {
  const { width, height, points, zoomDelta } = view
  const positions = width < 350 ? narrowOffsets : offsets
  const compact = width < 510
  const scale = (compact ? 0.83 : 1) / 2 ** (zoomDelta * 0.8)
  const used: Rect[] = [{ left: width - 50, right: width, top: height - 135, bottom: height }]
  const placements = []

  for (const id of [selected, ...ids.filter((id) => id !== selected)]) {
    const anchor = points[id]
    if (!anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height) continue
    const [dx, dy] = positions[id] ?? [45, -22]
    const radius = (compact ? 3.05 : 3.65) * Math.max(id.length, 8) + (id === selected ? 14 : 6)
    const half = (id === selected ? 24 : 18) - (compact ? 2 : 0)
    const targetX = anchor.x + dx * scale
    const target = anchor.y + dy * scale
    findSpace: for (const shift of [0, -15, 15, -30, 30, -48, 48]) {
      const x = Math.min(width - radius - 4, Math.max(radius + 4, targetX + shift))
      for (const adjustment of adjustments) {
        const y = Math.min(height - half - 4, Math.max(half + 4, target + adjustment))
        const rect = { left: x - radius, right: x + radius, top: y - half, bottom: y + half }
        if (used.some((other) => overlaps(rect, other))) continue
        placements.push({ id, x, y, anchor })
        used.push(rect)
        break findSpace
      }
    }
  }
  return placements
}

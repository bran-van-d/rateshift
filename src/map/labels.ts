// Offsets from the actual MapLibre anchors at citywide scale, in CSS pixels.
// The central neighborhoods need separate callouts even on a wide screen.
const offsets: Record<string, [number, number, number, number]> = {
  // Desktop x, y and phone x, y
  allston: [-74, -36, -35, -55],
  'beacon-hill': [-61, -32, -36, -27],
  brighton: [-79, -9, -58, -23],
  charlestown: [-66, -30, -35, -29],
  dorchester: [92, -1, 77, 2],
  'east-boston': [76, -5, 52, -18],
  'hyde-park': [-32, 45, -31, 37],
  'jamaica-plain': [-110, -25, -87, -22],
  mattapan: [71, 53, 61, 50],
  roslindale: [0, 36, -3, 26],
  roxbury: [-51, -12, -36, -23],
  'south-boston': [109, 12, 82, 10],
  'south-end': [78, -25, 63, -26],
  'west-roxbury': [-78, -6, -47, -24],
}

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

// If the preferred spot is taken, the nearest free position is flush with
// an edge of another label or the controls. Check those positions directly.
function place(
  { width, height }: Viewport,
  { x, y }: Point,
  { left, right, half }: { left: number; right: number; half: number },
  occupied: Rect[],
) {
  let best: (Point & { rect: Rect }) | undefined
  let distance = Number.POSITIVE_INFINITY
  const xs = [x, ...occupied.flatMap((r) => [r.right + left, r.left - right])]
  const ys = [y, ...occupied.flatMap((r) => [r.bottom + half, r.top - half])]
  for (const tx of xs) {
    const cx = Math.min(width - right - 3, Math.max(left + 3, tx))
    for (const ty of ys) {
      const cy = Math.min(height - half - 3, Math.max(half + 3, ty))
      const d2 = (cx - x) ** 2 + (cy - y) ** 2
      if (d2 >= distance) continue
      const rect = { left: cx - left, right: cx + right, top: cy - half, bottom: cy + half }
      if (occupied.some((other) => overlaps(rect, other))) continue
      best = { x: cx, y: cy, rect }
      if (d2 === 0) return best
      distance = d2
    }
  }
  return best
}

export function layoutLabels(view: Viewport, ids: string[], selected: string) {
  const { width, height, points, zoomDelta } = view
  const compact = width < 510 || height < 390
  const scale = 1 / 2 ** (zoomDelta * 0.8)
  const controls = {
    left: width - (compact ? 46 : 54),
    top: height - (compact ? 114 : 130),
    right: width,
    bottom: height,
  }
  const occupied = [controls]
  const placements = []

  for (const id of [selected, ...ids.filter((id) => id !== selected)]) {
    const anchor = points[id]
    if (!anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height) continue
    const [dx, dy, phoneX, phoneY] = offsets[id] ?? [52, -30, 40, -30]
    const target = {
      x: anchor.x + (compact ? phoneX : dx) * scale,
      y: anchor.y + (compact ? phoneY : dy) * scale,
    }

    // Reserve the widest payment (including cents), name and change marker.
    const active = id === selected
    const text = Math.max(compact ? 34 : 42, id.length * (compact ? 3 : 3.5))
    const left = text + (compact ? 18 : 22)
    const right = text + (compact ? 4 : 6) + (active ? 5 : 0)
    const half = (compact ? 16 : 21) + (active ? 4 : 0)
    const position = place(view, target, { left, right, half }, occupied)
    if (position) {
      placements.push({ id, ...position, anchor })
      occupied.push(position.rect)
    }
  }
  return placements
}

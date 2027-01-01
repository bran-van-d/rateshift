import { strict as assert } from 'node:assert'
import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const dist = new URL('../dist/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')
const files = (dir) => readdirSync(new URL(dir, dist)).map((name) => dir + name)
const code = files('assets/').filter((name) => /\.(css|js)$/.test(name))
const engine = code.filter((name) => name.startsWith('assets/maplibre-gl-'))
const app = code.filter((name) => !engine.includes(name))

// The vendor file is already bundled upstream, so it has its own transfer budget.
assert.equal(
  engine.filter((name) => name.endsWith('.js')).length,
  1,
  'Expected one MapLibre script',
)
assert(!engine.some((name) => html.includes(name)), 'MapLibre must stay out of the initial HTML')
assert(
  app.some((name) => name.endsWith('.js') && html.includes(name)),
  'Missing application entry',
)

function budget(label, assets, limit) {
  const bytes = assets.reduce(
    (sum, name) => sum + gzipSync(readFileSync(new URL(name, dist))).length,
    0,
  )
  console.log(`${label}: ${(bytes / 1000).toFixed(1)} / ${limit / 1000} kB gzip`)
  assert(bytes <= limit, `${label} exceeds the transfer budget`)
}
budget('App JS and CSS', app, 100_000)
budget('Map data', files('geo/'), 85_000)
budget('On-demand MapLibre JS and CSS', engine, 300_000)

// Preserve the actual notice text for each package we distribute, including fonts.
const notices = readFileSync(new URL('third-party-notices.txt', dist), 'utf8')
const { dependencies } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
for (const name of [...Object.keys(dependencies), 'scheduler']) {
  const file = name === 'maplibre-gl' ? 'LICENSE.txt' : 'LICENSE'
  const license = readFileSync(new URL(`../node_modules/${name}/${file}`, import.meta.url), 'utf8')
  assert(notices.includes(license.trim()), `Missing license text for ${name}`)
}

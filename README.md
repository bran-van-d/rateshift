# RateShift

How much would a change in mortgage rates move your monthly payment? RateShift holds Boston’s historical single-family sale prices fixed so you can try different rates against a budget.

## Run locally

Use Node.js 24 and npm. No environment variables or API keys are required.

```sh
git clone https://github.com/bran-van-d/rateshift.git
cd rateshift
npm ci
npm run dev
```

Open the local URL Vite prints. Use `npm run dev -- --port 5175` to choose a different port.

## Compare two rates in Boston

Start in Dorchester with both rates at **7.00%** and a **$4,000** monthly budget. Choose **Compare with 3.25%**. The pinned rate stays at 7.00% while the test rate changes. Both use the same median price, 20% down and a 30-year fixed loan.

- **Monthly change** compares the two payments. At 3.25%, Dorchester costs **$1,472.62 less per month** than at 7.00%.
- **Budget gap** compares the test payment with your target. That same $2,785.32 payment is **$1,214.68 under budget**.

The slider, presets, direct entry and highest-fitting-rate shortcut adjust the test rate. **Pin test rate** makes it the new baseline. Reset restores both rates to 7.00% and the budget to $4,000, keeping your neighborhood selected.

### Which neighborhoods changed?

At 7.00%, four of 14 eligible medians fit. At 3.25%, **10 of 14** fit. Open **+6 vs 7.00%** to see the six that entered the budget as the rate fell, in order.

| Neighborhood | Highest rate within budget |
| --- | ---: |
| Dorchester | 6.39% |
| Roslindale | 6.35% |
| West Roxbury | 5.61% |
| Allston | 5.41% |
| Brighton | 5.06% |
| South Boston | 3.97% |

Select a row to compare its payments. Return to the map with the same selection and zoom. Pin 3.25% and raise the test rate to 7.00% to see those six leave in reverse order. When no medians cross the budget, the count-change button disappears.

Map colors distinguish **entered (+)**, **left (−)**, **within** at both rates and **over** at both rates. The 11 **sparse** neighborhoods with fewer than 10 sales appear in gray. The full list includes all 25 areas, showing sales counts for sparse areas without estimating payments or counting them toward the budget total.

On phones, adjust the rate above the map and expand the selected neighborhood’s sheet for details. If WebGL or the map files are unavailable, use the interactive list.

### Check the threshold in Dorchester

Dorchester had a median price of **$800,000 across 90 sales** recorded January 1 through December 5, 2025. With 20% down, the 30-year fixed loan is $640,000. Keep the budget at $4,000 and select the highest rate within budget. Press the slider’s right arrow once to see the boundary.

| Rate | Monthly principal and interest | Against $4,000 |
| ---: | ---: | ---: |
| 3.25% | $2,785.32 | $1,214.68 under |
| 6.39% | $3,999.05 | $0.95 under |
| 6.40% | $4,003.24 | $3.24 over |
| 7.00% | $4,257.94 | $257.94 over |

Rates are hypothetical. Payments exclude property tax, homeowners insurance, mortgage insurance and association dues.

Payments are rounded to cents before comparison. An exact match counts as within budget. Map labels show cents when whole dollars would imply a false match or change the budget status. The list and calculator show cents throughout.

Enter rates from 0% to 12% with up to two decimal places and budgets from $1 to $100,000 in whole dollars. If an entry is invalid, pressing Enter or leaving the field restores the original value and explains the error. Escape cancels an edit silently.

## Development

| Command | Purpose |
| --- | --- |
| `npm run check` | Run Biome, Vitest, strict TypeScript, a production build and size checks |
| `npm run test:watch` | Rerun tests while editing |
| `npm run format` | Format and apply safe Biome fixes |
| `npm run check:size` | Check gzip budgets against an existing production build |
| `npm run preview` | Serve the built `dist/` directory |

The React app lives in [src/App.tsx](src/App.tsx). [Mortgage calculations](src/domain/mortgage.ts) use integer cents and basis points. The [sales table](src/data/boston.ts) contains all 753 sales in aggregate, with the reporting period and source. [Scenario calculations](src/domain/explore.ts) feed both the [list](src/ResultsList.tsx) and the [Boston map](src/map/BostonMap.tsx).

### Map loading and performance

The opening [SVG map](src/map/OverviewMap.tsx) draws from two [local GeoJSON files](public/geo/). Visitors can compare rates, select neighborhoods and use the list without downloading MapLibre or starting WebGL. The first pan or zoom loads [MapLibre GL](src/map/useMapLibre.ts) and its styles from the same origin. The SVG responds while they load. Both renderers use the same boundaries, camera limits, colors and payment labels.

Vite fingerprints MapLibre's standalone distribution, which includes the worker. [Size checks](scripts/check-size.mjs) cap gzipped application JS and CSS at 100 kB, geography at 85 kB and deferred MapLibre JS and CSS at 300 kB. [Vercel caching](vercel.json) applies a one-year immutable policy only to fingerprinted files under `/assets/`. Keep unversioned files outside that directory.

To check the request sequence, run `npm run check` and `npm run preview`, then open the browser's Network panel with caching disabled. Reload, compare rates and select a district. Each GeoJSON file should load once. The first zoom should request the MapLibre script and stylesheet. Subsequent edits should reuse the canvas and data. Test with throttling to check the initial drag, pinch and keyboard focus transfer.

[Map preparation](scripts/geo/README.md) is optional and separate from the frontend build.

## Roadmap

See the [V1 plan and acceptance tests](docs/RateShift-V1-Plan.md).

- [x] Calculate the monthly payment and highest fitting rate for Dorchester.
- [x] Validate Boston’s sales counts and medians. Synchronize the map, list, selection and budget.
- [x] Compare a test rate with a pinned rate and explore which medians crossed the budget.
- [ ] Add editable down payments, neighborhood search and shareable scenarios.
- [ ] Test with buyers and iterate on phone and keyboard interactions.

**V1 uses historical sales only.** Weekly Greater Boston listings through RentCast are a deferred V2 idea. Revisit that decision after V1 is solid. This repository requires no listing service or background jobs.

## Sources

- [City of Boston, Table 16, page 283](https://content.boston.gov/sites/default/files/file/2026/08/2026_CityofBoston_OS.pdf#page=283) — Mayor’s Office of Housing using Warren Group data. The 2025 column ends on December 5.
- The local map uses simplified [Boston neighborhood boundaries](https://gis.bostonplans.org/hosting/rest/services/Hosted/Boston_Neighborhood_Boundaries/FeatureServer/5), [Boston open space](https://gisportal.boston.gov/arcgis/rest/services/EnvironmentEnergy/OpenData/MapServer/7), [MassGIS municipal boundaries](https://www.mass.gov/info-details/massgis-data-municipalities) and [Census TIGER/Line roads and water](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html). It provides geographic context only.

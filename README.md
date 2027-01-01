# RateShift

[**Try RateShift**](https://rateshift-azure.vercel.app/) · [Engineering story](https://bvandyck.com/#rateshift) · [Data sources](docs/data.md)

How many Boston neighborhoods fit the same monthly budget when mortgage rates change? Try **3.25%** against the pinned **7%**. At $4,000 a month for principal and interest, the number of neighborhood medians within budget rises from **4 to 10 out of 14**.

RateShift uses historical single-family sales, a 20% down payment and a 30-year fixed loan. The comparison holds the sale prices constant. Taxes, insurance and association dues are excluded.

[![The RateShift map highlights six additional neighborhoods. The selected Dorchester median costs $1,472.62 less per month at the lower rate.](docs/comparison.png)](https://rateshift-azure.vercel.app/)

## Why the first pan jumped 69 pixels

All six newly affordable medians fit on the opening map. I made that first view an interactive SVG so visitors can adjust rates and choose a neighborhood while MapLibre stays off the network. The first pan or zoom starts loading WebGL.

On a slow connection, one right-arrow press moved the SVG 90 pixels. When MapLibre took over, the map jumped back 69 pixels. The SVG limited the camera center, while MapLibre kept the entire viewport inside its bounds. I [matched the camera constraints](src/map/overview.ts) and [transfer the camera and keyboard focus](src/map/BostonMap.tsx) after the first gesture ends.

| Local mobile benchmark | Eager MapLibre | SVG first |
| --- | ---: | ---: |
| Initial transfer | 482 kB | 203 kB |
| All 14 payment labels visible | 1.68 s | 0.89 s |
| Total transfer after zoom | 482 kB | 491 kB |

The initial download fell **58%**. Visitors who zoom pay an extra 9 kB, and both renderers need to agree on positioning. These are historical measurements of [the original comparison](https://github.com/bran-van-d/rateshift/compare/afe8c23...40681c6). Medians of three cold Chrome loads per production build at 390 × 844, 4 Mbps, 80 ms latency and 4× CPU throttling. Transfer counts compressed response bodies.

[The browser tests](tests/rateshift.pw.ts) hold the MapLibre response, move the SVG, then release the response. They require the same map point to move less than two CSS pixels across the switch. To reproduce the keyboard case, run the checks below.

## Run locally

Use Node.js 24 and npm. No environment variables or API keys are required.

```sh
git clone https://github.com/bran-van-d/rateshift.git
cd rateshift
npm ci
npm run dev
```

Open the local URL Vite prints. Use `npm run dev -- --port 5175` to choose a different port.

### Verify the build and browser behavior

```sh
npm run check
npx playwright install chromium
npm run test:browser
# Run just the original keyboard regression
npm run test:browser -- --grep "arrow"
```

The browser suite serves the production build on a local port, with desktop and emulated phone layouts. On a new Linux runner, use `npx playwright install --with-deps chromium` as in [CI](.github/workflows/ci.yml).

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
| `npm run check:size` | Check gzip budgets and third-party notices in an existing build |
| `npm run preview` | Serve the built `dist/` directory |

The React app lives in [src/App.tsx](src/App.tsx). [Mortgage calculations](src/domain/mortgage.ts) use integer cents and basis points. The [sales table](src/data/boston.ts) contains all 753 sales in aggregate, with the reporting period and source. [Scenario calculations](src/domain/explore.ts) feed both the [list](src/ResultsList.tsx) and the [Boston map](src/map/BostonMap.tsx).

### Map loading and performance

The opening [SVG map](src/map/OverviewMap.tsx) draws from two [local GeoJSON files](public/geo/). Visitors can compare rates, select neighborhoods and use the list without downloading MapLibre or starting WebGL. The first pan or zoom loads [MapLibre GL](src/map/useMapLibre.ts) and its styles from the same origin. The SVG responds while they load. Both renderers use the same boundaries, camera limits, colors and payment labels.

Vite fingerprints MapLibre's standalone distribution, which includes the worker. [Size checks](scripts/check-size.mjs) cap gzipped application JS and CSS at 100 kB, geography at 85 kB and deferred MapLibre JS and CSS at 300 kB. [Vercel caching](vercel.json) applies a one-year immutable policy only to fingerprinted files under `/assets/`. Keep unversioned files outside that directory.

To check the request sequence, run `npm run check` and `npm run preview`, then open the browser's Network panel with caching disabled. Reload, compare rates and select a district. Each GeoJSON file should load once. The first zoom should request the MapLibre script and stylesheet. Subsequent edits should reuse the canvas and data. Test with throttling to check the initial drag, pinch and keyboard focus transfer.

[Map preparation](scripts/geo/README.md) is optional and separate from the frontend build.

## Roadmap

The [original design plan](docs/RateShift-V1-Plan.md) records early assumptions and alternatives. Current progress is tracked below.

- [x] Calculate the monthly payment and highest fitting rate for Dorchester.
- [x] Validate Boston’s sales counts and medians. Synchronize the map, list, selection and budget.
- [x] Compare a test rate with a pinned rate and explore which medians crossed the budget.
- [ ] Add editable down payments, neighborhood search and shareable scenarios.
- [ ] Test with buyers and iterate on phone and keyboard interactions.

**V1 uses historical sales only.** Weekly Greater Boston listings through RentCast are a deferred V2 idea. Revisit that decision after V1 is solid. This repository requires no listing service or background jobs.

## Sources and rights

See [data provenance](docs/data.md) for the source table, map layers and transformations. Vite generates [third-party notices](https://rateshift-azure.vercel.app/third-party-notices.txt) from installed packages at build time.

[Copyright © 2026 Brandon Van Dyck. All rights reserved.](COPYRIGHT.md) Published for portfolio review. Third-party materials retain their own terms.

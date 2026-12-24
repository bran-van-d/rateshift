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

## Try Dorchester

The starter uses a median price of **$800,000 across 90 sales** recorded January 1 through December 5, 2025. With 20% down, the 30-year fixed loan is $640,000. Keep the budget at $4,000 and select the highest rate within budget. Press the slider’s right arrow once to see the boundary.

| Rate | Monthly principal and interest | Against $4,000 |
| ---: | ---: | ---: |
| 3.25% | $2,785.32 | $1,214.68 under |
| 6.39% | $3,999.05 | $0.95 under |
| 6.40% | $4,003.24 | $3.24 over |
| 7.00% | $4,257.94 | $257.94 over |

Rates are hypothetical. Payments exclude property tax, homeowners insurance, mortgage insurance and association dues.

## Development

| Command | Purpose |
| --- | --- |
| `npm run check` | Run Biome, Vitest, strict TypeScript and a production build |
| `npm run test:watch` | Rerun tests while editing |
| `npm run format` | Format and apply safe Biome fixes |
| `npm run preview` | Serve the built `dist/` directory |

The React app lives in [src/App.tsx](src/App.tsx). [Mortgage calculations](src/domain/mortgage.ts) use integer cents and basis points. The [historical record](src/data/dorchester.ts) includes its reporting period and source. The map is a static neighborhood illustration with a payment marker and budget-based shading. The build produces a static site in `dist/`.

## Roadmap

See the [V1 plan and acceptance tests](docs/RateShift-V1-Plan.md).

1. **Dorchester starter** — calculate a payment and find the highest rate that fits.
2. **Next up** — add the Boston list and validate all 14 eligible medians.
3. Build the interactive neighborhood map and synchronize it with the list.
4. Add comparison, search and sharing.
5. Test with buyers and iterate on mobile and keyboard interactions.

**V1 uses historical sales only.** Weekly Greater Boston listings through RentCast are a deferred V2 idea. Revisit that decision after V1 is solid. This repository requires no listing service or background jobs.

## Sources

- [City of Boston, Table 16, page 283](https://content.boston.gov/sites/default/files/file/2026/08/2026_CityofBoston_OS.pdf#page=283) — Mayor’s Office of Housing using Warren Group data. The 2025 column ends on December 5.
- The local illustration uses simplified [Boston neighborhood boundaries](https://gis.bostonplans.org/hosting/rest/services/Hosted/Boston_Neighborhood_Boundaries/FeatureServer/5), [Boston open space](https://gisportal.boston.gov/arcgis/rest/services/EnvironmentEnergy/OpenData/MapServer/7), [MassGIS municipal boundaries](https://www.mass.gov/info-details/massgis-data-municipalities) and [Census TIGER/Line roads and water](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html). It provides geographic context only.

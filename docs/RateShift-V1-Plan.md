> **Historical design brief** · December 24, 2026
>
> This document records the initial design and possible future work. The shipped version uses historical sales, a fixed down payment and an interactive SVG before MapLibre loads. See the [current implementation and tests](../README.md) and [source notes](data.md).

# RateShift | Frontend web app plan

**V1 build plan · Boston, Massachusetts · December 24, 2026**

**Which Boston neighborhoods fit my monthly budget at this rate?** RateShift lets a buyer move one slider and watch payments change across the map. V1 holds historical single-family sale prices fixed so the effect of the rate is easy to see.

**Build V1 only.** Start with historical Boston sales, try the map and list with buyers, and refine the experience. **V2 is on hold.** Revisit weekly Greater Boston listings through RentCast only after V1 works well and we decide to proceed.

## The first acceptance scenario

Open the historical map and select Dorchester. Its median was $800,000 across 90 single-family sales. With 20% down on a 30-year fixed loan, slide from 7% to 3.25%. At a $4,000 monthly target, the number of neighborhood medians that fit grows from 4 of 14 to 10 of 14.

Payments include principal and interest only. The **West Roxbury listings** tab in the original prototype is a dated illustration. Keep its eight prices for calculation tests. The V1 app opens directly on historical sales and makes no claims about which homes are available.

The [City of Boston’s Table 16](https://content.boston.gov/sites/default/files/file/2026/08/2026_CityofBoston_OS.pdf#page=283) covers single-family sales recorded January 1 through December 5, 2025. Fourteen neighborhoods had at least ten sales. The prototype also uses [eight West Roxbury asking prices](https://www.redfin.com/neighborhood/3036/MA/Boston/West-Roxbury) and a [Freddie Mac weekly average](https://www.freddiemac.com/pmms), both checked December 24, 2026.

## How to use this plan

- For product scope, start with [what ships first](#what-ships-first) and [the calculation](#the-calculation-buyers-can-verify).
- For sequencing and estimates, jump to the [build sequence](#build-sequence).
- For implementation, use the [engineering guide](#engineering-guide) and [regression fixtures](#regression-fixtures).
- For the first coding session, start with [pull request 1](#pull-requests-and-exit-tests).
- The [V2 proposal](#v2-proposal) is for a later decision. The V1 checklist ends at pull request 5.

## What ships first

**V1 uses a static dataset.** Show the sales period and property type beside the map and list. Keep the selected neighborhood, budget, down payment, rate and comparison when switching between them. V1 needs no listing credentials, server job or paid data service.

| V1 view | What the buyer sees |
| --- | --- |
| Map | A payment for each eligible neighborhood at its historical median price. Select an area to see the sale count and reporting period. |
| List | The same neighborhoods, payments and budget gaps in a keyboard-accessible list. Show why an area has no estimate. |

Count neighborhoods whose medians fit the target. An affordable median does not guarantee a home is available at that price today. Panning and zooming never change the count.

### The first minute

1. **Start in Boston.** Show the map immediately, with Dorchester selected, 7.00% as the example rate, 20% down and a $4,000 monthly principal-and-interest target. Skip sign-in and location prompts.
2. **Move the rate.** Keep the selected location and map position still. Update payment labels, color, count and budget difference together. Offer 3.25% and 7.00% shortcuts and precise entry. Label both shortcuts as scenarios.
3. **Inspect a neighborhood.** Select a map region or list row. Show the median price, sales count, period and highest rate that meets the target. Describe any missing or sparse data.
4. **Compare rates.** Keep the median price, cash down and loan amount visible. Show the monthly difference from the pinned comparison and the gap to the budget. Let the buyer try the highest rate that fits.
5. **Try a different area or share.** Search the local neighborhood list. “Copy scenario” previews exactly which numbers will be shared. Back returns to the previous selection and map position.

### Keep the look of the demo

The map is the first screen. Keep the warm paper background, dark pine controls, restrained street detail and large monthly dollar labels. Give the selected neighborhood a strong outline and keep its label above the others. Use tabular figures so numbers stay aligned while changing.

**Desktop.** Give the map roughly two-thirds of the width. Keep the scenario controls, result count and selected detail visible in a side panel. A Map/List switch changes the results surface while the controls stay put.

**Phone.** Keep the rate and budget above the map. A bottom sheet starts with the selection, payment and budget gap. Tap to expand the breakdown, then collapse to the same neighborhood. Give the sheet and map explicit buttons for every gesture. Keep the selected location clear of the sheet and the keyboard.

**Everyone gets the same answer.** Provide a labeled slider, a numeric input, buttons for exact steps, a keyboard-operable list and visible focus. When the user finishes dragging, announce the payment and fit count once. Aim for 44-pixel touch targets and respect reduced motion. Test at 320 CSS pixels, at 200% zoom and with VoiceOver. Use [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/) as the accessibility target.

## What makes the colors meaningful

Each neighborhood’s estimated payment changes by the same factor when the term and down-payment percentage are fixed. A map based on rank would barely change. Instead, compare each payment to the buyer’s target. Keep those cutoffs fixed throughout a rate drag.

| Monthly payment relative to target | At a $4,000 target | Map treatment |
| --- | --- | --- |
| Up to 75% | Up to $3,000 | Deep teal |
| Above 75% through 100% | Up to $4,000 | Mint |
| Above 100% through 125% | Up to $5,000 | Apricot |
| Above 125% | Over $5,000 | Coral |
| Insufficient sales or missing price | Excluded from count | Gray with reason |

Use dollar labels and plain “under” or “over” text alongside color. Show the legend in dollars for the chosen budget. Hide medians based on fewer than ten sales and show the sample size instead. Ten is a design choice to reduce the influence of a handful of transactions. Keep distinct labels for a sparse sample, missing data and a search with no matches.

### The calculation buyers can verify

The budget covers **principal and interest only**. State that property taxes, homeowners insurance, mortgage insurance and association dues are excluded wherever a user sets the target or sees a result. When the down payment is below 20%, highlight possible mortgage insurance. “Fits” refers only to the entered target. See the [CFPB payment breakdown](https://www.consumerfinance.gov/ask-cfpb/on-a-mortgage-whats-the-difference-between-my-principal-and-interest-payment-and-my-total-monthly-payment-en-1941/).

Use a 30-year fixed loan. Allow a rate from 0% to 12% in 0.01 percentage point steps, a positive monthly target and a down payment from 0% to 99% in whole percentage points. Show the dollar down payment for each selection. Keep a comparison rate pinned at 7% initially and let the buyer replace it explicitly. Both scenarios always use the same price, term and down payment.

For Dorchester’s $800,000 median, 20% down means $160,000 in cash and a $640,000 loan. Use these numbers as V1 release tests.

| Annual rate | Monthly principal and interest | Against $4,000 |
| ---: | ---: | ---: |
| 7.00% | $4,257.94 | $257.94 over |
| 6.40% | $4,003.24 | $3.24 over |
| **6.39%** | **$3,999.05** | **$0.95 under** |
| 3.25% | $2,785.32 | $1,214.68 under |

The threshold is the highest hundredth of a percentage point that still fits. Test both adjacent rates. Handle a loan that exceeds the target even with zero interest, one that fits only at zero and one that still fits at the top of the tested range. Never present a threshold as a lender offer or a prediction.

## How the frontend works

Use a standalone **React, strict TypeScript and Vite** project. Serve a static build on Vercel and link it from the portfolio. Use CSS Modules and shared color, space and type variables. Keep the projection from loan inputs to results in plain TypeScript so the same functions drive the map, list and tests.

| Module | Responsibility |
| --- | --- |
| Scenario controls | Own valid inputs in a reducer. Keep incomplete text edits local until valid. |
| Mortgage calculations | Compute the monthly factor once, then the payment, budget gap and color for each price. Solve the threshold only for the selection. |
| Results and selection | Use stable IDs and one result set for the count, list, map and detail. Preserve selection across rate changes. |
| Map adapter | Create one MapLibre instance. Load fixed geometry, control the camera and reuse visible price labels. Clean up on unmount. |
| Historical data | Validate local sales files and join them to neighborhood boundaries by stable ID. Retain source and reporting dates. |

**While dragging**, use the latest input once per animation frame. Update values and styling without rebuilding the map or reloading sales data. Keep the list in a stable order. Recompute the threshold when price, target, down payment or term changes. Moving the rate alone cannot change the threshold.

**On a slow connection**, render the controls and list before the map finishes loading. If WebGL fails, preserve the complete list, search, detail and comparison experience.

### V1 data and costs

**Map.** Start with [Boston planning boundaries](https://gis.bostonplans.org/hosting/rest/services/Hosted/Boston_Neighborhood_Boundaries/FeatureServer/5), [Census roads and water](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html) and [MassGIS municipalities](https://www.mass.gov/info-details/massgis-data-municipalities). Clip and simplify them during the build. Style them in [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/guides/large-data/). This keeps the first map independent of a paid tile service.

**Sales.** Retain the exact cutoff and housing type from Table 16. Keep a source manifest and verify reuse before shipping published figures. For future periods, evaluate [MassGIS sales reports](https://www.mass.gov/info-details/massgis-data-property-tax-parcels) separately. Preserve each period as its own version.

**Examples.** Keep the West Roxbury asking prices in the private prototype and anonymized test cases. Exclude them from the historical sales table, the public map and the counts.

**V1 has no listing fees.** Build and evaluate the app using local files. Keep provider setup, subscriptions and refresh infrastructure out of the V1 backlog.

**Rates.** Keep manual entry and the two example rates. Link to the [Freddie Mac survey](https://www.freddiemac.com/pmms) for reference. The slider applies a hypothetical rate to historical prices. The date on the sales table describes when the homes sold.

### Empty states and privacy

- **No medians within budget.** Keep the map and estimates visible. Show the closest gap and let the buyer change the target. “0 of 14 fit” means every eligible median exceeds the target.
- **No search matches.** Offer to clear the query and return to the full Boston list without changing the buyer’s loan assumptions.
- **Missing or incomplete data.** Distinguish an unreported median from a sample below ten sales. If the map fails, use the list. If the sales file fails, offer a retry and avoid showing a misleading zero.
- **A shared selection is missing.** Preserve valid scenario inputs, explain which neighborhood or period could not be restored and offer the Boston list.
- **Private inputs.** Keep edits in memory by default. Share only on request. Omit street addresses, precise device location and budget data from analytics. No income or credit score is required.

## Build sequence

These five milestones cover V1 for one experienced frontend engineer. Estimates include testing and polish.

| V1 milestone | Hours | Ready when |
| --- | ---: | --- |
| 1. Dorchester | 3–5 | The median fits at 6.39% and exceeds the target at 6.40%. Payments match to the cent. |
| 2. Boston list | 5–8 | One slider updates the selected area and all 14 eligible medians. Going from 7% to 3.25% changes the count from 4 to 10. |
| 3. Boston map | 8–12 | The map and list agree on payment, selection, count and sparse areas. Both show the sales period. |
| 4. Explore and compare | 7–10 | Neighborhood search, the phone sheet, comparison, Back and sharing preserve the scenario. |
| 5. Test and iterate | 6–9 | Refine the preview after usability sessions. Check keyboard, screen reader, mobile, performance and map failure behavior. |

**V1 should take about 29–44 focused hours.** Allow more time for exploration if testing reveals confusion. Finishing these milestones does not start V2.

### When V1 is solid

- [ ] A first-time visitor can find a neighborhood’s highest fitting rate, identify the sales period and explain what the monthly estimate excludes.
- [ ] At 6.40%, four of 14 medians fit. At 6.39%, five fit. Dorchester’s color, payment and the count change together. The comparison stays pinned.
- [ ] The complete interaction works by keyboard and with the map disabled. Mobile controls remain reachable above the on-screen keyboard.
- [ ] The slider makes zero network requests while dragging. The 95th percentile time from input to visible update is under 50 ms on the documented test device.
- [ ] The app works with historical files alone. The interface makes clear that the figures describe past sales and hypothetical monthly payments.
- [ ] A production preview passes automated tests and a real iPhone Safari check. The portfolio write-up includes measurements, a short demo and the tradeoffs behind the map design.

### What to explore in V1

Watch someone find a neighborhood that crosses their budget when the rate changes. Can they explain what the color means, what the price represents and which costs are excluded? Try clearer labels, a different comparison or a simpler phone layout. Retest the changes before deciding what to build next.

**First pull request.** Render Dorchester’s dated median, one rate control, one budget field and the highest fitting rate. Check the 6.39% and 6.40% payments to the cent before adding the rest of Boston.

## Engineering guide

### Start with the behavior

Every consumer uses the same calculation. The map handles positioning and gestures. It never computes a mortgage, decides whether a neighborhood median fits or serves as the list’s data source.

```mermaid
flowchart TD
    A[Historical Boston sales] --> C[Validate data and join areas]
    B[Neighborhood boundaries] --> C
    C --> D[Records by area and ID]
    E[Rate and budget controls] --> F[Scenario reducer]
    D --> G[Calculate results]
    F --> G
    G --> H[Map adapter]
    G --> I[Results list and count]
    G --> J[Selected neighborhood]
    K[Selected ID] --> H
    K --> I
    K --> J
```

The first implementation can mount one React root at `/`. Use Vite’s [static build](https://vite.dev/guide/build), strict TypeScript, React Testing Library, Vitest and Playwright. Keep this app in its own repository so map dependencies and releases stay independent of the portfolio. Pin versions at project setup and commit one lockfile.

| Suggested location | Owns |
| --- | --- |
| `src/domain/` | Types, amortization, threshold search, comparison and budget bands. No browser imports. |
| `src/data/` | Validate the local sales table, link area IDs to the boundary file and expose the reporting dates. |
| `src/explore/` | Reducer, URL parsing, selected IDs per view, derived projections and composition. |
| `src/map/` | MapLibre lifecycle, layer styles, features, label placement, viewport and focus behavior. |
| `src/ui/` | Range and currency fields, result rows, detail sheet, legend, date and status messages. |
| `scripts/geo/` | Reproducible clipping, geometry checks, source manifest and static asset build. |
| `tests/` | Pure calculation vectors, interaction tests, browser flows and a reproducible performance fixture. |

### Domain and data contract

Use integer cents and integer basis points for storage. A basis point is 0.01 percentage points. Store 7.00% as 700 and 20% down as 2000. Retain longitude first for GeoJSON. The names below describe the app’s own records.

```ts
type Scenario = {
  annualBps: number
  compareBps: number
  downBps: number
  budgetCents: number
  months: 360
}

type SaleArea = {
  kind: "median"
  id: string
  name: string
  boundaryId: string
  medianCents: number | null
  sales: number | null
  periodStart: string
  periodEnd: string
}

type Snapshot<T> = {
  schemaVersion: 1
  revision: string
  source: string
  coverageId: string
  asOf: string
  records: readonly T[]
}

type BostonSales = Snapshot<SaleArea>
```

Validate the source files with a runtime schema, such as Zod. Store sales periods as local calendar dates. Keep a revision ID with each published table so a shared result identifies its reporting period.

- **Median records.** Join normalized neighborhood names to a reviewed boundary ID dictionary. Reject duplicate IDs. Report any unmatched area before publishing. A count below ten suppresses the estimate. Missing records stay gray. Keep an unreported count distinct from zero.
- **Source changes.** Check the reporting period, expected row count and geographic joins before publishing a new revision. Review missing, duplicate or outlying values. Keep the previous release available for rollback.

### Mortgage engine

For every input event, compute one monthly multiplier for the selected rate and one for the comparison rate. Apply the same principal to both. Round principal and monthly payments to cents. Compare those cents to the budget. Whole-dollar labels are a display choice. When a difference would round away, display cents and the exact status.

The following reference functions assume validated parameters. Use integer prices up to $100 million so the principal calculation stays within safe integer limits. Reject NaN, infinite values and negative inputs. At 0% the installment is the principal divided by the term.

```ts
function principalCents(priceCents: number, downBps: number) {
  return Math.round(priceCents * (10_000 - downBps) / 10_000)
}

function monthlyFactor(annualBps: number, months = 360) {
  if (annualBps === 0) return 1 / months
  const r = annualBps / 120_000
  return r / -Math.expm1(-months * Math.log1p(r))
}

function paymentCents(principal: number, annualBps: number) {
  return annualBps === 0
    ? Math.round(principal / 360)
    : Math.round(principal * monthlyFactor(annualBps))
}

function highestFittingRate(principal: number, budgetCents: number) {
  if (paymentCents(principal, 0) > budgetCents) return null
  let low = 0
  let high = 1200
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (paymentCents(principal, mid) <= budgetCents) low = mid
    else high = mid - 1
  }
  return low
}
```

A null threshold means “Above target even at 0%.” Zero means “Fits only at 0% in this range.” For 1200 show “Fits through 12%, the highest rate tested.” All other results mean “Fits at X% or lower.” Expose a **Try this rate** button when the threshold exists. Preserve the comparison when the buyer uses it.

Keep the meaning of each difference explicit. `payment − budget` is the budget gap. `payment − comparisonPayment` is the monthly change from the pinned rate. A negative gap is under budget, a positive gap is over, and zero is exactly on target. For Dorchester’s $800,000 median at 20% down, changing 7.00% to 3.25% lowers the payment by $1,472.62 per month. Changing the down payment updates the loan and both scenarios together.

### Interaction and state

Keep three things separate. The reducer holds committed user choices. The data layer holds immutable source records and their reporting period. The map object holds ephemeral things such as camera position, hover and in-progress gestures. Derive the result count, bands, payments and selected record on demand. Avoid Effects that copy derived values between components.

| Event | Required behavior |
| --- | --- |
| Initial load | Restore a valid shared scenario or use the Boston defaults. Mount the list first. Reserve map space to prevent layout shifts. |
| Change rate | Update the thumb immediately. Render the latest value at most once per animation frame. Flush the final value on change, blur or pointer release. |
| Edit a number | Allow temporary empty text and decimal separators. Keep the last valid projection visible. Show a field-level error and the valid range on blur. Escape restores the previous value. |
| Adjust assumptions | Accept $1–$100,000 monthly in whole dollars and 0–99% down in 1% steps. Keep the term fixed. Edit the rate in hundredths with arrow keys, numeric input or step buttons. |
| Set comparison | Capture the current rate explicitly. Keep it fixed across selections and map/list switches. Reset restores 7.00% active and comparison, $4,000 target and 20% down. |
| Select a result | Set one ID, highlight the neighborhood on the map, highlight the row and show detail. Leave focus where the interaction started unless it opens a dialog. Escape or Close returns focus to the trigger or its nearest surviving parent. |
| Switch between map and list | Preserve assumptions, selected neighborhood, camera and scroll position. |
| Change area | Search locally within the supported geography. Commit an area on selection. Keep its name and count visible even when the user pans across its edge. |
| Load a shared scenario | Verify the data revision and neighborhood ID. Explain a missing record or period and offer the Boston list. |
| Lose WebGL or connectivity | Keep working results. Offer retry and a list. Show the reporting period, and never show a spinner over a still-usable calculator. |

**Navigation.** Push history on explicit view and neighborhood changes. Keep slider drags out of history. Store session-only inputs in memory or the current history state. The browser Back action restores selection and scroll without undoing each cent or rate step. Distinguish Back from Reset.

**Sharing.** Copy a versioned fragment only after the buyer sees a preview. For example, `/#v=1&view=map&data=bos-20251205&area=dorchester&rate=639&vs=700&down=2000&budget=4000` uses basis points and whole-dollar budget units. Parse keys against an allowlist, reject ambiguous values and fall back to safe defaults on invalid input. Use stable area IDs, strip the fragment after import and keep it out of telemetry. Anyone with the link can read its values. Show the date of the source data with the restored result.

**Coverage.** Search Boston neighborhood names locally. Narrow suggestions while typing, then select and center the neighborhood on confirmation. Keep the Boston-wide count visible. Offer a clear way to reset a search. No location permission is needed.

### Map rendering and performance

1. Build versioned, clipped layers for land, water, roads and sales boundaries in longitude/latitude. Simplify shared boundaries together. Check polygon validity, holes, label anchor containment and source attribution. Keep the original shape files outside the client bundle. The demo’s preprojected SVG paths are visual references. Generate new GeoJSON for an interactive camera.
2. Load MapLibre after the form and list. Create one map in a dedicated adapter with a stable container ref. In [Effect cleanup](https://react.dev/reference/react/useEffect), cancel animation frames and observers, unbind handlers and remove the map. Test mount, unmount and remount. Load new sources only when the data revision changes.
3. Color the small set of sales polygons with a data-driven paint expression or per-feature state keyed by stable IDs. Set hover and selection separately. Update a polygon’s band only when it changes. Keep the shapes and camera untouched during a drag.
4. Place each neighborhood label inside its polygon and prioritize the selected area when labels overlap. Make the same data available in the list at every zoom level. A rate change never moves labels to another neighborhood.
5. Reuse a bounded pool of price labels, starting at 50. Place them on map movement or resize, prioritize the selected neighborhood and suppress overlaps. Change text and status in place during a drag. Keep all results accessible through the list. Avoid attaching one React tree per feature.
6. Have one projection pass produce all band IDs, cents and counts. Apply it to the UI and the adapter using the same revision. Measure first. If results miss the performance target, profile label layout and redundant renders before adding a worker. Discard stale worker results by revision if a worker proves useful.

**Test conditions.** Use a production build at 390 × 844 and 1440 × 900. Record browser, hardware and throttling. Use the 14 eligible medians for the release check. A separate stress test can use 2,000 deterministic synthetic records without contacting a provider. Drag for ten seconds in each direction, repeat three times and inspect browser performance traces. Measure input to the next presented update, missed frames, long tasks, network calls and map mount count. A frame callback schedules work before paint. Confirm presentation using the trace.

**Targets.** Keep the primary controls and list useful within two seconds on the agreed mobile test profile, the slider’s 95th percentile visual response below 50 ms, and warm drags free of network requests or camera jumps. Watch [Core Web Vitals](https://web.dev/articles/vitals) at the 75th percentile where field data is sufficient. Aim for LCP at or below 2.5 s, INP at or below 200 ms and CLS at or below 0.1. Separate lab measurements from observed traffic.

### Historical dataset and rate inputs

**Static release.** Bundle a versioned area manifest, a validated sales table and local map layers. Credit sources in a “Data and assumptions” panel. For each asset, record its original URL, date accessed, covered period, terms, transformations and checksum. Preserve the December 5 cutoff in the interface. Keep the prototype’s individual asking prices and addresses out of the public release.

**Rate inputs.** Store the selected rate and pinned comparison locally. Label 3.25% and 7.00% as scenarios. Link to [Freddie Mac’s weekly survey](https://www.freddiemac.com/pmms) for context and let the buyer enter their own rate. No background rate feed is needed.

## Implementation checklist

### Regression fixtures

**Boston sales drive the V1 interface.** Use the 14 eligible neighborhood medians to test the public map and list. Keep the following anonymized prices from the original prototype as additional mortgage unit tests only. Use 20% down, 360 installments and a $4,000 target.

| Example | Price | Highest fitting rate |
| --- | ---: | ---: |
| E1 | $735,000 | 7.22% |
| E2 | $980,000 | 4.55% |
| E3 | $899,000 | 5.31% |
| E4 | $849,000 | 5.83% |
| E5 | $709,000 | 7.58% |
| E6 | $1,799,000 | 0.00% only |
| E7 | $725,000 | 7.36% |
| E8 | $819,000 | 6.16% |

| Input or action | Expected result |
| --- | --- |
| E4 at 0% | $1,886.67 per month. The division-by-zero branch is avoided. |
| E4 at 7%, 10% down | $5,083.58 per month. The threshold falls to 4.78%. |
| E4 at 7%, 30% down | $3,953.89 per month. The threshold rises to 7.11%. |
| E4 at 5.84% → 5.83% | $4,002.54 → $3,998.21. In the test fixture, the count changes from four to five. |
| E4 with an $8,000 target | Fits through 12%. Never claim it fails at 12.01%. |
| E4 with a $1,000 target | Above target even at 0%. Distinguish this from E6 at a $4,000 target. |
| Dorchester at 6.39% → 6.40% | The $800,000 median moves from $3,999.05 to $4,003.24. The city count drops from five to four. |
| Annual rate 7% → 3.25% | Example count 3 → 7 of 8. Eligible Boston medians 4 → 10 of 14. |
| Cost exactly at 75%, 100%, 125% | Teal, mint and apricot respectively. A cent above each boundary moves up a band. |
| Area has 9, then 10 sales | Exclude the first median from the denominator. Include the second if the price is valid. |

### Pull requests and exit tests

1. **Mortgage core and Dorchester.** Scaffold the project and CI. Load the $800,000 historical median, the 90-sale count and the sales period. Add accessible rate and budget controls, a threshold and an always-visible breakdown. Unit-test zero interest, equality, the maximum range and adjacent rates. Check that payments never decrease as rates rise and never increase with a higher down payment. At each threshold below the cap, check that the next basis point fails. Capture the 6.39% → 6.40% change.
2. **Boston list and scenario state.** Validate the city table, show all qualifying medians and explain excluded areas. Add rate presets, editable comparison and reset. Verify the 4 → 10 change at 7% → 3.25%. Exercise incomplete currency inputs, blur and keyboard handling. Keep rows in a stable order while dragging and cover every budget band and empty state.
3. **Boston map.** Join the validated sales table to simplified polygons by neighborhood ID. Assert 14 eligible medians in the reference period. Compare positions against the city map. Keep the list usable without WebGL and show the same dates, sparse sample labels and source credits. Verify the map mounts only once during repeated scenario changes.
4. **Explore and compare.** Add bidirectional map/list selection, local search, the responsive detail sheet and share links. Test no matches, keyboard traversal, invalid periods, malformed links, Back and dropped connections. Keep the selected neighborhood visible as the sheet resizes.
5. **Test, iterate and release V1.** Run the usability check below, refine the interaction and retest. Add browser regression tests for the map and list. Check keyboard and VoiceOver behavior, capture a mobile trace and verify a physical phone. Confirm the production build uses the reviewed historical data, shows the cutoff and needs no provider credentials. Record the tagged release and the last known-good asset revision.

### Delivery and evaluation

- **On each pull request** run the type checker, lint, unit and integration tests, static data validation, production build and a small Playwright smoke suite. Keep CI independent of paid services.
- **Before release** test Chromium, Firefox and WebKit, plus Safari on an actual iPhone. Exercise portrait and landscape, large text, 200% zoom, keyboard-only input and reduced motion. Record issues found and retest fixes.
- **After release** monitor app errors, asset load failures and map initialization failures. Collect performance timings without storing entered amounts, addresses, exact locations or shared URLs. The public demo should work with analytics disabled.
- **Usability check** ask five people to find the highest rate that brings Dorchester’s median within a $4,000 budget, then explain what the payment excludes and when the homes sold. Aim for at least four independent completions within a minute. Investigate any confusion about current availability, dates or excluded costs. Iterate and retest.
- **Portfolio walkthrough** start at 7%, show Dorchester crossing the target at 6.39%, then move to 3.25%. Show the network panel during a drag and repeat the comparison from the list with the map unavailable. Publish measured results and a brief explanation of what changed after profiling.

### What to learn from V1

| Evidence | Next investment |
| --- | --- |
| Buyers treat principal and interest as their entire housing expense | Prioritize an itemized cost view before expanding geography. Keep unknown costs visibly missing. |
| Buyers mistake the map for available homes | Make the sales period and the meaning of a median clearer. Test the revision before discussing V2. |
| Label placement dominates the performance trace | Reduce visible labels and reuse placements. Profile again before moving computation off-thread. |
| People repeatedly compare two different dates | Add a dated benchmark selector. A resale-price timeline needs separate historical housing data. |

The first build is finished when a buyer can answer the rate question on a phone, explain the answer and repeat it from the list alone. Review what people learned and where they got stuck. Continuing to improve the historical experience is a valid next step.

## V2 proposal

### Weekly Greater Boston listings through RentCast

**Deferred. No V2 work is scheduled.** Once the historical version feels solid, decide whether seeing individual asking prices would help buyers answer a question the sales map leaves open. Wait for that decision before testing RentCast, spending money or starting integration work.

**What would change.** Add a separate **For sale** view with [RentCast sale listings](https://developers.rentcast.io/reference/sale-listings) across Greater Boston. Keep the same rate slider and budget. Count distinct listings in the selected area, show each asking price and estimated payment, and retain the historical map as a separate view.

**Weekly updates.** A server job would fetch and validate a complete snapshot once a week. Display the date of the last successful refresh and warn that price and availability may have changed. If an update fails, keep the last complete snapshot and label it overdue. Browsing and moving the slider would use cached data.

**Estimated V2 listing fees are $5.20–$9.00 per month.** The [November 2026 Boston metro count](https://fred.stlouisfed.org/series/ACTLISCOU14460) of 9,225 homes is a planning example. At [up to 500 results per call](https://developers.rentcast.io/reference/pagination), a single regional query would take 19 calls per refresh. Four weekly runs use 76 calls and five use 95. With [50 included calls and $0.20 per extra call](https://www.rentcast.io/api), that works out to $5.20 or $9.00.

**If V2 gets the go-ahead**, define the towns and home types first. The metro count includes condos, townhomes and parts of New Hampshire. Check actual coverage, page counts, [display rights](https://www.rentcast.io/terms-api) and pricing before committing. Extra queries, retries and testing can raise the estimate. Hosting and storage are separate.

### Design notes for a future decision

These notes describe the weekly option if approved. They are outside the V1 architecture, pull requests and estimates.

- **Coverage.** Define the Greater Boston boundary, covered towns and home types. A radius search can include out-of-area records. Measure actual calls across all pages and geographic queries before relying on the estimate. Validate coverage against local samples. Never treat one ZIP as full metro coverage.
- **Refresh.** Keep the key server-side. Fetch active sale listings weekly in pages of up to 500. Check `X-Total-Count` on the first page. Deduplicate by stable listing ID, validate prices, status, dates and location, and investigate unexpected changes in counts. Publish only complete, validated snapshots.
- **Cost controls.** Track scheduled calls, testing and retries against an agreed billing-cycle cap. [RentCast bills overages automatically](https://developers.rentcast.io/reference/billing-and-pricing). Skip an unaffordable refresh and keep the previous snapshot visible with its date. No visitor interaction should initiate a provider request.
- **Display.** Read only the fields needed for the map and list from a rate-limited endpoint. Keep raw records and contact details private. Use licensed media only. Distinguish the refresh time from each listing’s last observation. Show an overdue notice after a missed weekly run. A failed refresh and a valid empty result need different messages.
- **Interaction.** Keep the buyer’s assumptions when switching between historical medians and individual listings. Use stable IDs for selection, [cluster individual pins](https://maplibre.org/maplibre-gl-js/docs/guides/large-data/) and ignore late responses for a previous area. Explain price changes or missing homes when reopening a shared link.
- **Evaluation.** If the project advances, test empty and partial results, pagination drift, quota exhaustion, expired credentials and interrupted updates. Confirm the historical experience stays usable when the weekly feed is unavailable.

## Other ideas to revisit

Add property-specific taxes, insurance, mortgage insurance and association dues once cost coverage is reliable. Show missing values explicitly. Then consider a 15-year term, a fixed cash down payment, dated historical rates, additional property types and wider coverage. Distinguish the impact of changing the rate from changes in actual sale prices over time. Accounts, alerts, lender referrals and native apps can wait.

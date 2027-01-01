# Where the numbers and map come from

RateShift compares hypothetical monthly principal and interest payments using historical prices. It contains no individual listings, seller details or lender quotes. All inputs needed by the browser are served with the application.

## Housing data

[City of Boston, Table 16, PDF page 283](https://content.boston.gov/sites/default/files/file/2026/08/2026_CityofBoston_OS.pdf#page=283) reports single-family home sales by neighborhood. The Mayor’s Office of Housing compiled the figures using Warren Group data. The 2025 figures cover January 1 through December 5. The City excludes transactions under $25,000. Sale mix varies between periods.

- [The application table](../src/data/boston.ts) records only neighborhood names, counts and median prices. An asterisk in the source denotes no sales. The app represents it as zero sales and a missing median. Longwood Medical Area joins to Longwood on the map.
- The 25 rows total 753 sales. Fourteen neighborhoods have ten or more sales. The ten-sale cutoff is a display choice in RateShift. It keeps sparse samples out of the comparison, including the seven neighborhoods without sales.
- The app converts dollars to cents and expresses rates in basis points. Both sides of a comparison use identical sale prices, loan terms and down payments. See [calculation tests](../src/domain/mortgage.test.ts) and [scenario tests](../src/domain/explore.test.ts).

Only the published numerical facts are used. The City's report and underlying commercial records are outside this repository. No rights to the original report or vendor database are granted here.

## Geographic inputs

| Source | Use in RateShift | Terms and credit |
| --- | --- | --- |
| [Boston Neighborhood Boundaries](https://data.boston.gov/dataset/bpda-neighborhood-boundaries) | Simplified polygons and label anchors. Harbor Islands has no matching sales row and is excluded. | Boston Planning Department. The City catalog lists [ODC PDDL](https://opendatacommons.org/licenses/pddl/1-0/). These shapes are for visualization and do not define official boundaries. |
| [Boston Open Space](https://data.boston.gov/dataset/open-space) | Include polygons over 12 acres. Clip, merge and simplify park outlines. | City of Boston. The City catalog lists ODC PDDL. |
| [MassGIS municipalities](https://www.mass.gov/info-details/massgis-data-municipalities) | Project survey polygons to WGS 84 and use the coastline to draw water. | Bureau of Geographic Information (MassGIS), Commonwealth of Massachusetts, Executive Office of Technology and Security Services. [Redistribution terms](https://www.mass.gov/info-details/learn-about-massgis-data). |
| [2025 TIGER/Line](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html) | Simplified Massachusetts roads, landmarks and water for Middlesex, Norfolk and Suffolk counties. | U.S. Census Bureau. [Federal data and citation guidance](https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2023/TGRSHP2023_TechDoc.pdf#page=12). |

[Rebuild instructions](../scripts/geo/README.md) list the input filenames and spatial reference systems. [The conversion script](../scripts/geo/build.py) preserves shared edges and checks the placement of label anchors. No external tile provider is needed.

## Snapshot checks

The map files entered the project on December 24, 2026. The original GIS export timestamps were not recorded. On December 31, 2026, I checked all 25 sales rows against the source and compared the two Boston parks services. Requesting acres and full geometry in WGS 84 for all features returned 560 matches and identical bytes from the [script’s service](https://gisportal.boston.gov/arcgis/rest/services/EnvironmentEnergy/OpenData/MapServer/7) and the [City catalog service](https://gisportal.boston.gov/arcgis/rest/services/BaseServices/Open_Space_Public/MapServer/0). These are verification dates. Live source layers can change.

| File | SHA-256 |
| --- | --- |
| City source PDF checked December 31 | `6c3b5854e0bedcdf35498bf8f5d2bf94432661fc1634390eff1e49650da4f09d` |
| [Parks query checked December 31](https://gisportal.boston.gov/arcgis/rest/services/EnvironmentEnergy/OpenData/MapServer/7/query?where=1%3D1&outFields=acres&outSR=4326&returnGeometry=true&f=geojson) | `f2f5bdc5045830cd514940d61f81da7c3082c5247ffd07cfc9204950e4987597` |
| [context.geojson](../public/geo/context.geojson) | `564ed14212b0062f78d02d0975c3feefba84589ef3a2191254e5b4d90dc98db6` |
| [neighborhoods.geojson](../public/geo/neighborhoods.geojson) | `3b17e0a578e77e4ea701e0ee867c040a7564cc0102f138e73d4c8df3b32b7f95` |

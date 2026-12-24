# Preparing the Boston map

The two GeoJSON files in [public/geo](../../public/geo) ship with the app. You only need Python to regenerate them. Keep the original GIS exports outside the checkout. The frontend and CI use the checked-in copies.

## Source files

Place the following files under one export directory. For the GeoJSON layers use WGS 84 coordinates (EPSG 4326), full geometry and all records. Keep each shapefile’s matching `.dbf`, `.shx` and projection files together.

| Path under the export directory | Data |
| --- | --- |
| `bostonBPDA.json` | [Boston Neighborhood Boundaries, layer 5](https://gis.bostonplans.org/hosting/rest/services/Hosted/Boston_Neighborhood_Boundaries/FeatureServer/5), GeoJSON with the `name` field |
| `open.geojson` | [Boston open space, layer 7](https://gisportal.boston.gov/arcgis/rest/services/EnvironmentEnergy/OpenData/MapServer/7), GeoJSON with `acres` |
| `geometry/TOWNSSURVEY_POLYM.shp` | [MassGIS municipalities](https://www.mass.gov/info-details/massgis-data-municipalities), Massachusetts Mainland State Plane meters (EPSG 26986) |
| `geometry/tl_2025_25_prisecroads.shp` | [Census 2025 TIGER/Line](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html), Massachusetts primary and secondary roads |
| `geometry/tl_2025_25_arealm.shp` | Census 2025 TIGER/Line, Massachusetts area landmarks |
| `geometry/tl_2025_25017_areawater.shp`, `geometry/tl_2025_25021_areawater.shp`, `geometry/tl_2025_25025_areawater.shp` | Census 2025 TIGER/Line, area water for Middlesex, Norfolk and Suffolk counties |

## Rebuild from the repository root

Use an isolated Python environment. The versions below match the initial build.

```sh
python3 -m pip install shapely==2.2.0 pyproj==3.8.0 pyshp==3.2.0
python3 scripts/geo/build.py /path/to/exports
npm run check
```

The script removes Harbor Islands because the sales table has no matching row. Longwood corresponds to Longwood Medical Area. Shared borders are simplified together. The script checks the resulting coverage and verifies that each callout anchor lies inside its district. The frontend tests check the join to [the housing table](../../src/data/boston.ts) and label placement at four viewport sizes.

Check the map visually after a source change. Water, parks and roads provide simplified context. The housing data are neighborhood aggregates and contain no individual sale locations.

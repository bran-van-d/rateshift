"""Rebuild the two checked-in local layers. See scripts/geo/README.md."""
import json
import sys
from pathlib import Path

import pyproj
import shapefile
import shapely as s
from shapely.geometry import box, mapping, shape

root = Path(sys.argv[1])
output = Path(__file__).resolve().parents[2] / "public/geo"
output.mkdir(parents=True, exist_ok=True)
extent = box(-71.32, 42.19, -70.86, 42.436)
to_local = pyproj.Transformer.from_crs(4326, 26986, always_xy=True).transform
to_wgs = pyproj.Transformer.from_crs(26986, 4326, always_xy=True).transform


def transform(projection, geometry):
    return s.transform(geometry, projection, interleaved=False)


def read(name):
    return json.loads((root / name).read_text())["features"]


def records(name, bounds=extent):
    with shapefile.Reader(str(root / "geometry" / name)) as reader:
        for item in reader.iterShapeRecords(bbox=bounds.bounds):
            if item.shape.shapeType:
                yield item.record, s.make_valid(shape(item.shape.__geo_interface__)).intersection(bounds)


def polygons(items, tolerance, min_area):
    merged = s.union_all(list(items))
    pieces = [g for g in s.get_parts(merged) if g.area >= min_area]
    return s.set_precision(s.union_all(pieces).simplify(tolerance), .00001)


def feature(geometry, **props):
    assert geometry.is_valid and not geometry.is_empty
    return dict(type="Feature", properties=props, geometry=mapping(s.orient_polygons(geometry)))


def write(name, features):
    document = dict(type="FeatureCollection", features=features)
    (output / name).write_text(json.dumps(document, separators=(",", ":")) + "\n")


# Keep shared edges identical and remove tiny overlaps at the source.
names, districts = [], []
for row in read("bostonBPDA.json"):
    name = row["properties"]["name"]
    if name == "Harbor Islands":
        continue  # Outside the housing table.
    names.append(name)
    districts.append(s.set_precision(s.make_valid(shape(row["geometry"])), .00001))
assert len(set(names)) == len(names) == 25
# Split shared edges at every junction before simplifying the coverage.
edges = s.union_all([geom.buffer(0).boundary for geom in districts])
faces = [[] for _ in districts]
for part in s.get_parts(s.polygonize(s.get_parts(edges))):
    center = part.representative_point()
    for i, area in enumerate(districts):
        if area.covers(center):
            faces[i].append(part)
            break
districts = [s.union_all(pieces) for pieces in faces]
assert s.coverage_is_valid(districts)
districts = s.coverage_simplify(districts, .00012)
assert s.coverage_is_valid(districts)
features = []
for name, geom in sorted(zip(names, districts)):
    point = s.maximum_inscribed_circle(geom, tolerance=.00005).coords[0]
    anchor = [round(n, 5) for n in point]
    assert geom.contains(s.Point(anchor))
    features.append(feature(geom, id=name.lower().replace(" ", "-"), anchor=anchor))
write("neighborhoods.geojson", features)

towns = [transform(to_wgs, geom).intersection(extent)
         for _, geom in records("TOWNSSURVEY_POLYM", transform(to_local, extent).envelope.buffer(500))]
water = [extent.difference(s.union_all(towns))]
for county in ["25017", "25021", "25025"]:
    water.extend(geom for _, geom in records(f"tl_2025_{county}_areawater") if geom.area > .000002)
parks = [s.make_valid(shape(row["geometry"])).intersection(extent) for row in read("open.geojson")
         if row["geometry"] and row["properties"]["acres"] > 12]
parks.extend(geom for row, geom in records("tl_2025_25_arealm") if row.MTFCC.startswith("K218"))
context = [
    feature(polygons(parks, .00028, .000003), kind="park"),
    feature(polygons(water, .00022, .000002), kind="water"),
]
roads = list(records("tl_2025_25_prisecroads"))
for primary, kind in [(True, "highway"), (False, "road")]:
    lines = [geom for row, geom in roads if (row.MTFCC == "S1100") == primary]
    network = s.line_merge(s.union_all(lines)).simplify(.0002)
    context.append(feature(s.set_precision(network, .00001), kind=kind))
write("context.geojson", context)

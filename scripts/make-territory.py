# /// script
# requires-python = ">=3.11"
# dependencies = ["shapely>=2.1", "pyshp>=2.3", "pyproj>=3.6"]
# ///
"""Make app/map/ukraine-units.json: Ukraine's 27 first-level units, cut at the coast.

The source shapes include territorial waters, so their lines would cross the sea.

Usage: uv run scripts/make-territory.py <units.geojson> <land-polygons.zip> <output.json>

- units: geoBoundaries, gbOpen UKR ADM1 (not the simplified file), ODbL
  https://www.geoboundaries.org/api/current/gbOpen/UKR/ADM1/
- land polygons: OpenStreetMap, simplified, EPSG:3857, ODbL
  https://osmdata.openstreetmap.de/download/simplified-land-polygons-complete-3857.zip
"""

import json
import sys

import shapefile
import shapely
from pyproj import Transformer
from shapely.geometry import mapping, shape
from shapely.ops import unary_union

SIMPLIFY_DEGREES = 0.004
MIN_ISLAND_KM2 = 1
KM2_PER_SQUARE_DEGREE = 111.32 * 111.32 * 0.66  # near latitude 48.5


def polygons(geometry):
    return [part for part in shapely.get_parts(geometry) if part.geom_type == "Polygon"]


def main(units_path, land_path, output_path):
    with open(units_path, encoding="utf-8") as file:
        features = json.load(file)["features"]
    units = [shape(feature["geometry"]).buffer(0) for feature in features]

    bounds = unary_union(units).bounds
    to_mercator = Transformer.from_crs(4326, 3857, always_xy=True).transform
    to_degrees = Transformer.from_crs(3857, 4326, always_xy=True).transform
    window = [*to_mercator(*bounds[:2]), *to_mercator(*bounds[2:])]
    with shapefile.Reader(land_path) as reader:
        land = unary_union(
            [
                shapely.transform(
                    shape(item.__geo_interface__), to_degrees, interleaved=False
                ).buffer(0)
                for item in reader.iterShapes(bbox=window)
            ]
        )

    cut = [unit.intersection(land) for unit in units]
    cut = [
        shapely.MultiPolygon(
            [p for p in polygons(unit) if p.area * KM2_PER_SQUARE_DEGREE >= MIN_ISLAND_KM2]
        )
        for unit in cut
    ]
    # Coverage simplification keeps the shared borders of neighbouring units identical.
    simple = shapely.coverage_simplify(cut, SIMPLIFY_DEGREES)

    result = []
    for feature, geometry in zip(features, simple, strict=True):
        parts = polygons(geometry)
        geometry = parts[0] if len(parts) == 1 else shapely.MultiPolygon(parts)
        rounded = json.loads(
            json.dumps(mapping(geometry)), parse_float=lambda text: round(float(text), 5)
        )
        result.append(
            {
                "type": "Feature",
                "properties": {
                    "iso": feature["properties"]["shapeISO"],
                    "name": feature["properties"]["shapeName"],
                },
                "geometry": rounded,
            }
        )
    assert all(shape(feature["geometry"]).is_valid for feature in result)
    result.sort(key=lambda feature: feature["properties"]["iso"])

    with open(output_path, "w", encoding="utf-8") as file:
        json.dump(
            {"type": "FeatureCollection", "features": result}, file, separators=(",", ":")
        )
        file.write("\n")


if __name__ == "__main__":
    main(*sys.argv[1:])

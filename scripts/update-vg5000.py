"""Generate the shared Havelland map from the official VG5000 GeoPackage."""
import hashlib
import io
import json
import sqlite3
import tempfile
import urllib.request
import zipfile
from datetime import date, datetime
from pathlib import Path

import shapely
from shapely.affinity import affine_transform

ROOT = Path(__file__).resolve().parents[1]
URL = "https://daten.gdz.bkg.bund.de/produkte/vg/vg5000_0101/aktuell/vg5000_01-01.utm32s.gpkg.ebenen.zip"
MAPPING = json.loads((ROOT / "scripts/havelland-ags.json").read_text())
LABELS = json.loads((ROOT / "packages/portal-config/preview-areas.json").read_text())


def read_areas(db):
    crs = db.execute("SELECT srs_id FROM gpkg_geometry_columns WHERE table_name='vg5000_gem'").fetchone()
    if crs != (25832,):
        raise ValueError("Unerwartetes Koordinatensystem")
    areas = {}
    for ags, name, blob in db.execute("SELECT ags,gen,geom FROM vg5000_gem WHERE ags LIKE '12063%'"):
        if ags not in MAPPING or LABELS[MAPPING[ags]].removeprefix("Gemeinde ").removeprefix("Stadt ") != name:
            raise ValueError(f"BUS-Zuordnung prüfen: {ags} {name}")
        # GeoPackage binary header followed by WKB, optional XY/Z/M envelope.
        if blob[:3] != b"GP\x00":
            raise ValueError("Unbekanntes GeoPackage-Format")
        size = (0, 32, 48, 48, 64)[(blob[3] >> 1) & 7]
        geom = shapely.from_wkb(blob[8 + size:])
        if geom.is_empty or not geom.is_valid or geom.geom_type != "MultiPolygon":
            raise ValueError(f"Geometrie prüfen: {ags}")
        areas.setdefault(ags, []).append(geom)
    if areas.keys() != MAPPING.keys() or len(set(MAPPING.values())) != len(MAPPING):
        raise ValueError("Gebietsstand und BUS-Zuordnung abgleichen")
    return {key: shapely.union_all(areas[key]) for key in MAPPING}


def svg(geom):
    parts = geom.geoms if geom.geom_type == "MultiPolygon" else [geom]
    return "".join("M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in ring.coords[:-1]) + "Z"
                   for part in parts for ring in [part.exterior, *part.interiors])


def project(areas):
    left, bottom, right, top = shapely.total_bounds(list(areas.values()))
    scale = min(720 / (right - left), 428 / (top - bottom))
    transform = [scale, 0, 0, -scale, 360 - (left + right) * scale / 2, 214 + (top + bottom) * scale / 2]
    pins = []
    for ags, geom in areas.items():
        area = affine_transform(geom, transform)
        pin = shapely.Point(shapely.maximum_inscribed_circle(area, tolerance=0.1).coords[0])
        if not area.contains(pin) or any(pin.distance(p) < 35 for p in pins):
            raise ValueError(f"Markierungen prüfen: {ags}")
        pins.append(pin)
        x, y, x2, y2 = area.bounds
        yield {
            "id": MAPPING[ags],
            "name": LABELS[MAPPING[ags]].removeprefix("Gemeinde ").removeprefix("Stadt "),
            "x": round(x, 2), "y": round(y, 2), "width": round(x2-x, 2), "height": round(y2-y, 2),
            "cx": round(pin.x, 2), "cy": round(pin.y, 2), "path": svg(area),
        }


def main():
    with urllib.request.urlopen(URL, timeout=90) as response:
        payload = response.read()
    with zipfile.ZipFile(io.BytesIO(payload)) as archive, tempfile.TemporaryDirectory() as tmp:
        stamp = archive.read("dokumentation/aktualitaet.txt").decode().strip()
        datetime.strptime(stamp, "%d.%m.%Y")
        path = Path(tmp) / "map.gpkg"
        path.write_bytes(archive.read("vg5000_ebenen_0101/DE_VG5000.gpkg"))
        with sqlite3.connect(path.as_uri() + "?mode=ro&immutable=1", uri=True) as db:
            rows = list(project(read_areas(db)))
    year = date.today().year
    geometry = {
        "viewBox": [-4, -4, 728, 436],
        "stamp": stamp,
        "sha256": hashlib.sha256(payload).hexdigest(),
        "credit": {
            "owner": "BKG",
            "url": "https://www.bkg.bund.de",
            "year": year,
            "license": "dl-de/by-2-0",
            "licenseUrl": "https://www.govdata.de/dl-de/by-2-0",
            "sources": "https://sgx.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf",
            "changed": True,
        },
        "shapes": rows,
    }
    target = ROOT / "packages/portal-config/preview-geometry.json"
    target.write_text(json.dumps(geometry, ensure_ascii=False, indent=2) + "\n")
    print(stamp, len(rows), "Gemeinden")


if __name__ == "__main__":
    main()

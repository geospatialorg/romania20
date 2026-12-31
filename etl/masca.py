"""Conturul țării și masca din jurul ei."""
from pathlib import Path

import geopandas as gpd
from shapely.geometry import box

ROOT = Path(__file__).resolve().parents[1]
ro = gpd.read_file(ROOT / "data/raw/limite/tara.geojson").geometry.iloc[0]
out = gpd.GeoDataFrame({"tip": ["masca", "contur"]}, geometry=[box(-30, 25, 70, 70).difference(ro), ro.boundary], crs=4326)
f = ROOT / "web/public/data/romania.geojson"
f.unlink(missing_ok=True)
out.to_file(f, driver="GeoJSON", COORDINATE_PRECISION=4)
print(f.stat().st_size // 1024, "KB")

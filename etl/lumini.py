"""Lumina nopții: imagini anuale, harta schimbării și statistici pe UAT."""
import json

import geopandas as gpd
import numpy as np
import rasterio
from raster import (  # primul: curăță mediul PROJ
    ROOT,
    WEB,
    ramp,
    romania_mask,
    to_mercator,
    webp,
)
from rasterio.features import rasterize

SRC = ROOT / "data/raw/lumini_zenodo"
YEARS = range(2006, 2026)
PRAG = 7  # sub acest nivel semnalul e greu de separat de zgomot

raw = {}
for y in range(2005, 2026):
    with rasterio.open(SRC / f"{y}.tif") as s:
        a, tr = s.read(1).astype("f4"), s.transform
    raw[y] = np.where(a < 0, 0, a)
mask = romania_mask(a.shape, tr)
# mediana pe 3 ani atenuează salturile dintre sateliți; la capete folosim anii disponibili
smooth = {y: np.median([raw[k] for k in (y - 1, y, y + 1) if k in raw], 0) for y in YEARS}

NOAPTE = [(0, (0, 0, 0, 0)), (0.9, (0, 0, 0, 0)), (1.6, (92, 62, 40, 120)), (2.4, (168, 108, 42, 205)),
          (3.4, (232, 176, 66, 240)), (4.4, (255, 226, 140, 255)), (5.8, (255, 252, 236, 255))]
total = 0
for y in YEARS:
    img, coords = to_mercator(np.log1p(smooth[y]), tr, 1400)
    total += webp(ramp(img, NOAPTE), WEB / f"lumini/{y}.webp")
then, now = (np.mean([raw[k] for k in ks], 0) for ks in ((2006, 2007, 2008), (2023, 2024, 2025)))
d = np.minimum(now, 63) - np.minimum(then, 63)
d[np.maximum(now, then) < PRAG] = 0  # sub prag, diferențele dintre senzori domină semnalul
img, _ = to_mercator(d, tr, 1400)
total += webp(ramp(img, [(-20, (120, 170, 255, 255)), (-8, (84, 128, 220, 220)), (-2.5, (60, 90, 170, 0)), (2.5, (150, 105, 40, 0)),
                         (8, (200, 145, 50, 210)), (20, (250, 205, 90, 250)), (40, (255, 246, 215, 255))]), WEB / "lumini/delta.webp")

uat = gpd.read_file(ROOT / "data/raw/limite/uat.geojson")
ids = rasterize(zip(uat.geometry, uat.siruta), a.shape, transform=tr, dtype="int32")
sir = np.array(sorted(uat.siruta))
pos = np.searchsorted(sir, ids[ids > 0])
cnt = np.bincount(pos, minlength=len(sir))
v = np.stack([np.bincount(pos, np.minimum(smooth[y], 63)[ids > 0], len(sir)) / np.maximum(cnt, 1) for y in YEARS], 1).round(1)
area = np.cos(np.radians(np.linspace(tr.f, tr.f + tr.e * a.shape[0], a.shape[0])))[:, None] * mask
lit = [round(float((area * (raw[y] > PRAG)).sum() / area.sum() * 100), 2) for y in YEARS]
rows = [[None if c == 0 else float(x) for x in r] for r, c in zip(v, cnt)]
(WEB / "lumini.json").write_text(json.dumps({"nivel": "uat", "ani": list(YEARS), "id": sir.tolist(), "v": rows, "colturi": coords,
    "national": {"ani": list(YEARS), "v": lit}}, separators=(",", ":")))
print("imagini", total // 1024, "KB | suprafață luminată %", dict(zip(YEARS, lit)), "| UAT fără celulă", int((cnt == 0).sum()))

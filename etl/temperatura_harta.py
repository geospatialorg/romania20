"""Temperatura: anomalia fiecărui an față de 1991–2020 și diferența dintre 2007–2026 și 1987–2006."""
import json

import numpy as np
from raster import ROOT, WEB, ramp, romania_mask, to_mercator, webp
from rasterio.transform import from_origin

z = np.load(ROOT / "data/raw/temperatura.npz")
yrs, m, lat, lon = z["years"], z["mean"], z["lat"], z["lon"]
if lat[0] < lat[-1]:
    m, lat = m[:, ::-1], lat[::-1]
res = float(abs(lon[1] - lon[0]))
tr = from_origin(lon[0] - res / 2, lat[0] + res / 2, res, float(abs(lat[1] - lat[0])))
mask = romania_mask(m.shape[1:], tr)
w = np.cos(np.radians(lat))[:, None] * (mask & np.isfinite(m).all(0))


def avg(a): return float(np.nansum(a * w) / w.sum())
def per(a, b): return m[(yrs >= a) & (yrs <= b)].mean(0)


base = per(1991, 2020)
last = int(yrs[-1])
RAMP = [(-2, (44, 84, 160, 235)), (-1, (120, 156, 208, 225)), (0, (238, 234, 224, 215)), (1, (226, 160, 104, 228)), (2, (190, 84, 48, 240)), (3, (120, 34, 30, 245))]
tot = 0
for y in range(2006, last + 1):
    img, coords = to_mercator(m[list(yrs).index(y)] - base, tr, 900)
    tot += webp(ramp(img, RAMP), WEB / f"temperatura/{y}.webp")
dif = per(last - 19, last) - per(last - 39, last - 20)
img, _ = to_mercator(dif, tr, 900)
D = [(0, (238, 234, 224, 220)), (0.5, (240, 200, 150, 225)), (1, (222, 140, 84, 235)), (1.5, (184, 76, 46, 240)), (2, (116, 32, 30, 245))]
tot += webp(ramp(img, D), WEB / "temperatura/delta.webp")
nat = [round(avg(x), 2) for x in m]
(WEB / "temperatura.json").write_text(json.dumps({"nivel": "raster", "ani": list(range(2006, last + 1)), "colturi": coords, "ultima_zi": str(z["last"]),
    "national": {"ani": yrs.tolist(), "v": nat}, "norma": round(avg(base), 2), "inainte": [last - 39, last - 20, round(avg(per(last - 39, last - 20)), 2)],
    "dupa": [last - 19, last, round(avg(per(last - 19, last)), 2)]}, separators=(",", ":")))
v = dif[mask & np.isfinite(dif)]
print("KB", tot // 1024, "normă", round(avg(base), 2), "diferență", round(avg(dif), 2), "min/max", v.min().round(2), v.max().round(2), dict(zip(yrs.tolist()[-6:], nat[-6:])))

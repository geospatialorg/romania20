"""Autostrăzi și drumuri expres după anul deschiderii (OSM start_date, ODbL)."""
import json
import re
from pathlib import Path

import geopandas as gpd
import pandas as pd
from shapely.geometry import LineString

ROOT = Path(__file__).resolve().parents[1]
SNAP = ROOT / "data/raw/autostrazi"
WEB = ROOT / "web/public/data"


def load(name):
    e = json.loads((SNAP / f"{name}.json").read_text())["elements"]
    return gpd.GeoDataFrame([{"hw": w["tags"]["highway"], "ref": w["tags"].get("ref", ""), "sd": w["tags"].get("start_date", ""),
                              "geometry": LineString([(p["lon"], p["lat"]) for p in w["geometry"]])} for w in e], crs=4326)


g = load("acum")
g = g[(g.hw == "motorway") & (g.ref != "M43") | g.ref.str.startswith("DEx")].copy()
m = g.to_crs(3844)
g["km"] = m.length / 2000  # fiecare sens e o linie separată
g["an"] = pd.to_numeric(g.sd.map(lambda s: (re.match(r"\d{4}", s) or [None])[0]))
# Drajna–Fetești: parțial în iunie 2006, complet la 1 mai 2007 (și Eurostat îl numără în 2007)
k = (g.ref == "A2") & (g.an == 2006)
assert 30 < g[k].km.sum() < 40, g[k].km.sum()
g.loc[k, "an"] = 2007
# segmentele fără dată: primul an în care apar în istoricul OSM
miss = g.an.isna()
print("fără start_date:", round(g[miss].km.sum(), 1), "km")
mid = m[miss].interpolate(0.5, normalized=True)
for y in range(2013, 2027):
    s = load(f"{y}-01-01").to_crs(3844)
    b = s.union_all().buffer(40)
    for i in mid.index[mid.within(b)]:
        if pd.isna(g.at[i, "an"]):
            g.at[i, "an"] = y - 1
g["an"] = g.an.fillna(2026).astype(int)
g["tip"] = (g.hw == "motorway").map({True: "autostrada", False: "expres"})
cum = {t: [round(float(g[(g.tip == t) & (g.an <= y)].km.sum())) for y in range(2006, 2027)] for t in ("autostrada", "expres")}
d = g.dissolve(["ref", "tip", "an"], as_index=False)[["ref", "tip", "an", "geometry"]]
d["geometry"] = d.to_crs(3844).simplify(15).to_crs(4326).set_precision(1e-5)
f = WEB / "autostrazi.geojson"
f.unlink(missing_ok=True)
d.to_file(f, driver="GeoJSON", COORDINATE_PRECISION=5)
(WEB / "autostrazi.json").write_text(json.dumps({"ani": list(range(2006, 2027)), **cum}))
print(cum, f.stat().st_size // 1024, "KB")

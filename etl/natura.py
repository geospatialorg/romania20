"""Natura 2000: limitele oficiale (Ministerul Mediului), pe valuri de desemnare.

Siturile devenite „arii speciale de conservare” poartă actul din 2022-2026, nu pe cel inițial. Anul inițial
vine din numărul sitului: ROSCI 1-273 în 2007, 274-408 în 2011, de la 409 în 2016. Regula e verificată
mai jos pe siturile care și-au păstrat actul; în intervalul 274-408 unele au intrat de fapt în 2016.
"""
import json
import subprocess

import geopandas as gpd
from raster import ROOT, WEB  # primul: curăță mediul PROJ

SRC = ROOT / "data/raw/natura"
g = gpd.read_file(f"zip://{SRC / 'Limite_N2k.zip'}!Limite_N2k_2024/Limite_N2k.shp").rename(columns={"localId": "cod", "text": "nume", "CharacterS": "act"})
g["nr"] = g.cod.str[-4:].astype(int)
g["act_an"] = g.act.str[-4:].astype(int)
g["an"] = g.act_an
sac = g.cod.str.startswith("ROSAC")
nr_an = g.nr.map(lambda n: 2007 if n <= 273 else 2011 if n <= 408 else 2016)
sci = g.cod.str.startswith("ROSCI")
assert (g.act_an[sci & (g.nr <= 273)] == 2007).all() and (g.act_an[sci & (g.nr >= 409)] == 2016).all()
nesigur = sci & g.nr.between(274, 408)
print("274-408: act din 2011 la", f"{(g.act_an[nesigur] == 2011).mean():.0%}", "din situri; SAC în interval:", int((sac & g.nr.between(274, 408)).sum()))
g.loc[sac, "an"] = nr_an[sac]
assert set(g.an) == {2007, 2011, 2016} and len(g) > 600

g["geometry"] = g.geometry.make_valid()
tara = gpd.read_file(ROOT / "data/raw/limite/uat.geojson").to_crs(3035)
g = g.to_crs(3035)
uscat = tara.union_all()
valuri, total, rezumat = [], None, {}
for an in (2007, 2011, 2016):
    u = g[g.an == an].union_all()
    nou = u if total is None else u.difference(total)
    total = u if total is None else total.union(u)
    valuri.append({"an": an, "geometry": nou})
    rezumat[an] = {"situri": int((g.an <= an).sum()), "km2": round(total.area / 1e6), "uscat": round(total.intersection(uscat).area / uscat.area * 100, 1)}
print(rezumat)
v = gpd.GeoDataFrame(valuri, crs=3035)
uat = tara[["siruta", "geometry"]].copy()
sup = uat.area
rows = []
for i in range(3):
    ov = gpd.overlay(uat, v.iloc[: i + 1][["geometry"]].explode(), keep_geom_type=True)
    rows.append((ov.assign(a=ov.area).groupby("siruta").a.sum().reindex(uat.siruta).fillna(0).values / sup.values * 100).clip(0, 100).round(1))
SRC.mkdir(exist_ok=True, parents=True)
v.to_crs(4326).to_file(SRC / "valuri.geojson")
g[["cod", "nume", "an", "geometry"]].to_crs(4326).to_file(SRC / "situri.geojson")
subprocess.run(["tippecanoe", "-q", "-f", "-o", str(WEB / "natura.pmtiles"), "-Z4", "-z11", "--coalesce-densest-as-needed", "--simplification=4",
                "-L", f"valuri:{SRC / 'valuri.geojson'}", "-L", f"situri:{SRC / 'situri.geojson'}"], check=True)
(WEB / "natura.json").write_text(json.dumps({"nivel": "uat", "ani": list(rezumat), "id": uat.siruta.tolist(), "v": [list(map(float, r)) for r in zip(*rows, strict=True)],
    "situri": [r["situri"] for r in rezumat.values()], "km2": [r["km2"] for r in rezumat.values()],
    "national": {"ani": [2006, *rezumat], "v": [0, *(r["uscat"] for r in rezumat.values())]}}, ensure_ascii=False, separators=(",", ":")))
print("natura.pmtiles", (WEB / "natura.pmtiles").stat().st_size // 1024, "KB")

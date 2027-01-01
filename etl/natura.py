"""Ariile protejate (Ministerul Mediului): ce exista înainte de aderare și ce a adăugat Natura 2000, pe valuri.

Ariile naționale poartă actul de desemnare; cele cu act dinainte de 2007 formează baza, 2006. Le adăugăm Rezervația
Biosferei Delta Dunării, clasată în fișier la „International”. Celelalte arii internaționale (Ramsar, UNESCO)
rămîn pe dinafară: aproape toate se suprapun cu ele, iar fișierul nu le dă anul.
Siturile devenite „arii speciale de conservare” poartă actul din 2022-2026, nu pe cel inițial. Anul inițial
vine din numărul sitului: ROSCI 1-273 în 2007, 274-408 în 2011, de la 409 în 2016. Regula e verificată
mai jos pe siturile care și-au păstrat actul; în intervalul 274-408 unele au intrat de fapt în 2016.
"""
import json
import subprocess

import geopandas as gpd
import pandas as pd
from raster import ROOT, WEB  # primul: curăță mediul PROJ

SRC = ROOT / "data/raw/natura"
ANI = (2006, 2007, 2011, 2016)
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

g["fel"] = "sit Natura 2000"

n = gpd.read_file(f"zip://{ROOT / 'data/raw/arii/Limite_arii_naturale_protejate.zip'}!Limite_arii_naturale_protejate/ARII_PROTEJATE_EPSG_3844.shp")
n = n.rename(columns={"localId": "cod", "text": "nume", "CharacterS": "act"})
delta = n.cod == "ROMAB0003"
n = n[(n.Interes == "National") | delta].copy()
n["an"] = n.act.str.extract(r"(\d{4})\s*$")[0].astype(int)
n["fel"] = "arie națională"
n.loc[delta, "fel"] = "rezervație a biosferei"
assert len(n) == 947 and n.an.between(1900, 2026).all()
# textul hărții: după 2016 nu s-a mai declarat nimic; actele din 2022-2026 sînt doar redesemnări ROSAC
assert n.an.max() == 2016 and (g.act_an[~sac] <= 2016).all() and g.nr[sac].max() <= g.nr[sci].max()

tara = gpd.read_file(ROOT / "data/raw/limite/uat.geojson").to_crs(3035)
COL = ["cod", "nume", "an", "fel", "geometry"]
t = gpd.GeoDataFrame(pd.concat([n.to_crs(3035)[COL], g.to_crs(3035)[COL]], ignore_index=True), crs=3035)
t["geometry"] = t.geometry.make_valid()
t["val"] = [next(a for a in ANI if an <= a) for an in t.an]
uscat = tara.union_all()
valuri, total, rezumat = [], None, {}
for an in ANI:
    u = t[t.val == an].union_all()
    nou = u if total is None else u.difference(total)
    total = u if total is None else total.union(u)
    valuri.append({"an": an, "geometry": nou})
    rezumat[an] = {"arii": int((t.val <= an).sum()), "km2": round(total.area / 1e6), "uscat": round(total.intersection(uscat).area / uscat.area * 100, 1)}
print(rezumat)
vechi = t[t.val == 2006].union_all().intersection(uscat)
print("din ariile vechi, în Natura 2000:", f"{vechi.intersection(t[t.fel == 'sit Natura 2000'].union_all()).area / vechi.area:.0%}")
v = gpd.GeoDataFrame(valuri, crs=3035)
uat = tara[["siruta", "geometry"]].copy()
sup, adunat, rows = uat.area.values, 0, []
for i in range(len(ANI)):  # valurile nu se suprapun, deci se adună
    ov = gpd.overlay(uat, v.iloc[[i]][["geometry"]].explode(), keep_geom_type=True)
    adunat = adunat + ov.assign(a=ov.area).groupby("siruta").a.sum().reindex(uat.siruta).fillna(0).values
    rows.append((adunat / sup * 100).clip(0, 100).round(1))
v.to_crs(4326).to_file(SRC / "valuri.geojson")
t[COL].to_crs(4326).to_file(SRC / "situri.geojson")
subprocess.run(["tippecanoe", "-q", "-f", "-o", str(WEB / "natura.pmtiles"), "-Z4", "-z11", "--coalesce-densest-as-needed", "--simplification=4",
                "-L", f"valuri:{SRC / 'valuri.geojson'}", "-L", f"situri:{SRC / 'situri.geojson'}"], check=True)
# fișierele sînt din 2026, deci ultima valoare e valabilă și azi
(WEB / "natura.json").write_text(json.dumps({"nivel": "uat", "ani": list(ANI), "id": uat.siruta.tolist(), "v": [list(map(float, r)) for r in zip(*rows, strict=True)],
    "situri": len(g), "km2": [r["km2"] for r in rezumat.values()],
    "national": {"ani": [*ANI, 2026], "v": [*(r["uscat"] for r in rezumat.values()), rezumat[2016]["uscat"]]}}, ensure_ascii=False, separators=(",", ":")))
print("natura.pmtiles", (WEB / "natura.pmtiles").stat().st_size // 1024, "KB")

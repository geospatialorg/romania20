"""Eolian și solar: pozițiile din OpenStreetMap și puterea instalată din Eurostat."""
import json
import re
import urllib.parse
import urllib.request

import geopandas as gpd
from europa import WEB, eurostat
from shapely.geometry import Polygon

Q = """[out:json][timeout:90];area["ISO3166-1"="RO"][admin_level=2]->.a;
(node["power"="generator"]["generator:source"="wind"](area.a);
 way["power"="plant"]["plant:source"="solar"](area.a);
 relation["power"="plant"]["plant:source"="solar"](area.a););out geom;"""
req = urllib.request.Request("https://overpass-api.de/api/interpreter", urllib.parse.urlencode({"data": Q}).encode(), {"User-Agent": "romania-delta20-etl"})
with urllib.request.urlopen(req, timeout=110) as r:
    el = json.load(r)["elements"]


def mw(t):
    m = re.match(r"\s*([\d.,]+)\s*([kMG]?)W", t.get("plant:output:electricity") or t.get("generator:output:electricity") or "")
    return float(m[1].replace(",", ".")) * {"k": 1e-3, "M": 1, "G": 1e3, "": 1e-6}[m[2]] if m else None


eol, sol = [], []
for e in el:
    t = e["tags"]
    if e["type"] == "node":
        eol.append({"t": "e", "n": t.get("name", ""), "mw": mw(t), "lon": e["lon"], "lat": e["lat"]})
        continue
    inele = [e["geometry"]] if e["type"] == "way" else [m["geometry"] for m in e["members"] if m.get("role") != "inner" and "geometry" in m]
    inele = [[(p["lon"], p["lat"]) for p in i] for i in inele if len(i) >= 4]
    if not inele:
        continue
    s = gpd.GeoSeries([Polygon(i) for i in inele], crs=4326)
    c = s.make_valid().union_all().centroid
    sol.append({"t": "s", "n": t.get("name", ""), "mw": mw(t), "ha": round(s.to_crs(3035).area.sum() / 1e4, 1), "lon": c.x, "lat": c.y})
sol = [x for x in sol if x["ha"] >= 0.5]
assert len(eol) > 800 and len(sol) > 300, (len(eol), len(sol))
gj = {"type": "FeatureCollection", "features": [{"type": "Feature", "properties": {k: v for k, v in x.items() if k not in ("lon", "lat") and v not in (None, "")},
      "geometry": {"type": "Point", "coordinates": [round(x["lon"], 4), round(x["lat"], 4)]}} for x in sorted(sol, key=lambda x: -x["ha"]) + eol]}
(WEB / "energie.geojson").write_text(json.dumps(gj, ensure_ascii=False, separators=(",", ":")))
# nrg_inf_epcrw are zerouri false (solar 2006-2019, totul în 2023); nrg_inf_epc e complet
p = eurostat("nrg_inf_epc?geo=RO&siec=RA300&siec=RA420&plant_tec=CAP_NET_ELC&operator=PRR_AUTO&operator=PRR_MAIN&operator=TOTAL", "siec", "operator")
p = p[p.operator == "TOTAL"]
p = p[p.an >= 2006].pivot(index="an", columns="siec", values="v")
assert p.notna().all().all() and (p.pct_change().iloc[5:] > -0.1).all().all(), p
ani = [int(a) for a in p.index]
(WEB / "energie.json").write_text(json.dumps({"nivel": "static", "ani": ani, "turbine": len(eol), "parcuri": len(sol),
    "national": {"ani": ani, "v": [round(x) for x in p.sum(axis=1)]},
    "serii": [{"nume": n, "ani": ani, "v": [round(x) for x in p[c]]} for n, c in (("Eolian", "RA300"), ("Solar", "RA420"))]}, ensure_ascii=False, separators=(",", ":")))
print("turbine", len(eol), "parcuri solare", len(sol), "ha", round(sum(x["ha"] for x in sol)), "MW etichetați solar", round(sum(x["mw"] or 0 for x in sol)), "cu putere", sum(x["mw"] is not None for x in sol))
print(p.astype(int).T.to_dict("list"), ani[-1], "| cele mai mari:", [(x["n"], x["ha"], x["mw"]) for x in sol and sorted(sol, key=lambda x: -x["ha"])[:5]])

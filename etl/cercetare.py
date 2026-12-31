"""Cercetarea europeană: contribuția UE primită de organizații din România (CORDIS: FP7, H2020, Horizon Europe)."""
import json
import re
import unicodedata
import zipfile

import geopandas as gpd
import pandas as pd
from raster import ROOT, WEB

RAW = ROOT / "data/raw/cordis"
org, ro_proj = [], {}
for p in ("fp7", "h2020", "HORIZON"):
    z = zipfile.ZipFile(RAW / f"{p}.zip")
    o = pd.read_csv(z.open("organization.csv"), sep=";", dtype=str, on_bad_lines="warn")
    pr = pd.read_csv(z.open("project.csv"), sep=";", dtype=str, on_bad_lines="warn", usecols=["id", "startDate"]).drop_duplicates("id").set_index("id").startDate
    r = o[o.country == "RO"].copy()
    r["an"] = pd.to_numeric(r.projectID.map(pr).str[:4])
    r["prog"] = p
    ro_proj[p] = o[o.projectID.isin(r.projectID)].groupby("country").projectID.nunique()
    org.append(r)
d = pd.concat(org)
d["eur"] = pd.to_numeric(d.ecContribution.str.replace(",", ".")).fillna(0)
print("participări", d.groupby("prog").agg(n=("projectID", "size"), proiecte=("projectID", "nunique"), mil=("eur", lambda x: round(x.sum() / 1e6, 1)), fara_an=("an", lambda x: int(x.isna().sum()))).to_dict("index"))
d = d[d.an.between(2007, 2026)]


def plat(s):
    s = unicodedata.normalize("NFKD", str(s)).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"\b(municipiul|orasul|oras|comuna|jud|judet|sector(ul)? ?\d?|nr\.?)\b", " ", s)
    s = re.sub(r"[^a-z]+", " ", s).strip()
    return {"bucharest": "bucuresti", "bucarest": "bucuresti", "cluj": "cluj napoca", "clujnapoca": "cluj napoca", "tirgu mures": "targu mures", "bukarest": "bucuresti",
            "drobeta turnu severin": "drobeta turnu severin", "magurele ilfov": "magurele", "iasi iasi": "iasi", "sf gheorghe": "sfantu gheorghe", "sfintu gheorghe": "sfantu gheorghe"}.get(s, s)


loc = json.loads((WEB / "localitati.json").read_text())
orase = {}
for x in sorted(loc, key=lambda x: x[8]):  # la nume egale cîștigă localitatea cea mai mare
    orase[plat(x[1])] = x[0]
uat = gpd.read_file(ROOT / "data/raw/limite/uat.geojson")[["siruta", "geometry"]]
d["siruta"] = d.city.map(plat).map(orase)
xy = d.geolocation.str.extract(r"^\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)").astype(float)
pct = gpd.GeoDataFrame(d.reset_index(drop=True), geometry=gpd.points_from_xy(xy[1], xy[0]), crs=4326)
j = gpd.sjoin(pct[["geometry"]], uat.to_crs(4326), predicate="within")
geo = j[~j.index.duplicated()].siruta.reindex(pct.index)
oras = pct.siruta
print("după numele orașului", int(oras.notna().sum()), "| doar din coordonate", int((oras.isna() & geo.notna()).sum()), "| nelocalizate", int((oras.isna() & geo.isna()).sum()),
      "| nume și coordonate concordă", f"{(oras == geo)[oras.notna() & geo.notna()].mean():.0%}")
pct["siruta"] = oras.fillna(geo)
pierdut = pct[pct.siruta.isna()]
print("nelocalizat mil. EUR", round(pierdut.eur.sum() / 1e6, 2), pierdut.city.value_counts().head(12).to_dict())
ani = list(range(2007, 2027))
t = pct.dropna(subset=["siruta"]).assign(siruta=lambda x: x.siruta.astype(int)).pivot_table(index="siruta", columns="an", values="eur", aggfunc="sum").reindex(columns=ani).fillna(0).cumsum(axis=1)
t = t[t[2026] > 0]
nat = pct.groupby("an").eur.sum().reindex(ani).fillna(0)
(WEB / "cercetare.json").write_text(json.dumps({"nivel": "uat", "ani": ani, "id": t.index.tolist(), "v": [[round(x / 1e6, 2) if x else None for x in r] for r in t.values],
    "national": {"ani": ani, "v": [round(float(x) / 1e6, 1) for x in nat.cumsum()]}, "participari": len(pct), "localitati": len(t),
    "proiecte": int(pct.projectID.nunique())}, separators=(",", ":")))
nume = {x[0]: x[1] for x in loc}
print("total mil.", round(nat.sum() / 1e6, 1), "proiecte", pct.projectID.nunique(), "localități", len(t), "| top", [(nume[i], round(v / 1e6, 1)) for i, v in t[2026].sort_values(ascending=False).head(10).items()])
print("pe an", {a: round(v / 1e6, 1) for a, v in nat.items()})
print("parteneri", pd.concat(ro_proj, axis=1).sum(axis=1).sort_values(ascending=False).head(6).to_dict())

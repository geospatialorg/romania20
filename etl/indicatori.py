"""Transformă sursele brute în fișierele citite de hartă, cu validări care opresc publicarea."""
import json
import unicodedata
import urllib.request
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW, WEB = ROOT / "data/raw", ROOT / "web/public/data"
START = 2006
ES = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"

# comună nouă -> comuna din care s-a desprins după 2006 (perechi găsite din salturile seriei POP107D)
SPLIT = {9026: 4188, 32201: 29467, 180055: 101458, 77601: 77082, 180064: 100870, 180091: 138351,
         151585: 146708, 159491: 155591, 159507: 158109, 159516: 158396, 159525: 159142}


def tempo(code, **filt):
    d = pd.read_csv(RAW / f"tempo/{code}.csv", dtype=str)
    d.columns = [c.strip() for c in d.columns]
    for k, v in filt.items():
        col = next(c for c in d.columns if c.startswith(k))
        d = d[d[col] == v]
    d["an"] = d["Ani"].str[-4:].astype(int)
    d["val"] = pd.to_numeric(d["Valoare"])
    d = d[d.an >= START]
    loc = next((c for c in d.columns if c.startswith("Localit")), None)
    if loc:
        d["siruta"] = d[loc].str.extract(r"^(\d+)")[0].astype(int)
        t = d.pivot_table(index="siruta", columns="an", values="val", aggfunc="sum")
        return t.reindex(UATS)
    return d


def eurostat(q):
    with urllib.request.urlopen(ES + q + "&format=JSON", timeout=120) as r:
        d = json.load(r)
    assert all(x == 1 for x in d["size"][:-2]), (d["id"], d["size"])
    g, t = (list(d["dimension"][k]["category"]["index"]) for k in ("geo", "time"))
    s = pd.Series({(g[int(p) // len(t)], int(t[int(p) % len(t)])): v for p, v in d["value"].items()})
    return s.unstack()


def pair(t):
    """Teritoriile despărțite după 2006 primesc valoarea comună a perechii, în toți anii."""
    t = t.copy()
    for new, old in SPLIT.items():
        tot = t.loc[[new, old]].sum(min_count=1)
        t.loc[new] = tot
        t.loc[old] = tot
    return t


def plain(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return s.replace("municipiul ", "").replace("-", " ").strip()


def save(name, table, digits, level, national=None, extra=None):
    years = [int(y) for y in table.columns]
    assert years == sorted(years) and years[0] >= START, name
    share = table.notna().mean().round(3)
    vals = [[None if pd.isna(v) else (int(v) if digits == 0 else round(float(v), digits)) for v in row] for row in table.values]
    out = {"nivel": level, "ani": years, "id": [int(i) if level == "uat" else i for i in table.index], "v": vals}
    if national is not None:
        out["national"] = {"ani": [int(y) for y in national.index], "v": [None if pd.isna(v) else round(float(v), 2) for v in national]}
    out.update(extra or {})
    (WEB / f"{name}.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"{name:12} {table.shape} acoperire {share.iloc[0]}→{share.iloc[-1]}",
          "" if national is None else f"național {national.iloc[0]:.2f} ({national.index[0]}) → {national.iloc[-1]:.2f} ({national.index[-1]})")


UATS = pd.Index(sorted(x[0] for x in json.loads((WEB / "localitati.json").read_text())), name="siruta")


def main():
    ages = {k: tempo("POP107D", Varste=k) for k in
            ("Total", "0- 4 ani", "5- 9 ani", "10-14 ani", "65-69 ani", "70-74 ani", "75-79 ani", "80-84 ani", "85 ani si peste")}
    dom = ages["Total"]
    assert 21e6 < dom[2026].sum() < 23e6
    jud = gpd.read_file(RAW / "limite/judete.geojson").set_index("NUTS_ID")
    centre = jud.geometry.representative_point()
    (WEB / "judete_puncte.json").write_text(json.dumps({k: [round(p.x, 4), round(p.y, 4)] for k, p in centre.items()}, separators=(",", ":")))
    jud = jud.nume
    key = {plain(v): k for k, v in jud.items()}
    ro = sorted(jud.index)

    # Rezidenții pe județe încep în 2012: în 2006-2011 Eurostat a recalculat doar totalul național,
    # iar suma județelor îl depășește cu 2-6%. Eurostat pînă la ultimul an publicat, apoi INS POP105A.
    pop = eurostat("demo_r_pjanaggr3?sex=T&age=TOTAL")
    ins = tempo("POP105A")
    ins["nuts"] = ins[next(x for x in ins.columns if x.startswith("Macroregiuni"))].map(plain).map(key)
    ins = ins.dropna(subset=["nuts"]).pivot_table(index="nuts", columns="an", values="val")
    rez = pop.loc[ro, 2012:].dropna(axis=1).copy()
    comuni = rez.columns.intersection(ins.columns)
    assert (rez[comuni] / ins[comuni] - 1).abs().max().max() < 0.01
    for y in ins.columns[ins.columns > rez.columns.max()]:
        rez[y] = ins[y]
    assert rez.shape[0] == 42 and rez.notna().all().all()
    res = pop.loc["RO"].loc[START:].dropna()
    assert (rez[comuni].sum() == res[comuni]).all()
    res = pd.concat([res, rez.sum().loc[res.index.max() + 1:]])
    serii = {"domiciliu": {"ani": list(map(int, dom.columns)), "v": [int(x) for x in dom.sum()]}}
    save("populatie", pair(dom), 0, "uat", res, serii)
    save("populatie-rezidenta", rez, 0, "judet", res, serii)

    young = sum(ages[k] for k in ("0- 4 ani", "5- 9 ani", "10-14 ani"))
    old = sum(ages[k] for k in ("65-69 ani", "70-74 ani", "75-79 ani", "80-84 ani", "85 ani si peste"))
    save("imbatrinire", 100 * pair(old) / pair(young), 0, "uat", 100 * old.sum() / young.sum())

    loc = tempo("LOC101B")
    save("locuinte", pair(loc), 0, "uat", loc.sum())
    sal = tempo("FOM104D")
    save("salariati", pair(sal), 0, "uat", sal.sum())
    tur = tempo("TUR104E")
    save("turism", pair(tur), 0, "uat", tur.sum())

    apa, can = tempo("GOS106B"), tempo("GOS110A")
    # 0 = fără rețea raportată, 1 = doar apă, 2 = apă și canalizare, 3 = doar canalizare
    a, c = apa.fillna(0) > 0, can.fillna(0) > 0
    st = pd.DataFrame(np.select([a & c, a, c], [2, 1, 3], 0), index=apa.index, columns=apa.columns)
    save("apa", st, 0, "uat", (st == 2).sum(), {"km_apa": [round(x) for x in apa.sum()], "km_canal": [round(x) for x in can.sum()]})

    d = tempo("POP217A")
    col = next(x for x in d.columns if x.startswith("Macroregiuni"))
    d["nuts"] = d[col].map(plain).map(key)
    t = d.dropna(subset=["nuts"]).pivot_table(index="nuts", columns="an", values="val")
    assert len(t) == 42, len(t)
    life = eurostat("demo_r_mlifexp?sex=T&age=Y_LT1&geo=RO").loc["RO"].loc[START:]
    save("viata", t, 1, "judet", life)

    pps = eurostat("nama_10r_3gdp?unit=MIO_PPS_EU27_2020")
    pub = eurostat("nama_10r_3gdp?unit=PPS_HAB_EU27_2020&geoLevel=nuts3")
    eu = eurostat("nama_10_pc?unit=CP_PPS_EU27_2020_HAB&na_item=B1GQ&geo=EU27_2020").loc["EU27_2020"]
    ys = range(START, int(pub.columns.max()) + 1)
    # Populația județelor din 2006-2011 e adusă proporțional la totalul național recalculat după recensămînt.
    factor = pop.loc["RO"] / pop.loc[ro].sum()
    assert factor.loc[START:2011].between(0.93, 0.99).all() and (factor.loc[2012:].dropna() - 1).abs().max() < 1e-9
    pj = pop.loc[ro] * factor
    calc = pd.DataFrame({y: 100 * pps.loc[ro, y] * 1e6 / ((pj[y] + pj[y + 1]) / 2) / eu[y] for y in ys})
    p = pub.loc[ro].reindex(columns=ys)
    err = (calc - p).abs().stack().dropna()
    assert err.max() < 1.5, err.max()
    nat = eurostat("nama_10r_2gdp?unit=PPS_HAB_EU27_2020&geo=RO").loc["RO"].loc[START:]
    # media județelor, ponderată cu populația, trebuie să dea procentul național publicat separat
    pond = pd.Series({y: (calc[y] * (pj[y] + pj[y + 1])).sum() / (pj[y] + pj[y + 1]).sum() for y in ys})
    dif = pond - nat.reindex(pond.index)
    print("PIB, media județelor minus național:", dif.round(2).to_dict())
    assert dif.abs().max() < 1.5
    save("pib", p.fillna(calc), 0, "judet", nat, {"reconstruit": [int(y) for y in ys if p[y].isna().all()], "eroare_medie": round(float(err.mean()), 2),
         "dif_national": [round(float(v), 2) for v in dif]})


main()

"""Seriile europene: internetul, românii din Europa, zborurile și fondurile UE."""
import csv
import io
import json
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pandas as pd

WEB = Path(__file__).resolve().parents[1] / "web/public/data"
ES = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
REG = {"RO11": "Nord-Vest", "RO12": "Centru", "RO21": "Nord-Est", "RO22": "Sud-Est",
       "RO31": "Sud-Muntenia", "RO32": "București-Ilfov", "RO41": "Sud-Vest Oltenia", "RO42": "Vest"}
# țara: nume românesc și un punct pe care îl pot lega săgețile
TARI = {"IT": ("Italia", 12.5, 42.6), "ES": ("Spania", -3.7, 40.2), "DE": ("Germania", 10.2, 51.0), "UK": ("Regatul Unit", -1.5, 52.6),
        "FR": ("Franța", 2.4, 46.7), "AT": ("Austria", 14.3, 47.6), "BE": ("Belgia", 4.6, 50.7), "HU": ("Ungaria", 19.3, 47.1),
        "NL": ("Țările de Jos", 5.5, 52.2), "IE": ("Irlanda", -7.9, 53.2), "DK": ("Danemarca", 9.4, 56.1), "CH": ("Elveția", 8.1, 46.8),
        "PT": ("Portugalia", -8.2, 39.6), "SE": ("Suedia", 15.4, 59.4), "NO": ("Norvegia", 9.3, 60.8), "CZ": ("Cehia", 15.3, 49.8),
        "LU": ("Luxemburg", 6.1, 49.7), "FI": ("Finlanda", 25.5, 61.6), "SK": ("Slovacia", 19.5, 48.7), "IS": ("Islanda", -18.6, 64.9),
        "BG": ("Bulgaria", 25.2, 42.7), "SI": ("Slovenia", 14.8, 46.1), "EE": ("Estonia", 25.5, 58.7)}
# unele rute sînt raportate la centrul de control al zborurilor, nu la aeroport
CENTRE = {"EHAA": "EHAM", "EBBS": "EBBR", "LKAA": "LKPR", "EDDD": "EDDF", "LGAC": "LGAV", "LECL": "LEVC", "LECP": "LEPA",
          "EFKL": "EFHK", "EIDB": "EIDW", "LIJJ": "LIRF", "LIMM": "LIMC", "LSSS": "LSGG"}
INCHISE = {"EDDT": {"longitude_deg": 13.288, "latitude_deg": 52.560, "municipality": "Berlin Tegel"},
           "EGCN": {"longitude_deg": -1.010, "latitude_deg": 53.475, "municipality": "Doncaster"}}


def descarca(url):
    req = urllib.request.Request(url, headers={"User-Agent": "romania-delta20-etl"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def eurostat(q, *chei):
    d = json.loads(descarca(ES + q + "&format=JSON"))
    ids, n = d["id"], d["size"]
    k = [list(d["dimension"][i]["category"]["index"]) for i in ids]
    out = []
    for p, v in d["value"].items():
        p, rest = int(p), []
        for s, c in zip(n[::-1], k[::-1], strict=True):
            rest.append(c[p % s])
            p //= s
        rec = dict(zip(ids[::-1], rest, strict=True))
        out.append([rec[c] for c in chei] + [int(rec["time"]), v])
    assert all(s == 1 for i, s in zip(ids, n, strict=True) if i not in (*chei, "time") and s != 1), ids
    return pd.DataFrame(out, columns=[*chei, "an", "v"])


def scrie(nume, d):
    (WEB / f"{nume}.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":")))


def lista(s, z=2):
    return {"ani": [int(x) for x in s.index], "v": [None if pd.isna(x) else round(float(x), z) for x in s]}


def matrice(t, z):
    return [[None if pd.isna(x) else (round(float(x)) if z == 0 else round(float(x), z)) for x in r] for r in t.values]


def internet():
    q = "isoc_r_iacc_h?geo=RO&" + "&".join(f"geo={g}" for g in REG)
    t = eurostat(q, "geo").pivot(index="geo", columns="an", values="v")
    reg = t.loc[list(REG)].dropna(axis=1, how="all")
    assert reg.notna().all().all() and reg.shape[0] == 8
    ue = eurostat("isoc_ci_in_h?geo=EU27_2020&hhtyp=TOTAL&unit=PC_HH", "geo").set_index("an").v.sort_index()
    ro = t.loc["RO"].dropna()
    scrie("internet", {"nivel": "regiune", "ani": [int(x) for x in reg.columns], "id": list(reg.index), "v": matrice(reg, 1),
                       "national": lista(ro), "serii": [{"nume": "România", **lista(ro)}, {"nume": "Media UE", **lista(ue)}]})
    print("internet", reg.columns.min(), "→", reg.columns.max(), reg.iloc[:, [0, -1]].round(0).T.to_dict("list"), "RO", ro.iloc[0], ro.iloc[-1])


def diaspora():
    t = eurostat("migr_pop1ctz?citizen=RO&sex=T&age=TOTAL", "geo").pivot(index="geo", columns="an", values="v")
    assert set(TARI) <= set(t.index)
    t = t.loc[list(TARI), 2006:]
    t = t.where(t > 0)  # un zero izolat (Estonia, 2017) înseamnă dată lipsă
    ani = list(t.columns)
    # o valoare lipsă rămîne ultima cunoscută, iar anul ei e păstrat; nu apare niciodată ca zero
    din = pd.DataFrame({a: [a] * len(t) for a in ani}, index=t.index).where(t.notna())
    v, din = t.ffill(axis=1), din.ffill(axis=1)
    trei = t.loc[["IT", "ES", "DE"]]
    scrie("diaspora", {"nivel": "tara", "ani": ani, "id": list(t.index), "nume": {k: TARI[k][0] for k in t.index},
                       "puncte": {k: TARI[k][1:] for k in t.index}, "v": matrice(v, 0), "din": matrice(din, 0),
                       "national": lista(trei.sum(min_count=3), 0),
                       "serii": [{"nume": TARI[k][0], **lista(t.loc[k], 0)} for k in ("IT", "ES", "DE")]})
    print("diaspora IT+ES+DE", trei.sum().iloc[[0, -1]].to_dict(), "| toate, ultimul an cunoscut", int(v.iloc[:, -1].sum()))
    print("  vechi:", {k: int(din.loc[k].iloc[-1]) for k in t.index if din.loc[k].iloc[-1] < ani[-1]})


def zboruri():
    d = eurostat("avia_par_ro?unit=PAS&tra_meas=PAS_CRD&freq=A", "airp_pr")
    d = d[d.an >= 2006]
    d["de"], d["la"], d["tara"] = d.airp_pr.str[3:7], d.airp_pr.str[11:15].replace(CENTRE), d.airp_pr.str[8:10]
    d["ruta"] = d.de + "_" + d.la
    apt = {r["ident"]: r for r in csv.DictReader(io.StringIO(descarca("https://davidmegginson.github.io/ourairports-data/airports.csv").decode()))}
    ext = d[d.tara != "RO"]
    apt |= INCHISE
    fara = ext[~ext.la.isin(apt) | ~ext.de.isin(apt)]
    print("zboruri fără aeroport cunoscut:", sorted(fara.airp_pr.unique()), f"{fara.v.sum() / ext.v.sum():.2%} din pasageri")
    ok = ext.drop(fara.index)
    t = ok.pivot_table(index="ruta", columns="an", values="v", aggfunc="sum").sort_index()
    t = t[t.max(axis=1) >= 1000]
    cod = sorted({c for r in t.index for c in r.split("_")})
    ani = [int(x) for x in t.columns]
    dest = (ok[ok.v >= 1000].groupby("an").la.nunique()).reindex(ani)
    scrie("zboruri", {"nivel": "ruta", "ani": ani, "id": list(t.index), "v": matrice(t, 0),
                      "puncte": {c: [round(float(apt[c]["longitude_deg"]), 3), round(float(apt[c]["latitude_deg"]), 3)] for c in cod},
                      "nume": {c: apt[c]["municipality"] or apt[c]["name"] for c in cod},
                      "national": lista(ext.groupby("an").v.sum(), 0), "destinatii": [int(x) for x in dest]})
    print("zboruri", len(t), "rute;", {a: (int(x), int(n)) for a, x, n in zip(ani, ext.groupby("an").v.sum(), dest, strict=True) if a in (2006, 2007, 2019, 2024)})
    print("  aeroporturi RO:", {a: sorted(ok[(ok.an == a) & (ok.v >= 1000)].de.unique()) for a in (2006, 2024)})


# fondurile din seria Comisiei; lipsesc cele pentru afaceri interne (AMIF, BMVI, ISF)
FONDURI = {"ERDF", "CF", "ESF", "ESF+", "YEI", "EAFRD", "EMFF", "EMFAF", "FEAD", "JTF"}


def coeziune(tabel, **q):
    q = urllib.parse.urlencode({f"${k}": v for k, v in q.items()} | {"$limit": 50000})
    r = json.loads(descarca(f"https://cohesiondata.ec.europa.eu/resource/{tabel}.json?{q}"))
    assert 0 < len(r) < 50000, tabel
    return pd.DataFrame(r)


def plati(vechi):
    """Plățile Comisiei către România, pe anul plății, mil. EUR. Pînă la perioada 2007-2013 din seria istorică, apoi din tabelele la zi."""
    parti = {"pînă în 2013": vechi[vechi.programming_period < "2014"].groupby("an").p.sum() / 1e6}
    for nume, tabel in (("2014-2020", "gayr-92qh"), ("2021-2027", "pbbz-hmfu")):
        d = coeziune(tabel, where="ms='RO'")
        d = d[d.fund.isin(FONDURI)]  # „YEI” include deja cele două componente ale lui, listate separat
        d["an"], d["v"] = d.year.astype(int), pd.to_numeric(d.total_net_payments) / 1e6
        d["category_of_region"] = d.category_of_region.fillna("")
        cheie = ["cci", "fund", "category_of_region"]
        assert not d.duplicated([*cheie, "an"]).any()
        d = d.sort_values("an")
        d["v"] -= d.groupby(cheie).v.shift(fill_value=0)  # valorile sînt cumulate
        parti[nume] = d.groupby("an").v.sum()
    t = pd.DataFrame(parti).fillna(0)
    # controlul: totalul Comisiei pe stat, perioada 2014-2020, publicat separat
    ms = sum(float(coeziune(x, where="ms='RO'").total_net_payments.iloc[0]) for x in ("55gy-3b6m", "tnae-8h64")) / 1e6
    assert abs(t["2014-2020"].sum() - ms) < 1, (t["2014-2020"].sum(), ms)
    print("plăți pe perioade, mil. EUR", t.sum().round().to_dict())
    return t.sum(axis=1)


def fonduri():
    q = urllib.parse.urlencode({"$select": "nuts2_id,year,fund,programming_period,modelled_annual_eu_payments,eu_payment_annual", "$where": "country='RO'", "$limit": 5000})
    d = pd.DataFrame(json.loads(descarca("https://cohesiondata.ec.europa.eu/resource/tc55-7ysv.json?" + q)))
    d["an"], d["m"], d["p"] = d.year.astype(int), pd.to_numeric(d.modelled_annual_eu_payments), pd.to_numeric(d.eu_payment_annual)
    d = d[d.an >= 2007]
    assert set(d.nuts2_id) == set(REG), set(d.nuts2_id)
    print("fonduri pe perioade (mil. EUR, modelat / plătit)", (d.groupby("programming_period")[["m", "p"]].sum() / 1e6).round(0).to_dict("index"))
    print("  pe fond", (d.groupby("fund").m.sum() / 1e9).round(2).to_dict())
    pop = eurostat("demo_r_pjanaggr3?sex=T&age=TOTAL&" + "&".join(f"geo={g}" for g in REG), "geo").pivot(index="geo", columns="an", values="v")
    t = d.pivot_table(index="nuts2_id", columns="an", values="m", aggfunc="sum").loc[list(REG)]
    loc = t.cumsum(axis=1).div(pop.loc[list(REG), 2012:2022].mean(axis=1), axis=0)
    pl = plati(d)
    assert list(pl.index) == list(range(2007, pl.index[-1] + 1))
    scrie("fonduri", {"nivel": "regiune", "ani": [int(x) for x in t.columns], "id": list(t.index), "v": matrice(loc, 0),
                      "national": lista(pl / 1e3, 3), "total": round(float(pl.sum() / 1e3), 1)})
    print("  euro/locuitor 2007-2022", loc.iloc[:, -1].round(0).to_dict(), "total mld", round(t.values.sum() / 1e9, 1), "plătit", round(d.p.sum() / 1e9, 1))


if __name__ == "__main__":
    (WEB / "regiuni.json").write_text(json.dumps(REG, ensure_ascii=False, separators=(",", ":")))
    with ThreadPoolExecutor(4) as ex:
        for f in [ex.submit(x) for x in (internet, diaspora, zboruri, fonduri)]:
            f.result()

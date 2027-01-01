"""Suprafețele construite (GISA-new) și pierderea acoperirii arboricole (Hansen), agregate la ~500 m și pe UAT."""
import json
import sys
import urllib.request

import geopandas as gpd
import numpy as np
import rasterio
from raster import (  # primul: curăță mediul PROJ
    ROOT,
    WEB,
    ramp,
    to_mercator,
    webp,
)
from rasterio.features import rasterize
from rasterio.transform import Affine
from rasterio.windows import Window, from_bounds

F, K = 20, 64  # celula de hartă = 20 x 20 pixeli de 30 m; K = numărul maxim de coduri din raster
uat = gpd.read_file(ROOT / "data/raw/limite/uat.geojson").sort_values("siruta").reset_index(drop=True)
B = uat.total_bounds + np.array([-0.02, -0.02, 0.02, 0.02])


def histograme(cale, prag=None):
    """Pentru fiecare celulă și fiecare UAT: suprafața (km2) pe cod. Cu `prag`, numai pixelii cu acoperire arboricolă peste prag."""
    s = rasterio.open(cale)
    c = rasterio.open(prag) if prag else None
    w = from_bounds(*B, s.transform)
    r0, c0 = int(w.row_off), int(w.col_off)
    nr, nc = int(w.height) // F, int(w.width) // F
    cel, pu, total = np.zeros((nr, nc, K), "u2"), np.zeros((len(uat), K)), np.zeros(len(uat))
    pas = 25
    for i in range(0, nr, pas):
        h = min(pas, nr - i)
        win = Window(c0, r0 + i * F, nc * F, h * F)
        a = s.read(1, window=win)
        assert a.max() < K
        tr = s.window_transform(win)
        u = rasterize(((g, k + 1) for k, g in enumerate(uat.geometry)), a.shape, transform=tr, dtype="int32")
        lat = tr.f + tr.e * (np.arange(a.shape[0]) + 0.5)
        r = np.radians(lat)
        grad = (111.412 * np.cos(r) - 0.0935 * np.cos(3 * r)) * (111.132 - 0.559 * np.cos(2 * r))  # km2 pe grad pătrat
        km2 = np.repeat((grad * tr.a * -tr.e)[:, None], a.shape[1], 1)
        bun = u > 0
        total += np.bincount(u[bun] - 1, km2[bun], len(uat))
        if c:
            bun &= c.read(1, window=win) >= 30
        pu += np.bincount((u[bun] - 1) * K + a[bun], km2[bun], len(uat) * K).reshape(-1, K)
        celula = (np.arange(a.shape[0])[:, None] // F * nc + np.arange(a.shape[1]) // F)
        cel[i : i + h] = np.bincount((celula[bun] * K + a[bun]).ravel(), minlength=h * nc * K).reshape(h, nc, K)
    return cel, pu, total, Affine(s.transform.a * F, 0, s.transform.c + c0 * s.transform.a, 0, s.transform.e * F, s.transform.f + r0 * s.transform.e)


def scrie(nume, ani, v, cifre, colturi, **extra):
    (WEB / f"{nume}.json").write_text(json.dumps({"nivel": "uat", "ani": ani, "id": uat.siruta.tolist(), "v": v.tolist(), "colturi": colturi,
        "national": {"ani": ani, "v": cifre}, **extra}, separators=(",", ":")))


def impermeabil():
    """Terenul impermeabilizat, km²: Eurostat sdg_11_32, din seria Copernicus armonizată. A doua estimare, pentru comparație."""
    url = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sdg_11_32?format=JSON&geo=RO&unit=KM2"
    d = json.load(urllib.request.urlopen(url, timeout=60))
    an = d["dimension"]["time"]["category"]["index"]
    return {"ani": [int(a) for a in an], "v": [d["value"].get(str(i)) for i in an.values()]}


def construit():
    cel, pu, total, tr = histograme(ROOT / "data/raw/gisa/60N_20E.tif")
    cod = {a: a - 1982 for a in range(2006, 2022)}  # 1=1972, 2=1978, 3=1985, 4=1986 ... 39=2021
    ani, kb = list(cod), 0
    f = {a: cel[..., 1 : k + 1].sum(-1) / F**2 * 100 for a, k in cod.items()}
    # „An cu an”: culoare exact proporțională cu suprafața. „Schimbarea”: de trei ori mai tare, scris în legendă, peste ce era construit în 2006.
    ALB, GRI = [(0, (30, 52, 112, 0)), (100, (30, 52, 112, 255))], [(0, (138, 150, 178, 0)), (100, (138, 150, 178, 255))]
    AUR = [(0, (190, 104, 0, 0)), (100 / 3, (190, 104, 0, 255))]
    for a in ani:
        img, colturi = to_mercator(f[a], tr, 1400)
        kb += webp(ramp(img, ALB), WEB / f"construit/{a}.webp", 72, 75) // 1024
    kb += webp(ramp(to_mercator(f[2006], tr, 1400)[0], GRI), WEB / "construit/fond.webp", 72, 75) // 1024
    img, _ = to_mercator(f[2021] - f[2006], tr, 1400)
    kb += webp(ramp(img, AUR), WEB / "construit/delta.webp", 72, 75) // 1024
    v = np.stack([pu[:, 1 : k + 1].sum(1) * 100 for k in cod.values()], 1).round(0)  # hectare
    nat = [round(float(x) / 100) for x in v.sum(0)]
    scrie("construit", ani, v, nat, colturi, fond=True,
          serii=[{"nume": "GISA, ca pe hartă", "ani": ani, "v": nat}, {"nume": "Copernicus", **impermeabil()}])
    nume = dict(zip(uat.siruta, uat.nume, strict=True))
    top = np.argsort(v[:, 0] - v[:, -1])[:8]
    print("construit km2", dict(zip(ani, nat, strict=True)), "% țară", round(nat[0] / total.sum() * 100, 2), round(nat[-1] / total.sum() * 100, 2), "suprafața țării", round(total.sum()), kb, "KB")
    print("  creșteri ha", [(nume[uat.siruta[i]], v[i, 0], v[i, -1]) for i in top])


def padure():
    cel, pu, _total, tr = histograme(ROOT / "data/raw/hansen/lossyear.tif", ROOT / "data/raw/hansen/treecover2000.tif")
    ani, kb = list(range(2007, 2026)), 0
    # Transparență liniară: cantitatea de culoare este exact proporțională cu suprafața. Fără amplificare, altfel tăierile răzlețe par pădure dispărută.
    VERDE, ROSU = [(0, (150, 180, 144, 0)), (100, (150, 180, 144, 255))], [(0, (158, 48, 20, 0)), (100, (158, 48, 20, 255))]
    fond, _ = to_mercator(cel.sum(-1) / F**2 * 100, tr, 1400)  # pădurea din 2000, sub pierderi
    kb += webp(ramp(fond, VERDE), WEB / "padure/fond.webp", 72, 75) // 1024
    for a in ani:
        img, colturi = to_mercator(cel[..., 7 : a - 1999].sum(-1) / F**2 * 100, tr, 1400)
        kb += webp(ramp(img, ROSU), WEB / f"padure/{a}.webp", 72, 75) // 1024
    v = np.stack([pu[:, 7 : a - 1999].sum(1) * 100 for a in ani], 1).round(0)
    an_cu_an = [round(float(pu[:, a - 2000].sum()), 1) for a in range(2001, 2026)]
    baza = float(pu.sum())
    scrie("padure", ani, v, [round(float(x) / 100) for x in v.sum(0)], colturi, fond=True, anual={"ani": list(range(2001, 2026)), "v": an_cu_an}, baza=round(baza),
          serii=[{"nume": "Pierdere anuală", "ani": list(range(2001, 2026)), "v": an_cu_an}])
    jud = pd_sum(uat.judet, v[:, -1], pu.sum(1) * 100)
    print("pădure în 2000 (>=30%) km2", round(baza), "| pierdere 2007-2025 km2", round(v[:, -1].sum() / 100), f"= {v[:, -1].sum() / 100 / baza:.1%}", kb, "KB")
    print("  anual", dict(zip(range(2001, 2026), an_cu_an, strict=True)))
    print("  județe %", jud)


def pd_sum(j, x, b):
    import pandas as pd
    t = pd.DataFrame({"j": j, "x": x, "b": b}).groupby("j").sum()
    return (t.x / t.b * 100).round(1)[t.b > 30000].sort_values(ascending=False).head(6).to_dict()


for n in sys.argv[1:] or ("construit", "padure"):
    {"construit": construit, "padure": padure}[n]()

"""Verifică fișierele publicate. Rulare: uv run pytest etl -q"""
import itertools
import json
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

D = Path(__file__).resolve().parents[1] / "web/public/data"
UAT = ["populatie-domiciliu", "imbatrinire", "locuinte", "salariati", "turism", "apa", "lumini"]


def j(n): return json.loads((D / f"{n}.json").read_text())


@pytest.mark.parametrize("n", UAT)
def test_uat_complet(n):
    d, loc = j(n), {x[0] for x in j("localitati")}
    assert set(d["id"]) == loc and len(loc) == 3181
    assert all(len(r) == len(d["ani"]) for r in d["v"])
    assert d["ani"] == list(range(2006, d["ani"][-1] + 1)) and d["ani"][-1] >= 2025


@pytest.mark.parametrize("n", ["pib", "viata"])
def test_judete(n):
    d = j(n)
    assert set(d["id"]) == set(j("judete")) and len(d["id"]) == 42
    assert all(v is not None for r in d["v"] for v in r)


def test_rezidenti_pe_judete():
    d = j("populatie")
    assert set(d["id"]) == set(j("judete"))
    assert d["ani"] == list(range(2012, d["ani"][-1] + 1)) and d["ani"][-1] >= 2026
    nat = dict(zip(d["national"]["ani"], d["national"]["v"], strict=True))
    for i, y in enumerate(d["ani"]):
        assert sum(r[i] for r in d["v"]) == nat[y], y
    assert nat[2026] == 19041322  # INS POP105A


def test_valori_cunoscute():
    loc = j("locuinte")
    r = loc["v"][loc["id"].index(54975)]
    assert (r[0], r[loc["ani"].index(2025)]) == (118582, 163582)  # Cluj-Napoca, INS LOC101B
    pib = j("pib")
    assert pib["v"][pib["id"].index("RO321")][pib["ani"].index(2024)] == 227
    assert pib["eroare_medie"] < 0.5
    rec = [pib["dif_national"][pib["ani"].index(y)] for y in pib["reconstruit"]]
    assert pib["reconstruit"] == list(range(2006, 2012)) and max(map(abs, rec)) < 0.5


def test_comune_despartite_fara_salt():
    d = j("populatie-domiciliu")
    for s in (4188, 9026, 100870, 180064, 159142, 159525):
        r = d["v"][d["id"].index(s)]
        assert all(b / a > 0.85 for a, b in itertools.pairwise(r)), s


def test_domicilii_noi():
    d = j("populatie-domiciliu")
    v = d["veniti"]
    assert v["161945"] == 71043 and v["95060"] == 54019 and "57706" not in v and 50 < len(v) < 150
    assert all(n >= 0.05 * d["v"][d["id"].index(int(s))][-1] for s, n in v.items())


def test_autostrazi_fata_de_eurostat():
    d = j("autostrazi")
    es = {2007: 281, 2010: 332, 2013: 644, 2018: 823, 2020: 920, 2022: 949, 2023: 997, 2024: 1137, 2025: 1268}
    for y, km in es.items():
        assert abs(d["autostrada"][d["ani"].index(y)] - km) <= 35, y
    assert all(a <= b for a, b in zip(d["autostrada"], d["autostrada"][1:]))


@pytest.mark.parametrize("n", ["lumini", "temperatura", "construit", "padure"])
def test_imagini(n):
    for k in [*j(n)["ani"], *(["delta"] if n != "padure" else [])]:
        assert (D / n / f"{k}.webp").stat().st_size > 5000, k


@pytest.mark.parametrize("n", ["construit", "padure"])
def test_fond(n):
    assert j(n)["fond"] and (D / n / "fond.webp").stat().st_size > 5000


@pytest.mark.parametrize("n", ["internet", "fonduri"])
def test_regiuni(n):
    d = j(n)
    assert set(d["id"]) == set(j("regiuni")) and len(d["id"]) == 8
    assert all(len(r) == len(d["ani"]) and None not in r for r in d["v"])


def test_lumini_schimbarea():
    """Pe harta schimbării: centrul Bucureștiului e roșiatic (saturat), iar Sinaia nu mai apare puternic întunecată."""
    c = j("lumini")["colturi"]
    im = np.asarray(Image.open(D / "lumini/delta.webp").convert("RGBA")).astype(int)

    def merc(la):
        return np.log(np.tan(np.pi / 4 + np.radians(la) / 2))

    def px(lo, la):
        x = (lo - c[0][0]) / (c[1][0] - c[0][0]) * im.shape[1]
        y = (merc(c[0][1]) - merc(la)) / (merc(c[0][1]) - merc(c[2][1])) * im.shape[0]
        return im[int(y), int(x)]
    r, _, b, a = px(26.10, 44.435)
    assert a > 200 and abs(r - 200) < 15 and abs(b - 61) < 15
    r, _, b, _ = px(25.55, 45.35)
    assert b - r < 90  # albastrul plin are 136
    for lo in (27.535, 27.655):  # inelul luminos și neschimbat al Iașiului se vede, nu e transparent
        assert px(lo, 47.16)[3] > 150


def test_viata_doar_crestere():
    """Scara „Schimbării” are o singură direcție: niciun județ nu a coborît sub nivelul din 2006."""
    d = j("viata")
    assert all(x >= r[0] for r in d["v"] for x in r)
    c = [r[d["ani"].index(2022)] - r[d["ani"].index(2021)] for r in d["v"]]
    assert sum(x < 0 for x in c) > 35  # căderea din pandemie, în seria INS
    assert min(zip(d["national"]["v"][10:], d["national"]["ani"][10:]))[1] == 2021


def test_pib_ilfov():
    """Ilfovul e singurul județ în scădere, de aceea scara are o singură culoare sub zero."""
    d, n = j("pib"), j("judete")
    assert (d["ani"][0], d["ani"][-1]) == (2006, 2024)
    assert [(n[i], r[0], r[-1]) for i, r in zip(d["id"], d["v"]) if r[-1] <= r[0]] == [("Ilfov", 75, 73)]


def test_internet_doar_crestere():
    """Scara „Schimbării” are o singură direcție: nicio regiune nu a coborît sub nivelul din 2008."""
    assert all(x >= r[0] for r in j("internet")["v"] for x in r)


def test_fonduri_plati():
    d = j("fonduri")
    n = dict(zip(d["national"]["ani"], d["national"]["v"]))
    assert d["ani"] == list(range(2007, 2023)) and list(n) == list(range(2007, 2027))
    assert 75.5 < d["total"] < 76.5 and abs(sum(n.values()) - d["total"]) < 0.06
    assert max(n, key=n.get) == 2026 and 0.3 < sum(n[a] for a in range(2023, 2027)) / d["total"] < 0.334
    assert 51 < sum(n[a] for a in d["ani"]) < 52


def test_diaspora_fara_zerouri_false():
    d = j("diaspora")
    assert all(v != 0 for r in d["v"] for v in r if v is not None)
    uk = d["id"].index("UK")
    assert d["din"][uk][-1] == 2019 and d["v"][uk][-1] == d["v"][uk][d["ani"].index(2019)]
    assert d["national"]["v"][0] == 904601 and d["national"]["v"][-1] > 2.2e6


def test_zboruri():
    d = j("zboruri")
    capete = {c for r in d["id"] for c in r.split("_")}
    assert capete == set(d["puncte"]) == set(d["nume"])
    tot = dict(zip(d["national"]["ani"], d["national"]["v"], strict=True))
    for i, y in enumerate(d["ani"]):  # rutele de pe hartă acoperă aproape tot traficul
        assert sum(r[i] or 0 for r in d["v"]) > 0.95 * tot[y], y


def test_energie_fara_goluri():
    d = j("energie")
    for s in d["serii"]:
        v = s["v"][s["ani"].index(2014):]
        assert all(b > 0.9 * a for a, b in itertools.pairwise(v)), s["nume"]
    assert d["national"]["v"][0] == 1


def test_natura():
    d = j("natura")
    v = d["national"]["v"]
    assert d["situri"] == 606 and d["ani"] == [2006, 2007, 2011, 2016] and v[-1] == v[-2]
    assert 6.5 < v[0] < 7.5 and 23 < v[-1] < 24 and v[-1] / v[0] > 3  # titlul: „s-a triplat”
    assert all(a <= b + 0.2 for r in d["v"] for a, b in itertools.pairwise(r))


def test_acoperire():
    c, p = j("construit"), j("padure")
    assert len(c["id"]) == len(p["id"]) == 3181
    for d in (c, p):
        assert all(a <= b for a, b in zip(d["national"]["v"], d["national"]["v"][1:]))
    assert c["national"]["v"][0] == 5211 and c["national"]["v"][-1] == 6467 and p["national"]["v"][-1] == 3816
    e = c["serii"][1]
    assert {2006, 2021} <= set(e["ani"]) and all(3000 < v < 5000 for v in e["v"])


def test_cercetare():
    d = j("cercetare")
    assert set(d["id"]) <= {x[0] for x in j("localitati")} and d["national"]["v"][-1] == 856.4
    assert sum(r[-1] for r in d["v"]) > 0.99 * 856


def test_explicatii_populatie():
    """Cifrele scrise în textul despre populație."""
    m = json.loads((Path(__file__).parent / "migratie.json").read_text())
    d, r = m["domiciliu"], m["resedinta"]
    assert (round(d["veniti"], -3), round(d["plecati"], -3), round(d["vaslui_oras"], -3)) == (587000, 490000, 71000)
    assert (round(100 * d["est"] / d["veniti"]), round(100 * d["bucuresti"] / d["veniti"])) == (53, 23)
    s = [sum(r[k][str(a)] for a in range(2022, 2026)) for k in ("veniti", "plecati")]
    assert (round(s[0], -4), round(s[1], -3), round(sum(m["spor_natural"][str(a)] for a in range(2022, 2026)), -3)) == (1210000, 862000, -379000)
    assert all(r["plecati"][str(a)] > r["veniti"][str(a)] for a in range(2008, 2022))
    assert (round(m["straini"]["2012"], -3), round(m["straini"]["2025"], -3)) == (74000, 369000)
    assert (round(m["nascuti_md"]["2013"], -3), round(m["nascuti_md"]["2025"], -3), round(m["cetateni_md"]["2025"], -3)) == (60000, 386000, 10000)
    v = m["veniti_2024"]
    assert 0.63 < v["RO"] / v["TOTAL"] < 0.667 and (round(v["UA"], -3), round(v["NP"], -3)) == (36000, 15000)
    p = j("populatie-domiciliu")
    assert round(p["domiciliu"]["v"][p["domiciliu"]["ani"].index(2022)] / 1e6, 2) == 22.03

"""Verifică fișierele publicate. Rulare: uv run pytest etl -q"""
import itertools
import json
from pathlib import Path

import pytest

D = Path(__file__).resolve().parents[1] / "web/public/data"
UAT = ["populatie", "imbatrinire", "locuinte", "salariati", "turism", "apa", "lumini"]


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
    d = j("populatie-rezidenta")
    assert set(d["id"]) == set(j("judete")) == set(j("judete_puncte"))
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
    d = j("populatie")
    for s in (4188, 9026, 100870, 180064, 159142, 159525):
        r = d["v"][d["id"].index(s)]
        assert all(b / a > 0.85 for a, b in itertools.pairwise(r)), s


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


@pytest.mark.parametrize("n", ["internet", "fonduri"])
def test_regiuni(n):
    d = j(n)
    assert set(d["id"]) == set(j("regiuni")) and len(d["id"]) == 8
    assert all(len(r) == len(d["ani"]) and None not in r for r in d["v"])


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
    assert d["situri"] == [373, 538, 606] and 22 < d["national"]["v"][-1] < 24
    assert all(a <= b + 0.2 for r in d["v"] for a, b in itertools.pairwise(r))


def test_acoperire():
    c, p = j("construit"), j("padure")
    assert len(c["id"]) == len(p["id"]) == 3181
    for d in (c, p):
        assert all(a <= b for a, b in zip(d["national"]["v"], d["national"]["v"][1:]))
    assert c["national"]["v"][0] == 5211 and c["national"]["v"][-1] == 6467 and p["national"]["v"][-1] == 3816


def test_cercetare():
    d = j("cercetare")
    assert set(d["id"]) <= {x[0] for x in j("localitati")} and d["national"]["v"][-1] == 856.4
    assert sum(r[-1] for r in d["v"]) > 0.99 * 856

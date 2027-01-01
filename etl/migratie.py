"""Cifrele din explicațiile despre populație: domicilii noi, migrație, străini. Scrie etl/migratie.json, verificat în teste."""
import json
import urllib.request
from pathlib import Path

import pandas as pd

RAW = Path(__file__).resolve().parents[1] / "data/raw/tempo"
ES = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/"
EST = ("Iasi", "Vaslui", "Galati", "Botosani", "Suceava")


def ins(cod):
    d = pd.read_csv(RAW / f"{cod}.csv", dtype=str)
    d.columns = [c.strip() for c in d.columns]
    d["an"], d["v"] = d.Ani.str[-4:].astype(int), pd.to_numeric(d.Valoare)
    return d


def eurostat(q):
    with urllib.request.urlopen(ES + q + "&geo=RO&format=JSON", timeout=60) as r:
        d = json.load(r)
    assert all(x == 1 for x in d["size"][:-1]), (d["id"], d["size"])
    t = d["dimension"]["time"]["category"]["index"]
    return {int(a): d["value"][str(i)] for a, i in t.items() if str(i) in d["value"]}


def main():
    v = ins("POP310E").query("2006 <= an <= 2025")
    e = ins("POP309A").query("2006 <= an <= 2025")
    e = e[e.filter(like="Macroregiuni").iloc[:, 0].str.startswith("MACROREGIUNEA")]
    jud = v.groupby("Judete").v.sum()
    loc = v.groupby(v.Localitati.str.extract(r"^(\d+)")[0]).v.sum()
    temp = {k: {int(a): int(x) for a, x in ins(c).groupby("an").v.sum().items()} for k, c in (("veniti", "POP321A"), ("plecati", "POP320A"))}
    q = "sex=T&age=TOTAL&unit=NR"
    out = {
        "domiciliu": {"veniti": int(v.v.sum()), "plecati": int(e.v.sum()), "est": int(jud[list(EST)].sum()),
                      "bucuresti": int(jud["Municipiul Bucuresti"]), "vaslui_oras": int(loc["161945"])},
        "resedinta": temp,
        "spor_natural": eurostat("demo_gind?indic_de=NATGROW&sinceTimePeriod=2022"),
        "straini": eurostat(f"migr_pop1ctz?{q}&citizen=FOR_STLS"),
        "cetateni_md": eurostat(f"migr_pop1ctz?{q}&citizen=MD"),
        "nascuti_md": eurostat(f"migr_pop3ctb?{q}&c_birth=MD"),
        "veniti_2024": {c: eurostat(f"migr_imm1ctz?{q}&agedef=COMPLET&citizen={c}")[2024] for c in ("TOTAL", "RO", "UA", "NP")},
    }
    Path(__file__).with_suffix(".json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(json.dumps(out["domiciliu"]))


if __name__ == "__main__":
    main()

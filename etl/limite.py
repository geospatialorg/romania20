"""Limite UAT, județe, regiuni și conturul țării, de la geo-spatial.org (date ANCPI îmbunătățite), în fișiere pentru web."""
import json
import os
import re
import subprocess
import urllib.request
from pathlib import Path

for _k in ("PROJ_LIB", "PROJ_DATA"):  # un PROJ străin (ex. Anaconda) strică reproiectarea
    os.environ.pop(_k, None)

import geopandas as gpd
import pandas as pd
from pyproj.transformer import TransformerGroup

ROOT = Path(__file__).resolve().parents[1]
RAW, WEB = ROOT / "data/raw", ROOT / "web/public/data"
LIM = RAW / "limite"
URL = "https://services.geo-spatial.org/data/administrative_boundaries/"
FISIERE = {"uat": "lau/ro_admin_lau_simplified_bucharest_merged_polygon", "judete": "county/ro_admin_county_simplified_polygon",
           "regiuni": "region/ro_admin_region_simplified_polygon", "tara": "country/ro_admin_country_simplified_polygon"}
# indicativul județului -> codul NUTS 3, folosit de Eurostat; primele patru caractere dau regiunea
NUTS = {"BH": "RO111", "BN": "RO112", "CJ": "RO113", "MM": "RO114", "SM": "RO115", "SJ": "RO116", "AB": "RO121", "BV": "RO122", "CV": "RO123",
        "HR": "RO124", "MS": "RO125", "SB": "RO126", "BC": "RO211", "BT": "RO212", "IS": "RO213", "NT": "RO214", "SV": "RO215", "VS": "RO216",
        "BR": "RO221", "BZ": "RO222", "CT": "RO223", "GL": "RO224", "TL": "RO225", "VN": "RO226", "AG": "RO311", "CL": "RO312", "DB": "RO313",
        "GR": "RO314", "IL": "RO315", "PH": "RO316", "TR": "RO317", "B": "RO321", "IF": "RO322", "DJ": "RO411", "GJ": "RO412", "MH": "RO413",
        "OT": "RO414", "VL": "RO415", "AR": "RO421", "CS": "RO422", "HD": "RO423", "TM": "RO424"}
SIRUTA_BUCURESTI = 179132  # în sursă, Bucureștiul unificat are codul județului, 403
MICI = {"de", "din", "la", "cu", "sub", "pe", "lui", "cel"}
CORECTII = {6592: "Râmetea", 34422: "Silivașu de Câmpie", 59238: "Râșca", 33364: "Ilva Mică"}  # după INS


def descarca(strat):
    f = LIM / "geo-spatial" / (FISIERE[strat].split("/")[1] + ".gpkg")
    if not f.exists():
        f.parent.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(URL + FISIERE[strat] + ".gpkg", timeout=120) as r:
            f.write_bytes(r.read())
    return gpd.read_file(f)


def scriere(s):
    """Sursa are majuscule greșite după diacritice („BăLan”, „șTei”)."""
    p = re.split(r"([\s\-]+)", s)
    return "".join(x if k % 2 else x.lower() if k and x.lower() in MICI else x[:1].upper() + x[1:].lower() for k, x in enumerate(p))


def main():
    # fără această verificare, PROJ poate folosi pe tăcute o transformare aproximativă, cu erori de peste 100 m
    assert TransformerGroup(3844, 4326).transformers[0].accuracy <= 3
    uat, jud, reg, tara = (descarca(k) for k in FISIERE)
    uat["siruta"] = uat.natCode.replace(403, SIRUTA_BUCURESTI)
    uat["nume"] = uat.name.map(scriere)
    uat["nume"] = uat.siruta.map(CORECTII).fillna(uat.nume).replace("Cuza Voda", "Cuza Vodă")
    uat["judet"] = uat.county
    uat["tip"] = uat.natLevName.map(lambda s: {"Com": "comună", "Ora": "oraș", "Mun": "municipiu", "Sec": "municipiu"}[s[:3]])
    jud["NUTS_ID"], jud["nume"] = jud.mnemonic.map(NUTS), jud.name
    reg = reg.merge(jud.groupby("regionId").NUTS_ID.agg(lambda s: "|".join(sorted({x[:4] for x in s}))).reset_index(), on="regionId").rename(columns={"name": "nume"})
    assert len(jud) == jud.NUTS_ID.nunique() == 42 and len(reg) == 8 and reg.NUTS_ID.str.len().eq(4).all()

    pop = pd.read_csv(RAW / "tempo/POP107D.csv", dtype=str)
    pop.columns = [c.strip() for c in pop.columns]
    pop = pop[(pop.iloc[:, 0] == "Total") & (pop.Sexe == "Total") & (pop.Ani == pop.Ani.max())]
    pop = pop.set_index(pop.Localitati.str.extract(r"^(\d+)")[0].astype(int)).Valoare.astype(int)
    assert set(uat.siruta) == set(pop.index) and len(uat) == 3181, "SIRUTA diferă de INS"
    uat["pop"] = uat.siruta.map(pop)

    uat, jud, reg, tara = (g.to_crs(4326) for g in (uat.sort_values("siruta"), jud.sort_values("NUTS_ID"), reg.sort_values("NUTS_ID"), tara))
    WEB.mkdir(parents=True, exist_ok=True)
    for g, nume, col in ((uat, "uat", ["siruta", "nume", "judet", "tip"]), (jud, "judete", ["NUTS_ID", "nume"]), (reg, "regiuni", ["NUTS_ID", "nume"]), (tara, "tara", [])):
        g[[*col, "geometry"]].to_file(LIM / f"{nume}.geojson", driver="GeoJSON")
    subprocess.run(["tippecanoe", "-q", "-f", "-o", str(WEB / "limite.pmtiles"), "-Z4", "-z10", "--detect-shared-borders",
                    "--no-tile-size-limit", "--no-feature-limit", "--coalesce-densest-as-needed", "-S", "4",
                    *(x for n in ("uat", "judete", "regiuni") for x in ("-L", f"{n}:{LIM / n}.geojson"))], check=True)
    idx = [[int(s), n, jd, t, *map(float, bb), int(p)] for s, n, jd, t, p, bb in
           zip(uat.siruta, uat.nume, uat.judet, uat.tip, uat["pop"], uat.bounds.round(3).values)]
    (WEB / "localitati.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")))
    print(len(idx), uat.tip.value_counts().to_dict(), (WEB / "limite.pmtiles").stat().st_size // 1024, "KB pmtiles")


if __name__ == "__main__":
    main()

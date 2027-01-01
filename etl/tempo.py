"""Client pentru INS TEMPO-Online.

Metoda urmează lecțiile documentate în https://github.com/gov2-ro/tempo-ins-dump
(cod rescris): interogări împărțite pe județe sub limita de 30.000 de celule,
octeți Windows-1250 rătăciți în răspunsuri UTF-8, erori trimise cu HTTP 200.
Un județ care eșuează oprește toată matricea: nu publicăm date parțiale.
"""
from __future__ import annotations

import csv
import io
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pandas as pd
import requests

URL = "http://statistici.insse.ro:8077/tempo-ins/"
RAW = Path(__file__).resolve().parents[1] / "data/raw/tempo"
MAX_CELLS = 25_000
WORKERS = 4
AGES = ["Total", "0- 4 ani", "5- 9 ani", "10-14 ani", "65-69 ani", "70-74 ani", "75-79 ani", "80-84 ani", "85 ani si peste"]
TOATE: list[str] = []  # păstrează și rîndul TOTAL: la POP105A, județele încep în 2012, dar totalul pe țară în 2003


def norm(s: str) -> str:
    return re.sub(r"\s+", "", s).lower()


# Pentru fiecare matrice: ce opțiuni păstrăm din dimensiunile ne-geografice.
MATRICES: dict[str, dict[str, list[str]]] = {
    "POP107D": {"Varste": AGES, "Sexe": ["Total"]},
    "POP105A": {"Varste": ["Total"], "Sexe": ["Total"], "Medii": ["Total"], "Macroregiuni": TOATE},
    "LOC101B": {"Forme": ["Total"]},
    "FOM104D": {},
    "GOS106B": {},
    "GOS110A": {},
    "TUR104E": {"Tipuri": ["Total"]},
    "POP309A": {"Sexe": ["Total"]},
    "POP310E": {},
    "POP320A": {"Varste": ["Total"], "Sexe": ["Total"]},
    "POP321A": {"Varste": ["Total"], "Sexe": ["Total"]},
    "POP217A": {"Medii": ["Total"], "Sexe": ["Total"]},
}


def decode(b: bytes) -> str:
    try:
        return b.decode("utf-8")
    except UnicodeDecodeError:
        return "".join(
            chunk.decode("utf-8") if ok else chunk.decode("cp1250", "replace") for ok, chunk in _split_utf8(b)
        )


def _split_utf8(b: bytes):
    while b:
        try:
            b.decode("utf-8")
            yield True, b
            return
        except UnicodeDecodeError as e:
            if e.start:
                yield True, b[: e.start]
            yield False, b[e.start : e.end]
            b = b[e.end :]


def county_of(options: list[dict]) -> dict:
    return {o["nomItemId"]: o for o in options}


def pivot(meta: dict, code: str, parts: list[list[int]]) -> list[list[str]]:
    det = meta["details"]
    body = {
        "language": "ro",
        "encQuery": ":".join(",".join(map(str, p)) for p in parts),
        "matCode": code,
        "matMaxDim": det["matMaxDim"],
        "matUMSpec": det["matUMSpec"],
        "matRegJ": det.get("matRegJ", 0),
    }
    err = None
    for wait in (0, 3, 10, 30):
        time.sleep(wait)
        try:
            r = requests.post(URL + "pivot", json=body, timeout=(15, 120))
            r.raise_for_status()
            text = decode(r.content)
            low = text[:2000].lower()
            if "nu poate fi returnat" in low or "could not be returned" in low or "30000" in low and "celule" in low:
                raise RuntimeError(text[:200])
            rows = [[c.strip() for c in row] for row in csv.reader(io.StringIO(text)) if row]
            if not rows or not rows[0][-1].lower().startswith("valoare"):
                raise RuntimeError("antet neașteptat: " + text[:200])
            return rows
        except (requests.RequestException, RuntimeError) as e:
            err = e
    raise RuntimeError(f"{code}: {err}")


def fetch(code: str) -> pd.DataFrame:
    meta = requests.get(URL + f"matrix/{code}", timeout=60).json()
    dims = meta["dimensionsMap"]
    labels = [d["label"].strip() for d in dims]
    parts: list[list[int]] = []
    for d, label in zip(dims, labels):
        opts = d["options"]
        keep = next((v for k, v in MATRICES[code].items() if label.startswith(k)), None)
        if keep:
            want = {norm(k) for k in keep}
            sel = [o for o in opts if norm(o["label"]) in want]
            if len(sel) != len(want):
                raise RuntimeError(f"{code}/{label}: am găsit {[o['label'] for o in sel]} din {keep}")
        else:
            sel = opts if keep is TOATE else [o for o in opts if norm(o["label"]) != "total"] or opts
        parts.append([o["nomItemId"] for o in sel])

    li = next((i for i, x in enumerate(labels) if x.startswith(("Localitati", "Municipii"))), None)
    yi = next(i for i, x in enumerate(labels) if x.startswith("Ani"))
    jobs = []
    if li is None:
        jobs.append(parts)
    else:
        ji = next(i for i, x in enumerate(labels) if x.startswith("Judete"))
        by_county: dict[int, list[int]] = {}
        known = set(parts[li])
        for o in dims[li]["options"]:
            if o["nomItemId"] in known:
                by_county.setdefault(o["parentId"], []).append(o["nomItemId"])
        missing = set(by_county) - set(parts[ji])
        if missing:
            raise RuntimeError(f"{code}: localități fără județ {missing}")
        for county, locs in by_county.items():
            other = 1
            for i, p in enumerate(parts):
                if i not in (li, ji, yi):
                    other *= len(p)
            step = max(1, MAX_CELLS // (other * len(locs)))
            for s in range(0, len(parts[yi]), step):
                q = list(parts)
                q[ji], q[li], q[yi] = [county], locs, parts[yi][s : s + step]
                jobs.append(q)
    t = time.time()
    with ThreadPoolExecutor(WORKERS) as ex:
        res = list(ex.map(lambda q: pivot(meta, code, q), jobs))
    head = res[0][0]
    if any(r[0] != head for r in res):
        raise RuntimeError(f"{code}: antete diferite")
    df = pd.DataFrame([row for r in res for row in r[1:]], columns=head)
    RAW.mkdir(parents=True, exist_ok=True)
    df.to_csv(RAW / f"{code}.csv", index=False)
    print(f"{code}: {len(df)} rînduri, {len(jobs)} cereri, {time.time() - t:.0f} s", flush=True)
    return df


if __name__ == "__main__":
    for c in sys.argv[1:] or MATRICES:
        fetch(c)

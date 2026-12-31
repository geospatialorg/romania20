"""Starea rețelei rapide din OSM la 1 ianuarie, an de an (Overpass, date istorice din sept. 2012)."""
import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests

OUT = Path(__file__).resolve().parents[1] / "data/raw/autostrazi"
HOSTS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"]
Q = """[out:json][timeout:90]{date};
area["ISO3166-1"="RO"][admin_level=2]->.ro;
(way(area.ro)[highway=motorway];
 way(area.ro)[highway=trunk][motorroad=yes];
 way(area.ro)[highway=trunk][ref~"^DEx"];);
out tags geom;"""


def one(when):
    f = OUT / f"{when or 'acum'}.json"
    if f.exists():
        return when, "există"
    q = Q.replace("{date}", f'[date:"{when}T00:00:00Z"]' if when else "")
    err = None
    for i, wait in enumerate((0, 5, 15, 30)):
        time.sleep(wait)
        try:
            r = requests.post(HOSTS[i % 2], data={"data": q}, timeout=100, headers={"User-Agent": "delta20-etl/0.1"})
            r.raise_for_status()
            d = r.json()
            if not d["elements"]:
                raise ValueError("gol: " + str(d.get("remark"))[:100])
            f.write_text(json.dumps(d))
            return when or "acum", len(d["elements"])
        except (requests.RequestException, ValueError) as e:
            err = str(e)[:120]
    return when, "EROARE " + err


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    dates = sys.argv[1:] or [""] + [f"{y}-01-01" for y in range(2013, 2027)]
    with ThreadPoolExecutor(2) as ex:
        for r in ex.map(one, dates):
            print(*r, flush=True)

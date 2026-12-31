"""Decupează România din Harmonized Nighttime Lights 1992–2025 (Zenodo 20558766, CC BY 4.0).

Varianta bloomtopcode_fix: corectată și pentru halou, și pentru saturația din orașe.
Citește doar membrii necesari din arhivă, prin cereri HTTP parțiale.
"""
import io
import json
import re
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import rasterio
from rasterio.io import MemoryFile
from rasterio.windows import from_bounds

OUT = Path(__file__).resolve().parents[1] / "data/raw/lumini_zenodo"
BBOX = (20.0, 43.5, 30.0, 48.5)
YEARS = range(2005, 2026)


class HttpFile(io.RawIOBase):
    def __init__(self, url, size):
        self.url, self.n, self.p = url, size, 0

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.p

    def seek(self, o, w=0):
        self.p = o if w == 0 else self.p + o if w == 1 else self.n + o
        return self.p

    def readinto(self, b):
        if self.p >= self.n:
            return 0
        end = min(self.n, self.p + len(b)) - 1
        req = urllib.request.Request(self.url, headers={"Range": f"bytes={self.p}-{end}"})
        d = urllib.request.urlopen(req, timeout=60).read()
        b[: len(d)] = d
        self.p += len(d)
        return len(d)


def one(args):
    url, size, year = args
    dst = OUT / f"{year}.tif"
    if dst.exists():
        return year, "există"
    z = zipfile.ZipFile(io.BufferedReader(HttpFile(url, size), 8 << 20))
    name = next(n for n in z.namelist() if re.search(rf"DMSP{year}_", n) and n.endswith(".tif"))
    with MemoryFile(z.read(name)) as m, m.open() as s:
        w = from_bounds(*BBOX, s.transform).round_offsets().round_lengths()
        a = s.read(1, window=w)
        prof = {"driver": "GTiff", "height": a.shape[0], "width": a.shape[1], "count": 1, "dtype": a.dtype, "crs": s.crs,
                    "nodata": s.nodata, "transform": s.window_transform(w), "compress": "deflate"}
    with rasterio.open(dst, "w", **prof) as d:
        d.write(a, 1)
    return year, a.shape, a.dtype, float(a.max())


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    meta = json.load(urllib.request.urlopen("https://zenodo.org/api/records/20558766", timeout=30))
    f = next(x for x in meta["files"] if x["key"] == "bloomtopcode_fix.zip")
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(one, [(f["links"]["self"], f["size"], y) for y in YEARS]):
            print(*r, flush=True)

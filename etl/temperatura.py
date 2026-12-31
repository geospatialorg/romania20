"""Medii anuale de temperatură din gridurile zilnice Meteo România (CC BY 4.0), nivelul de 4 km.

Media zilnică = (tmax + tmin) / 2. Păstrăm doar anii compleți (cel puțin 360 de zile).
"""
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import xarray as xr

URL = "https://opendata.geo.meteoromania.ro/data/grid/ro_grid_daily.zarr"
OUT = Path(__file__).resolve().parents[1] / "data/raw/temperatura.npz"
STEP = 512  # lungimea unui shard pe axa timpului


def main():
    t0 = time.time()
    ds = xr.open_zarr(URL, group="2", consolidated=False)
    years = ds.time.dt.year.values
    n = len(years)
    uniq = np.unique(years)
    shape = (len(uniq), ds.sizes["lat"], ds.sizes["lon"])

    def part(s):
        tx = ds.tmax.isel(time=slice(s, s + STEP)).values
        tn = ds.tmin.isel(time=slice(s, s + STEP)).values
        m, y, out = (tx + tn) / 2, years[s : s + STEP], {}
        for yr in np.unique(y):
            k = y == yr
            out[yr] = (np.nansum(m[k], 0), np.isfinite(m[k]).sum(0), (tn[k] > 20).sum(0), (tx[k] >= 35).sum(0))
        return out

    acc = [np.zeros(shape) for _ in range(4)]
    with ThreadPoolExecutor(4) as ex:
        for i, res in enumerate(ex.map(part, range(0, n, STEP))):
            for yr, vals in res.items():
                for a, v in zip(acc, vals):
                    a[np.searchsorted(uniq, yr)] += v
            if i % 10 == 0:
                print(i, f"{time.time() - t0:.0f} s", flush=True)
    s, c, trop, hot = acc
    ok = c.max(axis=(1, 2)) >= 360
    mean = np.where(c >= 360, s / np.maximum(c, 1), np.nan)[ok]
    np.savez_compressed(OUT, years=uniq[ok], mean=mean.astype("f4"), trop=trop[ok].astype("i2"), hot=hot[ok].astype("i2"),
                        lat=ds.lat.values, lon=ds.lon.values, last=str(ds.time.values[-1])[:10])
    print("ani", uniq[ok][0], uniq[ok][-1], "ultima zi", str(ds.time.values[-1])[:10], f"{time.time() - t0:.0f} s")
    for y in (1961, 2006, 2007, 2024, 2025, 2026):
        if y in uniq[ok]:
            print(y, round(float(np.nanmean(mean[list(uniq[ok]).index(y)])), 2))


main()

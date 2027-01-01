"""Funcții comune: reproiectare în Web Mercator, colorare și scriere WebP cu transparență."""
import os
from pathlib import Path

for _k in ("PROJ_LIB", "PROJ_DATA", "GDAL_DATA"):  # un PROJ străin (ex. Anaconda) strică rasterio
    os.environ.pop(_k, None)

import geopandas as gpd
import numpy as np
from PIL import Image
from rasterio.features import geometry_mask
from rasterio.transform import array_bounds, from_bounds
from rasterio.warp import Resampling, reproject, transform_bounds

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web/public/data"
W84, MERC = "EPSG:4326", "EPSG:3857"
_ro = gpd.read_file(ROOT / "data/raw/limite/tara.geojson")


def romania_mask(shape, transform, crs=W84):
    return ~geometry_mask(_ro.to_crs(crs).geometry, shape, transform, all_touched=True)


def to_mercator(a, transform, width, resampling=Resampling.bilinear, clip=True):
    b = array_bounds(*a.shape, transform)
    m = transform_bounds(W84, MERC, *b)
    h = round(width * (m[3] - m[1]) / (m[2] - m[0]))
    t = from_bounds(*m, width, h)
    out = np.full((h, width), np.nan, "f4")
    reproject(a.astype("f4"), out, src_transform=transform, src_crs=W84, dst_transform=t, dst_crs=MERC,
              src_nodata=np.nan, dst_nodata=np.nan, resampling=resampling)
    if clip:
        out[~romania_mask(out.shape, t, MERC)] = np.nan
    w, s, e, n = b
    return out, [[w, n], [e, n], [e, s], [w, s]]


def ramp(a, stops):
    """stops: listă de (valoare, (r, g, b, a)); interpolare liniară, NaN = transparent."""
    x = [s[0] for s in stops]
    rgba = np.stack([np.interp(np.nan_to_num(a, nan=x[0]), x, [s[1][i] for s in stops]) for i in range(4)], -1)
    rgba[~np.isfinite(a)] = 0
    return rgba.round().astype("u1")


def webp(rgba, path, calitate=86, alfa=100):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, "RGBA").save(path, "WEBP", quality=calitate, alpha_quality=alfa, method=5)
    return path.stat().st_size

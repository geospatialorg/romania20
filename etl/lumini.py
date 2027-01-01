"""Lumina nopții: imagini anuale, harta schimbării și statistici pe UAT."""
import json

import geopandas as gpd
import numpy as np
import rasterio
from raster import (  # primul: curăță mediul PROJ
    ROOT,
    WEB,
    ramp,
    romania_mask,
    to_mercator,
    webp,
)
from rasterio.features import rasterize

SRC = ROOT / "data/raw/lumini_zenodo"
YEARS = range(2006, 2026)
PRAG = 7  # sub acest nivel semnalul e greu de separat de zgomot
PLIN = 63  # capătul scării satelitului vechi; valorile mai mari sînt estimate de autori, nu măsurate
SATURAT = 48  # de aici în sus, satelitul vechi nu mai deosebește un oraș luminos de unul foarte luminos
VIIRS = 2014  # primul an cu satelitul nou


def decalaj(a, ref):
    """Cu cîte celule (jos, dreapta) trebuie mutat `a` ca să se suprapună peste `ref`: corelație încrucișată, vîrf parabolic."""
    a, ref = (np.log1p(np.minimum(x, PLIN)) for x in (a, ref))
    c = np.fft.ifft2(np.fft.fft2(ref - ref.mean()) * np.conj(np.fft.fft2(a - a.mean()))).real
    i, j = max(((i, j) for i in range(-5, 6) for j in range(-5, 6)), key=lambda p: c[p])
    vf = lambda st, m, dr: (st - dr) / (2 * (st - 2 * m + dr))
    return i + vf(c[i - 1, j], c[i, j], c[i + 1, j]), j + vf(c[i, j - 1], c[i, j], c[i, j + 1])


def muta(a, dy, dx):
    iy, ix = int(np.floor(dy)), int(np.floor(dx))
    fy, fx = dy - iy, dx - ix
    return sum(w * v * np.roll(a, (iy + i, ix + j), (0, 1)) for i, w in ((0, 1 - fy), (1, fy)) for j, v in ((0, 1 - fx), (1, fx)))


raw = {}
for y in range(2005, 2026):
    with rasterio.open(SRC / f"{y}.tif") as s:
        a, tr = s.read(1).astype("f4"), s.transform
    raw[y] = np.where(a < 0, 0, a)
mask = romania_mask(a.shape, tr)
# satelitul vechi (DMSP) pune orașele cu pînă la ~2 km mai la nord; le aducem peste imaginile celui nou
ref = np.mean([raw[y] for y in range(VIIRS, 2021)], 0)
mutat = {y: decalaj(raw[y], ref) for y in raw if y < VIIRS}
bune = {y: np.minimum(muta(raw[y], *mutat[y]) if y in mutat else raw[y], PLIN) for y in raw}
rest = {y: decalaj(bune[y], ref) for y in mutat}
assert all(abs(x) < 0.25 for r in rest.values() for x in r), rest
# mediana pe 3 ani atenuează salturile dintre sateliți; la capete folosim anii disponibili
smooth = {y: np.median([bune[k] for k in (y - 1, y, y + 1) if k in bune], 0) for y in YEARS}

NOAPTE = [(0, (0, 0, 0, 0)), (0.9, (0, 0, 0, 0)), (1.6, (92, 62, 40, 120)), (2.4, (168, 108, 42, 205)),
          (3.3, (232, 176, 66, 240)), (3.85, (255, 226, 140, 255)), (4.16, (255, 252, 236, 255))]
total = 0
for y in YEARS:
    img, coords = to_mercator(np.log1p(smooth[y]), tr, 1400)
    total += webp(ramp(img, NOAPTE), WEB / f"lumini/{y}.webp")
then, mid, now = (np.mean([bune[k] for k in range(a, a + 3)], 0) for a in (2006, VIIRS, 2023))
d = now - then
# la schimbarea satelitului, lumina scade brusc în toate clasele; o scădere contează doar cît o vede și satelitul nou, singur
d = np.where(d < 0, np.minimum(0, np.maximum(d, now - mid)), d)
d[np.maximum(now, then) < PRAG] = 0  # sub prag, diferențele dintre senzori domină semnalul
img, _ = to_mercator(d, tr, 1400)
plin, _ = to_mercator(((then >= SATURAT) & (now >= SATURAT)).astype("f4"), tr, 1400)
img = ramp(img, [(-20, (120, 170, 255, 255)), (-8, (84, 128, 220, 220)), (-2.5, (60, 90, 170, 0)), (2.5, (150, 105, 40, 0)),
                         (8, (200, 145, 50, 210)), (20, (250, 205, 90, 250)), (40, (255, 246, 215, 255))])
# luminos, dar fără schimbare clară: galben-nisip, ca să nu se confunde cu locurile neluminate
nivel, _ = to_mercator(np.maximum(now, then), tr, 1400)
jos = ramp(nivel, [(PRAG, (163, 154, 120, 0)), (14, (163, 154, 120, 150)), (30, (163, 154, 120, 235))]).astype("f4") / 255
sus = img.astype("f4") / 255
alfa = sus[..., 3:] + jos[..., 3:] * (1 - sus[..., 3:])
culoare = (sus[..., :3] * sus[..., 3:] + jos[..., :3] * jos[..., 3:] * (1 - sus[..., 3:])) / np.maximum(alfa, 1e-6)
img = (np.concatenate([culoare, alfa], -1) * 255).round().astype("u1")
img[np.nan_to_num(plin) >= 0.5] = (200, 85, 61, 245)  # prea luminos în ambele perioade: schimbarea nu se poate măsura
total += webp(img, WEB / "lumini/delta.webp")
print("mutat (jos, dreapta)", {y: tuple(round(float(x), 2) for x in p) for y, p in mutat.items()}, "| celule saturate", int((mask & (then >= SATURAT) & (now >= SATURAT)).sum()))

uat = gpd.read_file(ROOT / "data/raw/limite/uat.geojson")
ids = rasterize(zip(uat.geometry, uat.siruta), a.shape, transform=tr, dtype="int32")
sir = np.array(sorted(uat.siruta))
pos = np.searchsorted(sir, ids[ids > 0])
cnt = np.bincount(pos, minlength=len(sir))
v = np.stack([np.bincount(pos, smooth[y][ids > 0], len(sir)) / np.maximum(cnt, 1) for y in YEARS], 1).round(1)
area = np.cos(np.radians(np.linspace(tr.f, tr.f + tr.e * a.shape[0], a.shape[0])))[:, None] * mask
lit = [round(float((area * (raw[y] > PRAG)).sum() / area.sum() * 100), 2) for y in YEARS]
rows = [[None if c == 0 else float(x) for x in r] for r, c in zip(v, cnt)]
(WEB / "lumini.json").write_text(json.dumps({"nivel": "uat", "ani": list(YEARS), "id": sir.tolist(), "v": rows, "colturi": coords,
    "national": {"ani": list(YEARS), "v": lit}}, separators=(",", ":")))
print("imagini", total // 1024, "KB | suprafață luminată %", dict(zip(YEARS, lit)), "| UAT fără celulă", int((cnt == 0).sum()))

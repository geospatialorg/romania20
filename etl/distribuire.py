"""Imaginea pentru rețele sociale (1200 x 630): harta populației. Are nevoie de Google Chrome. Rulare: uv run python etl/distribuire.py"""
import io
import json
import math
import os
import subprocess
import tempfile
from pathlib import Path

for _k in ("PROJ_LIB", "PROJ_DATA"):  # un PROJ străin (ex. Anaconda) strică reproiectarea
    os.environ.pop(_k, None)

import geopandas as gpd
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
PRAGURI, CULORI = [-30, -15, -5, 5, 15, 50], ["#24407A", "#5575B4", "#A3B4D3", "#E6E2D8", "#E8CE8E", "#CC9C36", "#8A5F0E"]  # ca în indicatori.ts
LAT, SUS, STINGA = 760, 46, 416  # locul hărții în imagine, în pixeli

d = json.loads((ROOT / "web/public/data/populatie-domiciliu.json").read_text())
dif = {i: (v[-1] / v[0] - 1) * 100 for i, v in zip(d["id"], d["v"])}
g, jud = (gpd.read_file(ROOT / f"data/raw/limite/{n}.geojson").to_crs(3844) for n in ("uat", "judete"))
x0, y0, x1, y1 = g.total_bounds
k = LAT / (x1 - x0)


def cale(geom):
    r = [i for p in getattr(geom, "geoms", [geom]) for i in (p.exterior, *p.interiors)]
    return "".join("M" + "L".join(f"{(x - x0) * k:.1f} {(y1 - y) * k:.1f}" for x, y in i.coords) + "Z" for i in r)


zone = "".join(f'<path d="{cale(z)}" fill="{c}" stroke="{c}"/>' for z, c in
               ((z, CULORI[sum(dif[s] >= p for p in PRAGURI)]) for s, z in zip(g.siruta, g.geometry)))
puncte = "".join(f'<circle cx="{66 + 58 * math.sin(a):.1f}" cy="{66 - 58 * math.cos(a):.1f}" r="5.4" fill="#CC9C36"/>' for a in (i * math.pi / 10 for i in range(20)))
html = f"""<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="{(ROOT / 'web/node_modules/@fontsource-variable/archivo/wdth.css').as_uri()}">
<style>*{{margin:0}} body{{width:1200px;height:630px;overflow:hidden;position:relative;background:#F6F3EB;color:#1C2333;font-family:'Archivo Variable',sans-serif}}
.h{{position:absolute;left:{STINGA}px;top:{SUS}px}} .r{{position:absolute;left:52px;top:50px}} .t{{position:absolute;left:54px;top:206px}}
h1{{font-size:72px;line-height:1;font-weight:700;font-stretch:112%;letter-spacing:-.03em}} h1 span{{display:block;color:#7A540B;font-size:104px;line-height:.95}}
p{{font-size:28px;line-height:1.28;margin-top:22px;width:400px;font-weight:500}} .s{{position:absolute;left:56px;bottom:46px;font-size:25px;font-weight:640;color:#24407A}}</style>
<svg class="h" width="{LAT}" height="{(y1 - y0) * k:.0f}" style="overflow:visible"><g stroke-width=".5">{zone}</g><path d="{''.join(map(cale, jud.geometry))}" fill="none" stroke="#1C2333" stroke-opacity=".4" stroke-width=".9"/></svg>
<svg class="r" width="132" height="132">{puncte}<text x="66" y="84" text-anchor="middle" font-size="50" font-weight="740" fill="#1C2333" style="font-stretch:112%">20</text></svg>
<div class="t"><h1>România <span>Δ20</span></h1><p>Ce s-a schimbat în 20 de ani<br>de Uniune Europeană</p></div><div class="s">geo-spatial.org</div>"""

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
    (Path(t) / "p.html").write_text(html)
    subprocess.run([CHROME, "--headless=new", f"--user-data-dir={t}/profil", "--no-first-run", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=2",
                    "--window-size=1200,630", "--virtual-time-budget=4000", f"--screenshot={t}/p.png", (Path(t) / "p.html").as_uri()], check=True, capture_output=True, timeout=90)
    im = Image.open(io.BytesIO((Path(t) / "p.png").read_bytes())).convert("RGB")
assert im.size == (2400, 1260), im.size
f = ROOT / "web/public/distribuire.jpg"
im.resize((1200, 630), Image.Resampling.LANCZOS).save(f, quality=88, optimize=True, progressive=True)
print(f.stat().st_size // 1024, "KB")

"""Testul de pornire: verifică un container deja pornit. Folosire: python3 deploy/verifica.py [http://localhost:5322 [versiunea așteptată]]"""
import base64
import gzip
import hashlib
import html
import json
import re
import sys
import urllib.error
import urllib.request

BAZA = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5322").rstrip("/")
gresite = 0


def cere(cale, metoda="GET", **antete):
    r = urllib.request.Request(BAZA + cale, method=metoda, headers={k.replace("_", "-"): v for k, v in antete.items()})
    try:
        with urllib.request.urlopen(r, timeout=10) as x:
            return x.status, x.headers, x.read()
    except urllib.error.HTTPError as e:
        return e.code, e.headers, e.read()


def ok(nume, conditie, detaliu=""):
    global gresite
    gresite += not conditie
    print("ok   " if conditie else "EROARE", nume, "" if conditie else detaliu)


s, h, pagina = cere("/")
pagina = pagina.decode()
ok("pagina principală", s == 200 and "Δ20" in pagina, s)
ok("harta de comparație pornește ascunsă", re.search(r'id="harta-b"[^>]*\shidden', pagina))  # altfel acoperă jumătate din hartă
for a in ("Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"):
    ok(f"antet {a}", a in h)
ok("fereastra de întîmpinare", re.search(r'<dialog id="despre"(?![^>]*\sopen)', pagina) and "nu mai afișa" in pagina)
ok("formularul de contact, permis de politica de securitate", "https://api.web3forms.com/submit" in pagina and "https://api.web3forms.com" in h["Content-Security-Policy"])
ok("serverul nu își spune versiunea", not re.search(r"\d", h.get("Server", "")), h.get("Server"))
ok("pagina se reverifică mereu", h["Cache-Control"] == "no-cache", h["Cache-Control"])
s, h, m = cere("/metodologie.html")
ok("metodologia, cu 20 de fișe", s == 200 and m.decode().count("<article") == 20)
csp = h["Content-Security-Policy"]
for nume, p in (("harta", pagina), ("metodologia", m.decode())):
    scripturi = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", p, re.DOTALL)
    ok(f"{nume}: Analytics, permis de politica de securitate", len(scripturi) == 2 and "dataLayer" in scripturi[0] and "G-68DEKWGBTM" in scripturi[1] and "googletagmanager.com/gtag/js?id=G-68DEKWGBTM" in p
       and all(base64.b64encode(hashlib.sha256(x.encode()).digest()).decode() in csp for x in scripturi), scripturi)
    e = {k: html.unescape(v) for k, v in re.findall(r'<meta (?:property|name)="((?:og|twitter):[^"]+)" content="([^"]*)"', p)}
    ok(f"{nume}: etichete sociale", all(e.get(k) for k in ("og:title", "og:description", "og:url", "og:image", "twitter:card", "twitter:title", "twitter:image")), e)
print("       adresa din etichete:", e["og:url"])
s, h, b = cere("/" + e["og:image"].rsplit("/", 1)[1])
ok("imaginea de distribuire", s == 200 and h["Content-Type"] == "image/jpeg" and 20_000 < len(b) < 600_000, (s, len(b)))

s, h, a = cere("/agents.md")
ok("agents.md, cu 20 de indicatori", s == 200 and h["Content-Type"].startswith("text/markdown") and len(re.findall(r"^#### \d+\. ", a.decode(), re.MULTILINE)) == 20, (s, h["Content-Type"]))
ok("agents.md, aceeași descriere în llms.txt și AGENTS.md", cere("/llms.txt")[2] == a == cere("/AGENTS.md")[2])
ok("agents.md, anunțat în ambele pagini", all('type="text/markdown" href="./agents.md"' in p for p in (pagina, m.decode())))
for f in sorted(set(re.findall(r"\]\([^)]*?(data/[a-z-]+\.json)\)", a.decode()))):
    ok(f"agents.md: {f}", cere("/" + f)[0] == 200)

ok("licențele bibliotecilor", m.decode().count("<pre>") >= 20 and "maplibre-gl" in m.decode())

resurse = sorted(set(re.findall(r'(?:src|href)="\./(assets/[^"]+)"', pagina + m.decode())))
ok("paginile au resurse", len(resurse) >= 3, resurse)
for r in resurse:
    s, h, _ = cere("/" + r, Accept_Encoding="gzip")
    ok(r, s == 200 and "immutable" in h["Cache-Control"] and h.get("Content-Encoding") == "gzip", (s, dict(h)))

cod = next(r for r in resurse if re.search(r"/harta-.*\.js$", r))
ok("datele au versiune în adresă", re.search(rb"\?v=[0-9a-f]{10}\b", cere("/" + cod)[2]), cod)

s, h, c = cere("/data/populatie-domiciliu.json", Accept_Encoding="gzip")
ok("date comprimate", h.get("Content-Encoding") == "gzip" and len(json.loads(gzip.decompress(c))["id"]) == 3181)
ok("tipul datelor", h["Content-Type"].startswith("application/json") and "3600" in h["Cache-Control"], dict(h))
s, h2, _ = cere("/data/populatie-domiciliu.json", If_None_Match=h["ETag"], Accept_Encoding="gzip")
ok("nemodificat → 304", s == 304, s)
s, h, _ = cere("/data/autostrazi.geojson")
ok("tipul GeoJSON", h["Content-Type"].startswith("application/geo+json"), h["Content-Type"])
s, h, _ = cere("/data/lumini/2025.webp")
ok("imagini WebP", s == 200 and h["Content-Type"] == "image/webp", (s, h["Content-Type"]))
for f in ("limite", "natura"):
    s, h, c = cere(f"/data/{f}.pmtiles", Range="bytes=0-6", Accept_Encoding="gzip")
    ok(f"cerere parțială {f}.pmtiles", (s, c) == (206, b"PMTiles") and "Content-Encoding" not in h, (s, c[:20], dict(h)))
s, h, v = cere("/version.json")
ok("version.json", s == 200 and "versiune" in json.loads(v) and h["Cache-Control"] == "no-store", v)
if len(sys.argv) > 2:
    ok("versiunea așteptată", json.loads(v)["versiune"] == sys.argv[2], v)
print("       versiunea:", json.loads(v)["versiune"])
s, h, _ = cere("/data/nu-exista.json")
ok("404 nepăstrat și cu antete", s == 404 and h["Cache-Control"] == "no-store" and "Content-Security-Policy" in h, (s, dict(h)))
ok("fără listarea folderelor", cere("/data/")[0] in (403, 404), cere("/data/")[0])
ok("POST respins", cere("/", "POST")[0] == 405, cere("/", "POST")[0])
ok("cale în afara site-ului", cere("/../../etc/passwd")[0] in (400, 404))
ok("healthz", cere("/healthz")[2] == b"ok\n")
print(f"{gresite} greșeli" if gresite else "toate verificările au trecut")
sys.exit(bool(gresite))

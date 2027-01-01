# România Δ20

Hartă interactivă a schimbărilor din România de la aderarea la Uniunea Europeană. Un proiect geo-spatial.org.

- [Planul](docs/PLAN.md) · [Checklistul](CHECKLIST.md) · [Deploy-ul](docs/DEPLOY.md)

## Pornire locală

```bash
npm --prefix web install
```

```bash
npm --prefix web run dev
```

## Pornire în Docker

```bash
docker compose up --build -d --wait
```

Harta e la <http://localhost:5322>, accesibilă doar de pe acest calculator. Verificarea containerului:

```bash
python3 deploy/verifica.py
```

Oprirea:

```bash
docker compose down
```

Imaginea conține și datele din `web/public/data`, deci trebuie reconstruită după ce le refaci.

## Refacerea datelor

Ai nevoie de `uv` și `tippecanoe`. Limitele administrative se descarcă singure de la [geo-spatial.org](https://geo-spatial.org/descarcare/date/administrative-boundaries); pentru o versiune nouă, șterge întîi `data/raw/limite/geo-spatial/`.

```bash
uv run python etl/tempo.py && uv run python etl/limite.py && uv run python etl/masca.py && uv run python etl/indicatori.py && uv run python etl/migratie.py
```

```bash
uv run python etl/lumini_zenodo_fetch.py && uv run python etl/lumini.py
```

```bash
uv run python etl/temperatura.py && uv run python etl/temperatura_harta.py
```

```bash
uv run python etl/autostrazi_fetch.py && uv run python etl/autostrazi.py
```

Pentru restul indicatorilor, descarcă întîi: `60N_20E.tif` ([GISA-new](https://zenodo.org/records/14848113)) în `data/raw/gisa/`; `lossyear.tif` și `treecover2000.tif`, pătratul 50N 020E ([Hansen](https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html)), în `data/raw/hansen/`; `fp7.zip`, `h2020.zip` și `HORIZON.zip` (CORDIS) în `data/raw/cordis/`; `Limite_N2k.zip` ([Ministerul Mediului](https://mmediu.ro/portal-gis/date-spatiale/arii-naturale-protejate-de-interes-national-si-international/)) în `data/raw/natura/` și, de pe aceeași pagină, `Limite_arii_naturale_protejate.zip` în `data/raw/arii/`.

```bash
uv run python etl/europa.py && uv run python etl/energie.py && uv run python etl/cercetare.py && uv run python etl/natura.py && uv run python etl/acoperire.py
```

```bash
uv run pytest etl -q
```

Imaginea pentru rețelele sociale se reface după schimbarea populației sau a limitelor (are nevoie de Google Chrome):

```bash
uv run python etl/distribuire.py
```

## Licențe

Codul are licența [MIT](LICENSE). Datele și stilul hărții **nu** intră sub ea: fiecare fișier păstrează condițiile sursei, descrise în [DATE.md](DATE.md).

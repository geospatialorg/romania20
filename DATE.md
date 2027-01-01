# Datele: surse și licențe

**Licența MIT din [LICENSE](LICENSE) acoperă doar codul.** Fișierele din `web/public/data` și `web/public/stil.json` provin din surse cu condiții proprii. Dacă le refolosești, respectă condițiile sursei.

*English: the MIT license covers the code only. Files in `web/public/data` and `web/public/stil.json` keep the terms of their sources, listed below.*

Datele au fost descărcate pe 31 decembrie 2026, apoi selectate, agregate, reproiectate, rotunjite și simplificate. Sursele nu răspund de aceste prelucrări și nu susțin proiectul. Metoda fiecărui indicator e pe pagina de metodologie a hărții.

## Pe fișiere

Căile sînt din `web/public/data`.

| Fișiere | Sursa | Condiții |
|---|---|---|
| `limite.pmtiles`, `romania.geojson` și coordonatele și denumirile din `localitati.json` | [geo-spatial.org](https://geo-spatial.org/descarcare/date/administrative-boundaries), date ANCPI îmbunătățite, versiunea 26 martie 2025, geometrie simplificată | reutilizare și redistribuire permise, inclusiv comercial, [cu mențiunea sursei](https://geo-spatial.org/despre/) |
| `autostrazi.geojson`, `autostrazi.json`, `energie.geojson`, numărul turbinelor și al parcurilor din `energie.json` | © contribuitorii [OpenStreetMap](https://www.openstreetmap.org/copyright) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/): mențiune și aceeași licență pentru bazele de date derivate |
| `populatie.json`, `populatie-domiciliu.json`, `imbatrinire.json`, `salariati.json`, `turism.json`, `locuinte.json`, `apa.json`, valorile pe județe din `viata.json`, populația din `localitati.json` | [Institutul Național de Statistică](https://insse.ro/cms/ro/content/copyrightro-0), baza TEMPO | [Licența pentru o Guvernare Deschisă 1.0](https://static.anaf.ro/static/copyright/OGLROU10_14032016.pdf): și comercial, cu mențiunea sursei |
| `diaspora.json`, `pib.json`, `internet.json`, `zboruri.json`, puterea instalată din `energie.json`, restul din `viata.json`, codurile și denumirile din `judete.json` și `regiuni.json` | [Eurostat](https://ec.europa.eu/eurostat/help/copyright-notice) | reutilizare permisă, cu mențiunea sursei |
| pozițiile aeroporturilor din `zboruri.json` | [OurAirports](https://ourairports.com/data/) | domeniu public |
| `fonduri.json` | Comisia Europeană, Cohesion Open Data: [pe regiuni](https://cohesiondata.ec.europa.eu/d/tc55-7ysv), [2014–2020](https://cohesiondata.ec.europa.eu/d/gayr-92qh), [2021–2027](https://cohesiondata.ec.europa.eu/d/pbbz-hmfu) | domeniu public (CC0) |
| `cercetare.json` | Comisia Europeană, [CORDIS](https://cordis.europa.eu/about/legal) | reutilizare permisă, cu mențiunea sursei |
| `lumini/`, `lumini.json` | Chiovelli, Michalopoulos, Papaioannou și Regan, [Harmonized Nighttime Lights 1992–2025](https://doi.org/10.5281/zenodo.20558766) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `construit/`, `construit.json` | Ren, Huang, Yang și Zhou, [GISA-new](https://doi.org/10.5281/zenodo.14848113); seria „Copernicus” din `construit.json`: [Eurostat, sdg_11_32](https://ec.europa.eu/eurostat/databrowser/view/sdg_11_32/default/table) | CC BY 4.0; Eurostat: reutilizare permisă, cu menționarea sursei |
| `padure/`, `padure.json` | Hansen/UMD/Google/USGS/NASA, [Global Forest Change v1.13](https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html) | CC BY 4.0 |
| `temperatura/`, `temperatura.json` | [Meteo România](https://opendata.geo.meteoromania.ro/catalog/ro.anm.grid.daily.geozarr/), date gridate zilnice | CC BY 4.0 |
| `natura.pmtiles`, `natura.json` | [Ministerul Mediului, Apelor și Pădurilor](https://mmediu.ro/portal-gis/date-spatiale/arii-naturale-protejate-de-interes-national-si-international/) | libere: limitele fac parte din acte normative; baza din 2006 vine din „Limite arii naturale protejate”, august 2026 |

Conține informații publice în baza Licenței pentru Guvernare Deschisă v1.0.

`web/public/stil.json` este adaptat după stilul [Positron din OpenMapTiles](https://github.com/openmaptiles/positron-gl-style), prin OpenFreeMap: cod BSD 3-Clause, design CC BY 4.0. Harta de fundal: © OpenMapTiles, date © contribuitorii OpenStreetMap.

## Bibliotecile

Tehnologiile și textele licențelor sînt pe pagina de metodologie, la „Tehnologii folosite”. Textele se adună automat la build.

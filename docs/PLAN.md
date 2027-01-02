# România Δ20: plan de implementare

Stadiu: lista de indicatori aprobată pe 31 decembrie 2026; toți cei 20 de indicatori sînt pe hartă, local. Pașii de bifat sînt în [CHECKLIST.md](../CHECKLIST.md), iar partea de server în [DEPLOY.md](DEPLOY.md).

## 1. Ideea

O hartă care răspunde la o singură întrebare: **ce s-a schimbat în România între 2006, ultimul an dinaintea aderării, și azi?**

- **Povestea:** 20 de capitole, cîte unul pentru fiecare indicator. Fiecare are o hartă, o cifră-cheie, un grafic și 2–3 fraze.
- **Explorarea:** cititorul alege indicatorul, mută anul și compară „atunci” cu „acum” printr-un glisor.
- **Localitatea mea:** cititorul își caută comuna sau orașul și primește o fișă Δ20 cu toți indicatorii disponibili la nivel de UAT. Fișa are link propriu, bun de distribuit. Cred că asta va face harta să circule.

Reguli editoriale:

- Fiecare hartă afișează perioada reală a datelor. Nu toate seriile încep în 2006 și nu toate ajung în 2026.
- Arătăm schimbări petrecute *de la* aderare, nu *din cauza* aderării. Pentru climă și păduri, distincția e esențială.
- Arătăm și pierderile: populație, îmbătrînire, pădure.

## 2. Cei 20 de indicatori

„Testat” înseamnă că am interogat sursa pe 31 decembrie 2026 și am văzut anii disponibili. „De confirmat” înseamnă că sursa există, dar accesul, licența sau structura mai trebuie verificate.

| # | Indicator | Nivel | Perioadă | Sursă | Pe hartă | Stare |
|---|---|---|---|---|---|---|
| | **Oameni** | | | | | |
| 1 | Speranța de viață | județ | 1990–2025 | INS POP217A | coropletă | **pe hartă** |
| 2 | Populația | județ (rezidentă); UAT (după domiciliu) | 2012–2026; 2006–2026 | INS POP105A, POP107D | coropletă, Δ% | **pe hartă** |
| 3 | Îmbătrînirea (65+ la 100 de tineri) | UAT | 1992–2026 | INS POP107D | coropletă | **pe hartă** |
| 4 | Românii din Europa | țară | 2006–2025 | Eurostat migr_pop1ctz | arce și cercuri; gri unde datele sînt vechi | **pe hartă** |
| | **Economie** | | | | | |
| 5 | PIB pe locuitor față de media UE | județ | 2000–2024 | Eurostat nama_10r_3gdp | coropletă divergentă, prag 100 | **pe hartă** |
| 6 | Salariații | UAT | 1990–2025 | INS FOM104D | coropletă, Δ% | **pe hartă** |
| 7 | Fondurile europene | regiune; național pe grafic | 2007–2022; 2007–2026 | Comisia Europeană, plăți regionalizate (tc55-7ysv) și plăți la zi (gayr-92qh, pbbz-hmfu) | coropletă cumulată, euro/locuitor | **pe hartă** |
| 8 | Turismul | UAT | 2001–2025 | INS TUR104E | coropletă | **pe hartă** |
| | **Teritoriu construit** | | | | | |
| 9 | **Lumina nopții** | raster ~1 km | 2006–2025 | Harmonized Nighttime Lights, Zenodo, CC BY 4.0 | animație anuală, comparație (schimbarea e ascunsă temporar) | **pe hartă** |
| 10 | Suprafețele construite | raster ~500 m și UAT (sursa: 30 m) | 2006–2021 | GISA-new, Zenodo, CC BY 4.0 | raster pe ani și schimbare | **pe hartă** |
| 11 | Locuințele | UAT | 1990–2025 | INS LOC101B | coropletă, Δ% | **pe hartă** |
| 12 | Autostrăzi și drumuri expres | tronson | 2006–2026 | OpenStreetMap, `start_date` | linii care apar an de an | **pe hartă** |
| | **Servicii și conexiuni** | | | | | |
| 13 | Apa și canalizarea | UAT | 1990–2025 | INS GOS106B, GOS110A | categorii: fără rețea, doar apă, ambele | **pe hartă** |
| 14 | Internetul în gospodării | regiune | 2008–2026, fără 2009 | Eurostat isoc_r_iacc_h | coropletă + grafic | **pe hartă** |
| 15 | Zborurile spre lume | aeroport–aeroport | 2006–2024 | Eurostat avia_par_ro | arce | **pe hartă** |
| 16 | Cercetarea europeană (FP7, H2020, Horizon Europe) | UAT | 2007–2026 | CORDIS | coropletă, sume cumulate | **pe hartă** |
| | **Mediu și energie** | | | | | |
| 17 | Eolian și solar | turbină / parc | harta: azi; graficul: 2006–2024 | OpenStreetMap; Eurostat nrg_inf_epc | puncte, fără ani | **pe hartă** |
| 18 | Forestier (pierderea acoperirii arboricole) | raster ~500 m și UAT (sursa: 30 m) | 2007–2025 | Hansen GFC v1.13, CC BY 4.0 | raster cumulat | **pe hartă** |
| 19 | Arii protejate | arie sau sit | 2006, 2007, 2011, 2016 | Ministerul Mediului | poligoane: înainte de aderare, apoi valurile Natura 2000 | **pe hartă** |
| 20 | Temperatura | raster ~4 km (sursa: 1 km) | 1961–2025 | Meteo România, griduri zilnice GeoZarr, CC BY 4.0 | diferența 2006–2025 minus 1986–2005; anomalii anuale | **pe hartă** |

### Cifre deja extrase

| | În jurul aderării | Cel mai recent |
|---|---|---|
| PIB/locuitor, % din media UE (PPS) | 39 (2006) | 77 (2024) |
| Populația rezidentă | 21,26 mil. (2006) | 19,04 mil. (2026) |
| Autostrăzi, km (Eurostat) | 228 (2006) | 1.268 (2025) |
| Gospodării cu internet | 14% (2006) | 94% (2026) |
| Speranța de viață, ani | 72,5 (2006) | 76,5 (2024) |
| Români rezidenți în Germania | 73 mii (2006) | 771 mii (2025) |
| Locuințe în Cluj-Napoca | 118.582 (2006) | 163.582 (2025) |

### Capcane de date

- **PIB:** Eurostat nu publică PIB-ul pe locuitor pe județe pentru 2002–2011. L-am recalculat din PIB total în PPS și populație. În anii publicați 2012–2024, eroarea medie este de 0,27 puncte, iar cea maximă de 0,9. Marcăm anii ca „reconstruiți”.
- **Populația pe UAT** este după domiciliu, deci include mulți români plecați. Harta va subestima depopularea. Adăugăm populația rezidentă pe județe și, ideal, recensămintele.
- **Lumina nopții:** am comparat două serii. Cea de pe Figshare scade cu 48% între 2012 și 2014, la schimbarea senzorului, și nu are licență. Cea de pe Zenodo scade cu 3%, ajunge în 2025 și este CC BY 4.0, deci am ales-o. Salturile anuale rămîn nesigure; comparăm medii pe trei ani și ignorăm schimbările sub pragul de zgomot. Imaginile satelitului vechi (pînă în 2013) sînt mutate cu pînă la ~2 km ca să se suprapună peste cele noi; centrele saturate apar cu roșiatic, locurile luminoase fără schimbare clară cu galben-nisip, iar scăderile se arată doar cît le confirmă satelitul nou.
- **Românii din Europa:** numărul de țări raportoare variază (16 în 2006, 28 în 2018, 24 în 2025). Lipsa datelor nu trebuie să apară ca zero.
- **Pădurea:** Hansen măsoară pierderea coronamentului, inclusiv tăieri urmate de regenerare. Titlul nu va fi „defrișări”. Culoarea e proporțională cu suprafața pierdută, peste pădurea din 2000; prima variantă o amplifica și făcea Suceava să pară fără pădure. Pierderile au fost comparate cu EFDA v3.0: 81–87% confirmate în Suceava, Harghita și lunca Dunării.
- **Temperatura:** doi ani izolați arată vremea, nu clima. Comparăm 20 de ani cu 20 de ani: +1,29 °C. Anul 2026 intră după ce se completează gridul (ultima zi disponibilă: 17 decembrie).
- **Apa și canalizarea:** seriile măsoară kilometri de rețea, nu locuitori racordați.
- **Autostrăzile:** folosim data deschiderii din OSM. Totalul rămîne la cel mult 35 km de Eurostat în anii comparați. Drajna–Fetești e mutată în 2007, cînd s-a deschis complet. Total 2026: 1.599 km, față de 1.596 km în presă.
- **Populația are două măsuri, ambele de la INS:** rezidentă (POP105A, pe județe, 2012–2026), afișată implicit, și după domiciliu (POP107D, pe localități, 2006–2026). INS publică rezidenții pe județe abia din 2012; totalul pe țară există din 2003 și apare pe grafic din 2006. Toate hărțile pe localități, județe și regiuni folosesc poligoane, nu cercuri.
- **PIB pe județe, 2006–2011:** recalculat cu populația județelor adusă proporțional la totalul național revizuit. Media ponderată a județelor diferă de cifra națională cu cel mult 0,4 puncte. După corecție, populația mai sare între 2011 și 2012 cu peste 5% în 11 județe (Ilfov +26%, Neamț −12%), deci acolo valorile vechi sînt orientative.
- **Fondurile europene:** graficul și totalul (76 de miliarde de euro) folosesc plățile Comisiei, 2007–2026. Harta rămîne pe seria regionalizată, care se oprește în 2022: după acel an, doar programele regionale se pot atribui direct unei regiuni. Nu includ plățile directe către fermieri și PNRR.
- **Suprafețele construite:** harta rămîne pe GISA-new (decizia lui Vasile), dar panoul arată și Eurostat sdg_11_32: +24% față de +6% în 2006–2021. Titlul nu mai dă o cifră. De reluat cînd revine serverul EEA: seria Copernicus armonizată 2006–2024, la 100 m. GISA și Copernicus nu se lipesc, fiindcă diferă cu circa 2.500 km² în același an. „An cu an” e proporțional cu suprafața, iar „Schimbarea” e amplificată de 3 ori, declarat.
- **Eolian și solar:** Global Energy Monitor avea date greșite pentru România (de exemplu, 1.243 MW la Fălciu), deci am renunțat la el. Anul pornirii lipsește la cele mai multe parcuri din OSM, de aceea harta nu are ani. În Eurostat, `nrg_inf_epcrw` are zerouri false; folosim `nrg_inf_epc`.
- **Ariile protejate:** harta nu pornește de la zero, fiindcă România proteja 7,1% din uscat înainte de aderare. Baza adună ariile naționale cu act dinainte de 2007 și Rezervația Biosferei Delta Dunării. Anul e cel din actul înscris de Minister. La Parcul Natural Defileul Mureșului Superior, actul e hotărîrea județeană din 1993, deși parcul a fost declarat în 2007; diferența e de cel mult 0,04 puncte procentuale.
- **Natura 2000:** siturile redesemnate după 2022 nu mai poartă actul inițial. Deducem valul din număr: pînă la 273 în 2007, 274–408 în 2011, de la 409 în 2016. În intervalul din mijloc, 84% dintre siturile care și-au păstrat actul confirmă 2011.
- **Zborurile:** Eurostat publică doar rutele principale ale aeroporturilor mai mari. Codurile de centre de control au fost legate manual de aeroporturi; rămîn nelocalizați 0,8% din pasageri.
- **Cercetarea:** am localizat organizațiile după oraș, apoi după coordonate. Rămîn în afara hărții 2,1 milioane de euro din 856.
- **Comune noi:** 11 comune s-au desprins după 2006. Fiecare pereche are valoarea comună, altfel ar apărea depopulări false de pînă la –60%.
- **Limitele UAT** s-au schimbat în timp. Fixăm o versiune de referință și un tabel de corespondență SIRUTA.

### Licențe

Pagina publică `web/metodologie.html` listează toate condițiile, verificate la surse pe 31 decembrie 2026. Trei lucruri contează pentru lansare:

- **Limitele administrative** vin de la [geo-spatial.org](https://geo-spatial.org/descarcare/date/administrative-boundaries), nu de la GISCO, a cărui licență nu permite clar redistribuirea într-un repository public.
- **INS:** datele sînt sub Licența pentru o Guvernare Deschisă.
- **Ariile protejate și Natura 2000:** limitele fac parte din acte normative, deci sînt libere. Menționăm sursa.
- **OpenStreetMap:** fișierele cu autostrăzi și parcuri eoliene și solare rămîn sub ODbL.

Textele se scriu la build din `web/src/metoda.ts` și `web/src/indicatori.ts`. Un indicator fără metodă oprește build-ul.

### Metoda pentru INS

Clientul din `etl/tempo.py` urmează abordarea [tempo-ins-dump](https://github.com/gov2-ro/tempo-ins-dump): cereri pe județe, sub 30.000 de celule, decodare UTF-8 cu rezervă Windows-1250, erori INS detectate chiar cînd vin cu cod 200. Codul e scris de la zero, fiindcă proiectul original e sub EUPL. Dacă o cerere eșuează, matricea nu se publică.

### Rezerve

- **Siguranța rutieră** (regiune, 1999–2025, testat): prima rezervă. 122 de morți la milion de locuitori în 2006, 78 în 2024.
- **PM2.5**, **stații de epurare**, **Erasmus+**, **prezența la europarlamentare**: bune, dar cer mai multă pregătire.
- **Prosumatorii:** peste 400.000 în octombrie 2026, dar fenomenul e prea recent pentru o serie de 20 de ani. Intră ca notă la indicatorul 17.
- **Riscul de sărăcie (AROPE):** seria regională verificată începe abia în 2015.

## 3. Arhitectura

Site static, fără bază de date și fără API propriu: ieftin, rapid și greu de spart.

```
surse online ─┐
              ├─> etl/ (Python) ─> date validate ─> web/ (statice) ─> container ─> tunel Cloudflare
surse locale ─┘
```

| Componentă | Alegere | Motiv |
|---|---|---|
| Hartă | MapLibre GL JS | cerința ta |
| Fundal | OpenFreeMap, stil propriu | vectorial, fără cheie; recolorat în paleta proiectului |
| Grafice | Plotly, pachet redus, încărcat la cerere | pachetul complet e mare pentru mobil |
| Aplicație | Vite + TypeScript | puține dependențe |
| Vectori și Hansen | PMTiles | un singur fișier static, fără server de tile-uri |
| Lumina nopții | cîte o imagine mică pe an | la ~1 km România are ~1.200 × 600 px, deci animația merge fluid |
| ETL | Python, GDAL, `uv` | reproductibil |
| Server web | nginx fără root, în Docker | suportă cereri parțiale, necesare pentru PMTiles |

Datele se descarcă la construire, nu în browserul vizitatorului. Harta merge și cînd Eurostat sau INS sînt indisponibile. Singura dependență externă la rulare este OpenFreeMap; dacă pică, datele rămîn vizibile pe fundal simplu.

Fiecare indicator are un fișier de metadate (titlu, unitate, perioadă, sursă, licență, avertismente). Interfața se generează din el, deci un indicator nou nu cere cod nou dacă folosește un tip de hartă existent.

```
etl/        cîte un script per indicator + validări
data/       raw/ (ignorat de git), processed/
web/        aplicația
deploy/     Dockerfile, compose, nginx, script de actualizare
docs/       plan, deploy, metodologie, inventar
.github/    workflow-uri
```

## 4. Designul

Culorile UE, temperate:

| Rol | Culoare | |
|---|---|---|
| Albastru principal | `#24407A` | pornit din `#003399` |
| Noapte | `#101B33` | fundalul pentru lumini |
| Auriu | `#D9B44A` | pornit din `#FFCC00`; accente și creșteri |
| Hîrtie | `#F6F3EB` | fundal |
| Cerneală | `#1C2333` | text |

- **Navigația:** un cerc cu 20 de puncte, ecou al cercului de stele. Fiecare punct este un indicator.
- **Hărțile Δ:** albastru pentru scădere, neutru pentru stabil, auriu pentru creștere. Rămîne lizibil pentru daltoniști, dar verificăm.
- **Deschiderea:** prima hartă, Speranța de viață. Toate hărțile pornesc pe „Schimbarea”, unde există; lumina nopții pornește pe „Atunci și acum”, cu cortina la mijloc.
- Funcționează pe telefon și respectă setarea de mișcare redusă.

## 5. Ordinea de lucru

1. **Pilot:** populația, lumina nopții și autostrăzile. Acoperă trei tipuri de hartă diferite (coropletă, raster animat, linii în timp) și validează designul.
2. **Restul datelor**, pe grupe, începînd cu cele testate.
3. **Interfața completă:** poveste, explorare, fișa localității.
4. **Docker și CI**, apoi **serverul**.

**Calendarul:** aniversarea este mîine, 1 ianuarie 2027. Harta completă nu poate fi gata pînă atunci. Propun lansarea în etape: întîi pilotul, apoi ediția completă la o dată simbolică, de exemplu 9 mai, Ziua Europei. Serverul JRC, sursa GHSL, este oprit pînă pe 4 ianuarie.

## 6. Decizii de luat

1. Rămîne lista de 20 sau schimbăm ceva?
2. Lansare în etape sau o singură lansare?
3. ~~Repository public?~~ Da, cu licență MIT pentru cod; datele au condițiile din [DATE.md](../DATE.md).
4. Ce adresă: `delta20.geo-spatial.org` sau o cale pe site-ul existent?
5. ~~Cine administrează Cloudflare și rulează deja `cloudflared` pe server?~~ Rezolvat: mașina cu Zero Trust, cu tunel propriu pentru hartă ([SERVER.md](SERVER.md)).
6. Ortografia textelor din aplicație: „sînt / cînd” sau „sunt / când”?
7. Doar română sau și engleză?

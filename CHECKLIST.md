# România Δ20: checklist

Bifăm un pas doar după ce a fost verificat. Detalii în [docs/PLAN.md](docs/PLAN.md) și [docs/DEPLOY.md](docs/DEPLOY.md).

## 0. Decizii
- [x] Inventarul celor 316 straturi analizat
- [ ] Inventarul CSV salvat în `docs/inventar/` (copia temporară a dispărut; îl pune Vasile)
- [x] Sursele principale interogate
- [x] Lista celor 20 de indicatori aprobată
- [ ] Strategia și data de lansare
- [x] Repository public; licență MIT pentru cod și notă despre date ([DATE.md](DATE.md))
- [ ] Adresa web, limba și ortografia

## 1. Fundația locală
- [x] Repository git, structura de foldere, `.gitignore`
- [x] Instalat `tippecanoe`
- [x] Proiect Python (`uv`) și proiect web (Vite + TypeScript)
- [x] Limite UAT, județe și regiuni, cu coduri SIRUTA și NUTS, versiune de referință fixată
- [x] Tabel de corespondență pentru UAT-uri modificate
- [x] Validări automate ale datelor (`uv run pytest etl -q`)
- [x] Clienți reutilizabili pentru Eurostat și INS TEMPO

## 2. Pilotul
- [x] Date: populația pe UAT (2)
- [x] Comutator între populația după domiciliu și cea rezidentă
- [x] Date: lumina nopții (9), după comparația celor două surse
- [x] Lumina nopții: imaginile vechi aliniate, centrele saturate și zonele neschimbate marcate, scăderile false eliminate
- [ ] „Schimbarea” la lumina nopții: ascunsă temporar, de regîndit pentru publicul larg (`SCHIMBAREA_LUMINII` din `web/src/indicatori.ts`)
- [x] Date: autostrăzi și drumuri expres (12), cu data deschiderii pe tronson
- [x] Stil OpenFreeMap recolorat
- [x] Hartă, selector de an, legendă, grafic Plotly
- [x] Comparația „atunci / acum”, cu ani la alegere și lupă pe desktop
- [x] Populația: rezidenta implicită, totul de la INS, poligoane în loc de cercuri
- [x] Salariații, locuințele, turismul și cercetarea: poligoane în loc de cercuri
- [x] Întoarcerea din metodologie la aceeași hartă, cu același zoom și aceeași stare
- [x] Verificat pe telefon și pe desktop
- [ ] **Designul aprobat de Vasile**

## 3. Restul indicatorilor
Fiecare se bifează după: date descărcate, validate, licență notată, hartă, grafic, text.

- [x] 1. Speranța de viață
- [x] 3. Îmbătrînirea
- [x] 4. Românii din Europa
- [x] 5. PIB pe locuitor față de UE
- [x] 6. Salariații
- [x] 7. Fondurile europene
- [x] 8. Turismul
- [x] 10. Suprafețele construite
- [x] 11. Locuințele
- [x] 13. Apa și canalizarea
- [x] 14. Internetul în gospodării
- [x] 15. Zborurile
- [x] 16. Cercetarea europeană
- [x] 17. Eolian și solar
- [x] 18. Forestier (pierderea acoperirii arboricole)
- [x] 19. Arii protejate (înainte de aderare și Natura 2000)
- [x] 20. Temperatura, din gridurile Meteo România

- [ ] De urmărit: fondurile UE pe regiuni după 2022; seria Copernicus armonizată 2006–2024 pentru suprafețele construite, cînd revine serverul EEA

## 4. Aplicația completă
- [x] Deschiderea animată a luminilor și navigația cu 20 de puncte
- [ ] Modul poveste și modul explorare
- [x] Căutarea localității și fișa Δ20
- [x] Linkuri directe către indicator, an și localitate
- [x] Imagine și etichete pentru rețelele sociale
- [x] Pornirea cu prima hartă, Speranța de viață
- [x] Butoane de zoom și de revenire la toată harta, pe ecrane mari
- [x] Tehnologiile și licențele lor, în pagina de metodologie
- [x] Google Analytics, cu ID-ul geo-spatial.org; vizitele de pe localhost nu se măsoară
- [ ] Vizitele reale, văzute în Google Analytics după lansare
- [x] Pagina de metodologie, surse și licențe
- [x] Condițiile INS: Licența pentru o Guvernare Deschisă
- [x] Condițiile pentru ariile protejate și Natura 2000: limitele fac parte din acte normative, deci sînt libere
- [x] Limitele GISCO înlocuite cu cele de la geo-spatial.org (date ANCPI, geometrie simplificată)
- [ ] Accesibilitate: tastatură, contrast, daltonism, mișcare redusă
- [x] Pe telefon, în portret, țara se vede întreagă între legendă și panoul cu anii
- [ ] Pe telefon, în peisaj: legenda și panoul cu anii acoperă harta
- [ ] Performanță pe telefon
- [ ] Textele revizuite de Vasile

## 5. Docker, local
- [x] Imagine în mai multe etape, rulată fără root
- [x] `docker compose up` pornește aplicația local
- [x] Healthcheck, `version.json`, cereri parțiale pentru PMTiles
- [x] Test de pornire (`deploy/verifica.py`), refolosibil în CI
- [x] Politică de securitate a conținutului: sînt permise doar OpenFreeMap, Google Analytics și Web3Forms
- [x] Fereastră de contact cu formular; globul geo-spatial.org în antet; indicator de încărcare
- [x] Un mesaj de probă trimis prin formular, acceptat de Web3Forms
- [x] Fereastră de întîmpinare, cu scopul și limitele hărții; se poate închide definitiv
- [x] `agents.md` și `llms.txt`: descrierea site-ului pentru agenți AI, generată din definițiile hărții
- [x] Mesajul de probă, găsit în căsuța de e-mail

## 6. GitHub și CI
- [x] Workflow-urile scrise și probate local, inclusiv imaginea x86 (`.github/workflows/`)
- [x] Ghid pas cu pas ([docs/GITHUB.md](docs/GITHUB.md))
- [x] Variabila `ADRESA`, pentru etichetele sociale
- [x] Adresa de e-mail din commituri: Gmail, aleasă de Vasile
- [x] Primul commit, local
- [x] Licențele bibliotecilor, publicate cu site-ul
- [x] Repository creat și cod urcat: [geospatialorg/romania20](https://github.com/geospatialorg/romania20)
- [x] CI la fiecare PR: lint, tipuri, teste, validarea datelor, build, test de pornire
- [x] Ramura `main` protejată: schimbările trec prin pull request, cu testele trecute
- [x] Imaginea publicată în GHCR, etichetată cu codul commitului
- [x] Mediul `production` cu aprobare manuală, doar din `main`; imaginea din GHCR e publică

## 7. Serverul
- [x] Serverul ales: cel cu celelalte servicii geo-spatial.org, cu nginx în loc de tunel Cloudflare; citit, nemodificat
- [x] Subdomeniul `romania20.geo-spatial.org` duce la server
- [x] Configurația nginx, `compose` și ghidul pentru noul server, probate local
- [x] Certificat HTTPS și nginx activat pe server
- [x] `compose` pe server, cu portul deschis doar local
- [x] Scriptul, timerul și `compose` pentru server, probate pe un server simulat
- [x] Instalarea pe serverul real, după `docs/SERVER.md`
- [x] Primul deploy automat, verificat prin `version.json`
- [x] Revenirea la versiunea anterioară, testată efectiv

Mutarea pe mașina cu Zero Trust, începută pe 2 ianuarie 2027:

- [x] Containerul și timerul instalate pe mașina nouă, în paralel cu serverul actual
- [x] Tokenul tunelului pus pe mașină și `cloudflared` pornit de `compose`
- [x] Toate verificările, pe un subdomeniu de probă; reguli Cloudflare doar pentru hartă (fără modificarea paginilor, https, HSTS)
- [x] `romania20.geo-spatial.org` mutat pe tunel; toate verificările trec pe adresa publică
- [x] O publicare de probă din GitHub, prin tunel
- [ ] Serverul vechi curățat, după cîteva zile

## 8. Lansarea
- [x] Cache și antete de securitate: în container; HSTS în Cloudflare
- [x] Antetele și HTTPS verificate pe adresa publică, cu `deploy/verifica.py`
- [ ] Test de încărcare și monitorizare
- [ ] Statistici de trafic fără cookie-uri
- [ ] Articol pe geo-spatial.org
- [ ] Lansare
- [ ] Calendar pentru actualizarea datelor

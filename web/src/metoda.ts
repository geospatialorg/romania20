import { INDICATORI } from './indicatori.ts';

/** Condițiile fiecărei surse, așa cum erau afișate pe 31 decembrie 2026. */
const LICENTE: Record<string, { nume: string; pentru: string; conditii: string; url: string }> = {
  ins: { nume: 'Institutul Național de Statistică, TEMPO', pentru: 'populație, îmbătrînire, speranța de viață, salariați, turism, locuințe, apă și canalizare',
    conditii: 'Licența pentru o Guvernare Deschisă: reutilizare permisă, inclusiv comercială, cu menționarea sursei.', url: 'https://insse.ro/cms/ro/content/copyrightro-0' },
  eurostat: { nume: 'Eurostat', pentru: 'populația rezidentă, românii din Europa, PIB, internet, zboruri, puterea eoliană și solară, valorile naționale ale speranței de viață',
    conditii: 'Reutilizare permisă, inclusiv comercială, cu menționarea sursei.', url: 'https://ec.europa.eu/eurostat/help/copyright-notice' },
  limite: { nume: 'Limite administrative, geo-spatial.org', pentru: 'localități, județe, regiuni și conturul țării', conditii: 'Date ANCPI, îmbunătățite de geo-spatial.org. Reutilizare permisă, inclusiv comercială, cu menționarea sursei.', url: 'https://geo-spatial.org/descarcare/date/administrative-boundaries' },
  coeziune: { nume: 'Comisia Europeană, Cohesion Open Data', pentru: 'fondurile europene', conditii: 'Setul de date este marcat ca domeniu public.', url: 'https://cohesiondata.ec.europa.eu/d/tc55-7ysv' },
  cordis: { nume: 'Comisia Europeană, CORDIS', pentru: 'cercetarea europeană', conditii: 'Reutilizare permisă de Decizia 2011/833/UE, cu menționarea sursei.', url: 'https://cordis.europa.eu/about/legal' },
  osm: { nume: 'OpenStreetMap', pentru: 'autostrăzi, turbine eoliene, parcuri solare, harta de fundal', conditii: 'ODbL: menționarea contribuitorilor, iar bazele de date derivate se distribuie sub aceeași licență.', url: 'https://www.openstreetmap.org/copyright' },
  lumini: { nume: 'Chiovelli, Michalopoulos, Papaioannou și Regan, Harmonized Nighttime Lights 1992–2025', pentru: 'lumina nopții', conditii: 'CC BY 4.0. DOI 10.5281/zenodo.20558766', url: 'https://doi.org/10.5281/zenodo.20558766' },
  gisa: { nume: 'Ren, Huang, Yang și Zhou, GISA-new', pentru: 'suprafețele construite', conditii: 'CC BY 4.0. DOI 10.5281/zenodo.14848113', url: 'https://doi.org/10.5281/zenodo.14848113' },
  hansen: { nume: 'Hansen/UMD/Google/USGS/NASA, Global Forest Change v1.13', pentru: 'pierderea acoperirii arboricole', conditii: 'CC BY 4.0.', url: 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html' },
  anm: { nume: 'Meteo România, date gridate zilnice', pentru: 'temperatura', conditii: 'CC BY 4.0.', url: 'https://opendata.geo.meteoromania.ro/catalog/ro.anm.grid.daily.geozarr/' },
  mediu: { nume: 'Ministerul Mediului, Apelor și Pădurilor', pentru: 'Natura 2000', conditii: 'Pagina de descărcare nu precizează o licență. Folosim datele cu menționarea sursei.', url: 'https://mmediu.ro/portal-gis/date-spatiale/arii-naturale-protejate-de-interes-national-si-international/' },
  aeroporturi: { nume: 'OurAirports', pentru: 'poziția aeroporturilor', conditii: 'Domeniu public.', url: 'https://ourairports.com/data/' },
  fundal: { nume: 'OpenFreeMap și OpenMapTiles', pentru: 'harta de fundal', conditii: 'Mențiunea © OpenMapTiles este obligatorie; cea pentru OpenFreeMap este opțională.', url: 'https://openfreemap.org/' },
};

/** `perioada` se completează din fișierul de date; aici apare doar cînd acesta nu spune totul. */
const METODA: Record<string, { nivel: string; surse: string[]; perioada?: string; metoda: string; limite?: string; faraNota?: boolean }> = {
  populatie: { nivel: 'localitate; județ pentru populația rezidentă', surse: ['ins', 'eurostat'], perioada: '2006–2026 după domiciliu; 2012–2026 rezidentă, pe județe',
    metoda: 'Afișăm două măsuri. Cea după domiciliu vine de la INS, pe localități. Cea rezidentă vine de la Eurostat, iar pentru 2026 de la INS, pe județe. În anii comuni, cele două surse diferă cu mai puțin de 1% în fiecare județ.',
    limite: 'Populația rezidentă pe județe începe în 2012. Pînă în 2011, Eurostat a recalculat după recensămînt doar totalul național, iar suma județelor îl depășește cu 2–6%.' },
  imbatrinire: { nivel: 'localitate', surse: ['ins'], metoda: 'Numărul persoanelor de 65 de ani și peste, împărțit la numărul copiilor de 0–14 ani și înmulțit cu 100.' },
  diaspora: { nivel: 'țară', surse: ['eurostat'], metoda: 'Cetățenii români înregistrați ca rezidenți în 23 de țări. Cînd o țară nu publică un an, păstrăm ultima valoare cunoscută și o arătăm cu gri. Totalul din titlu include doar Italia, Spania și Germania.',
    limite: 'Dacă lipsesc datele uneia dintre cele trei țări, nu calculăm totalul acelui an. Arcele pornesc din centrul României și nu arată locul de origine al oamenilor.' },
  viata: { nivel: 'județ', surse: ['ins', 'eurostat'], metoda: 'Speranța de viață la naștere: valorile pe județe sînt de la INS, iar cele naționale de la Eurostat.',
    limite: 'Cele două surse pot folosi metode de calcul diferite, așa că un județ se compară cel mai sigur cu alt județ. Diferențele de cîteva zecimi nu sînt relevante.' },
  pib: { nivel: 'județ', surse: ['eurostat'], metoda: 'PIB pe locuitor la paritatea puterii de cumpărare, raportat la media UE. Din 2012 folosim valorile publicate. Pentru 2006–2011 împărțim PIB-ul total la populația medie a anului, după ce aducem populația județelor la totalul național recalculat.',
    faraNota: true, limite: 'În anii cu valori publicate, calculul nostru diferă de ele, în medie, cu 0,27 puncte. Pentru 2006–2011, media județelor diferă de cifra națională cu cel mult 0,4 puncte. Pe județe rămîne o aproximare: în Ilfov, valorile de dinainte de 2012 sînt probabil prea mari, așa că stagnarea de pe hartă poate fi doar statistică.' },
  salariati: { nivel: 'localitate', surse: ['ins'], metoda: 'Seria INS a salariaților pe localități, fără prelucrări în afara regulii pentru comunele noi.',
    limite: 'Nu include toate persoanele ocupate: lipsesc, de exemplu, cei care lucrează pe cont propriu. În localitățile cu puțini salariați, un singur angajator poate schimba mult procentul.' },
  fonduri: { nivel: 'regiune', surse: ['coeziune', 'eurostat'], metoda: 'Adunăm din 2007 cheltuielile estimate de Comisie pe regiuni și le împărțim la populația medie din 2012–2022. Graficul arată suma pentru fiecare an.' },
  turism: { nivel: 'localitate', surse: ['ins'], metoda: 'Numărul anual de sosiri în structurile de cazare turistică.', limite: 'O sosire nu este o persoană: cine vine de trei ori se numără de trei ori.' },
  lumini: { nivel: 'raster de aproximativ 1 km; medie pe localitate', surse: ['lumini'], metoda: 'Suprafața clar luminată înseamnă celule cu intensitatea peste 7, pe scara 0–63. Harta schimbării compară media 2006–2008 cu media 2023–2025 și ignoră locurile care rămîn sub prag.',
    limite: 'Graficul folosește valorile anuale, nu mediana imaginilor.' },
  construit: { nivel: 'raster de aproximativ 500 m; hectare pe localitate', surse: ['gisa'], metoda: 'Numărăm pixelii de 30 m clasificați drept construiți pînă în anul ales. Pe hartă, îi grupăm în celule de aproximativ 500 m; suprafața localităților este calculată la rezoluția inițială.' },
  locuinte: { nivel: 'localitate', surse: ['ins'], metoda: 'Numărul locuințelor existente, publicat de INS pe localități.', limite: 'Numărul nu arată cîte locuințe sînt locuite.' },
  autostrazi: { nivel: 'tronson', surse: ['osm'], metoda: 'Lungimea se calculează pe geometrie, numărînd fiecare sens pe jumătate. Anul vine din data deschiderii. Unde lipsește, folosim istoricul OpenStreetMap și anul în care drumul apare ca autostradă.',
    limite: 'Drajna–Fetești apare în 2007, cînd s-a deschis complet, deși o parte era circulabilă din 2006.' },
  apa: { nivel: 'localitate', surse: ['ins'], metoda: 'O localitate are rețea dacă INS raportează o lungime mai mare decît zero. Din cele două serii rezultă patru categorii: niciuna, doar apă, ambele, doar canalizare.',
    limite: 'O valoare lipsă la INS apare drept „fără rețea raportată”.' },
  internet: { nivel: 'regiune', surse: ['eurostat'], perioada: '2008–2026 pe regiuni, fără 2009; 2006–2026 la nivel național', metoda: 'Procentul gospodăriilor cu acces la internet, preluat fără modificări.' },
  zboruri: { nivel: 'legătură între aeroporturi', surse: ['eurostat', 'aeroporturi'], metoda: 'Adunăm pasagerii pe rute internaționale. Pe hartă apar rutele care au avut cel puțin 1.000 de pasageri într-un an. Unele rute sînt raportate la un centru de control al traficului; le-am legat manual de aeroportul principal.',
    limite: 'Rutele cu aeroport necunoscut, 0,8% din pasageri, intră în total, dar nu și pe hartă.' },
  cercetare: { nivel: 'localitate', surse: ['cordis'], metoda: 'Adunăm contribuția UE acordată fiecărei organizații din România. Localizăm organizația după oraș și, dacă nu reușim, după coordonatele din baza de date.',
    limite: 'Aproximativ 2,1 milioane de euro nu au putut fi localizate; intră în total, dar nu și pe hartă.' },
  energie: { nivel: 'turbină sau parc', surse: ['osm', 'eurostat'], perioada: 'harta: decembrie 2026; graficul: 2006–2024', metoda: 'Harta include turbinele eoliene și parcurile solare de cel puțin 0,5 hectare. Mărimea cercului arată suprafața parcului solar. Graficul arată puterea electrică netă instalată, la toți producătorii.' },
  padure: { nivel: 'raster de aproximativ 500 m; hectare pe localitate', surse: ['hansen'], metoda: 'Numărăm pixelii de 30 m care aveau în 2000 coronament pe cel puțin 30% din suprafață și care l-au pierdut din 2007 încoace. Pădurea de referință, cea din 2000, avea 79.277 km².',
    limite: 'Un pixel poate fi pierdut o singură dată. Creșterea ulterioară a pădurii nu se scade.' },
  natura: { nivel: 'sit; procent pe localitate', surse: ['mediu'], perioada: '2007, 2011 și 2016, anii de desemnare', metoda: 'Unim siturile pentru păsări cu cele pentru habitate, ca suprapunerile să conteze o singură dată, apoi calculăm partea de uscat acoperită. La siturile redesemnate, numărul pînă la 273 indică 2007, 274–408 indică 2011, iar de la 409 indică 2016.',
    limite: 'În intervalul 274–408, 84% dintre siturile care și-au păstrat actul inițial confirmă anul 2011; restul sînt din alt val. Folosim limitele actuale pentru toți anii.' },
  temperatura: { nivel: 'raster de aproximativ 4 km', surse: ['anm'], perioada: '1961–2025 în grafic; 2006–2025 pe hartă', metoda: 'Media zilei este jumătatea sumei dintre maximă și minimă. Păstrăm anii cu cel puțin 360 de zile. „An cu an” arată abaterea de la media 1991–2020, iar „Schimbarea” compară 2006–2025 cu 1986–2005.',
    limite: 'Metoda diferă de media calculată din observații orare. Anul 2026 lipsește, fiind incomplet la data descărcării.' },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const leg = (url: string, t: string) => `<a href="${esc(url)}">${esc(t)}</a>`;
const TEME = [...new Set(INDICATORI.map((i) => i.tema))];

export const cuprins = () => TEME.map((t) => `<li><span>${esc(t)}</span><ol>${INDICATORI.filter((i) => i.tema === t).map((i) => `<li value="${i.nr}"><a href="#${i.id}">${esc(i.nume)}</a></li>`).join('')}</ol></li>`).join('');

export function fise(ani: (id: string) => number[]) {
  return TEME.map((t) => `<h3 class="tema">${esc(t)}</h3>` + INDICATORI.filter((i) => i.tema === t).map((i) => {
    const m = METODA[i.id]; if (!m) throw new Error(`Lipsește metoda pentru ${i.id}`);
    const a = ani(i.id), limite = [m.faraNota ? '' : i.nota, m.limite].filter(Boolean).join(' ');
    return `<article id="${i.id}"><h4><b>${i.nr}</b>${esc(i.nume)}</h4>
<dl><div><dt>Sursa</dt><dd>${leg(i.url!, i.sursa!)}</dd></div><div><dt>Perioada</dt><dd>${esc(m.perioada ?? `${a[0]}–${a.at(-1)}`)}</dd></div><div><dt>Nivelul</dt><dd>${esc(m.nivel)}</dd></div></dl>
<p><strong>Metoda.</strong> ${esc(m.metoda)}</p><p><strong>Limite.</strong> ${esc(limite)}</p>
<p class="leg"><a href="./#${i.id}">Vezi harta<span class="ascuns"> pentru ${esc(i.nume)}</span></a> <a href="#lic-${m.surse[0]}">Condiții de folosire<span class="ascuns"> pentru ${esc(i.nume)}</span></a></p></article>`;
  }).join('')).join('');
}

export const licente = () => Object.entries(LICENTE).map(([k, l]) => `<tr id="lic-${k}"><th scope="row">${leg(l.url, l.nume)}</th><td data-e="Pentru">${esc(l.pentru)}</td><td data-e="Condiții">${esc(l.conditii)}</td></tr>`).join('');

const TEHNOLOGII: [nume: string, url: string, pentru: string, licenta: string][] = [
  ['MapLibre GL JS', 'https://maplibre.org/', 'harta interactivă', 'BSD 3-Clause'],
  ['OpenFreeMap', 'https://openfreemap.org/', 'harta de fundal, cu un stil adaptat după Positron, de la OpenMapTiles', 'stilul: cod BSD 3-Clause, design CC BY 4.0'],
  ['PMTiles', 'https://github.com/protomaps/PMTiles', 'limitele administrative și siturile Natura 2000', 'BSD 3-Clause'],
  ['Plotly.js', 'https://plotly.com/javascript/', 'graficele', 'MIT'],
  ['Archivo', 'https://github.com/Omnibus-Type/Archivo', 'fontul', 'SIL Open Font License 1.1'],
  ['Vite', 'https://vite.dev/', 'construirea site-ului', 'MIT'],
  ['TypeScript', 'https://www.typescriptlang.org/', 'limbajul în care e scrisă harta', 'Apache 2.0'],
  ['GeoPandas, Rasterio, pandas, Shapely', 'https://geopandas.org/', 'prelucrarea datelor, în Python', 'BSD 3-Clause'],
  ['xarray', 'https://xarray.dev/', 'citirea datelor de temperatură', 'Apache 2.0'],
  ['tippecanoe', 'https://github.com/felt/tippecanoe', 'pregătirea hărților vectoriale', 'BSD 2-Clause'],
  ['nginx', 'https://nginx.org/', 'serverul web', 'BSD 2-Clause'],
];
export const tehnologii = () => TEHNOLOGII.map(([n, u, p, l]) => `<tr><th scope="row">${leg(u, n)}</th><td data-e="Pentru">${esc(p)}</td><td data-e="Licența">${esc(l)}</td></tr>`).join('');

/** Textele licențelor trebuie să însoțească bibliotecile incluse în site; minificarea le scoate din cod. */
export const texteLicente = (b: { nume: string; text: string }[]) => `<details class="texte"><summary>Textele licențelor pentru cele ${b.length} componente incluse în site</summary>${b.map((x) => `<details><summary>${esc(x.nume)}</summary><pre>${esc(x.text)}</pre></details>`).join('')}</details>`;

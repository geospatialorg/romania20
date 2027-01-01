export type Mod = 'nivel' | 'delta';
export type Tip = 'zone' | 'categorii' | 'raster' | 'linii' | 'arce' | 'valuri' | 'puncte';
export interface Serie { ani: number[]; v: (number | null)[] }
export interface Date20 {
  nivel: 'uat' | 'judet' | 'regiune' | 'tara' | 'ruta' | 'raster' | 'static'; ani: number[]; id?: (number | string)[]; v?: (number | null)[][];
  national?: Serie; domiciliu?: Serie; veniti?: Record<string, number>; colturi?: [number, number][]; fond?: boolean; baza?: number; reconstruit?: number[];
  serii?: (Serie & { nume: string })[]; din?: (number | null)[][]; puncte?: Record<string, [number, number]>; nume?: Record<string, string>;
  situri?: number; km2?: number[]; total?: number; turbine?: number; parcuri?: number; anual?: Serie;
  norma?: number; inainte?: number[]; dupa?: number[]; autostrada?: number[]; expres?: number[];
}
export interface Scara { praguri: number[]; culori: string[]; etichete?: string[]; fond?: [string, string][]; mii?: boolean; gol?: [string, string] }
export interface Indicator {
  id: string; nr: number; tema: string; nume: string; gata: boolean;
  titlu?: string; text?: string; nota?: string; sursa?: string; url?: string;
  tip?: Partial<Record<Mod, Tip>>; noapte?: boolean;
  scara?: Partial<Record<Mod, Scara>>; relativ?: boolean; unitate?: string; zec?: number; raza?: number;
  cifre?: (d: Date20) => { a: string; b: string; ea: string; eb: string };
  // cadru: harta se depărtează pînă la Europa; cumul: valori adunate de la aderare; imparte și zecY: unitatea graficului
  cadru?: 'europa' | 'lume'; faraCompara?: boolean; pornesteComparat?: boolean; cumul?: boolean; titluDelta?: string; titluNivel?: string; numeFisa?: string;
  imparte?: number; zecY?: number; bare?: boolean; capat?: boolean; titluGrafic?: string;
  axaY?: string; fisa?: boolean; parinte?: string;
  /** `egale`: cele două cifre din panou au aceeași greutate; `sursa2`: a doua sursă, cu adresa ei. */
  egale?: boolean; sursa2?: [string, string];
  /** Secțiuni cu titlu și paragrafe (HTML propriu, fără date din afară). */
  explicatii?: [string, string[]][];
}

/** „Schimbarea” la lumina nopții: ascunsă temporar, fiind greu de înțeles pentru publicul larg. `true` o aduce înapoi, cu tot cu explicațiile din metodologie. */
export const SCHIMBAREA_LUMINII: boolean = false;

const nf = (z = 0) => new Intl.NumberFormat('ro-RO', { maximumFractionDigits: z, minimumFractionDigits: z });
export const nr = (v: number, z = 0) => nf(z).format(v);
export const semn = (v: number, z = 0) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(z).format(Math.abs(v));
const mil = (v: number) => nr(v / 1e6, 2) + ' mil.';
const capete = (d: Date20, f: (v: number) => string) => {
  const s = d.national!; const i = s.v.findIndex((v) => v !== null); let j = s.v.length - 1; while (s.v[j] === null) j--;
  return { a: f(s.v[i]!), b: f(s.v[j]!), ea: String(s.ani[i]), eb: String(s.ani[j]) };
};

// albastru = scădere, auriu = creștere, neutru la mijloc
const DIV7 = ['#24407A', '#5575B4', '#A3B4D3', '#E6E2D8', '#E8CE8E', '#CC9C36', '#8A5F0E'];
const SEQ = ['#E9E4D6', '#C5CEDD', '#94A8CB', '#5F7DB6', '#38589A', '#1D3466'];
const SEQ7 = ['#E9E4D6', '#CBD3E0', '#A3B4D1', '#7690C1', '#4D6EAD', '#2F4E8F', '#162A57'];
const FARA_DATE = '#EFEADC';
const CRESTERE7 = ['#EFEADC', '#F0DFB4', '#E3C478', '#CC9C36', '#A87716', '#7D540B', '#4E3305']; // pentru serii care doar cresc

/** Explicațiile de la populație; cifrele vin din etl/migratie.py și sînt verificate în etl/test_date.py. */
const POPULATIE: [string, string[]][] = [
  ['Datele de rezidență pe județe încep în 2012', [
    'INS publică populația rezidentă pe județe abia de la 1 ianuarie 2012. Pentru 2006–2011 există doar totalul pe țară. De aceea, harta „Rezidentă” compară anul 2026 cu 2012, nu cu 2006, iar graficul, care arată totalul, începe în 2006.',
    'Pe localități, populația rezidentă nu e publicată în fiecare an. Pentru o comparație din 2006, alege „După domiciliu”.']],
  ['De ce diferă de recensămînt', [
    'Recensămîntul din decembrie 2021 a găsit 19,05 milioane de locuitori. O lună mai tîrziu, după domiciliu erau 22,03 milioane. Ambele cifre sînt oficiale, dar numără altceva.',
    '<strong>Populația rezidentă</strong>, cea de la recensămînt, îi cuprinde pe cei care locuiesc aici de cel puțin 12 luni, indiferent de cetățenie. <strong>Populația după domiciliu</strong> îi cuprinde pe cetățenii români care au în buletin o adresă din România, oriunde ar locui.',
    'Diferența, de aproape trei milioane, vine mai ales de la cei plecați în străinătate care și-au păstrat domiciliul aici. Străinii stabiliți în România apar, în schimb, doar la rezidenți: 74 de mii în 2012, 369 de mii în 2025.']],
  ['Domicilii noi, mai ales în est', [
    'Între 2006 și 2025, 587 de mii de cetățeni români și-au mutat domiciliul din străinătate în România, iar 490 de mii și l-au mutat în afara țării. Dintre cei veniți, 53% l-au stabilit în Iași, Vaslui, Galați, Botoșani sau Suceava, iar 23% în București.',
    'O parte importantă sînt, probabil, oameni din Republica Moldova care au redobîndit cetățenia română. Tabelul INS nu arată din ce țară vin, dar precizează că la Scînteia și Ripiceni creșterea li se datorează. Autoritățile au anunțat <a href="https://www.g4media.ro/peste-850-000-de-cetateni-din-republica-moldova-au-primit-cetatenia-romana-in-ultimii-35-de-ani.html" target="_blank" rel="noopener">773 de mii de redobîndiri</a> între 2002 și 2024. Cetățenia singură nu schimbă cifrele: contează doar cine își ia și domiciliu aici.',
    'Efectul se vede pe harta „După domiciliu”. În municipiul Vaslui și-au stabilit domiciliul 71 de mii de oameni veniți din străinătate, aproape cît toată populația lui din 2006. Un domiciliu nu dovedește însă că omul locuiește acolo. Din 2023 pînă la sfîrșitul lui 2025, după o lege care limitează numărul celor înregistrați la aceeași adresă, au fost anulate <a href="https://romania.europalibera.org/a/carte-de-identitate-anulata-povestea-moldovenilor-ramasi-fara-acte-romanesti/33683238.html" target="_blank" rel="noopener">162 de mii de acte de identitate</a>, cam două treimi ale unor persoane născute în Republica Moldova.']],
  ['Din 2022 vin mai mulți decît pleacă', [
    'Între 2008 și 2021, în fiecare an au plecat mai mulți oameni decît au venit. Apoi raportul s-a inversat: în 2022–2025 au venit 1,21 milioane și au plecat 862 de mii. Plusul acoperă cea mai mare parte din pierderea naturală, de 379 de mii, așa că populația rezidentă a rămas la circa 19 milioane.',
    'În 2024, aproape două treimi dintre cei veniți aveau cetățenie română. Urmau ucrainenii, 36 de mii, și nepalezii, 15 mii. Rezidenții născuți în Republica Moldova au ajuns de la 60 de mii în 2013 la 386 de mii în 2025. Doar 10 mii de rezidenți au cetățenie moldovenească în statistici, deci cei mai mulți sînt probabil înregistrați ca români.']],
  ['Ce cifră să folosești', [
    'Pentru cîți oameni locuiesc efectiv într-un județ, alege „Rezidentă”. În Vaslui, după domiciliu apar cu 37% mai mulți oameni decît rezidenții. În Ilfov e invers: locuiesc acolo cu 13% mai mulți decît arată domiciliul, probabil pentru că mulți s-au mutat fără să-și schimbe actele.']],
];

export const INDICATORI: Indicator[] = [
  { id: 'viata', nr: 1, tema: 'Oameni', nume: 'Speranța de viață', gata: true, fisa: true,
    titlu: 'Patru ani în plus, cu o cădere la mijloc',
    text: 'Speranța de viață la naștere a crescut de la 72,5 la 76,5 ani. Pandemia a șters temporar aproape tot cîștigul: în 2021 coborîse la 72,8.',
    nota: 'Cifrele naționale și graficul vin de la Eurostat, iar harta pe județe de la INS, care folosește populația după domiciliu. De aceea cele două nu se compară direct: pe hartă, căderea din pandemie apare în 2022, nu în 2021.',
    sursa: 'INS TEMPO, POP217A; Eurostat, demo_r_mlifexp', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'zone', delta: 'zone' }, unitate: 'ani', zec: 1,
    scara: { nivel: { praguri: [71, 73, 74.5, 76, 77.5], culori: SEQ }, // niciun județ nu a coborît vreodată sub nivelul din 2006, deci scara are o singură direcție
      delta: { praguri: [1, 2, 3, 4, 5, 6], culori: CRESTERE7 } },
    cifre: (d) => capete(d, (v) => nr(v, 1) + ' ani'), axaY: 'ani' },
  { id: 'populatie', nr: 2, tema: 'Oameni', nume: 'Populația', numeFisa: 'Populația rezidentă', titluNivel: 'Populația rezidentă', gata: true, fisa: true,
    titlu: 'Doar șase județe au cîștigat locuitori',
    text: 'România are cu 2,2 milioane de locuitori mai puțin decît în 2006. Pe județe, comparația începe în 2012: de atunci, Ilfovul a crescut cu 58%. Au mai crescut, mult mai puțin, Bistrița-Năsăud, Brașov, Suceava, Iași și Cluj. Teleorman și Caraș-Severin au pierdut peste 18%.',
    nota: 'Populația rezidentă numără oamenii care locuiesc efectiv aici de cel puțin 12 luni. INS o publică pe județe din 2012. Între 2021 și 2022 unele județe sar cu pînă la 8%, probabil din cauza recalculării după recensămînt.', explicatii: POPULATIE,
    sursa: 'INS TEMPO, POP105A', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { delta: 'zone', nivel: 'zone' }, relativ: true, unitate: 'locuitori',
    // pragul de la zero desparte județele care au crescut de cele care au scăzut
    scara: { delta: { praguri: [-15, -10, -5, 0, 5], culori: ['#24407A', '#5575B4', '#8FA5CC', '#CDD6E4', '#E8CE8E', '#B5831F'] }, nivel: { praguri: [250_000, 350_000, 450_000, 550_000, 650_000], culori: SEQ, mii: true } },
    cifre: (d) => capete(d, mil), axaY: 'milioane' },
  { id: 'imbatrinire', nr: 3, tema: 'Oameni', nume: 'Îmbătrînirea', gata: true, fisa: true,
    titlu: 'Mai mulți bunici decît nepoți',
    text: 'În 2006, la 100 de copii sub 15 ani erau 92 de persoane de peste 65 de ani. Acum sînt aproape 137.',
    nota: 'Calculat din populația după domiciliu. În comunele foarte mici, raportul variază mult de la un an la altul.',
    sursa: 'INS TEMPO, POP107D', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'zone', delta: 'zone' }, unitate: 'vîrstnici la 100 de copii',
    scara: { nivel: { praguri: [60, 100, 150, 220, 350], culori: SEQ }, delta: { praguri: [-60, -30, -10, 10, 30, 60], culori: DIV7 } },
    cifre: (d) => capete(d, (v) => nr(v)), axaY: '65+ la 100 de copii' },
  { id: 'diaspora', nr: 4, tema: 'Oameni', nume: 'Românii din Europa', gata: true, cadru: 'europa',
    titlu: 'De la 0,9 la 2,4 milioane în trei țări',
    text: 'Atîția cetățeni români trăiesc acum în Italia, Spania și Germania. În Germania numărul a crescut de peste zece ori, iar în Italia și Spania scade de cîțiva ani.',
    nota: 'Sînt numărați cetățenii români înregistrați ca rezidenți, nu și cei naturalizați sau neînregistrați. Lipsa cercului înseamnă lipsa datelor, nu zero. Cercurile gri arată ultima valoare publicată: seria Regatului Unit, de exemplu, se oprește în 2019.',
    sursa: 'Eurostat, migr_pop1ctz', url: 'https://ec.europa.eu/eurostat/databrowser/view/migr_pop1ctz/default/table',
    tip: { nivel: 'arce' }, unitate: 'cetățeni români', raza: 1_200_000, imparte: 1000, zecY: 0, capat: true,
    titluGrafic: 'Cetățeni români, mii', cifre: (d) => capete(d, mil), axaY: 'mii de persoane' },
  { id: 'pib', nr: 5, tema: 'Economie', nume: 'PIB față de media UE', gata: true, fisa: true,
    titlu: 'De la 39% la 77% din media europeană',
    text: 'România a recuperat mai mult de jumătate din distanță, dar inegal: Bucureștiul a trecut de dublul mediei europene, iar Vasluiul abia depășește o treime.',
    nota: 'Eurostat nu publică valorile pe județe pentru 2006–2011. Le-am recalculat din PIB total și populație, după ce am adus proporțional populația județelor la totalul național corectat după recensămînt. Pe ansamblul țării, rezultatul diferă cu cel mult 0,4 puncte de cifra oficială. Pe județe rămîne o aproximare: în Ilfov, valorile de dinainte de 2012 sînt probabil prea mari, așa că stagnarea de pe hartă poate fi doar statistică.',
    sursa: 'Eurostat, nama_10r_3gdp', url: 'https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gdp/default/table',
    tip: { nivel: 'zone', delta: 'zone' }, unitate: '% din media UE, pe locuitor',
    scara: { nivel: { praguri: [30, 45, 60, 80, 100], culori: SEQ }, delta: { praguri: [0, 10, 20, 25, 30, 40], culori: ['#5575B4', ...CRESTERE7.slice(1)] } },
    cifre: (d) => capete(d, (v) => nr(v) + '%'), axaY: '% din media UE' },
  { id: 'salariati', nr: 6, tema: 'Economie', nume: 'Salariații', titluNivel: 'Numărul de salariați', gata: true, fisa: true,
    titlu: 'Două treimi din localități au mai mulți salariați',
    text: 'România are cu aproape 860 de mii de salariați mai mult decît în 2006. În circa o mie de localități, însă, numărul lor a scăzut.',
    sursa: 'INS TEMPO, FOM104D', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'zone', delta: 'zone' }, relativ: true, unitate: 'salariați',
    scara: { nivel: { praguri: [100, 200, 400, 1000, 5000], culori: SEQ }, delta: { praguri: [-50, -25, -5, 5, 50, 150], culori: DIV7 } }, cifre: (d) => capete(d, mil), axaY: 'milioane' },
  { id: 'fonduri', nr: 7, tema: 'Economie', nume: 'Fondurile europene', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: 'Circa 76 de miliarde de euro în 20 de ani',
    text: 'Atît a plătit Comisia Europeană din 2007 pînă în decembrie 2026 pentru coeziune, dezvoltare regională, socială și rurală. Aproape o treime a venit în ultimii patru ani. Harta merge doar pînă în 2022: raportat la populație, cel mai mult ajunsese în regiunea Vest, cel mai puțin în București-Ilfov.',
    nota: 'Graficul arată anul în care a plătit Comisia, inclusiv avansurile. Harta arată cheltuielile estimate de Comisie pe regiuni, o serie care se oprește în 2022, așa că cele două nu se adună la fel. Lipsesc plățile directe către fermieri și PNRR.',
    sursa: 'Comisia Europeană, plăți pe regiuni pînă în 2022', url: 'https://cohesiondata.ec.europa.eu/d/tc55-7ysv', sursa2: ['plăți la zi, 2014–2026', 'https://cohesiondata.ec.europa.eu/d/pbbz-hmfu'],
    tip: { nivel: 'zone' }, unitate: 'euro pe locuitor, din 2007', bare: true, zecY: 1,
    scara: { nivel: { praguri: [500, 1000, 1500, 2100, 2400, 2700], culori: SEQ7 } }, titluGrafic: 'Plățile Comisiei pe an, miliarde de euro',
    cifre: (d) => ({ a: nr(d.national!.v[0]!, 1) + ' mld. €', ea: 'în 2007', b: nr(d.total!, 1) + ' mld. €', eb: 'total 2007–2026' }), axaY: 'miliarde de euro' },
  { id: 'turism', nr: 8, tema: 'Economie', nume: 'Turismul', titluNivel: 'Numărul de sosiri', gata: true, fisa: true,
    titlu: 'De două ori mai mulți turiști',
    text: 'Sosirile în structurile de cazare au crescut de la 6,2 la 14,3 milioane pe an, cu o prăbușire în 2020.',
    nota: 'INS raportează doar localitățile cu structuri de cazare înregistrate. Lipsa datelor nu înseamnă că nu vine nimeni.',
    sursa: 'INS TEMPO, TUR104E', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'zone' }, relativ: true, unitate: 'sosiri',
    scara: { nivel: { praguri: [200, 1000, 5000, 20_000, 50_000], culori: SEQ7.slice(1), gol: [FARA_DATE, 'fără cazare înregistrată'] } },
    cifre: (d) => capete(d, mil), axaY: 'milioane de sosiri' },
  { id: 'lumini', nr: 9, tema: 'Teritoriu', nume: 'Lumina nopții', gata: true, fisa: true, noapte: true, pornesteComparat: true,
    titlu: 'România se vede mai bine noaptea',
    text: 'Suprafața clar luminată aproape s-a dublat, de la 4,4% la 7,8% din țară. Cel mai vizibil se aprind marginile marilor orașe.',
    nota: 'În 2013–2014 s-a schimbat generația de sateliți. Seria e armonizată, dar salturile de la un an la altul rămîn nesigure, mai ales cel din 2021; urmărește tendința. Centrele marilor orașe erau deja la capătul scării în 2006, așa că acolo schimbarea nu se poate măsura. Scăderile din stațiunile de munte sînt nesigure.',
    sursa: 'Chiovelli et al., Harmonized Nighttime Lights 1992–2025, CC BY 4.0', url: 'https://zenodo.org/records/20558766',
    tip: { nivel: 'raster', ...(SCHIMBAREA_LUMINII ? { delta: 'raster' as const } : {}) }, unitate: 'intensitate medie (0–63)', zec: 1,
    scara: { nivel: { praguri: [], culori: ['#5C3E28', '#A86C2A', '#E8B042', '#FFE28C', '#FFFCEC'], etichete: ['slab', 'puternic'] },
      delta: { praguri: [], culori: ['#5C92F0', '#8096B4', '#A39A78', '#CCAD61', '#F4C04A'], etichete: ['mai întunecat', 'mai luminos'], fond: [['#A39A78', 'luminos, fără schimbare clară'], ['#C8553D', 'prea luminos ca să măsurăm']] } },
    cifre: (d) => { const v = d.national!.v as number[]; const m = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
      return { a: nr(m(v.slice(0, 3)), 1) + '%', b: nr(m(v.slice(-3)), 1) + '%', ea: 'media 2006–2008', eb: 'media 2023–2025' }; }, axaY: '% din suprafața țării' },
  { id: 'construit', nr: 10, tema: 'Teritoriu', nume: 'Suprafețele construite', gata: true, fisa: true,
    titlu: 'Orașele se întind în jurul lor',
    text: 'Terenul construit a crescut, dar cu cît depinde de cine măsoară. Datele GISA, folosite pe hartă, arată 5.211 km² în 2006 și 6.467 km² în 2021. Seria Copernicus, publicată de Eurostat, arată 3.767 și 3.981 km². Pe hartă, terenul nou apare mai ales în jurul marilor orașe.',
    nota: 'Cele două surse folosesc definiții și metode diferite, deci nivelurile lor nu se compară direct. Valorile Eurostat sînt provizorii. Harta și fișele localităților folosesc doar GISA: metoda adună terenul nou construit, nu vede demolările și e mai puțin sigură la sate.',
    sursa: 'GISA-new, CC BY 4.0', url: 'https://zenodo.org/records/14848113',
    tip: { nivel: 'raster', delta: 'raster' }, unitate: 'hectare construite', relativ: true, titluDelta: 'Teren construit între 2006 și 2021',
    scara: { nivel: { praguri: [], culori: ['#F1EFE6', '#1E3470'], etichete: ['nimic construit', 'tot construit'] }, delta: { praguri: [], culori: ['#F1EFE6', '#BE6800'], etichete: ['nimic nou', 'nou pe o treime sau mai mult'], fond: [['#8A96B2', 'construit deja în 2006']] } },
    egale: true, sursa2: ['Eurostat, sdg_11_32', 'https://ec.europa.eu/eurostat/databrowser/view/sdg_11_32/default/table'], titluGrafic: 'Teren construit după două surse, km²',
    cifre: (d) => { const c = (k: number) => { const s = d.serii![k]; return semn((s.v[s.ani.indexOf(2021)]! / s.v[s.ani.indexOf(2006)]! - 1) * 100) + '%'; }; return { a: c(1), ea: 'Copernicus, 2006–2021', b: c(0), eb: 'GISA, 2006–2021' }; }, axaY: 'km²' },
  { id: 'locuinte', nr: 11, tema: 'Teritoriu', nume: 'Locuințele', titluNivel: 'Numărul de locuințe', gata: true, fisa: true,
    titlu: 'Mai puțini oameni, mai multe case',
    text: 'Fondul de locuințe a crescut cu aproape două milioane, în timp ce populația a scăzut cu peste două milioane.',
    nota: 'Peste jumătate din creștere apare în 2011 și 2021, anii recensămintelor. Salturile acestea țin probabil de recalcularea seriei, nu de locuințe construite atunci.',
    sursa: 'INS TEMPO, LOC101B', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { delta: 'zone', nivel: 'zone' }, relativ: true, unitate: 'locuințe',
    scara: { nivel: { praguri: [800, 1200, 1800, 3000, 10_000], culori: SEQ }, delta: { praguri: [-20, -10, -3, 5, 20, 50], culori: DIV7 } }, cifre: (d) => capete(d, mil), axaY: 'milioane' },
  { id: 'autostrazi', nr: 12, tema: 'Teritoriu', nume: 'Autostrăzi și drumuri expres', gata: true,
    titlu: 'De la 208 la 1.599 de kilometri',
    text: 'La aderare, România avea trei fragmente de autostradă. Rețeaua a crescut încet pînă în 2022, apoi a accelerat.',
    nota: 'Lungimi măsurate pe geometria OpenStreetMap, după data deschiderii fiecărui tronson. Pot diferi cu cîțiva kilometri de cifrele oficiale.',
    sursa: '© contribuitorii OpenStreetMap, ODbL', url: 'https://www.openstreetmap.org/copyright',
    tip: { nivel: 'linii' }, unitate: 'km',
    cifre: (d) => ({ a: nr(d.autostrada![0] + d.expres![0]) + ' km', b: nr(d.autostrada!.at(-1)! + d.expres!.at(-1)!) + ' km', ea: '2006', eb: '2026' }), axaY: 'km' },
  { id: 'apa', nr: 13, tema: 'Conexiuni', nume: 'Apa și canalizarea', gata: true, fisa: true,
    titlu: 'Canalizarea ajunge la sat',
    text: 'În 2006, 700 de localități aveau și apă, și canalizare. Acum sînt aproape 1.700, adică puțin peste jumătate.',
    nota: 'Arată dacă INS raportează rețea în localitate, nu cîți oameni sînt racordați. Uneori rețeaua acoperă doar un sat al comunei.',
    sursa: 'INS TEMPO, GOS106B și GOS110A', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'categorii' }, unitate: 'localități cu ambele rețele',
    scara: { nivel: { praguri: [0.5, 1.5, 2.5], culori: ['#E6E2D8', '#A3B4D3', '#24407A', '#CC9C36'], etichete: ['fără rețea raportată', 'doar apă', 'apă și canalizare', 'doar canalizare'] } },
    cifre: (d) => capete(d, (v) => nr(v)), axaY: 'localități cu ambele rețele' },
  { id: 'internet', nr: 14, tema: 'Conexiuni', nume: 'Internetul în gospodării', gata: true, fisa: true,
    titlu: 'De la o gospodărie din șapte la aproape toate',
    text: 'În 2006, 14% din gospodării aveau internet. Acum au 94%, cît media Uniunii. Diferența dintre București-Ilfov și restul țării aproape a dispărut.',
    nota: 'Harta începe în 2008, iar pentru 2009 nu există date pe regiuni. Datele vin dintr-un sondaj, așa că diferențele de 1–2 puncte nu sînt semnificative.',
    sursa: 'Eurostat, isoc_r_iacc_h și isoc_ci_in_h', url: 'https://ec.europa.eu/eurostat/databrowser/view/isoc_r_iacc_h/default/table',
    tip: { nivel: 'zone', delta: 'zone' }, unitate: '% din gospodării',
    scara: { nivel: { praguri: [30, 50, 70, 85, 95], culori: SEQ }, delta: { praguri: [15, 30, 45, 60, 65, 70], culori: CRESTERE7 } },
    cifre: (d) => capete(d, (v) => nr(v) + '%'), axaY: '% din gospodării' },
  { id: 'zboruri', nr: 15, tema: 'Conexiuni', nume: 'Zborurile spre lume', gata: true, cadru: 'lume',
    titlu: 'De cinci ori mai mulți pasageri',
    text: 'Zborurile internaționale au avut 21,2 milioane de pasageri în 2024, față de 4 milioane în 2006. Iași, Suceava sau Oradea au azi rute care lipseau din statistica de atunci.',
    nota: 'Eurostat publică doar rutele principale ale aeroporturilor mai mari, așa că zborurile rare lipsesc. Sînt numărați pasagerii în ambele sensuri, fără zborurile interne.',
    sursa: 'Eurostat, avia_par_ro; coordonate OurAirports', url: 'https://ec.europa.eu/eurostat/databrowser/view/avia_par_ro/default/table',
    tip: { nivel: 'arce' }, unitate: 'pasageri', raza: 6_000_000,
    titluGrafic: 'Pasageri pe zboruri internaționale, milioane', cifre: (d) => capete(d, mil), axaY: 'milioane de pasageri' },
  { id: 'cercetare', nr: 16, tema: 'Conexiuni', nume: 'Cercetarea europeană', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: '856 de milioane de euro pentru cercetare',
    text: 'Atît au obținut din 2007 organizațiile din România prin programele europene de cercetare. Peste jumătate a ajuns în București, iar Clujul vine al doilea.',
    nota: 'Suma contribuțiilor UE din FP7, Horizon 2020 și Horizon Europe, după anul de start al proiectului și sediul organizației. Banii se cheltuie pe mai mulți ani.',
    sursa: 'Comisia Europeană, CORDIS', url: 'https://cordis.europa.eu/projects',
    tip: { nivel: 'zone' }, unitate: 'milioane de euro, din 2007', zec: 2, zecY: 0,
    scara: { nivel: { praguri: [0.1, 0.5, 2, 10, 50], culori: SEQ7.slice(1), gol: [FARA_DATE, 'fără proiecte localizate'] } },
    titluGrafic: 'Contribuția UE adunată din 2007, milioane de euro', cifre: (d) => ({ ...capete(d, (v) => nr(v) + ' mil. €'), eb: 'total 2007–2026' }), axaY: 'mil. de euro, cumulat' },
  { id: 'energie', nr: 17, tema: 'Mediu', nume: 'Eolian și solar', gata: true, faraCompara: true,
    titlu: 'De la un megawatt la peste șapte mii',
    text: 'În 2006, România avea un singur megawatt eolian și niciunul solar în statistici. Practic tot ce se vede pe hartă a apărut după aderare: întîi vîntul din Dobrogea, apoi soarele.',
    nota: 'Harta arată turbinele și parcurile solare cartografiate pînă azi în OpenStreetMap; unele pot lipsi. Nu are ani, pentru că data pornirii e cunoscută la puține parcuri. Puterea instalată vine din Eurostat și include panourile de pe acoperișuri.',
    sursa: 'OpenStreetMap; Eurostat, nrg_inf_epc', url: 'https://ec.europa.eu/eurostat/databrowser/view/nrg_inf_epc/default/table',
    tip: { nivel: 'puncte' }, unitate: 'MW', capat: true, imparte: 1000, zecY: 1,
    titluGrafic: 'Putere instalată, GW', cifre: (d) => capete(d, (v) => nr(v) + ' MW'), axaY: 'GW' },
  { id: 'padure', nr: 18, tema: 'Mediu', nume: 'Forestier', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: 'Pădurea a pierdut coronament pe 5% din suprafață',
    text: 'Din 2007 pînă în 2025, coronamentul a dispărut, măcar o dată, de pe circa 3.800 km². Cel mai mult au pierdut, raportat la pădurea lor, Suceava, 13%, și Harghita, 11%. Pe restul pădurii din 2000, datele satelitare nu arată pierderi din 2007 încoace.',
    nota: 'O pierdere nu înseamnă defrișare: include tăieri legale, plantații recoltate, doborîturi de vînt, incendii și boli, iar multe suprafețe se regenerează. În cîmpie și pe Dunăre, pierderile urmează apele fiindcă acolo se află pădurea. Cifrele sînt estimări din satelit; anul 2007, neobișnuit de mare, cere prudență.',
    sursa: 'Hansen/UMD/Google/USGS/NASA, Global Forest Change v1.13, CC BY 4.0', url: 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html',
    tip: { nivel: 'raster' }, unitate: 'hectare pierdute, din 2007', bare: true, zecY: 0, titluNivel: 'Coronament pierdut',
    scara: { nivel: { praguri: [], culori: ['#96B490', '#9E3014'], etichete: ['pădure rămasă', 'pierdută toată'] } }, titluGrafic: 'Pierdere în fiecare an, km²',
    cifre: (d) => ({ a: nr(d.baza!) + ' km²', ea: 'pădure în 2000', b: nr(d.national!.v.at(-1)!) + ' km²', eb: 'pierdere 2007–2025' }), axaY: 'km²' },
  { id: 'natura', nr: 19, tema: 'Mediu', nume: 'Arii protejate', gata: true, fisa: true, faraCompara: true,
    titlu: 'Suprafața protejată s-a triplat',
    text: 'România proteja deja 7% din uscat înainte de aderare: Delta Dunării, parcuri naționale și naturale, rezervații. Din 2007, Natura 2000, rețeaua europeană de arii protejate, a adăugat restul. Acum e protejat aproape un sfert din țară. După 2016 nu s-a mai declarat nicio arie nouă de interes național sau european.',
    nota: 'Protecția nu e la fel de strictă peste tot: multe situri Natura 2000 permit agricultura, pășunatul sau exploatarea pădurii. Nouă zecimi din ariile vechi fac parte acum și din Natura 2000; pe hartă rămîn verzi. Toate ariile sînt desenate cu limitele de azi.',
    sursa: 'Ministerul Mediului, limitele ariilor naturale protejate și ale siturilor Natura 2000', url: 'https://mmediu.ro/portal-gis/date-spatiale/arii-naturale-protejate-de-interes-national-si-international/',
    tip: { nivel: 'valuri' }, unitate: '% din suprafața localității', zec: 0,
    titluGrafic: 'Uscat protejat, %', cifre: (d) => capete(d, (v) => nr(v, 1) + '%'), zecY: 1, axaY: '% din uscat' },
  { id: 'temperatura', nr: 20, tema: 'Mediu', nume: 'Temperatura', gata: true,
    titlu: 'Cu 1,3 grade mai cald',
    text: 'Ultimii 20 de ani au fost mai calzi decît cei 20 dinainte peste tot în România. 2024 a depășit media 1991–2020 cu peste două grade.',
    nota: 'Schimbarea climei nu are legătură cu aderarea; e contextul în care s-au întîmplat toate celelalte. Media zilnică este calculată din maximă și minimă.',
    sursa: 'Meteo România, date gridate zilnice, CC BY 4.0', url: 'https://opendata.geo.meteoromania.ro/catalog/ro.anm.grid.daily.geozarr/',
    tip: { nivel: 'raster', delta: 'raster' }, unitate: '°C', zec: 1,
    scara: { nivel: { praguri: [], culori: ['#2C54A0', '#789CD0', '#EEEAE0', '#E2A068', '#BE5430', '#78221E'], etichete: ['−2 °C', '+3 °C față de 1991–2020'] },
      delta: { praguri: [], culori: ['#EEEAE0', '#F0C896', '#DE8C54', '#B84C2E', '#74201E'], etichete: ['0 °C', '+2 °C'] } },
    cifre: (d) => ({ a: nr(d.inainte![2], 1) + ' °C', b: nr(d.dupa![2], 1) + ' °C', ea: `${d.inainte![0]}–${d.inainte![1]}`, eb: `${d.dupa![0]}–${d.dupa![1]}` }), axaY: '°C, media anuală' },
];
// Alte feluri de a măsura același indicator; nu primesc punct propriu pe cerc.
export const VARIANTE: Indicator[] = [
  { ...INDICATORI.find((i) => i.id === 'populatie')!, id: 'populatie-domiciliu', parinte: 'populatie', nume: 'Populația după domiciliu', numeFisa: undefined, titluNivel: undefined,
    titlu: 'Populația scade, marginea orașelor crește',
    text: 'Inelele din jurul marilor orașe cresc, iar o mare parte din rural se golește. Dumbrăvița, Florești și Giroc au de peste șase ori mai mulți locuitori decît în 2006. În est, o parte din creșteri sînt doar domicilii noi.',
    nota: 'Populația după domiciliu e singura serie anuală pe localități. Include mulți oameni plecați în străinătate, așa că scăderea reală e mai mare.',
    sursa: 'INS TEMPO, POP107D; POP105A pentru populația rezidentă din grafic',
    scara: { delta: { praguri: [-30, -15, -5, 5, 15, 50], culori: DIV7 }, nivel: { praguri: [1500, 2500, 4000, 6000, 15_000], culori: SEQ } },
    cifre: (d) => capete({ ...d, national: d.domiciliu }, mil) },
];
export const COMUTATOR: Record<string, { id: string; nume: string; nivel: string }[]> = {
  populatie: [{ id: 'populatie', nume: 'Rezidentă', nivel: 'pe județe' }, { id: 'populatie-domiciliu', nume: 'După domiciliu', nivel: 'pe localități' }],
};
export const dupaId = (id: string) => [...INDICATORI, ...VARIANTE].find((i) => i.id === id && i.gata);

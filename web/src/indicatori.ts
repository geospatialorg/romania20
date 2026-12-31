export type Mod = 'nivel' | 'delta';
export type Tip = 'zone' | 'cercuri' | 'categorii' | 'raster' | 'linii' | 'arce' | 'valuri' | 'puncte';
export interface Serie { ani: number[]; v: (number | null)[] }
export interface Date20 {
  nivel: 'uat' | 'judet' | 'regiune' | 'tara' | 'ruta' | 'raster' | 'static'; ani: number[]; id?: (number | string)[]; v?: (number | null)[][];
  national?: Serie; domiciliu?: Serie; colturi?: [number, number][]; reconstruit?: number[];
  serii?: (Serie & { nume: string })[]; din?: (number | null)[][]; puncte?: Record<string, [number, number]>; nume?: Record<string, string>;
  situri?: number[]; km2?: number[]; total?: number; turbine?: number; parcuri?: number; anual?: Serie;
  norma?: number; inainte?: number[]; dupa?: number[]; autostrada?: number[]; expres?: number[];
}
export interface Scara { praguri: number[]; culori: string[]; etichete?: string[] }
export interface Indicator {
  id: string; nr: number; tema: string; nume: string; gata: boolean;
  titlu?: string; text?: string; nota?: string; sursa?: string; url?: string;
  tip?: Partial<Record<Mod, Tip>>; implicit?: Mod; noapte?: boolean;
  scara?: Partial<Record<Mod, Scara>>; relativ?: boolean; unitate?: string; zec?: number; raza?: number;
  cifre?: (d: Date20) => { a: string; b: string; ea: string; eb: string };
  // cadru: harta se depărtează pînă la Europa; cumul: valori adunate de la aderare; imparte și zecY: unitatea graficului
  cadru?: 'europa' | 'lume'; faraCompara?: boolean; cumul?: boolean; titluDelta?: string; titluNivel?: string;
  imparte?: number; zecY?: number; bare?: boolean; capat?: boolean; titluGrafic?: string;
  axaY?: string; fisa?: boolean; parinte?: string;
}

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

export const INDICATORI: Indicator[] = [
  { id: 'populatie', nr: 1, tema: 'Oameni', nume: 'Populația', gata: true, fisa: true,
    titlu: 'O țară mai mică, orașe care se revarsă',
    text: 'Inelele din jurul marilor orașe cresc, iar o mare parte din rural se golește. Dumbrăvița, Florești și Giroc au de peste șase ori mai mulți locuitori decît în 2006.',
    nota: 'Populația după domiciliu numără oamenii cu adresa în localitate, inclusiv mulți plecați în străinătate, așa că scăderea reală e mai mare. E singura serie anuală pe localități. Creșterile din comunele de la granița cu Republica Moldova pot reflecta domicilii declarate, nu oameni mutați acolo.',
    sursa: 'INS TEMPO, POP107D; Eurostat, demo_r_pjanaggr3', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { delta: 'zone', nivel: 'cercuri' }, implicit: 'delta', relativ: true, unitate: 'locuitori', raza: 2_000_000,
    scara: { delta: { praguri: [-30, -15, -5, 5, 15, 50], culori: DIV7 } }, cifre: (d) => capete({ ...d, national: d.domiciliu }, mil), axaY: 'milioane' },
  { id: 'imbatrinire', nr: 2, tema: 'Oameni', nume: 'Îmbătrînirea', gata: true, fisa: true,
    titlu: 'Mai mulți bunici decît nepoți',
    text: 'În 2006, la 100 de copii sub 15 ani erau 92 de persoane de peste 65 de ani. Acum sînt aproape 137.',
    nota: 'Calculat din populația după domiciliu. În comunele foarte mici, raportul variază mult de la un an la altul.',
    sursa: 'INS TEMPO, POP107D', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'zone', delta: 'zone' }, implicit: 'nivel', unitate: 'vîrstnici la 100 de copii',
    scara: { nivel: { praguri: [60, 100, 150, 220, 350], culori: SEQ }, delta: { praguri: [-60, -30, -10, 10, 30, 60], culori: DIV7 } },
    cifre: (d) => capete(d, (v) => nr(v)), axaY: '65+ la 100 de copii' },
  { id: 'diaspora', nr: 3, tema: 'Oameni', nume: 'Românii din Europa', gata: true, cadru: 'europa',
    titlu: 'De la 0,9 la 2,4 milioane în trei țări',
    text: 'Atîția cetățeni români trăiesc acum în Italia, Spania și Germania. În Germania numărul a crescut de peste zece ori, iar în Italia și Spania scade de cîțiva ani.',
    nota: 'Sînt numărați cetățenii români înregistrați ca rezidenți, nu și cei naturalizați sau neînregistrați. Lipsa cercului înseamnă lipsa datelor, nu zero. Cercurile gri arată ultima valoare publicată: seria Regatului Unit, de exemplu, se oprește în 2019.',
    sursa: 'Eurostat, migr_pop1ctz', url: 'https://ec.europa.eu/eurostat/databrowser/view/migr_pop1ctz/default/table',
    tip: { nivel: 'arce' }, implicit: 'nivel', unitate: 'cetățeni români', raza: 1_200_000, imparte: 1000, zecY: 0, capat: true,
    titluGrafic: 'Cetățeni români, mii', cifre: (d) => capete(d, mil), axaY: 'mii de persoane' },
  { id: 'viata', nr: 4, tema: 'Oameni', nume: 'Speranța de viață', gata: true, fisa: true,
    titlu: 'Patru ani în plus, cu o cădere la mijloc',
    text: 'Speranța de viață la naștere a crescut de la 72,5 la 76,5 ani. Pandemia a șters temporar aproape tot cîștigul: în 2021 coborîse la 72,8.',
    sursa: 'INS TEMPO, POP217A; Eurostat, demo_r_mlifexp', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'zone', delta: 'zone' }, implicit: 'nivel', unitate: 'ani', zec: 1,
    scara: { nivel: { praguri: [71, 73, 74.5, 76, 77.5], culori: SEQ }, delta: { praguri: [-3, -1.5, -0.5, 0.5, 2, 4], culori: DIV7 } },
    cifre: (d) => capete(d, (v) => nr(v, 1) + ' ani'), axaY: 'ani' },
  { id: 'pib', nr: 5, tema: 'Economie', nume: 'PIB față de media UE', gata: true, fisa: true,
    titlu: 'De la 39% la 77% din media europeană',
    text: 'România a recuperat mai mult de jumătate din distanță, dar inegal: Bucureștiul a trecut de dublul mediei europene, iar Vasluiul abia depășește o treime.',
    nota: 'Eurostat nu publică valorile pe județe pentru 2006–2011. Le-am recalculat din PIB total și populație, după ce am adus proporțional populația județelor la totalul național corectat după recensămînt. Pe ansamblul țării, rezultatul diferă cu cel mult 0,4 puncte de cifra oficială. Pe județe rămîne o aproximare: în Ilfov, valorile de dinainte de 2012 sînt probabil prea mari, așa că stagnarea de pe hartă poate fi doar statistică.',
    sursa: 'Eurostat, nama_10r_3gdp', url: 'https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3gdp/default/table',
    tip: { nivel: 'zone', delta: 'zone' }, implicit: 'nivel', unitate: '% din media UE, pe locuitor',
    scara: { nivel: { praguri: [30, 45, 60, 80, 100], culori: SEQ }, delta: { praguri: [-15, -8, -2, 10, 25, 45], culori: DIV7 } },
    cifre: (d) => capete(d, (v) => nr(v) + '%'), axaY: '% din media UE' },
  { id: 'salariati', nr: 6, tema: 'Economie', nume: 'Salariații', gata: true, fisa: true,
    titlu: 'Două treimi din localități au mai mulți salariați',
    text: 'România are cu aproape 860 de mii de salariați mai mult decît în 2006. În circa o mie de localități, însă, numărul lor a scăzut.',
    sursa: 'INS TEMPO, FOM104D', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'cercuri', delta: 'zone' }, implicit: 'nivel', relativ: true, unitate: 'salariați', raza: 1_000_000,
    scara: { delta: { praguri: [-50, -25, -5, 5, 50, 150], culori: DIV7 } }, cifre: (d) => capete(d, mil), axaY: 'milioane' },
  { id: 'fonduri', nr: 7, tema: 'Economie', nume: 'Fondurile europene', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: 'Circa 48 de miliarde de euro în 16 ani',
    text: 'Atît a venit între 2007 și 2022 prin fondurile structurale și de dezvoltare rurală. Raportat la populație, cel mai mult a ajuns în regiunea Vest, cel mai puțin în București-Ilfov.',
    nota: 'Comisia Europeană estimează anul și regiunea în care s-au cheltuit banii. Suma nu include plățile directe către fermieri și nici PNRR. Seria se oprește în 2022.',
    sursa: 'Comisia Europeană, Historic EU payments, regionalised and modelled', url: 'https://cohesiondata.ec.europa.eu/d/tc55-7ysv',
    tip: { nivel: 'zone' }, implicit: 'nivel', unitate: 'euro pe locuitor, din 2007', bare: true, zecY: 1,
    scara: { nivel: { praguri: [250, 750, 1250, 2000, 2500], culori: SEQ } }, titluGrafic: 'Fonduri cheltuite pe an, miliarde de euro',
    cifre: (d) => ({ a: nr(d.national!.v[0]!, 1) + ' mld. €', ea: 'în 2007', b: nr(d.total!, 1) + ' mld. €', eb: 'total 2007–2022' }), axaY: 'miliarde de euro' },
  { id: 'turism', nr: 8, tema: 'Economie', nume: 'Turismul', gata: true, fisa: true,
    titlu: 'De două ori mai mulți turiști',
    text: 'Sosirile în structurile de cazare au crescut de la 6,2 la 14,3 milioane pe an, cu o prăbușire în 2020.',
    nota: 'INS raportează doar localitățile cu structuri de cazare înregistrate. Lipsa cercului nu înseamnă că nu vine nimeni.',
    sursa: 'INS TEMPO, TUR104E', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'cercuri' }, implicit: 'nivel', relativ: true, unitate: 'sosiri', raza: 2_000_000,
    cifre: (d) => capete(d, mil), axaY: 'milioane de sosiri' },
  { id: 'lumini', nr: 9, tema: 'Teritoriu', nume: 'Lumina nopții', gata: true, fisa: true, noapte: true,
    titlu: 'România se vede mai bine noaptea',
    text: 'Suprafața clar luminată aproape s-a dublat, de la 4,4% la 7,8% din țară. Cel mai vizibil se aprind marginile marilor orașe.',
    nota: 'În 2013–2014 s-a schimbat generația de sateliți. Seria e armonizată, dar salturile de la un an la altul rămîn nesigure; urmărește tendința. Imaginile folosesc mediana pe trei ani.',
    sursa: 'Chiovelli et al., Harmonized Nighttime Lights 1992–2025, CC BY 4.0', url: 'https://zenodo.org/records/20558766',
    tip: { nivel: 'raster', delta: 'raster' }, implicit: 'nivel', unitate: 'intensitate medie (0–63)', zec: 1,
    scara: { nivel: { praguri: [], culori: ['#5C3E28', '#A86C2A', '#E8B042', '#FFE28C', '#FFFCEC'], etichete: ['slab', 'puternic'] },
      delta: { praguri: [], culori: ['#5C92F0', '#2E4478', '#1A2540', '#A07428', '#F4C04A'], etichete: ['mai întunecat', 'mai luminos'] } },
    cifre: (d) => { const v = d.national!.v as number[]; const m = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
      return { a: nr(m(v.slice(0, 3)), 1) + '%', b: nr(m(v.slice(-3)), 1) + '%', ea: 'media 2006–2008', eb: 'media 2023–2025' }; }, axaY: '% din suprafața țării' },
  { id: 'construit', nr: 10, tema: 'Teritoriu', nume: 'Suprafețele construite', gata: true, fisa: true,
    titlu: 'Aproape un sfert mai mult teren construit',
    text: 'Clădirile, asfaltul și betonul acopereau 5.211 km² în 2006 și 6.467 km² în 2021. Creșterea se vede mai ales în jurul marilor orașe.',
    nota: 'Suprafețe detectate din satelit, la 30 de metri. Metoda adună doar terenul nou construit; demolările nu se văd. Seria se oprește în 2021.',
    sursa: 'GISA-new, CC BY 4.0', url: 'https://zenodo.org/records/14848113',
    tip: { nivel: 'raster', delta: 'raster' }, implicit: 'delta', unitate: 'hectare construite', relativ: true, titluDelta: 'Teren construit între 2006 și 2021',
    scara: { nivel: { praguri: [], culori: ['#DDE3EE', '#90A5D0', '#2C4C96', '#162654'], etichete: ['rar', 'dens'] }, delta: { praguri: [], culori: ['#F0E2BE', '#CC9C36', '#A06C14', '#5C3A06'], etichete: ['puțin', 'mult'] } },
    cifre: (d) => capete(d, (v) => nr(v) + ' km²'), axaY: 'km²' },
  { id: 'locuinte', nr: 11, tema: 'Teritoriu', nume: 'Locuințele', gata: true, fisa: true,
    titlu: 'Mai puțini oameni, mai multe case',
    text: 'Fondul de locuințe a crescut cu aproape două milioane, în timp ce populația a scăzut cu peste două milioane.',
    nota: 'Peste jumătate din creștere apare în 2011 și 2021, anii recensămintelor. Salturile acestea țin probabil de recalcularea seriei, nu de locuințe construite atunci.',
    sursa: 'INS TEMPO, LOC101B', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { delta: 'zone', nivel: 'cercuri' }, implicit: 'delta', relativ: true, unitate: 'locuințe', raza: 1_000_000,
    scara: { delta: { praguri: [-20, -10, -3, 5, 20, 50], culori: DIV7 } }, cifre: (d) => capete(d, mil), axaY: 'milioane' },
  { id: 'autostrazi', nr: 12, tema: 'Teritoriu', nume: 'Autostrăzi și drumuri expres', gata: true,
    titlu: 'De la 208 la 1.599 de kilometri',
    text: 'La aderare, România avea trei fragmente de autostradă. Rețeaua a crescut încet pînă în 2022, apoi a accelerat.',
    nota: 'Lungimi măsurate pe geometria OpenStreetMap, după data deschiderii fiecărui tronson. Pot diferi cu cîțiva kilometri de cifrele oficiale.',
    sursa: '© contribuitorii OpenStreetMap, ODbL', url: 'https://www.openstreetmap.org/copyright',
    tip: { nivel: 'linii' }, implicit: 'nivel', unitate: 'km',
    cifre: (d) => ({ a: nr(d.autostrada![0] + d.expres![0]) + ' km', b: nr(d.autostrada!.at(-1)! + d.expres!.at(-1)!) + ' km', ea: '2006', eb: '2026' }), axaY: 'km' },
  { id: 'apa', nr: 13, tema: 'Conexiuni', nume: 'Apa și canalizarea', gata: true, fisa: true,
    titlu: 'Canalizarea ajunge la sat',
    text: 'În 2006, 700 de localități aveau și apă, și canalizare. Acum sînt aproape 1.700, adică puțin peste jumătate.',
    nota: 'Arată dacă INS raportează rețea în localitate, nu cîți oameni sînt racordați. Uneori rețeaua acoperă doar un sat al comunei.',
    sursa: 'INS TEMPO, GOS106B și GOS110A', url: 'http://statistici.insse.ro:8077/tempo-online/',
    tip: { nivel: 'categorii' }, implicit: 'nivel', unitate: 'localități cu ambele rețele',
    scara: { nivel: { praguri: [0.5, 1.5, 2.5], culori: ['#E6E2D8', '#A3B4D3', '#24407A', '#CC9C36'], etichete: ['fără rețea raportată', 'doar apă', 'apă și canalizare', 'doar canalizare'] } },
    cifre: (d) => capete(d, (v) => nr(v)), axaY: 'localități cu ambele rețele' },
  { id: 'internet', nr: 14, tema: 'Conexiuni', nume: 'Internetul în gospodării', gata: true, fisa: true,
    titlu: 'De la o gospodărie din șapte la aproape toate',
    text: 'În 2006, 14% din gospodării aveau internet. Acum au 94%, cît media Uniunii. Diferența dintre București-Ilfov și restul țării aproape a dispărut.',
    nota: 'Harta începe în 2008, iar pentru 2009 nu există date pe regiuni. Datele vin dintr-un sondaj, așa că diferențele de 1–2 puncte nu sînt semnificative.',
    sursa: 'Eurostat, isoc_r_iacc_h și isoc_ci_in_h', url: 'https://ec.europa.eu/eurostat/databrowser/view/isoc_r_iacc_h/default/table',
    tip: { nivel: 'zone', delta: 'zone' }, implicit: 'nivel', unitate: '% din gospodării',
    scara: { nivel: { praguri: [30, 45, 60, 75, 90], culori: SEQ }, delta: { praguri: [-15, -8, -2, 20, 40, 65], culori: DIV7 } },
    cifre: (d) => capete(d, (v) => nr(v) + '%'), axaY: '% din gospodării' },
  { id: 'zboruri', nr: 15, tema: 'Conexiuni', nume: 'Zborurile spre lume', gata: true, cadru: 'lume',
    titlu: 'De cinci ori mai mulți pasageri',
    text: 'Zborurile internaționale au avut 21,2 milioane de pasageri în 2024, față de 4 milioane în 2006. Iași, Suceava sau Oradea au azi rute care lipseau din statistica de atunci.',
    nota: 'Eurostat publică doar rutele principale ale aeroporturilor mai mari, așa că zborurile rare lipsesc. Sînt numărați pasagerii în ambele sensuri, fără zborurile interne.',
    sursa: 'Eurostat, avia_par_ro; coordonate OurAirports', url: 'https://ec.europa.eu/eurostat/databrowser/view/avia_par_ro/default/table',
    tip: { nivel: 'arce' }, implicit: 'nivel', unitate: 'pasageri', raza: 6_000_000,
    titluGrafic: 'Pasageri pe zboruri internaționale, milioane', cifre: (d) => capete(d, mil), axaY: 'milioane de pasageri' },
  { id: 'cercetare', nr: 16, tema: 'Conexiuni', nume: 'Cercetarea europeană', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: '856 de milioane de euro pentru cercetare',
    text: 'Atît au obținut din 2007 organizațiile din România prin programele europene de cercetare. Peste jumătate a ajuns în București, iar Clujul vine al doilea.',
    nota: 'Suma contribuțiilor UE din FP7, Horizon 2020 și Horizon Europe, după anul de start al proiectului și sediul organizației. Banii se cheltuie pe mai mulți ani.',
    sursa: 'Comisia Europeană, CORDIS', url: 'https://cordis.europa.eu/projects',
    tip: { nivel: 'cercuri' }, implicit: 'nivel', unitate: 'milioane de euro, din 2007', zec: 2, raza: 480, zecY: 0,
    titluGrafic: 'Contribuția UE adunată din 2007, milioane de euro', cifre: (d) => ({ ...capete(d, (v) => nr(v) + ' mil. €'), eb: 'total 2007–2026' }), axaY: 'mil. de euro, cumulat' },
  { id: 'energie', nr: 17, tema: 'Mediu', nume: 'Eolian și solar', gata: true, faraCompara: true,
    titlu: 'De la un megawatt la peste șapte mii',
    text: 'În 2006, România avea un singur megawatt eolian și niciunul solar în statistici. Practic tot ce se vede pe hartă a apărut după aderare: întîi vîntul din Dobrogea, apoi soarele.',
    nota: 'Harta arată turbinele și parcurile solare cartografiate pînă azi în OpenStreetMap; unele pot lipsi. Nu are ani, pentru că data pornirii e cunoscută la puține parcuri. Puterea instalată vine din Eurostat și include panourile de pe acoperișuri.',
    sursa: 'OpenStreetMap; Eurostat, nrg_inf_epc', url: 'https://ec.europa.eu/eurostat/databrowser/view/nrg_inf_epc/default/table',
    tip: { nivel: 'puncte' }, implicit: 'nivel', unitate: 'MW', capat: true, imparte: 1000, zecY: 1,
    titluGrafic: 'Putere instalată, GW', cifre: (d) => capete(d, (v) => nr(v) + ' MW'), axaY: 'GW' },
  { id: 'padure', nr: 18, tema: 'Mediu', nume: 'Pierderea acoperirii arboricole', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: 'Coronament pierdut cît un județ',
    text: 'Din 2007 pînă în 2025, coronamentul a dispărut de pe 3.816 km², aproape cît județul Sălaj. Înseamnă 4,8% din pădurea anului 2000. Raportat la pădurea lor, Suceava și Harghita au pierdut cel mai mult.',
    nota: 'Include tăieri legale, doborîturi de vînt, incendii și boli. Multe suprafețe se regenerează, deci cifra nu măsoară defrișările ilegale. Metoda detectează mai bine pierderile din 2011 încoace.',
    sursa: 'Hansen/UMD/Google/USGS/NASA, Global Forest Change v1.13, CC BY 4.0', url: 'https://storage.googleapis.com/earthenginepartners-hansen/GFC-2025-v1.13/download.html',
    tip: { nivel: 'raster' }, implicit: 'nivel', unitate: 'hectare pierdute, din 2007', bare: true, zecY: 0, titluNivel: 'Coronament pierdut din 2007',
    scara: { nivel: { praguri: [], culori: ['#F0DCC6', '#D69660', '#C46834', '#94341C', '#541410'], etichete: ['puțin', 'mult'] } }, titluGrafic: 'Pierdere în fiecare an, km²',
    cifre: (d) => ({ a: nr(d.national!.v[0]!) + ' km²', ea: 'în 2007', b: nr(d.national!.v.at(-1)!) + ' km²', eb: 'total 2007–2025' }), axaY: 'km²' },
  { id: 'natura', nr: 19, tema: 'Mediu', nume: 'Natura 2000', gata: true, fisa: true, cumul: true, faraCompara: true,
    titlu: 'De la zero la aproape un sfert din țară',
    text: 'Rețeaua europeană de arii protejate a apărut în România odată cu aderarea. Primele 373 de situri au fost desemnate în 2007. Acum sînt 606 și acoperă aproape 23% din uscat.',
    nota: 'Siturile pentru păsări și cele pentru habitate se suprapun adesea; procentul le numără o singură dată. Pentru siturile redesemnate după 2022, anul inițial e dedus din numărul oficial al sitului.',
    sursa: 'Ministerul Mediului, limitele siturilor Natura 2000', url: 'https://mmediu.ro/portal-gis/date-spatiale/arii-naturale-protejate-de-interes-national-si-international/',
    tip: { nivel: 'valuri' }, implicit: 'nivel', unitate: '% din suprafața localității', zec: 0,
    titluGrafic: 'Uscat acoperit de Natura 2000, %', cifre: (d) => capete(d, (v) => nr(v, v ? 1 : 0) + '%'), axaY: '% din uscat' },
  { id: 'temperatura', nr: 20, tema: 'Mediu', nume: 'Temperatura', gata: true,
    titlu: 'Cu 1,3 grade mai cald',
    text: 'Ultimii 20 de ani au fost mai calzi decît cei 20 dinainte peste tot în România. 2024 a depășit media 1991–2020 cu peste două grade.',
    nota: 'Schimbarea climei nu are legătură cu aderarea; e contextul în care s-au întîmplat toate celelalte. Media zilnică este calculată din maximă și minimă.',
    sursa: 'Meteo România, date gridate zilnice, CC BY 4.0', url: 'https://opendata.geo.meteoromania.ro/catalog/ro.anm.grid.daily.geozarr/',
    tip: { nivel: 'raster', delta: 'raster' }, implicit: 'delta', unitate: '°C', zec: 1,
    scara: { nivel: { praguri: [], culori: ['#2C54A0', '#789CD0', '#EEEAE0', '#E2A068', '#BE5430', '#78221E'], etichete: ['−2 °C', '+3 °C față de 1991–2020'] },
      delta: { praguri: [], culori: ['#EEEAE0', '#F0C896', '#DE8C54', '#B84C2E', '#74201E'], etichete: ['0 °C', '+2 °C'] } },
    cifre: (d) => ({ a: nr(d.inainte![2], 1) + ' °C', b: nr(d.dupa![2], 1) + ' °C', ea: `${d.inainte![0]}–${d.inainte![1]}`, eb: `${d.dupa![0]}–${d.dupa![1]}` }), axaY: '°C, media anuală' },
];
// Alte feluri de a măsura același indicator; nu primesc punct propriu pe cerc.
export const VARIANTE: Indicator[] = [
  { ...INDICATORI[0], id: 'populatie-rezidenta', parinte: 'populatie', nume: 'Populația rezidentă',
    titlu: 'Doar șase județe au cîștigat locuitori',
    text: 'Din 2012, Ilfovul a crescut cu 58%. Au mai crescut, mult mai puțin, Bistrița-Năsăud, Brașov, Suceava, Iași și Cluj. Teleorman și Caraș-Severin au pierdut peste 18%.',
    nota: 'Populația rezidentă numără oamenii care locuiesc efectiv aici de cel puțin 12 luni. E publicată pe județe, nu pe localități, iar seria comparabilă pe județe începe în 2012. Între 2021 și 2022 unele județe sar cu pînă la 8%, probabil din cauza recalculării după recensămînt.',
    sursa: 'Eurostat, demo_r_pjanaggr3; INS TEMPO, POP105A pentru 2026', cifre: (d) => capete(d, mil) },
];
export const COMUTATOR: Record<string, { id: string; nume: string; nivel: string }[]> = {
  populatie: [{ id: 'populatie', nume: 'După domiciliu', nivel: 'pe localități' }, { id: 'populatie-rezidenta', nume: 'Rezidentă', nivel: 'pe județe' }],
};
export const dupaId = (id: string) => [...INDICATORI, ...VARIANTE].find((i) => i.id === id && i.gata);

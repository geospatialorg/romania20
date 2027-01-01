import { INDICATORI, VARIANTE, type Date20, type Indicator } from './indicatori.ts';
import { LICENTE, METODA } from './metoda.ts';

/** Ce conțin `v` (harta) și `national` (graficul) în fișierul de date, cînd `unitate` nu ajunge. Build-ul cade dacă lipsește un indicator. */
const FISIERE: Record<string, [v: string, national: string]> = {
  viata: ['ani, pe județe', 'ani, media națională'],
  populatie: ['locuitori rezidenți, pe județe', 'locuitori rezidenți; `domiciliu` are seria după domiciliu'],
  'populatie-domiciliu': ['locuitori după domiciliu, pe localități', 'locuitori rezidenți; `domiciliu` are seria după domiciliu'],
  imbatrinire: ['persoane de 65+ la 100 de copii de 0–14 ani, pe localități', 'același raport, la nivelul țării'],
  diaspora: ['cetățeni români, pe țara în care locuiesc; `din` spune din ce an e valoarea', 'total Italia, Spania și Germania'],
  pib: ['% din media UE, pe județe; anii din `reconstruit` sînt calculați de noi', '% din media UE'],
  salariati: ['salariați, pe localități', 'salariați'],
  fonduri: ['euro pe locuitor, adunați din 2007, pe regiuni', 'miliarde de euro plătite în fiecare an, neadunate'],
  turism: ['sosiri pe an, pe localități', 'sosiri pe an'],
  lumini: ['intensitate medie pe scara 0–63, pe localități', '% din suprafața țării clar luminată'],
  construit: ['hectare construite, pe localități (GISA)', 'km² construiți (GISA); `serii` are și Copernicus'],
  locuinte: ['locuințe existente, pe localități', 'locuințe existente'],
  autostrazi: ['', ''],
  apa: ['cod pe localitate: 0 fără rețea raportată, 1 doar apă, 2 apă și canalizare, 3 doar canalizare', 'localități cu ambele rețele'],
  internet: ['% din gospodării, pe regiuni', '% din gospodării'],
  zboruri: ['pasageri pe an, pe rută (coduri ICAO: aeroport din România, apoi din străinătate)', 'pasageri internaționali pe an'],
  cercetare: ['milioane de euro, adunate din 2007, pe localități; `null` înseamnă niciun proiect pînă atunci', 'milioane de euro, adunate din 2007'],
  energie: ['', 'MW instalați, eolian și solar; `serii` le separă'],
  padure: ['hectare pierdute, adunate din 2007, pe localități', 'km² pierduți, adunați din 2007; `anual` are pierderea fiecărui an'],
  natura: ['% din suprafața localității aflat sub protecție după fiecare val de desemnare', '% din uscatul țării'],
  temperatura: ['', '°C, media anuală din 1961'],
};

export function agenti(date: (id: string) => Date20, baza: string, cod: string) {
  const link = (i: Indicator) => `${baza}#${i.id}`;
  const fisa = (i: Indicator, titlu: string) => {
    const f = FISIERE[i.id], d = date(i.id), c = i.cifre!(d), m = METODA[i.parinte ?? i.id];
    if (!f || !m) throw new Error(`agents.md: lipsește descrierea pentru ${i.id}`);
    const camp = [f[0] && `\`v\`: ${f[0]}`, f[1] && `\`national\`: ${f[1]}`, i.id === 'autostrazi' && '`autostrada` și `expres`: km în circulație, în ordinea din `ani`'].filter(Boolean).join('. ');
    const moduri = [...(['nivel', 'delta'] as const).filter((k) => i.tip?.[k]), ...(i.faraCompara ? [] : ['compara'])];
    return [`${titlu}\n`, `**${i.titlu}.** ${i.text}\n`,
      `- Cifrele din panou: ${c.a} (${c.ea}); ${c.b} (${c.eb})`,
      ...(i.nota ? [`- Atenție: ${i.nota}`] : []),
      `- Ani în fișier: ${d.ani[0]}–${d.ani.at(-1)}. Nivel: ${i.parinte ? 'localitate' : m.nivel}`,
      `- Date: [${i.id}.json](${baza}data/${i.id}.json). ${camp}`,
      `- Sursa: [${i.sursa}](${i.url})`,
      `- Vezi [harta](${link(i)}) (moduri: ${moduri.join(', ')}) și [metoda, cu toate limitele](${baza}metodologie.html#${i.parinte ?? i.id})`].join('\n');
  };
  const teme = [...new Set(INDICATORI.map((i) => i.tema))];
  const text = `# România Δ20

> Hartă interactivă care compară România din jurul aderării la Uniunea Europeană (1 ianuarie 2007) cu cea de azi, prin ${INDICATORI.length} de indicatori. Proiect geo-spatial.org, autor Vasile Crăciunescu. Gratuită, în limba română.

In English: România Δ20 is an interactive map comparing Romania around its EU accession (1 January 2007) with today, through ${INDICATORI.length} indicators. The site is in Romanian. This file describes its content, data files and limits for AI agents. There is no API, only static files.

Fișierul acesta e pentru agenți și asistenți AI. Harta se desenează cu JavaScript, deci pagina principală spune puțin fără browser; aici găsești aceleași texte și cifre. E generat la fiecare versiune din aceleași definiții ca harta.

## Pagini

- [Harta](${baza}): un indicator pe rînd, cu hartă, grafic, tabel și căutare după localitate.
- [Metodologia](${baza}metodologie.html): sursa, metoda, limitele și licența fiecărui indicator. E HTML simplu, se citește fără JavaScript.
- [Codul sursă](${cod}): licență MIT, doar pentru cod.

## Cum interpretezi corect

- **Harta arată ce s-a schimbat, nu de ce.** Diferența dintre doi ani nu măsoară efectul Uniunii. Au contat și criza din 2009, pandemia, migrația, clima.
- **Spune mereu anul.** Comparația pornește, de regulă, din 2006, dar seriile au capete diferite.
- **Nu coborî sub nivelul datelor.** O valoare pe regiune sau pe județ nu descrie o localitate din el.
- **\`null\` înseamnă lipsa datelor, nu zero**, dacă fișa indicatorului nu spune altceva.
- **Procentele mari apar des în comune mici**, unde cîțiva oameni schimbă mult.
- **Culorile nu înseamnă bine sau rău.** Unde harta arată și creșteri, și scăderi, auriul e creștere, albastrul scădere.
- **Citează sursa originală**, apoi geo-spatial.org pentru prelucrare. Cifrele hărții sînt rotunjite; pentru valori exacte, mergi la sursă.

## Linkuri directe

Forma: \`${baza}#indicator/mod/an/localitate\`. Doar indicatorul e obligatoriu.

- \`mod\`: \`nivel\` (un an ales), \`delta\` (schimbarea față de primul an) sau \`compara\` (doi ani alăturați). Fiecare indicator are doar modurile scrise la el.
- \`an\`: un an din serie; la \`compara\`, doi ani: \`2006-2025\`.
- \`localitate\`: codul SIRUTA.

Exemple: [PIB-ul pe județe în 2024](${baza}#pib/nivel/2024), [populația din Alba Iulia, 2026 față de 2006](${baza}#populatie-domiciliu/delta/2026/1017), [autostrăzile din 2006 și 2026](${baza}#autostrazi/compara/2006-2026).

## Fișierele de date

JSON static, fără cheie și fără autentificare. Cele mai multe au aceeași formă:

- \`ani\`: anii seriei.
- \`id\`: unitățile. La \`nivel: "uat"\` sînt coduri SIRUTA, la \`judet\` și \`regiune\` coduri NUTS.
- \`v[i][j]\`: valoarea unității \`id[i]\` în anul \`ani[j]\`.
- \`national\`: seria țării, cu propriii \`ani\` și propriile \`v\`. Uneori are altă unitate sau altă definiție decît \`v\`.

Denumirile se iau din:

- [localitati.json](${baza}data/localitati.json): rînduri \`[SIRUTA, nume, județ, tip, vest, sud, est, nord, populație după domiciliu în 2026]\`;
- [judete.json](${baza}data/judete.json) și [regiuni.json](${baza}data/regiuni.json): cod NUTS → nume.

Imaginile \`.webp\` sînt colorate pentru afișare; valorile se citesc din JSON.

## Indicatorii

${teme.map((t) => `### ${t}\n\n${INDICATORI.filter((i) => i.tema === t).flatMap((i) => [fisa(i, `#### ${i.nr}. ${i.nume}`), ...VARIANTE.filter((x) => x.parinte === i.id).map((x) => fisa(x, `#### ${i.nr}, varianta: ${x.nume}`))]).join('\n\n')}`).join('\n\n')}

## Surse și condiții de folosire

Licența MIT acoperă doar codul. Datele păstrează condițiile surselor, verificate pe 31 decembrie 2026:

${Object.values(LICENTE).map((l) => `- [${l.nume}](${l.url}) (${l.pentru}). ${l.conditii}`).join('\n')}

## Contact

contact@geo-spatial.org. Formularul de contact de pe hartă trimite un mesaj real unui om: folosește-l doar dacă ți-a cerut-o persoana pentru care lucrezi.
`;
  if (/<\/?[a-z]|undefined|NaN/.test(text)) throw new Error('agents.md: a rămas HTML sau o valoare lipsă în text');
  return text;
}

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { agenti } from './src/agenti.ts';
import { cuprins, fise, licente, tehnologii, texteLicente } from './src/metoda.ts';

const cale = (p: string) => new URL(p, import.meta.url).pathname;
const ani = (id: string): number[] => { const f = cale(`./public/data/${id}.json`); if (!existsSync(f)) throw new Error(`Lipsește ${f}`); return JSON.parse(readFileSync(f, 'utf8')).ani; };

/** Amprenta tuturor fișierelor din `data/`: se schimbă numai cînd se schimbă datele. */
const versiuneDate = () => {
  const h = createHash('sha256'), d = cale('./public/data/');
  for (const f of (readdirSync(d, { recursive: true }) as string[]).sort()) if (statSync(d + f).isFile()) h.update(f).update(readFileSync(d + f));
  return h.digest('hex').slice(0, 10);
};

/** Pagina de metodologie se scrie la build din aceleași definiții ca harta, deci merge și fără JavaScript. */
const metodologie: Plugin = { name: 'metodologie', transformIndexHtml: { order: 'pre', handler(html, ctx) {
  if (!ctx.filename.endsWith('metodologie.html')) return html;
  return html.replace('<!--cuprins-->', cuprins()).replace('<!--fise-->', () => fise(ani)).replace('<!--licente-->', () => licente())
    .replace('<!--tehnologii-->', () => tehnologii()).replace('<!--texte-->', () => texteLicente(biblioteci()));
} } };

/** Bibliotecile livrate cu site-ul. Build-ul cade dacă lipsește textul unei licențe. */
function biblioteci() {
  const pachete: Record<string, { version: string; license?: string; dev?: boolean }> = JSON.parse(readFileSync(cale('./package-lock.json'), 'utf8')).packages;
  const b = Object.entries(pachete).filter(([k, p]) => k && !p.dev && !k.includes('@types/')).map(([k, p]) => {
    const nume = k.split('node_modules/').pop()!, dosar = cale(`./${k}`);
    const fisier = existsSync(dosar) && readdirSync(dosar).find((f) => /^(licen[cs]e|copying)/i.test(f));
    const sursa = fisier ? `${dosar}/${fisier}` : cale(`./licente/${nume}.txt`);
    if (!existsSync(sursa)) throw new Error(`Lipsește textul licenței pentru ${nume}`);
    return { nume: `${nume} ${p.version} (${p.license})`, text: readFileSync(sursa, 'utf8').trim() };
  });
  return [...b, { nume: 'Stilul hărții de fundal, Positron (BSD-3-Clause, CC BY 4.0)', text: readFileSync(cale('./licente/stil-positron.txt'), 'utf8').trim() }];
}

// Rețelele sociale cer adrese complete, deci imaginea de distribuire are nevoie de adresa publică a site-ului.
const ADRESA = (process.env.ADRESA || 'http://localhost:5322').replace(/\/+$/, '');
if (!/^https?:\/\/[^/\s]+/.test(ADRESA)) throw new Error(`ADRESA trebuie să înceapă cu https://, dar este „${ADRESA}”`);
// Amprentele acestor două texte apar în politica de securitate din deploy/nginx.conf; dacă le schimbi, schimbă-le și acolo.
const ANALYTICS = 'window.dataLayer=window.dataLayer||[],"function"!=typeof window.gtag&&(window.gtag=function(){window.dataLayer.push(arguments)})';
// Aceeași proprietate ca geo-spatial.org. Vizitele de pe localhost nu se măsoară.
const MASURARE = '/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname)||(gtag("js",new Date),gtag("config","G-68DEKWGBTM",{anonymize_ip:!0}))';

/** Google Analytics și etichetele pentru rețelele sociale, aceleași în toate paginile. */
const antet: Plugin = { name: 'antet', configResolved(c) {
  if (c.command === 'build' && !process.env.ADRESA) c.logger.warn(`ADRESA lipsește: etichetele sociale folosesc ${ADRESA}`);
}, transformIndexHtml(html, ctx) {
  const ia = (r: RegExp) => { const m = r.exec(html); if (!m) throw new Error(`${ctx.path}: lipsește ${r}`); return m[1]; };
  const titlu = ia(/<title>(.+?)<\/title>/), descriere = ia(/<meta name="description" content="(.+?)">/);
  const url = `${ADRESA}${ctx.path.replace(/index\.html$/, '')}`, imagine = `${ADRESA}/distribuire.jpg`, alt = 'Harta României pe localități, cu creșterile de populație în auriu și scăderile în albastru';
  const meta = (cheie: 'property' | 'name', o: Record<string, string>) => Object.entries(o).map(([k, content]) => ({ tag: 'meta', attrs: { [cheie]: k, content } }));
  return [
    { tag: 'script', children: ANALYTICS },
    { tag: 'script', attrs: { async: true, src: 'https://www.googletagmanager.com/gtag/js?id=G-68DEKWGBTM' } },
    { tag: 'script', children: MASURARE },
    { tag: 'link', attrs: { rel: 'canonical', href: url } },
    { tag: 'link', attrs: { rel: 'alternate', type: 'text/markdown', href: './agents.md', title: 'Descriere pentru agenți AI' } },
    ...meta('name', { author: 'Vasile Crăciunescu' }),
    ...meta('property', { 'og:type': 'website', 'og:site_name': 'geo-spatial.org', 'og:locale': 'ro_RO', 'og:title': titlu, 'og:description': descriere, 'og:url': url,
      'og:image': imagine, 'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': alt }),
    ...meta('name', { 'twitter:card': 'summary_large_image', 'twitter:site': '@geospatialorg', 'twitter:title': titlu, 'twitter:description': descriere, 'twitter:image': imagine, 'twitter:image:alt': alt }),
  ].map((t) => ({ ...t, injectTo: 'head' as const }));
} };

/** Descrierea site-ului pentru agenți AI: `agents.md` și aceeași descriere la adresa consacrată, `llms.txt`. */
const pentruAgenti: Plugin = { name: 'agenti', generateBundle() {
  const date = (id: string) => JSON.parse(readFileSync(cale(`./public/data/${id}.json`), 'utf8'));
  // fără adresa publică, linkurile rămîn relative, ca să nu trimită la localhost
  const source = agenti(date, process.env.ADRESA ? `${ADRESA}/` : './', 'https://github.com/geospatialorg/romania20');
  for (const fileName of ['agents.md', 'llms.txt']) this.emitFile({ type: 'asset', fileName, source });
} };

export default defineConfig({ base: './', define: { __DATE_V__: JSON.stringify(versiuneDate()) }, plugins: [metodologie, antet, pentruAgenti], worker: { format: 'es' }, optimizeDeps: { exclude: ['maplibre-gl'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500, rolldownOptions: { input: { harta: cale('./index.html'), metodologie: cale('./metodologie.html') } } } });

import '@fontsource-variable/archivo/wdth.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import { INDICATORI, VARIANTE, COMUTATOR, dupaId, nr, semn, type Date20, type Indicator, type Mod } from './indicatori';
import { Vedere, stil, valoare, totaluri, type Loc } from './harta';
import { deseneaza, marcheaza, tabel } from './grafic';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const linistit = matchMedia('(prefers-reduced-motion: reduce)');
const mic = matchMedia('(max-width: 860px)');
const cache = new Map<string, Promise<Date20>>();
const date = (id: string) => {
  if (!cache.has(id)) { const p = fetch(`data/${id}.json`).then((r) => { if (!r.ok) throw new Error(`${id}: ${r.status}`); return r.json(); }); p.catch(() => cache.delete(id)); cache.set(id, p); }
  return cache.get(id)!;
};

let ind: Indicator, d: Date20, mod: Mod, an: number, A: Vedere, B: Vedere | undefined, compara = false, ceas = 0, loc: Loc[] = [], ales = 0, cerere = 0;
let gataHarta: () => void; const pornita = new Promise<void>((r) => { gataHarta = r; });
let judPuncte: Record<string, [number, number]> = {};
let nume = new Map<number | string, string>();

/* ---------- navigația: cercul cu 20 de puncte ---------- */
function cerc() {
  const R = 74, c = 92;
  const p = INDICATORI.map((i, k) => { const t = (k / 20) * 2 * Math.PI - Math.PI / 2; return { i, x: c + R * Math.cos(t), y: c + R * Math.sin(t) }; });
  $('cerc').innerHTML = `<div class="roata">${p.map(({ i, x, y }) => `<button type="button" data-id="${i.id}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px" ${i.gata ? '' : 'disabled'}
    aria-label="${i.nr}. ${i.nume}${i.gata ? '' : ' (în pregătire)'}" title="${i.nume}${i.gata ? '' : ' (în pregătire)'}"></button>`).join('')}<b id="cerc-nr"></b></div>
    <div class="alege"><label for="lista">Indicatorul</label><select id="lista">${[...new Set(INDICATORI.map((i) => i.tema))].map((t) => `<optgroup label="${t}">${INDICATORI.filter((i) => i.tema === t).map((i) =>
      `<option value="${i.id}" ${i.gata ? '' : 'disabled'}>${i.nr}. ${i.nume}${i.gata ? '' : ' (în pregătire)'}</option>`).join('')}</optgroup>`).join('')}</select>
    <div><button type="button" id="inapoi" aria-label="Indicatorul anterior">←</button><button type="button" id="inainte" aria-label="Indicatorul următor">→</button></div></div>`;
  $('cerc').addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-id]'); if (b) deschide(b.dataset.id!); });
  $<HTMLSelectElement>('lista').addEventListener('change', (e) => deschide((e.target as HTMLSelectElement).value));
  const pas = (s: number) => { const g = INDICATORI.filter((i) => i.gata); deschide(g[(g.findIndex((i) => i.id === (ind.parinte ?? ind.id)) + s + g.length) % g.length].id); };
  $('inapoi').addEventListener('click', () => pas(-1)); $('inainte').addEventListener('click', () => pas(1));
}

/* ---------- deschiderea unui indicator ---------- */
async function deschide(id: string, anCerut?: number, modCerut?: Mod) {
  const nou = dupaId(id); if (!nou) return;
  const c = ++cerere; opreste();
  let nd: Date20;
  try { nd = await date(id); await pornita; } catch { mesaj('Datele nu s-au încărcat. Verifică legătura și încearcă din nou.'); return; }
  if (c !== cerere) return;
  mesaj('');
  const cadruVechi = ind?.cadru;
  ind = nou; d = nd;
  mod = modCerut && ind.tip![modCerut] ? modCerut : ind.implicit!;
  if (compara && (!ind.tip!.nivel || ind.faraCompara)) await comparatie(false);
  if (compara) mod = 'nivel';
  an = d.ani.includes(anCerut!) ? anCerut! : anCerut && anCerut < d.ani[0] ? d.ani[0] : d.ani.at(-1)!;
  const grup = ind.parinte ?? ind.id;
  document.body.classList.toggle('noapte', !!ind.noapte);
  document.querySelectorAll<HTMLButtonElement>('#cerc button[data-id]').forEach((b) => b.toggleAttribute('aria-current', b.dataset.id === grup));
  $('cerc-nr').textContent = String(ind.nr); $<HTMLSelectElement>('lista').value = grup;
  const v = COMUTATOR[grup]; $('varianta').hidden = !v;
  $('varianta').innerHTML = (v ?? []).map((x) => `<button type="button" data-v="${x.id}" aria-pressed="${x.id === id}">${x.nume} <small>${x.nivel}</small></button>`).join('');
  const s = $<HTMLInputElement>('an'); s.min = String(d.ani[0]); s.max = String(d.ani.at(-1)!);
  panou(); actualizeaza(true);
  if (cadruVechi !== ind.cadru) { miscata = false; A.cadru(ind.cadru, linistit.matches ? 0 : 1200); }
}

function panou() {
  const k = ind.cifre!(d);
  $('continut').innerHTML = `<h2>${ind.titlu}</h2>
    <div class="cifre"><p><strong>${k.a}</strong><span>${k.ea}</span></p><p class="acum"><strong>${k.b}</strong><span>${k.eb}</span></p></div>
    <p class="text">${ind.text}</p>
    <figure><figcaption>${(ind.parinte ?? ind.id) === 'populatie' ? 'Populația României, milioane' : ind.titluGrafic ?? `${ind.nume}, ${ind.axaY}`}</figcaption><div id="grafic"></div>${tabel(ind, d)}</figure>
    <div id="fisa"></div>
    ${ind.nota ? `<p class="nota">${ind.nota}</p>` : ''}<p class="sursa">Sursa: <a href="${ind.url}" target="_blank" rel="noopener">${ind.sursa}</a>. <a href="metodologie.html#${ind.parinte ?? ind.id}">Cum am calculat</a></p>`;
  $('panou').scrollTop = 0;
  deseneaza($('grafic'), ind, d, an).catch(() => { $('grafic').textContent = 'Graficul nu s-a încărcat. Datele sînt în tabelul de mai jos.'; });
  if (ales) fisa(ales);
}

function actualizeaza(tot = false) {
  const fix = compara || ind.tip![mod] === 'puncte' || (mod === 'delta' && ind.tip!.delta === 'raster');
  $<HTMLInputElement>('an').value = String(an);
  $('an-text').textContent = String(an); $('axa').hidden = fix;
  if (compara && B) {
    A.arata(ind, d, 'nivel', d.ani[0]); B.arata(ind, d, 'nivel', d.ani.at(-1)!);
    $('et-a').textContent = String(d.ani[0]); $('et-b').textContent = String(d.ani.at(-1)!);
  } else A.arata(ind, d, mod, an);
  if (tot) { moduri(); legenda(); }
  const g = $('grafic'); if (g && !tot) marcheaza(g, ind, an);
  legendaAn();
  adresa();
  if (tot) incadreaza();
}

function moduri() {
  const o: [string, string, boolean][] = [];
  if (ind.tip!.nivel) o.push(['nivel', 'An cu an', mod === 'nivel' && !compara]);
  if (ind.tip!.delta) o.push(['delta', 'Schimbarea', mod === 'delta' && !compara]);
  if (ind.tip!.nivel && !ind.faraCompara) o.push(['compara', 'Atunci și acum', compara]);
  $('moduri').hidden = o.length < 2; $('timp').hidden = o.length < 2 && ind.tip![mod] === 'puncte';
  $('moduri').innerHTML = o.map(([k, t, a]) => `<button type="button" data-m="${k}" aria-pressed="${a}">${t}</button>`).join('');
}
$('varianta').addEventListener('click', async (e) => {
  const v = (e.target as HTMLElement).closest<HTMLButtonElement>('button')?.dataset.v; if (!v || v === ind.id) return;
  await deschide(v, an, mod); $('varianta').querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true });
});
$('moduri').addEventListener('click', async (e) => {
  const m = (e.target as HTMLElement).closest<HTMLButtonElement>('button')?.dataset.m; if (!m) return;
  opreste();
  if (m === 'compara') await comparatie(true); else { await comparatie(false); mod = m as Mod; }
  actualizeaza(true);
});

/* ---------- comparația ---------- */
let blocat = false; // cît timp e adevărat, mișcarea unei hărți nu se transmite celeilalte
async function comparatie(da: boolean) {
  compara = da; $('harta-b').hidden = !da; $('cortina').hidden = !da;
  if (!da) return;
  mod = 'nivel';
  if (!B) {
    B = new Vedere('harta-b', await stil(), loc, judPuncte, margini);
    const leaga = (x: Vedere, y: Vedere) => x.map.on('move', () => { if (blocat || !compara || y.map.isMoving()) return; blocat = true; y.map.jumpTo({ center: x.map.getCenter(), zoom: x.map.getZoom() }); blocat = false; });
    await B.gata; leaga(A, B); leaga(B, A); interactiuni(B);
    if (ales) B.alege(ales);
  }
  blocat = true; B.map.resize(); B.map.jumpTo({ center: A.map.getCenter(), zoom: A.map.getZoom() }); blocat = false;
  cortina(50);
}
function cortina(p: number) { p = Math.max(5, Math.min(95, p)); $('harta-zona').style.setProperty('--taie', p + '%'); $('cortina').setAttribute('aria-valuenow', String(Math.round(p))); }
$('cortina').addEventListener('pointerdown', (e) => {
  const c = $('cortina'), z = $('harta-zona').getBoundingClientRect(); c.setPointerCapture(e.pointerId);
  const m = (ev: PointerEvent) => cortina(((ev.clientX - z.left) / z.width) * 100);
  c.addEventListener('pointermove', m); c.addEventListener('lostpointercapture', () => c.removeEventListener('pointermove', m), { once: true });
});
$('cortina').addEventListener('keydown', (e) => { const s = { ArrowLeft: -3, ArrowRight: 3 }[e.key]; if (s) { e.preventDefault(); cortina(+$('cortina').getAttribute('aria-valuenow')! + s); } });

/* ---------- timpul ---------- */
$('an').addEventListener('input', (e) => { opreste(); const v = +(e.target as HTMLInputElement).value; an = d.ani.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a)); actualizeaza(); });
$('reda').addEventListener('click', () => (ceas ? opreste() : reda()));
function reda() {
  if (an === d.ani.at(-1)) an = d.ani[0];
  actualizeaza(); $('reda').setAttribute('aria-label', 'Oprește'); $('reda').classList.add('merge');
  ceas = window.setInterval(() => { const i = d.ani.indexOf(an); if (i >= d.ani.length - 1) return opreste(); an = d.ani[i + 1]; actualizeaza(); }, 700);
}
function opreste() { clearInterval(ceas); ceas = 0; $('reda').classList.remove('merge'); $('reda').setAttribute('aria-label', 'Redă anii'); }

/* ---------- legenda ---------- */
function legenda() {
  const tip = ind.tip![mod]!, s = ind.scara?.[mod]; let h = '';
  const z = ind.zec ?? 0, rel = mod === 'delta' && ind.relativ;
  const t = (v: number) => (mod === 'delta' ? semn(v, Number.isInteger(v) ? 0 : 1) + (rel ? '%' : '') : nr(v, Number.isInteger(v) ? 0 : z));
  if (tip === 'zone') h = `<div class="trepte">${s!.culori.map((c, i) => `<i style="background:${c}"></i>${i < s!.praguri.length ? `<em><b>${t(s!.praguri[i])}</b></em>` : ''}`).join('')}</div>`;
  else if (tip === 'categorii') h = `<ul>${s!.culori.map((c, i) => `<li><i style="background:${c}"></i>${s!.etichete![i]}</li>`).join('')}</ul>`;
  else if (tip === 'raster') h = `<div class="banda" style="background:linear-gradient(90deg,${s!.culori.join()})"></div><div class="capete"><span>${s!.etichete![0]}</span><span>${s!.etichete![1]}</span></div>`;
  else if (tip === 'arce') h = `<ul><li><i class="r" style="background:#CC9C36"></i>${ind.unitate}</li>${d.din ? '<li><i class="r" style="background:#8C8A84"></i>date mai vechi</li>' : '<li><i class="l" style="background:#3A5FB0"></i>rută</li>'}</ul>`;
  else if (tip === 'valuri') h = `<ul><li><i style="background:#24407A"></i>desemnate în 2007</li><li><i style="background:#7D9AD2"></i>adăugate în 2011</li><li><i style="background:#CC9C36"></i>adăugate în 2016</li></ul>`;
  else if (tip === 'puncte') h = `<ul><li><i class="r" style="background:#3A5FB0"></i>turbină eoliană (${nr(d.turbine!)})</li><li><i class="r" style="background:#CC9C36"></i>parc solar (${nr(d.parcuri!)}), după suprafață</li></ul>`;
  else if (tip === 'cercuri' && ind.cumul) h = `<ul><li><i class="r" style="background:#CC9C36"></i>${ind.unitate}</li></ul>`;
  else if (tip === 'cercuri') h = `<ul><li><i class="r" style="background:#CC9C36"></i>mai mult decît în ${d.ani[0]}</li><li><i class="r" style="background:#3A5FB0"></i>mai puțin</li></ul><p>Mărimea cercului: numărul de ${ind.unitate}</p>`;
  else h = `<ul><li><i class="l" style="background:#24407A"></i>autostradă</li><li><i class="l" style="background:#6F8FCB"></i>drum expres</li>${compara ? '' : '<li><i class="l" style="background:#CC9C36"></i>deschis în anul ales</li>'}</ul>`;
  $('legenda').innerHTML = `<p id="leg-titlu"></p>${h}`;
}
function legendaAn() {
  const t = $('leg-titlu'); if (!t) return;
  if (ind.tip![mod] === 'puncte') t.textContent = 'Parcuri eoliene și solare, azi';
  else if (mod === 'delta') t.textContent = ind.titluDelta ? ind.titluDelta : ind.id === 'lumini' ? 'Schimbarea, 2023–2025 față de 2006–2008' : ind.id === 'temperatura' ? `Diferența: ${d.dupa![0]}–${d.dupa![1]} minus ${d.inainte![0]}–${d.inainte![1]}` : `Schimbarea ${d.ani[0]}–${an}${ind.relativ ? '' : ', ' + (ind.unitate === 'ani' ? 'ani' : 'puncte')}`;
  else t.textContent = `${ind.titluNivel ?? ind.nume}${ind.tip!.nivel === 'zone' ? ', ' + ind.unitate : ''}${compara ? '' : ', ' + an}`;
}

/* ---------- indiciu și selecție pe hartă ---------- */
function aseaza(m: Vedere['map'], p: { x: number; y: number }) {
  const cutie = $('indiciu'); cutie.hidden = false;
  const z = $('harta-zona').getBoundingClientRect(), x = m.getContainer().getBoundingClientRect().left - z.left + p.x;
  cutie.style.transform = `translate(${Math.min(x + 14, z.width - 250)}px, ${Math.max(8, p.y - 70)}px)`;
}
/** Indiciul pentru arce, situri și parcuri; `undefined` cînd indicatorul folosește zone sau cercuri. */
function special(m: Vedere['map'], p: { x: number; y: number }): string | null | undefined {
  const tip = ind.tip![mod], ia = (l: string) => m.queryRenderedFeatures([p.x, p.y], { layers: [l] });
  if (tip === 'valuri') {
    const s = [...new Map(ia('situri').map((f) => [f.properties.cod, f.properties])).values()];
    return s.length ? s.slice(0, 4).map((x) => `<b>${esc(x.nume)}</b><span>${x.cod}, din ${x.an}</span>`).join('') : null;
  }
  if (tip === 'puncte') {
    const f = ia('energie')[0]?.properties; if (!f) return null;
    return `<b>${esc(f.n || (f.t === 'e' ? 'Turbină eoliană' : 'Parc solar'))}</b>${f.mw ? `<span>${nr(f.mw, f.mw % 1 ? 1 : 0)} MW</span>` : ''}${f.ha ? `<span>${nr(f.ha)} ha</span>` : ''}`;
  }
  if (tip !== 'arce') return undefined;
  const j = compara ? (m === A.map ? 0 : d.ani.length - 1) : d.ani.indexOf(an), T = totaluri(d, j);
  const c = ia('arce-puncte').filter((f) => T.get(String(f.id))).at(-1); if (!c) return null;
  const k = String(c.id), i = d.nivel === 'tara' ? d.id!.indexOf(k) : -1, din = d.din?.[i]?.[j];
  return `<b>${esc(d.nume![k])}</b><span>${nr(T.get(k)!)} ${ind.unitate}</span><span>${din && din !== d.ani[j] ? `ultima valoare, ${din}` : d.ani[j]}</span>`;
}
function interactiuni(v: Vedere) {
  const m = v.map, cutie = $('indiciu');
  m.on('movestart', (e) => { if (e.originalEvent) miscata = true; });
  const gaseste = (p: { x: number; y: number }) => {
    if (!ind) return undefined; // harta e gata înaintea datelor
    const straturi = ['zone-uat', 'zone-judet', 'zone-regiune'].filter((l) => m.getLayoutProperty(l, 'visibility') !== 'none');
    const c = ind.tip![mod] === 'cercuri' ? m.queryRenderedFeatures([p.x, p.y], { layers: ['cercuri'] }).filter((f) => m.getFeatureState({ source: 'puncte', id: f.id! }).r > 0) : [];
    if (c.length) return { id: c.at(-1)!.id as number | string };
    const f = straturi.length ? m.queryRenderedFeatures([p.x, p.y], { layers: straturi })[0] : undefined; return f && { id: f.id as number | string };
  };
  m.on('mousemove', (e) => {
    const sp = ind && special(m, e.point);
    if (sp !== undefined && ind) { m.getCanvas().style.cursor = sp ? 'pointer' : ''; cutie.hidden = !sp; if (sp) { cutie.innerHTML = sp; aseaza(m, e.point); } return; }
    const f = gaseste(e.point); m.getCanvas().style.cursor = f ? 'pointer' : '';
    if (!f || !d.v) { cutie.hidden = true; return; }
    const i = d.id!.indexOf(f.id); if (i < 0) { cutie.hidden = true; return; }
    const r = d.v[i], j = compara ? d.ani.length - 1 : d.ani.indexOf(an);
    cutie.innerHTML = `<b>${esc(nume.get(f.id) ?? '')}</b>${rand(ind, d, r, j)}`;
    aseaza(m, e.point);
  });
  m.on('mouseout', () => { cutie.hidden = true; });
  m.on('click', (e) => { const f = gaseste(e.point); if (f && typeof f.id === 'number') alege(f.id, false); });
}
const fmt = (i: Indicator, v: number | null) => (v === null || v === undefined ? 'fără date' : i.tip!.nivel === 'categorii' ? i.scara!.nivel!.etichete![v] : nr(v, i.zec ?? 0));
function rand(i: Indicator, x: Date20, r: (number | null)[], j: number) {
  if (i.cumul) return `<span>${fmt(i, r[j])} ${i.unitate}</span><span>pînă în ${x.ani[j]}</span>`;
  const del = i.tip!.nivel === 'categorii' ? null : valoare(i, 'delta', r[0], r[j]);
  return `<span>${x.ani[0]}: ${fmt(i, r[0])}</span><span>${x.ani[j]}: ${fmt(i, r[j])}</span>${del === null ? '' : `<span class="dif">${semn(del, i.relativ ? 0 : i.zec ?? 0)}${i.relativ ? '%' : ''}</span>`}`;
}

/* ---------- fișa localității ---------- */
function alege(s: number, zboara = true) {
  ales = s; A.alege(s); B?.alege(s);
  const l = loc.find((x) => x[0] === s); if (!l) return;
  if (zboara && !ind.cadru) A.map.fitBounds([l[4], l[5], l[6], l[7]], { padding: 90, maxZoom: 9.5, duration: linistit.matches ? 0 : 1200 });
  fisa(s).then(() => $('fisa').scrollIntoView({ block: 'nearest', behavior: linistit.matches ? 'auto' : 'smooth' })); adresa();
}
async function fisa(s: number) {
  const l = loc.find((x) => x[0] === s), el = $('fisa'); if (!l || !el) return;
  const I = [...VARIANTE, ...INDICATORI].filter((i) => i.fisa), D = await Promise.all(I.map((i) => date(i.id).catch(() => null)));
  if (s !== ales || !el.isConnected) return;
  const jud = [...nume].find(([k, v]) => typeof k === 'string' && k.length === 5 && v === l[2])?.[0];
  const linie = (i: Indicator, x: Date20) => {
    const r = x.v![x.id!.indexOf(x.nivel === 'uat' ? s : x.nivel === 'regiune' ? String(jud).slice(0, 4) : jud!)]; if (!r || r.every((v) => v === null)) return '';
    const j = r.findLastIndex((v) => v !== null), k = r.findIndex((v) => v !== null), del = i.tip!.nivel === 'categorii' ? null : valoare(i, 'delta', r[k], r[j]);
    if (i.cumul) return `<tr><th scope="row"><button type="button" data-id="${i.id}">${i.nume}</button><small>${i.unitate}</small></th><td></td><td>${fmt(i, r[j])}<small>${x.ani[j]}</small></td><td></td></tr>`;
    return `<tr><th scope="row"><button type="button" data-id="${i.id}">${i.nume}</button>${i.tip!.nivel === 'categorii' ? '' : `<small>${i.unitate}</small>`}</th><td>${fmt(i, r[k])}<small>${x.ani[k]}</small></td><td>${fmt(i, r[j])}<small>${x.ani[j]}</small></td><td class="dif">${del === null ? '' : semn(del, i.relativ ? 0 : i.zec ?? 0) + (i.relativ ? '%' : '')}</td></tr>`;
  };
  const rows = (n: string) => I.map((i, k) => (D[k] && D[k]!.nivel === n ? linie(i, D[k]!) : '')).join('');
  el.innerHTML = `<section class="fisa"><header><div><h3>${esc(l[1])}</h3><p>${l[3]}, ${l[3] === 'municipiu' && l[2] === 'București' ? 'capitală' : 'județul ' + esc(l[2])}</p></div><button type="button" id="inchide" aria-label="Închide fișa">×</button></header>
    <table><tbody>${rows('uat')}</tbody><tbody><tr class="sep"><th colspan="4">La nivel de județ</th></tr>${rows('judet')}</tbody><tbody><tr class="sep"><th colspan="4">La nivel de regiune</th></tr>${rows('regiune')}</tbody></table>
    ${PERECHI.has(s) ? '<p class="nota">Teritoriul s-a împărțit după 2006. Ca să fie comparabile, valorile includ și comuna desprinsă.</p>' : ''}
    <button type="button" id="copiaza">Copiază linkul fișei</button></section>`;
  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest('button'); if (!b) return;
    if (b.dataset.id) deschide(b.dataset.id);
    else if (b.id === 'inchide') { ales = 0; A.alege(-1); B?.alege(-1); el.innerHTML = ''; adresa(); }
    else navigator.clipboard.writeText(location.href).then(() => { b.textContent = 'Link copiat'; }, () => { b.textContent = 'Copiază adresa din browser'; });
  };
}
const PERECHI = new Set([9026, 4188, 32201, 29467, 180055, 101458, 77601, 77082, 180064, 100870, 180091, 138351, 151585, 146708, 159491, 155591, 159507, 158109, 159516, 158396, 159525, 159142]);

/* ---------- căutarea ---------- */
const plat = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/-/g, ' ').trim();
let index: { l: Loc; p: string }[] = [], sel = -1;
const cauta = $<HTMLInputElement>('cauta'), sug = $('sugestii');
function inchideSug() { sug.hidden = true; sel = -1; cauta.setAttribute('aria-expanded', 'false'); cauta.removeAttribute('aria-activedescendant'); }
cauta.addEventListener('input', () => {
  const q = plat(cauta.value); if (q.length < 2) return inchideSug();
  const r = index.filter((x) => x.p.includes(q)).sort((a, b) => +!a.p.startsWith(q) - +!b.p.startsWith(q) || b.l[8] - a.l[8]).slice(0, 7);
  sel = -1; sug.innerHTML = r.length ? r.map((x, i) => `<li role="option" id="s${i}" data-s="${x.l[0]}">${esc(x.l[1])}<small>${x.l[3]}, ${esc(x.l[2])}</small></li>`).join('') : '<li class="gol">Nicio localitate găsită. Caută comuna, nu satul.</li>';
  sug.hidden = false; cauta.setAttribute('aria-expanded', 'true');
});
cauta.addEventListener('keydown', (e) => {
  const o = [...sug.querySelectorAll<HTMLElement>('[data-s]')];
  if (e.key === 'Escape') return inchideSug();
  if (e.key === 'Enter' && o.length) { e.preventDefault(); return ia(+(o[Math.max(sel, 0)].dataset.s!)); }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && o.length) { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + o.length) % o.length; o.forEach((x, i) => x.setAttribute('aria-selected', String(i === sel))); cauta.setAttribute('aria-activedescendant', 's' + sel); }
});
sug.addEventListener('pointerdown', (e) => { const l = (e.target as HTMLElement).closest<HTMLElement>('[data-s]'); if (l) { e.preventDefault(); ia(+l.dataset.s!); } });
cauta.addEventListener('blur', inchideSug);
function ia(s: number) { cauta.value = ''; inchideSug(); cauta.blur(); alege(s); }

/* ---------- adresa și pornirea ---------- */
function adresa() { history.replaceState(null, '', `#${[ind.id, compara ? 'compara' : mod, an, ales || ''].filter(Boolean).join('/')}`); }
function mesaj(t: string) { $('mesaj').textContent = t; $('mesaj').hidden = !t; }
/** Pe telefon, harta încape exact între legendă și panoul cu anii, a căror înălțime diferă de la un indicator la altul. */
function margini() {
  if (!mic.matches) return { top: 76, bottom: 148, left: 32, right: 32 };
  const z = $('harta-zona').getBoundingClientRect(), t = $('timp').hidden ? 80 : z.bottom - $('timp').getBoundingClientRect().top;
  return { top: Math.max(70, $('legenda').getBoundingClientRect().bottom - z.top) + 8, bottom: t + 8, left: 12, right: 12 };
}
let miscata = false; // cititorul a mutat singur harta, deci nu i-o mai reîncadrăm
function incadreaza() { if (mic.matches && !miscata && !ales) A.cadru(ind.cadru, linistit.matches ? 0 : 500); }

async function porneste() {
  cerc();
  const [st, l, jud, jp, reg] = await Promise.all([stil(), fetch('data/localitati.json').then((r) => r.json()), fetch('data/judete.json').then((r) => r.json()), fetch('data/judete_puncte.json').then((r) => r.json()), fetch('data/regiuni.json').then((r) => r.json())]);
  judPuncte = jp;
  loc = l; index = loc.map((x) => ({ l: x, p: plat(x[1]) }));
  nume = new Map<number | string, string>([...loc.map((x) => [x[0], `${x[1]}, ${x[2]}`] as [number, string]), ...Object.entries(jud as Record<string, string>), ...Object.entries(reg as Record<string, string>)]);
  A = new Vedere('harta', st, loc, judPuncte, margini); await A.gata; interactiuni(A); gataHarta();
  const [i, m, a, s] = location.hash.slice(1).split('/');
  const areHash = !!dupaId(i);
  if (areHash && +s && loc.some((x) => x[0] === +s)) ales = +s;
  if (cerere) return;
  await deschide(areHash ? i : INDICATORI[0].id, +a || undefined, m === 'delta' || m === 'nivel' ? m : undefined);
  if (m === 'compara' && areHash) { await comparatie(true); actualizeaza(true); }
  if (ales) alege(ales);
  if (import.meta.env.DEV) Object.assign(window, { A, vedereB: () => B });
}
porneste().catch((e) => { console.error(e); mesaj('Harta nu a pornit. Reîncarcă pagina.'); });

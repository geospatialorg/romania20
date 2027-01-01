import type { Date20, Indicator } from './indicatori';
import { nr } from './indicatori';

let P: Promise<any> | undefined;
const plotly = () => (P ??= import('plotly.js-basic-dist-min').then((m: any) => m.default ?? m));

/** Populația rezidentă numărată la recensăminte (octombrie 2011, decembrie 2021), în milioane. Sursa: INS. */
const RECENSAMINTE = [[2011.8, 20.121641], [2021.92, 19.053815]];

interface Linie { nume: string; ani: number[]; v: (number | null)[]; c: string }

export function linii(ind: Indicator, d: Date20): Linie[] {
  const [c1, c2, c3] = ind.noapte ? ['#5B8DEF', '#B58420', '#148C78'] : ['#3A5FB0', '#A87716', '#108C76'];
  if (ind.id === 'autostrazi') return [{ nume: 'Autostrăzi', ani: d.ani, v: d.autostrada!, c: c1 }, { nume: 'Drumuri expres', ani: d.ani, v: d.expres!, c: c2 }];
  const f = ind.imparte ?? (ind.axaY?.startsWith('milioane') ? 1e6 : 1);
  const s = (x: { ani: number[]; v: (number | null)[] }, nume: string, c: string): Linie => ({ nume, ani: x.ani, v: x.v.map((v) => (v === null ? null : v / f)), c });
  if (d.serii) return d.serii.map((x, i) => s(x, x.nume, [c1, c2, c3][i]));
  const r = [s(d.national!, d.domiciliu ? 'Rezidentă' : 'România', c1)];
  if (d.domiciliu) r.push(s(d.domiciliu, 'După domiciliu', c2));
  return r;
}

export async function deseneaza(el: HTMLElement, ind: Indicator, d: Date20, ani: number[]) {
  const Pl = await plotly(); if (!el.isConnected) return;
  const L = linii(ind, d), text = ind.noapte ? '#C3CCE0' : '#4A5165', grila = ind.noapte ? '#22304F' : '#E2DCCD';
  const z = ind.zecY ?? (ind.axaY?.startsWith('milioane') ? 2 : ind.id === 'autostrazi' || !ind.zec && ind.id !== 'temperatura' ? 0 : 1);
  const ann: any[] = [];
  if (ind.capat) L.forEach((l) => { const i = l.v.findLastIndex((v) => v !== null); ann.push({ x: l.ani[i], y: l.v[i], text: l.nume, xanchor: 'left', xshift: 5, showarrow: false, font: { size: 12, color: text } }); });
  else if (ind.id === 'internet') ann.push({ x: 2011, y: L[1].v[L[1].ani.indexOf(2011)], text: L[1].nume, xanchor: 'right', xshift: -4, yshift: 9, showarrow: false, font: { size: 12, color: text } }, { x: 2012, y: L[0].v[L[0].ani.indexOf(2012)], text: L[0].nume, xanchor: 'left', xshift: 8, yshift: -9, showarrow: false, font: { size: 12, color: text } });
  else if (L.length > 1) L.forEach((l) => { const i = ind.id === 'autostrazi' ? l.v.length - 6 : Math.min(9, l.v.length - 2); ann.push({ x: l.ani[i], y: l.v[i], text: l.nume, xanchor: ind.id === 'autostrazi' ? 'right' : 'center', yanchor: 'bottom', yshift: 6, showarrow: false, font: { size: 12, color: text } }); });
  if (d.domiciliu) RECENSAMINTE.forEach((r) => ann.push({ x: r[0], y: r[1], text: `Recensămînt ${Math.floor(r[0])}`, xanchor: r[0] > 2020 ? 'right' : 'center', xshift: r[0] > 2020 ? 12 : 0, yanchor: 'top', yshift: -6, showarrow: false, font: { size: 11, color: text } }));
  if (ind.id === 'lumini') ann.push({ x: 2013.5, y: 1, yref: 'paper', text: 'schimbare de senzor', showarrow: false, xanchor: 'left', xshift: 4, yanchor: 'top', font: { size: 11, color: text } });
  await Pl.react(el, [...L.map((l) => ({ x: l.ani, y: l.v, name: l.nume, ...(ind.bare ? { type: 'bar', marker: { color: l.c } } : { mode: 'lines' }), line: { color: l.c, width: d.domiciliu ? ((l.nume === 'Rezidentă') === !!ind.parinte ? 3 : 1.5) : 2.25, shape: ind.id === 'natura' ? 'hv' : 'linear' }, connectgaps: false,
    hovertemplate: `%{y:,.${z}f}<extra>${L.length > 1 ? l.nume : ''}</extra>` })), ...(d.domiciliu ? [{ x: RECENSAMINTE.map((r) => r[0]), y: RECENSAMINTE.map((r) => r[1]), mode: 'markers', hoverinfo: 'skip', marker: { size: 9, color: ind.noapte ? '#F0F3FA' : '#1C2333', line: { width: 2, color: ind.noapte ? '#121C36' : '#F5F2EA' } } }] : [])], {
    height: 190, margin: { l: 40, r: ind.capat ? 66 : 12, t: 12, b: 26 }, paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', separators: ',.',
    font: { family: 'Archivo Variable, sans-serif', size: 12, color: text }, showlegend: false, hovermode: 'x unified', dragmode: false,
    hoverlabel: { bgcolor: ind.noapte ? '#1A2849' : '#FFFFFF', bordercolor: grila, font: { color: ind.noapte ? '#F0F3FA' : '#1C2333' } },
    xaxis: { showgrid: false, tickformat: 'd', nticks: 6, linecolor: grila, fixedrange: true, ...(ind.capat ? { range: [d.national!.ani[0] - 0.3, d.national!.ani.at(-1)! + 0.1] } : {}) }, annotations: ann,
    yaxis: { gridcolor: grila, zeroline: false, nticks: 5, fixedrange: true, rangemode: ind.id === 'autostrazi' || ind.capat || ind.bare || ind.cumul || ind.id === 'construit' || ind.id === 'natura' ? 'tozero' : 'normal' },
    shapes: forme(ind, ani, text) }, { displayModeBar: false, responsive: true });
}

const forme = (ind: Indicator, ani: number[], c: string) => [
  ...(ind.tip!.nivel === 'puncte' ? [] : ani.map((an) => ({ type: 'line', x0: an, x1: an, yref: 'paper', y0: 0, y1: 1, line: { color: c, width: 1.25 } }))),
  ...(ind.id === 'lumini' ? [{ type: 'line', x0: 2013.5, x1: 2013.5, yref: 'paper', y0: 0, y1: 1, line: { color: c, width: 1, dash: 'dot' } }] : []),
  ...(ind.id === 'temperatura' ? [{ type: 'line', x0: 2007, x1: 2007, yref: 'paper', y0: 0, y1: 1, line: { color: c, width: 1, dash: 'dot' } }] : []),
];
export async function marcheaza(el: HTMLElement, ind: Indicator, ani: number[]) {
  if (!(el as any).layout) return;
  (await plotly()).relayout(el, { shapes: forme(ind, ani, ind.noapte ? '#C3CCE0' : '#4A5165') });
}

export function tabel(ind: Indicator, d: Date20) {
  const L = linii(ind, d), z = ind.zecY ?? (ind.axaY?.startsWith('milioane') ? 2 : ind.zec ?? 0);
  const ani = [...new Set(L.flatMap((l) => l.ani))].sort();
  return `<details><summary>Vezi datele</summary><div class="tab"><table><thead><tr><th>An</th>${L.map((l) => `<th>${l.nume}</th>`).join('')}</tr></thead><tbody>${ani.map((a) =>
    `<tr><td>${a}</td>${L.map((l) => { const v = l.v[l.ani.indexOf(a)]; return `<td>${v === null || v === undefined ? '–' : nr(v, z)}</td>`; }).join('')}</tr>`).join('')}</tbody></table><p>${ind.axaY}</p></div></details>`;
}

import * as maplibregl from 'maplibre-gl';
import type { Map as Harta, StyleSpecification, ExpressionSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { Protocol } from 'pmtiles';
import type { Date20, Indicator, Mod } from './indicatori';

maplibregl.setWorkerUrl(workerUrl);
maplibregl.addProtocol('pmtiles', new Protocol().tile);
const BAZA = new URL('data/', document.baseURI).href;
export const RO: [number, number, number, number] = [20.1, 43.55, 29.85, 48.35];
const GOL = -99999;
const STRAT = { uat: { l: 'uat', id: 'siruta' }, judet: { l: 'judete', id: 'NUTS_ID' }, regiune: { l: 'regiuni', id: 'NUTS_ID' } } as const;
const NIVELURI = ['uat', 'judet', 'regiune'] as const;
const CADRE = { europa: [-12, 35, 31, 62], lume: [-12, 24, 57, 61] } as Record<string, [number, number, number, number]>;
const CENTRU: [number, number] = [25, 45.9];
/** Arc ușor curbat între două puncte. */
function arc([x0, y0]: [number, number], [x1, y1]: [number, number]) {
  const cx = (x0 + x1) / 2 - (y1 - y0) * 0.16 * Math.sign(x1 - x0 || 1), cy = (y0 + y1) / 2 + Math.abs(x1 - x0) * 0.16;
  return Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t; return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1]; });
}

export type Loc = [number, string, string, string, number, number, number, number, number];

export async function stil(): Promise<StyleSpecification> {
  try { const r = await fetch(new URL('stil.json', document.baseURI)); if (r.ok) return await r.json(); } catch { /* fundal simplu */ }
  return { version: 8, sources: {}, layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#F6F3EB' } }] };
}

/** O hartă care știe să arate orice indicator, la orice an. Comparația folosește două instanțe. */
export class Vedere {
  map: Harta;
  gata: Promise<void>;
  private ind?: Indicator; private d?: Date20; private mod: Mod = 'nivel'; private noapte?: boolean;
  private raster = '';

  constructor(el: string, st: StyleSpecification, loc: Loc[], jud: Record<string, [number, number]>, private margini: () => maplibregl.PaddingOptions) {
    this.map = new maplibregl.Map({ container: el, style: structuredClone(st), bounds: RO, fitBoundsOptions: { padding: margini() },
      minZoom: 2.2, maxZoom: 12, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false,
      maxBounds: [[-60, 5], [95, 74]] });
    this.map.touchZoomRotate.disableRotation();
    this.gata = new Promise((ok) => this.map.once('style.load', () => { this.pregateste(loc, jud); ok(); }));
  }

  cadru(c?: string, durata = 1200) {
    const b = c ? CADRE[c] : RO, p = this.margini() as Required<maplibregl.PaddingOptions>, z = this.map.cameraForBounds(b, { padding: p })?.zoom ?? 0;
    // limitele administrative există de la nivelul 4 în sus; pe ecrane foarte scunde preferăm o margine acoperită unei hărți goale
    if (!c && z < 4.05) this.map.easeTo({ center: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], zoom: 4.05, offset: [(p.left - p.right) / 2, (p.top - p.bottom) / 2], duration: durata });
    else this.map.fitBounds(b, { padding: p, duration: durata });
  }

  private pregateste(loc: Loc[], jud: Record<string, [number, number]>) {
    const m = this.map, sub = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
    m.addSource('limite', { type: 'vector', url: `pmtiles://${BAZA}limite.pmtiles`, promoteId: { uat: 'siruta', judete: 'NUTS_ID', regiuni: 'NUTS_ID' }, attribution: 'Limite administrative: <a href="https://geo-spatial.org/descarcare/date/administrative-boundaries">geo-spatial.org</a>, după ANCPI' });
    m.addSource('natura', { type: 'vector', url: `pmtiles://${BAZA}natura.pmtiles` });
    m.addSource('tara', { type: 'geojson', data: BAZA + 'romania.geojson' });
    m.addSource('drumuri', { type: 'geojson', data: BAZA + 'autostrazi.geojson' });
    m.addSource('puncte', { type: 'geojson', promoteId: 's', data: { type: 'FeatureCollection', features: [...loc.map((l) => [l[0], [(l[4] + l[6]) / 2, (l[5] + l[7]) / 2]] as const), ...Object.entries(jud)].map(([s, c]) => ({
      type: 'Feature' as const, properties: { s }, geometry: { type: 'Point' as const, coordinates: [...c] } })) } });
    m.addLayer({ id: 'masca', type: 'fill', source: 'tara', filter: ['==', ['get', 'tip'], 'masca'], paint: { 'fill-color': '#F6F3EB', 'fill-opacity': 0.72, 'fill-antialias': false } }, sub);
    for (const k of NIVELURI) {
      m.addLayer({ id: `zone-${k}`, type: 'fill', source: 'limite', 'source-layer': STRAT[k].l, layout: { visibility: 'none' }, paint: { 'fill-opacity': 0.94 } }, sub);
      m.addLayer({ id: `linii-${k}`, type: 'line', source: 'limite', 'source-layer': STRAT[k].l, layout: { visibility: 'none' },
        paint: { 'line-color': '#F6F3EB', 'line-width': k !== 'uat' ? 1.2 : ['interpolate', ['linear'], ['zoom'], 6, 0, 8, 0.5, 11, 1.2] } }, sub);
    }
    m.addLayer({ id: 'valuri', type: 'fill', source: 'natura', 'source-layer': 'valuri', layout: { visibility: 'none' }, paint: { 'fill-opacity': 0.8, 'fill-color': ['match', ['get', 'an'], 2007, '#24407A', 2011, '#7D9AD2', '#CC9C36'] } }, sub);
    m.addLayer({ id: 'situri', type: 'fill', source: 'natura', 'source-layer': 'situri', layout: { visibility: 'none' }, paint: { 'fill-opacity': 0 } }, sub);
    m.addLayer({ id: 'judete', type: 'line', source: 'limite', 'source-layer': 'judete', paint: { 'line-color': '#1C2333', 'line-opacity': 0.28, 'line-width': 0.7 } }, sub);
    m.addLayer({ id: 'contur', type: 'line', source: 'tara', filter: ['==', ['get', 'tip'], 'contur'], paint: { 'line-color': '#1C2333', 'line-opacity': 0.55, 'line-width': 1.1 } }, sub);
    const st = (k: string): ExpressionSpecification => ['coalesce', ['feature-state', k], 0];
    m.addLayer({ id: 'cercuri', type: 'circle', source: 'puncte', layout: { visibility: 'none' }, paint: {
      'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 5, ['*', 46, st('r')], 11, ['*', 260, st('r')]],
      'circle-color': ['case', ['>', st('t'), 0], '#CC9C36', ['<', st('t'), 0], '#3A5FB0', '#8C8A84'],
      'circle-opacity': ['case', ['>', st('r'), 0], 0.62, 0], 'circle-stroke-width': ['case', ['>', st('r'), 0], 0.8, 0], 'circle-stroke-color': '#F6F3EB' } }, sub);
    m.addLayer({ id: 'drum-fond', type: 'line', source: 'drumuri', layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#F6F3EB', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 5, 10, 11] } }, sub);
    m.addLayer({ id: 'drum', type: 'line', source: 'drumuri', layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#24407A', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 2.8, 10, 7] } }, sub);
    m.addLayer({ id: 'ales', type: 'line', source: 'limite', 'source-layer': 'uat', filter: ['==', ['get', 'siruta'], -1], paint: { 'line-color': '#1C2333', 'line-width': 2.4 } }, sub);
  }

  private tema(noapte: boolean) {
    if (noapte === this.noapte) return;
    this.noapte = noapte;
    const c = noapte ? { fond: '#0B1326', apa: '#16233F', drum: '#1D2A47', text: '#AEB9D2', halo: '#0B1326', verde: '#0E182D', linie: '#8FA3CC', gol: '#0B1326' }
      : { fond: '#F1EDE2', apa: '#CBD7E3', drum: '#DDD7C8', text: '#3B4256', halo: '#F6F3EB', verde: '#E9E8DA', linie: '#1C2333', gol: '#F6F3EB' };
    const p = (id: string, k: string, v: unknown) => this.map.setPaintProperty(id, k as never, v as never);
    for (const l of this.map.getStyle().layers) {
      const src = 'source' in l ? l.source : '';
      if (l.id === 'background') p(l.id, 'background-color', c.fond);
      else if (src === 'openmaptiles') {
        if (l.type === 'symbol') { p(l.id, 'text-color', c.text); p(l.id, 'text-halo-color', c.halo); p(l.id, 'text-halo-width', 1.2); }
        else if (l.type === 'fill') p(l.id, 'fill-color', l.id === 'water' ? c.apa : c.verde);
        else if (l.type === 'line') p(l.id, 'line-color', l.id.startsWith('water') ? c.apa : c.drum);
      }
    }
    p('masca', 'fill-color', c.gol); p('contur', 'line-color', c.linie); p('judete', 'line-color', c.linie); p('ales', 'line-color', noapte ? '#FFFFFF' : c.linie);
  }

  arata(ind: Indicator, d: Date20, mod: Mod, an: number) {
    const schimbat = this.ind !== ind || this.mod !== mod;
    this.ind = ind; this.d = d; this.mod = mod;
    const tip = ind.tip![mod]!, m = this.map;
    if (schimbat) {
      this.tema(!!ind.noapte);
      const viz = (id: string, da: boolean) => m.setLayoutProperty(id, 'visibility', da ? 'visible' : 'none');
      for (const k of NIVELURI) { const da = (tip === 'zone' || tip === 'categorii') && d.nivel === k; viz(`zone-${k}`, da); viz(`linii-${k}`, da); }
      const larg = !!ind.cadru; viz('judete', !larg); viz('masca', !larg);
      viz('valuri', tip === 'valuri'); viz('situri', tip === 'valuri');
      this.pregatestePuncte(tip === 'puncte'); this.pregatesteArce(tip === 'arce' ? ind : undefined, d);
      if (tip === 'cercuri') m.removeFeatureState({ source: 'puncte' }); // localitățile și județele împart sursa
      viz('cercuri', tip === 'cercuri'); viz('drum', tip === 'linii'); viz('drum-fond', tip === 'linii');
      if (tip === 'zone' || tip === 'categorii') {
        const s = ind.scara![mod]!, v: ExpressionSpecification = ['coalesce', ['feature-state', 'v'], GOL];
        m.setPaintProperty(`zone-${d.nivel}`, 'fill-color', ['case', ['==', v, GOL], '#D3D0C8', ['step', v, s.culori[0], ...s.praguri.flatMap((p, i) => [p, s.culori[i + 1]])]] as never);
      }
      this.pregatesteRaster(tip === 'raster' ? ind.id : '', d);
    }
    this.an(an);
  }

  private get subEtichete() { return this.map.getStyle().layers.find((l) => l.type === 'symbol')?.id; }

  private pregatestePuncte(da: boolean) {
    const m = this.map;
    if (da && !m.getSource('energie')) {
      m.addSource('energie', { type: 'geojson', data: BAZA + 'energie.geojson' });
      m.addLayer({ id: 'energie', type: 'circle', source: 'energie', paint: {
        'circle-color': ['match', ['get', 't'], 'e', '#3A5FB0', '#CC9C36'], 'circle-opacity': ['match', ['get', 't'], 'e', 0.75, 0.7], 'circle-stroke-color': '#F6F3EB', 'circle-stroke-width': ['match', ['get', 't'], 'e', 0, 0.7],
        'circle-radius': ['interpolate', ['exponential', 1.6], ['zoom'], 5, ['match', ['get', 't'], 'e', 1.6, ['+', 1.6, ['*', 0.42, ['sqrt', ['get', 'ha']]]]], 11, ['match', ['get', 't'], 'e', 4, ['+', 4, ['*', 2, ['sqrt', ['get', 'ha']]]]]] } }, this.subEtichete);
    }
    if (m.getLayer('energie')) m.setLayoutProperty('energie', 'visibility', da ? 'visible' : 'none');
  }

  private pregatesteArce(ind: Indicator | undefined, d: Date20) {
    const m = this.map;
    for (const id of ['arce-puncte', 'arce']) if (m.getLayer(id)) { m.removeLayer(id); m.removeSource(id); }
    if (!ind) return;
    const P = d.puncte!, st = (k: string): ExpressionSpecification => ['coalesce', ['feature-state', k], 0], tara = d.nivel === 'tara';
    m.addSource('arce', { type: 'geojson', promoteId: 's', data: { type: 'FeatureCollection', features: (d.id as string[]).map((id) => { const [a, b] = id.split('_');
      return { type: 'Feature' as const, properties: { s: id }, geometry: { type: 'LineString' as const, coordinates: tara ? arc(CENTRU, P[id]) : arc(P[a], P[b]) } }; }) } });
    m.addSource('arce-puncte', { type: 'geojson', promoteId: 's', data: { type: 'FeatureCollection', features: Object.entries(P).map(([s, c]) => ({ type: 'Feature' as const, properties: { s }, geometry: { type: 'Point' as const, coordinates: [...c] } })) } });
    const sub = this.subEtichete;
    m.addLayer({ id: 'arce', type: 'line', source: 'arce', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#3A5FB0', 'line-opacity': ['case', ['>', st('r'), 0], tara ? 0.5 : 0.42, 0], 'line-width': ['*', tara ? 11 : 9, st('r')] } }, sub);
    m.addLayer({ id: 'arce-puncte', type: 'circle', source: 'arce-puncte', paint: { 'circle-radius': ['interpolate', ['exponential', 1.4], ['zoom'], 3, ['*', tara ? 30 : 22, st('r')], 8, ['*', 90, st('r')]],
      'circle-color': ['case', ['==', st('vechi'), 1], '#8C8A84', '#CC9C36'], 'circle-opacity': ['case', ['>', st('r'), 0], 0.72, 0], 'circle-stroke-color': '#F6F3EB', 'circle-stroke-width': ['case', ['>', st('r'), 0], 0.8, 0] } }, sub);
  }

  private cadre(d: Date20): (number | string)[] { return this.ind!.tip!.delta === 'raster' ? [...d.ani, 'delta'] : d.ani; }

  private pregatesteRaster(id: string, d: Date20) {
    const m = this.map;
    if (this.raster && this.raster !== id) for (const l of m.getStyle().layers) if (l.id.startsWith('r-')) { m.removeLayer(l.id); m.removeSource(l.id); }
    if (id && this.raster !== id) for (const k of this.cadre(d)) {
      m.addSource(`r-${k}`, { type: 'image', url: `${BAZA}${id}/${k}.webp`, coordinates: d.colturi as never });
      m.addLayer({ id: `r-${k}`, type: 'raster', source: `r-${k}`, paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 450 }, 'raster-fade-duration': 0 } }, 'judete');
    }
    this.raster = id;
  }

  an(an: number) {
    const { ind, d, map: m } = this; if (!ind || !d) return;
    const tip = ind.tip![this.mod]!;
    if (tip === 'linii') { for (const l of ['drum', 'drum-fond']) m.setFilter(l, ['<=', ['get', 'an'], an]);
      m.setPaintProperty('drum', 'line-color', ['case', ['==', ['get', 'an'], an], '#CC9C36', ['==', ['get', 'tip'], 'expres'], '#6F8FCB', '#24407A']); return; }
    if (tip === 'raster') { for (const k of this.cadre(d)) m.setPaintProperty(`r-${k}`, 'raster-opacity', k === (this.mod === 'delta' ? 'delta' : an) ? 1 : 0); return; }
    if (tip === 'puncte') return;
    if (tip === 'valuri') { for (const l of ['valuri', 'situri']) m.setFilter(l, ['<=', ['get', 'an'], an]); return; }
    const j = d.ani.indexOf(an);
    if (tip === 'arce') {
      const raza = (v: number) => Math.sqrt(v / ind.raza!), s = totaluri(d, j);
      (d.id as string[]).forEach((id, i) => m.setFeatureState({ source: 'arce', id }, { r: d.v![i][j] ? raza(d.v![i][j]!) : 0 }));
      for (const id of Object.keys(d.puncte!)) m.setFeatureState({ source: 'arce-puncte', id }, { r: raza(s.get(id) ?? 0), vechi: d.din && d.din[d.id!.indexOf(id)][j] !== an ? 1 : 0 });
      return;
    }
    d.id!.forEach((id, i) => {
      const v0 = d.v![i][0], v = d.v![i][j];
      if (tip === 'cercuri') m.setFeatureState({ source: 'puncte', id }, { r: v ? Math.sqrt(v / ind.raza!) : 0, t: ind.cumul ? 1 : v0 && v ? v - v0 : 0 });
      else m.setFeatureState({ source: 'limite', sourceLayer: STRAT[d.nivel as keyof typeof STRAT].l, id }, { v: valoare(ind, this.mod, v0, v) ?? GOL });
    });
  }

  alege(siruta: number) { this.map.setFilter('ales', ['==', ['get', 'siruta'], siruta]); }
}

/** Totalul pe fiecare capăt de arc: țara, sau suma rutelor unui aeroport. */
export function totaluri(d: Date20, j: number) {
  const s = new Map<string, number>();
  (d.id as string[]).forEach((id, i) => { const v = d.v![i][j]; if (v) for (const k of d.nivel === 'tara' ? [id] : id.split('_')) s.set(k, (s.get(k) ?? 0) + v); });
  return s;
}

export function valoare(ind: Indicator, mod: Mod, v0: number | null, v: number | null) {
  if (v === null || v === undefined) return null;
  if (mod === 'nivel') return v;
  if (v0 === null || (ind.relativ && v0 === 0)) return null;
  return ind.relativ ? (v / v0 - 1) * 100 : v - v0;
}

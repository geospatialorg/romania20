/** Adresa unui fișier din `data/`. Versiunea vine din conținutul datelor (vezi vite.config.ts), ca browserul să nu folosească date vechi cu cod nou. */
export const fisier = (f: string) => new URL(`data/${f}?v=${__DATE_V__}`, document.baseURI).href;

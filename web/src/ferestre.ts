const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

/** Închiderea comună: butonul × și un clic pe fundal. Tasta Esc merge de la sine. */
export function inchidere(f: HTMLDialogElement) {
  f.querySelectorAll('[data-inchide]').forEach((b) => b.addEventListener('click', () => f.close()));
  // apăsarea trebuie să înceapă tot pe fundal, ca selectarea unui text să nu închidă fereastra
  let peFundal = false;
  f.addEventListener('pointerdown', (e) => { peFundal = e.target === f; });
  f.addEventListener('click', (e) => { if (peFundal && e.target === f) f.close(); });
}

const CHEIE = 'delta20-despre';
const citeste = (s: () => Storage) => { try { return s().getItem(CHEIE); } catch { return null; } };
const scrie = (s: () => Storage) => { try { s().setItem(CHEIE, 'vazut'); } catch { /* stocarea e blocată: fereastra apare și data viitoare */ } };

/** Fereastra de întîmpinare. Închisă, nu mai apare în aceeași vizită; cu „nu mai afișa”, nu mai apare deloc în acest browser. */
export function despre() {
  const f = $<HTMLDialogElement>('despre');
  inchidere(f);
  f.addEventListener('close', () => scrie(() => sessionStorage));
  $('despre-gata').addEventListener('click', () => { scrie(() => localStorage); f.close(); });
  $('despre-deschide').addEventListener('click', () => { f.showModal(); f.scrollTop = 0; });
  if (!citeste(() => localStorage) && !citeste(() => sessionStorage)) f.showModal();
}

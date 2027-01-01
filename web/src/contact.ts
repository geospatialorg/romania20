/** Fereastra de contact. Formularul trimite mesajul prin Web3Forms; cheia din pagină e publică prin natura ei. */
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

export function contact() {
  const f = $<HTMLDialogElement>('contact'), form = $<HTMLFormElement>('contact-form'), stare = $('contact-stare'), buton = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const spune = (t: string, gresit = false) => { stare.textContent = t; stare.classList.toggle('gresit', gresit); };
  $('contact-deschide').addEventListener('click', () => {
    if (form.hidden) { form.hidden = false; spune(''); } // după un mesaj trimis, formularul revine gol
    f.showModal();
  });
  $('contact-inchide').addEventListener('click', () => f.close());
  // clic pe fundal; apăsarea trebuie să înceapă tot acolo, ca selectarea unui text să nu închidă fereastra
  let peFundal = false;
  f.addEventListener('pointerdown', (e) => { peFundal = e.target === f; });
  f.addEventListener('click', (e) => { if (peFundal && e.target === f) f.close(); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (buton.disabled) return;
    buton.disabled = true; spune('Se trimite…');
    try {
      const r = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))), signal: AbortSignal.timeout(20_000) });
      if (!r.ok || !(await r.json()).success) throw new Error(String(r.status));
      form.reset(); form.hidden = true; spune('Mulțumim! Mesajul a ajuns la noi.'); stare.focus();
    } catch { spune('Mesajul nu a plecat. Încearcă din nou sau scrie-ne la contact@geo-spatial.org.', true); }
    buton.disabled = false;
  });
}

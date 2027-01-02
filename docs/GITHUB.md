# GitHub Actions, pas cu pas

Ghid pentru România Δ20. Planul de publicare e în [DEPLOY.md](DEPLOY.md), iar instalarea serverului în [SERVER.md](SERVER.md).

## Ideea

GitHub Actions pornește un calculator nou, gol, de fiecare dată cînd se întîmplă ceva în repository. Calculatorul rulează o listă de comenzi, apoi e șters. Lista e un fișier din `.github/workflows/`.

| Termen | Ce înseamnă aici |
|---|---|
| **Workflow** | un fișier cu pași; avem două: `ci.yml` și `publica.yml` |
| **Job** | un grup de pași care rulează pe un calculator separat |
| **CI** | verificarea automată a fiecărei schimbări |
| **CD** | drumul versiunii verificate pînă pe site |
| **GHCR** | depozitul de imagini Docker al GitHub, `ghcr.io` |
| **Environment** | un loc de publicare, cu reguli proprii; al nostru se numește `production` |

## Drumul unei schimbări

```
ramură ─> pull request ─> CI ─> merge în main ─> CI + imagine în GHCR
                                                        │
              pornești tu „Publică pe site” ─> aprobi ─> eticheta production
                                                        │
                                          serverul o preia singur
```

GitHub nu intră niciodată pe server și nu are nicio parolă a lui. Doar mută o etichetă. Serverul întreabă, din interior spre exterior, dacă eticheta s-a schimbat. Așa se împacă Actions cu zero trust.

## Ce face `ci.yml`

Pornește la fiecare pull request și la fiecare schimbare din `main`.

1. **Cod Python și date:** verifică stilul codului și rulează testele datelor. Un an lipsă sau un zero fals oprește totul aici.
2. **Imagine și test de pornire:** construiește containerul, îl pornește și rulează `deploy/verifica.py`. Construirea verifică și codul TypeScript.
3. **Publică imaginea în GHCR:** doar pe `main` și doar dacă primele două au trecut. Urcă exact imaginea testată, cu eticheta `sha-` și codul commitului.

Site-ul **nu** se schimbă la merge.

### De ce e scris așa

- `permissions: {}` ia toate drepturile. Fiecare job primește înapoi doar ce îi trebuie.
- Jobul care poate scrie în GHCR e separat și nu rulează cod descărcat din npm sau PyPI. Un pachet compromis nu ajunge la dreptul de scriere.
- Acțiunile externe sînt fixate la un cod lung (`actions/checkout@3d3c…`), nu la o versiune. O versiune poate fi mutată pe alt cod; un commit, nu.
- Folosim `pull_request`, nu `pull_request_target`. Al doilea ar da drepturi codului trimis de necunoscuți.

## Ce face `publica.yml`

Îl pornești manual. Mută eticheta `production` pe o imagine existentă.

1. Se oprește și așteaptă aprobarea, dacă ai configurat-o.
2. Verifică dacă commitul face parte din `main` și are imagine testată.
3. Mută eticheta.
4. Citește `ADRESA/version.json` pînă vede commitul nou. După 10 minute fără rezultat, eșuează.

**Revenirea la o versiune veche** e aceeași operație: scrii commitul vechi în loc de `main`.

## Prima configurare

Fă pașii în ordine. Nu e nevoie de niciun secret: Actions primește automat un token temporar.

### 1. Decide: public sau privat

| | Public | Privat |
|---|---|---|
| Aprobare manuală înainte de publicare | da | doar cu GitHub Enterprise |
| Protecția ramurii `main` | da, gratuit | cere un plan plătit |
| Descărcarea imaginii pe server | fără parolă, dacă imaginea e publică | cere un token pe server |
| Date și cod | vizibile tuturor | vizibile doar vouă |

Am ales **public**. Codul are licența MIT ([LICENSE](../LICENSE)), iar datele păstrează condițiile surselor, descrise fișier cu fișier în [DATE.md](../DATE.md).

### 2. Ascunde-ți adresa de e-mail

Fiecare commit conține adresa ta, iar într-un repository public o vede oricine. În GitHub, la **Settings → Emails**, bifează „Keep my email addresses private”. Copiază adresa `…@users.noreply.github.com` de acolo și folosește-o doar în acest proiect:

```bash
git config user.email "12345678+utilizator@users.noreply.github.com"
```

### 3. Creează repository-ul și urcă proiectul

Creează-l public și gol, fără README, licență sau `.gitignore`: le avem deja. Apoi, din folderul proiectului:

```bash
git add -A
```

```bash
git status
```

Verifică lista: nu trebuie să apară `data/raw` sau `.env`. Apoi:

```bash
git commit -m "Prima versiune România Δ20"
```

```bash
git remote add origin git@github.com:geospatialorg/romania20.git
```

```bash
git push -u origin main
```

În fila **Actions** pornește CI-ul. Prima rulare creează și pachetul din GHCR.

### 4. Limitează Actions

**Settings → Actions → General:**

- La permisiunile acțiunilor, permite doar acțiunile create de GitHub și `astral-sh/setup-uv@*`.
- Bifează „Require actions to be pinned to a full-length commit SHA”.
- La pull request-urile din fork-uri, alege „Require approval for all external contributors”.
- La „Workflow permissions”, alege doar citire. Lasă nebifată opțiunea prin care Actions poate crea și aproba pull request-uri.

### 5. Protejează `main`

**Settings → Rules → Rulesets → New ruleset → Import a ruleset**, cu fișierul [ramura-main.json](ramura-main.json). Verifici și apeși **Create**. Regulile lui, pentru ramura implicită:

- interzice ștergerea și force push;
- cere pull request; dacă lucrezi singur, pune 0 aprobări, fiindcă nu îți poți aproba propriul pull request;
- cere să treacă `Cod Python și date` și `Imagine și test de pornire`. Numele apar în listă după prima rulare.

### 6. Creează mediul `production`

**Settings → Environments → New environment**, cu numele exact `production`:

- **Required reviewers:** tu și, ideal, încă o persoană;
- **Prevent self-review:** lasă nebifat dacă ești singur, altfel nu vei putea publica;
- **Deployment branches:** doar `main`;

Adresa site-ului se pune separat, la **Settings → Secrets and variables → Actions → Variables → New repository variable**: numele `ADRESA`, valoarea `https://romania20.geo-spatial.org`, cu tot cu `https://`; altfel construirea se oprește. Pune-o înainte de primul push care urmează să fie publicat, fiindcă adresa intră în imagine la construire. O folosesc două lucruri:

- CI-ul, pentru etichetele rețelelor sociale. Facebook sau LinkedIn cer adresa completă a imaginii, deci fără variabilă distribuirea apare fără imagine. După ce o adaugi, rulează din nou CI-ul pe `main`.
- „Publică pe site”, ca să verifice versiunea ajunsă pe server. Fără ea, publicarea merge, dar primești un avertisment.

### 7. Fă imaginea publică

În pagina pachetului: **Package settings → Change visibility → Public**. Atenție: un pachet făcut public nu mai poate redeveni privat. Dacă îl păstrezi privat, serverul are nevoie de un token cu drept `read:packages`, pus direct pe server.

## Folosirea zilnică

**O schimbare:**

```bash
git switch -c corectura-texte
```

Faci modificările și commitul, apoi:

```bash
git push -u origin corectura-texte
```

GitHub îți arată un buton pentru pull request. Aștepți cele două bife verzi, apoi dai merge.

**Publicarea:** Actions → „Publică pe site” → Run workflow → `main` → aprobi.

**Actualizările de pachete** vin de la Dependabot, ca pull request-uri. Dacă CI-ul e verde, poți da merge. La versiunile majore, deschide întîi harta local.

**Datele noi:** le refaci local cu scripturile din `etl/`, apoi trimiți fișierele din `web/public/data` printr-un pull request. CI-ul nu descarcă date de la surse.

## Cînd ceva e roșu

Deschide rularea, apoi jobul roșu; pasul căzut e deja desfăcut.

| Pasul căzut | Ce repeți local |
|---|---|
| Stilul codului | `uv run ruff check etl deploy` |
| Datele hărții | `uv run pytest etl -q` |
| Construiește | `docker compose build` |
| Verifică | `docker compose up --build -d --wait && python3 deploy/verifica.py` |
| Nu există imagine pentru… | CI-ul acelui commit nu s-a terminat sau a căzut |
| Site-ul nu are versiunea… | problema e la server sau la tunelul Cloudflare, nu în GitHub |

## Ce nu acoperă

- Aprobarea protejează workflow-ul nostru. Un colaborator cu drept de scriere ar putea încerca să publice o imagine printr-un workflow propriu, de pe altă ramură. De aceea, dă drept de scriere doar celor în care ai încredere și activează autentificarea în doi pași.
- Acum subdomeniul duce direct la server. Dacă îl treci vreodată prin Cloudflare și un sistem anti-roboți blochează Actions, ultimul pas din „Publică pe site” va eșua, deși site-ul merge. Atunci exceptăm `/version.json`.

## Surse

- [Environments și aprobări](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
- [Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
- [Folosirea sigură a Actions](https://docs.github.com/en/actions/reference/security/secure-use)
- [Registrul de containere](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry)

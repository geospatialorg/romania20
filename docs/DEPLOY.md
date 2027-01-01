# GitHub Actions, serverul și zero trust

> **Hotărîrea din 1 ianuarie 2027:** harta se instalează pe serverul care găzduiește deja alte site-uri geo-spatial.org, la `romania20.geo-spatial.org`. Vizitatorii intră prin nginx, nu prin tunel Cloudflare. Restul nu se schimbă: serverul își ia singur versiunea aprobată (varianta A), iar GitHub nu primește acces la el.

```
vizitator ──443──> nginx, pe server ──127.0.0.1:5322──> container web
server ──cere──> imaginea „production” din GHCR
```

Spre deosebire de tunel, serverul are porturile 80 și 443 deschise spre internet. Ele există oricum, pentru celelalte site-uri, și nu dau acces la publicare. Tunelul rămîne descris mai jos, pentru un alt server.

## Problema

Un deploy clasic cere ca GitHub să se conecteze prin SSH la server, deci un port deschis spre internet. Politica zero trust interzice exact asta.

Cu Cloudflare Tunnel, programul `cloudflared` de pe server deschide el o conexiune **spre exterior**, către Cloudflare. Vizitatorii ajung la Cloudflare, iar cererile coboară prin tunel. Serverul nu are niciun port de intrare deschis.

```
vizitator ──> Cloudflare <══ tunel inițiat de server ══ cloudflared ──> container web
```

Rămîne întrebarea: cum ajunge versiunea nouă pe server?

## Cele trei variante

| | A. Serverul trage imaginea | B. SSH prin tunel | C. Runner pe server |
|---|---|---|---|
| Cum | Actions publică imaginea; serverul o descarcă singur | Actions intră prin SSH, cu token Cloudflare Access | Actions rulează direct pe server |
| GitHub are acces la server? | **nu** | da, limitat | da |
| Secrete în GitHub | niciunul pentru server | token Access + cheie SSH | niciunul |
| Viteză | pînă la ~2 minute | imediat | imediat |
| Risc principal | întîrziere mică | furtul secretelor | cod străin din PR-uri, dacă repository-ul e public |

**Recomand A.** Este cea mai apropiată de zero trust: chiar dacă cineva compromite contul GitHub, nu primește o sesiune pe server. Ar putea însă publica o imagine rea, de aceea avem aprobare manuală și container fără privilegii. Evită C pentru un repository public.

## Varianta A, pas cu pas

1. Faci merge în `main`.
2. Actions testează, construiește imaginea și o publică în GHCR, registrul de imagini al GitHub, cu eticheta `sha-` și codul commitului.
3. Pornești manual workflow-ul „Publică pe site” și îl aprobi. Actions mută eticheta `production` pe imaginea aleasă.
4. La fiecare 2 minute, un timer de pe server verifică eticheta și, dacă s-a schimbat, repornește containerul.
5. Actions citește `https://ADRESA/version.json` pînă vede commitul nou. Dacă nu apare în 10 minute, jobul eșuează și primești alertă.

**Revenirea:** rulezi manual workflow-ul cu un commit mai vechi. Eticheta se mută înapoi, iar serverul o preia.

Workflow-urile sînt explicate pas cu pas în [GITHUB.md](GITHUB.md).

### Ce există deja

`deploy/Dockerfile`, `deploy/nginx.conf` și `compose.yml` (pornire locală, port 5322) sînt gata. `deploy/verifica.py ADRESA` controlează un container pornit: antete, cache, compresie, cereri parțiale, `version.json`. Îl vor folosi și CI, și verificarea de după deploy.

- Serverul web rulează ca utilizator 101, cu sistem de fișiere doar pentru citire și fără privilegii.
- Harta poate fi inclusă în alte pagini doar de pe `geo-spatial.org` și subdomeniile lui (`frame-ancestors` din `nginx.conf`).
- HSTS se activează la intrare, în nginx-ul serverului sau în Cloudflare, nu în container.
- Google Analytics folosește ID-ul geo-spatial.org și nu măsoară vizitele de pe localhost. Scripturile sînt în `web/vite.config.ts`, iar amprentele lor în `nginx.conf`; se schimbă împreună, altfel `deploy/verifica.py` dă eroare.
- Versiunea se dă la construire: `VERSIUNE=abc123 docker compose build`.

### Pe server

Fișierele sînt în `deploy/server`, iar pașii de instalare în [SERVER.md](SERVER.md):

- `compose.yml`: site-ul, cu portul deschis doar pentru server, și, opțional, `cloudflared`;
- `romania20.geo-spatial.org.conf`: configurația nginx a serverului: HTTPS, redirecționare și pagina afișată în timpul unei actualizări;
- `actualizeaza.sh`: preia versiunea aprobată și revine la cea veche dacă noua versiune nu pornește;
- `romania-delta20.service` și `.timer`: rulează scriptul la 2 minute, cu drepturi restrînse;
- `exemplu.env`: adresa imaginii. Dacă folosești tunelul, tokenul lui stă separat, în `tunel.token`, doar pe server.

### În Cloudflare

Acum ai nevoie doar de înregistrarea DNS a subdomeniului, care există. Las-o „DNS only”: așa certificatul și verificarea de după publicare merg direct la server.

Cu tunel, în panoul tunelului, la rute, adaugi o aplicație publicată: hostname-ul public trimite la `http://web:8080`. Site-ul e public, deci nu îi pui politică Access. O pui doar pe o eventuală versiune de test.

### În GitHub

- `permissions:` minime; `packages: write` doar în jobul care publică.
- Mediul `production` cu aprobator obligatoriu. Pe planurile Free, Pro și Team, aprobarea există doar la repository-uri publice.
- Acțiunile externe fixate la un commit exact, nu la o etichetă.
- `main` protejat, cu CI obligatoriu.

## Varianta B, dacă ai nevoie de deploy imediat

1. În tunel adaugi o rută SSH: `ssh-deploy.DOMENIU` către `localhost:22`.
2. În Zero Trust creezi o aplicație Access pentru hostname.
3. Creezi un **service token**. Secretul se afișează o singură dată și expiră implicit după un an.
4. Politica trebuie să aibă acțiunea **Service Auth**. Cu altă acțiune, Cloudflare cere autentificare în browser, iar Actions nu poate răspunde.
5. În GitHub salvezi ID-ul, secretul și o cheie SSH dedicată. Cheia are voie să ruleze un singur script (`command="..."` în `authorized_keys`).
6. Workflow-ul se conectează astfel:

```
Host ssh-deploy.DOMENIU
  User deploy
  ProxyCommand cloudflared access ssh --hostname %h
```

`cloudflared` citește tokenul din `TUNNEL_SERVICE_TOKEN_ID` și `TUNNEL_SERVICE_TOKEN_SECRET`. Am văzut variabilele în codul sursă, dar nu am testat fluxul complet.

## Ce faci tu și ce pregătesc eu

- **Tu:** conturile, tokenurile, politicile Cloudflare și aprobările. Nu îmi trimite secrete în chat; le pui direct în GitHub sau în `tunel.token`, pe server.
- **Eu:** Dockerfile, compose, workflow-uri, scriptul de actualizare, timerul și instrucțiunile exacte pentru fiecare ecran.

## Surse

- [Cloudflare: service tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/service-credentials/service-tokens/)
- [Cloudflare: SSH prin tunel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/use-cases/ssh/ssh-cloudflared-authentication/)
- [Codul sursă cloudflared access](https://github.com/cloudflare/cloudflared/blob/master/cmd/cloudflared/access/cmd.go)

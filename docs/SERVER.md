# Instalarea pe server

Din 2 ianuarie 2027, `romania20.geo-spatial.org` merge prin [tunel Cloudflare](#pe-un-server-cu-tunel-cloudflare). Pașii de mai jos sînt pentru un server cu nginx, Docker și certbot; cei comuni sînt 1, 2 și timerul. Serverul își ia singur versiunea aprobată, iar GitHub nu primește acces la el.

```
vizitator ──443──> nginx ──127.0.0.1:5322──> container

timer, la 2 minute ─> actualizeaza.sh ─> imaginea „production” din GHCR
                                           ├─ aceeași: nu face nimic
                                           ├─ nouă și sănătoasă: rămîne pe site
                                           └─ nouă și defectă: revine la cea dinainte
```

Nimic de aici nu modifică celelalte site-uri sau containere. Singurul lucru comun este nginx, pe care îl verificăm înainte de fiecare reîncărcare.

## Înainte

În GitHub, în ordinea asta ([GITHUB.md](GITHUB.md)):

1. variabila `ADRESA` are valoarea `https://romania20.geo-spatial.org`;
2. CI-ul a trecut pe `main` **după** ce ai pus variabila;
3. imaginea din GHCR e publică;
4. ai pornit o dată „Publică pe site”. Va aștepta 10 minute și va eșua la verificarea adresei, fiindcă serverul nu are încă site-ul; eticheta e totuși mutată.

Pe server, portul 5322 trebuie să fie liber. Comanda nu trebuie să afișeze nimic:

```bash
ss -ltnH 'sport = :5322'
```

## 1. Copiază fișierele

```bash
git clone --depth 1 https://github.com/geospatialorg/romania20.git ~/romania20
```

```bash
cd ~/romania20/deploy/server
```

```bash
sudo install -d -m 755 /storage/apps/romania20
```

```bash
sudo install -m 644 compose.yml /storage/apps/romania20/
```

```bash
sudo install -m 755 actualizeaza.sh /storage/apps/romania20/
```

```bash
sudo install -m 600 exemplu.env /storage/apps/romania20/.env
```

```bash
sudo install -m 644 romania-delta20.service romania-delta20.timer /etc/systemd/system/
```

`.env` e deja completat. Folderul aparține lui `root`, fiindcă scriptul rulează ca `root`.

## 2. Pornește containerul

Prima instalare o faci de mînă, ca să vezi mesajele:

```bash
sudo /storage/apps/romania20/actualizeaza.sh
```

Trebuie să se termine cu `Pe site:` și codul commitului. Verifică de pe server:

```bash
python3 ~/romania20/deploy/verifica.py http://127.0.0.1:5322
```

Deocamdată harta se vede doar de pe server.

## 3. Obține certificatul

```bash
sudo certbot certonly --nginx -d romania20.geo-spatial.org --deploy-hook "systemctl reload nginx"
```

Certbot verifică domeniul prin nginx și pune certificatul în `/etc/letsencrypt`. Nu scrie configurația site-ului: o avem în proiect. Reînnoirea e automată, iar `--deploy-hook` face ca nginx să folosească certificatul nou.

## 4. Activează site-ul în nginx

```bash
sudo install -m 644 romania20.geo-spatial.org.conf /etc/nginx/sites-available/romania20.geo-spatial.org
```

```bash
sudo ln -s /etc/nginx/sites-available/romania20.geo-spatial.org /etc/nginx/sites-enabled/
```

```bash
sudo nginx -t
```

**Continuă doar dacă vezi `test is successful`.** Avertismentele despre alte site-uri existau și înainte. Dacă apare o eroare, celelalte site-uri merg în continuare, dar scoate legătura, ca nginx să poată reporni:

```bash
sudo rm /etc/nginx/sites-enabled/romania20.geo-spatial.org
```

Dacă e în regulă:

```bash
sudo systemctl reload nginx
```

## 5. Verifică și pornește actualizarea automată

De pe calculatorul tău, din folderul proiectului:

```bash
python3 deploy/verifica.py https://romania20.geo-spatial.org
```

Pe server:

```bash
sudo certbot renew --dry-run --cert-name romania20.geo-spatial.org
```

```bash
sudo systemctl daemon-reload
```

```bash
sudo systemctl enable --now romania-delta20.timer
```

Apoi rulezi din nou „Publică pe site” în GitHub. De data asta trebuie să se termine cu verde.

**Probează revenirea înainte de lansare:** publici un commit mai vechi, vezi că ajunge pe site, apoi publici din nou ultimul commit. Alege un commit la care `ADRESA` era deja pusă.

## În fiecare zi

| Vreau să | Comanda |
|---|---|
| văd ce s-a întîmplat | `journalctl -u romania-delta20.service -n 50` |
| văd cînd verifică din nou | `systemctl list-timers romania-delta20.timer` |
| actualizez acum | `sudo systemctl start romania-delta20.service` |
| opresc actualizările | `sudo systemctl stop romania-delta20.timer` (repornesc la restartul serverului) |
| văd cererile, fără adresele vizitatorilor | `sudo docker logs --tail 50 romania-delta20-web-1` |
| văd erorile dintre nginx și container | `sudo tail -n 50 /var/log/nginx/romania20.error.log` |
| scot site-ul de pe internet | `sudo rm /etc/nginx/sites-enabled/romania20.geo-spatial.org`, apoi `sudo nginx -t && sudo systemctl reload nginx` |

**O versiune respinsă** nu mai e încercată, ca site-ul să nu se întrerupă la fiecare 2 minute. Dacă vina a fost a serverului, de exemplu discul plin, o reîncerci astfel:

```bash
sudo rm /var/lib/romania-delta20/respinsa
```

**La actualizare** containerul se înlocuiește, deci site-ul lipsește cîteva secunde, iar vizitatorii văd „Revenim imediat”. Dacă versiunea nouă se blochează la pornire, poate lipsi pînă la un minut, cît durează pînă la revenire.

**Fișierele din `deploy/server`** nu se actualizează singure. Cînd se schimbă, rulezi `git -C ~/romania20 pull` și repeți instalarea lor: pasul 1 fără rîndul cu `exemplu.env`, apoi `sudo systemctl daemon-reload`. Pentru nginx, repeți prima comandă de la pasul 4, `sudo nginx -t` și reîncărcarea.

## Pe un server cu tunel Cloudflare

Aceleași fișiere merg și acolo; lipsesc doar pașii 3 și 4. Dacă folderul e altul, schimbă calea și în `romania-delta20.service`.

**Serverul are deja `cloudflared` ca serviciu:** în tunelul existent adaugi o aplicație publicată către `http://localhost:5322`.

**Nu are:** îl pornește `compose.yml`.

1. În Cloudflare Zero Trust creezi un tunel de tip Cloudflared. Din comanda afișată iei doar tokenul, șirul lung de la sfîrșit.
2. Creezi un fișier pe care îl poate citi doar `cloudflared` (utilizatorul 65532):

   ```bash
   sudo install -m 400 -o 65532 -g 65532 /dev/null /storage/apps/romania20/tunel.token
   ```

3. Lipești tokenul, apeși Enter, apoi Ctrl+D. Așa nu rămîne în istoricul comenzilor:

   ```bash
   sudo tee /storage/apps/romania20/tunel.token > /dev/null
   ```

4. În `.env` scoți `#` din fața lui `COMPOSE_PROFILES=tunel`.
5. În tunel adaugi o aplicație publicată către `http://web:8080`, fără politică Access, apoi pornești:

   ```bash
   sudo docker compose --project-directory /storage/apps/romania20 up -d --wait cloudflared
   ```

Un tunel trebuie să aibă un singur fel de `cloudflared` pornit. Dacă ai rulat și comanda `docker run` afișată de Cloudflare, oprește acel container: nu e în rețeaua hărții și o parte din vizitatori primesc eroarea 502.

### Reguli în Cloudflare

În domeniu, la Rules → Overview → Create rule. Toate au condiția `http.host in {"romania20.geo-spatial.org"}`, ca să nu schimbe celelalte site-uri:

| Tipul regulii | Ce setezi | De ce |
|---|---|---|
| Configuration Rule | Email Obfuscation **Off**, Browser Integrity Check **Off** | altfel Cloudflare modifică paginile și respinge programele Python, inclusiv `verifica.py` |
| Redirect Rule | la condiție adaugi `and not ssl`; Dynamic, 301, `concat("https://", http.host, http.request.uri.path)`, cu Preserve query string | `http` duce la `https` |
| Response Header Transform Rule | Set static, `Strict-Transport-Security`: `max-age=15552000` | HSTS, pus altfel de nginx |

### Mutarea unei adrese pe tunel

Probează întîi pe un subdomeniu temporar. Apoi completezi aplicația publicată pentru adresa adevărată, notezi înregistrarea A din DNS, o ștergi și salvezi imediat aplicația: Cloudflare creează singur înregistrarea CNAME. Ca să te întorci, pui la loc înregistrarea A.

Serverul are nevoie de conexiuni spre exterior pe 7844, TCP și UDP. Versiunea `cloudflared` e fixată în `compose.yml` și nu se actualizează singură.

## Ce am probat

Local, cu fișierele de acum:

- configurația nginx, cu HTTPS și un certificat de probă: toate verificările din `deploy/verifica.py`, redirecționarea și pagina „Revenim imediat”;
- `actualizeaza.sh` cu noul `compose.yml`: instalarea și revenirea după o versiune defectă.

Mai devreme, pe un Ubuntu 24.04 simulat, cu systemd, Docker 29 și un registru local, în folderul `/opt/romania-delta20`:

- instalarea, actualizarea și revenirea cerută din GitHub;
- o imagine care nu pornește și una care servește altă versiune: în ambele cazuri, site-ul a revenit singur;
- registrul căzut, containerul oprit și repornirea serverului;
- timerul și ambele variante pentru un `cloudflared` existent, fără tunelul propriu-zis.

Pe serverul real, la instalarea din 1 ianuarie 2027: descărcarea din GHCR, certificatul și proba de reînnoire, nginx 1.18, timerul și toate verificările pe adresa publică.

Pe mașina cu tunel, din 2 ianuarie 2027, cu Ubuntu 26.04: instalarea, timerul, tunelul, cele trei reguli, mutarea adresei, o publicare din GitHub și revenirea la versiunea dinainte, cu toate verificările pe adresa publică.

**Nu am probat** pe serverul real revenirea automată după o versiune care nu pornește; a mers doar pe serverul simulat.

## Surse

- [Certbot: modulul nginx și `certonly`](https://eff-certbot.readthedocs.io/en/stable/using.html)
- [Cloudflare: parametrii tunelului](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/run-parameters/)
- [Cloudflare: tunelul și firewall-ul](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/tunnel-with-firewall/)

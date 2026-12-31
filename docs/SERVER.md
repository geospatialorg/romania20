# Instalarea pe server

Serverul își ia singur versiunea aprobată. Nu are niciun port deschis, iar GitHub nu primește acces la el.

```
timer, la 2 minute ─> actualizeaza.sh ─> imaginea „production” din GHCR
                                           ├─ aceeași: nu face nimic
                                           ├─ nouă și sănătoasă: rămîne pe site
                                           └─ nouă și defectă: revine la cea dinainte
```

## Înainte

- Linux pe 64 de biți Intel/AMD (`uname -m` arată `x86_64`). CI-ul nu construiește imagini pentru ARM.
- systemd, Docker Engine și `docker compose` 2.x. `docker compose version` trebuie să răspundă.
- Conexiuni permise spre exterior: 443 pentru GHCR, 7844 TCP și UDP pentru tunel. Spre interior, niciuna.
- În GitHub: CI-ul a rulat pe `main`, imaginea e publică și ai pornit o dată „Publică pe site” ([GITHUB.md](GITHUB.md)). Prima publicare va eșua la verificarea adresei, fiindcă serverul nu există încă; eticheta e totuși mutată.

**Rulează deja un `cloudflared` pe server?** Verifică:

```bash
docker ps --format '{{.Names}} {{.Image}}' | grep cloudflared; systemctl is-active cloudflared
```

Dacă da, sari peste pasul 3 și urmează [varianta cu tunelul existent](#dacă-ai-deja-un-cloudflared).

## 1. Copiază fișierele

Înlocuiește `PROPRIETAR` cu numele contului sau al organizației:

```bash
git clone --depth 1 https://github.com/PROPRIETAR/romania-delta20.git ~/romania-delta20
```

```bash
cd ~/romania-delta20/deploy/server
```

```bash
sudo install -d -m 755 /opt/romania-delta20
```

```bash
sudo install -m 644 compose.yml /opt/romania-delta20/
```

```bash
sudo install -m 755 actualizeaza.sh /opt/romania-delta20/
```

```bash
sudo install -m 600 exemplu.env /opt/romania-delta20/.env
```

```bash
sudo install -m 644 romania-delta20.service romania-delta20.timer /etc/systemd/system/
```

## 2. Completează adresa imaginii

```bash
sudo nano /opt/romania-delta20/.env
```

La `IMAGINE` scrii adresa din GHCR, **cu litere mici** și fără etichetă.

## 3. Creează tunelul

1. În Cloudflare Zero Trust creezi un tunel nou, de tip Cloudflared. Panoul îți arată o comandă de instalare; din ea ai nevoie doar de token, șirul lung de la sfîrșit. Nu rula comanda.
2. Pregătești un fișier pe care îl poate citi doar `cloudflared` (utilizatorul 65532 din imaginea lui):

   ```bash
   sudo install -m 400 -o 65532 -g 65532 /dev/null /opt/romania-delta20/tunel.token
   ```

3. Rulezi comanda de mai jos, lipești tokenul, apeși Enter, apoi Ctrl+D. Așa nu rămîne în istoricul comenzilor.

   ```bash
   sudo tee /opt/romania-delta20/tunel.token > /dev/null
   ```

4. În tunel adaugi o aplicație publicată: hostname-ul public, tip `HTTP`, adresa `web:8080`. Fără politică Access, fiindcă site-ul e public.

Cine are tokenul poate porni tunelul în numele tău. Nu îl pune în git, în chat sau în e-mail. Dacă scapă, îl înlocuiești din panoul Cloudflare.

## 4. Pornește

Prima instalare o faci de mînă, ca să vezi mesajele:

```bash
sudo /opt/romania-delta20/actualizeaza.sh
```

Trebuie să se termine cu `Pe site:` și codul commitului. Apoi pornești tunelul (sari peste, dacă îl folosești pe cel existent):

```bash
sudo docker compose --project-directory /opt/romania-delta20 up -d --wait cloudflared
```

Și timerul:

```bash
sudo systemctl daemon-reload
```

```bash
sudo systemctl enable --now romania-delta20.timer
```

## 5. Verifică

De pe calculatorul tău, din folderul proiectului, cu adresa reală:

```bash
python3 deploy/verifica.py https://ADRESA
```

Apoi rulezi din nou „Publică pe site” în GitHub. De data asta trebuie să se termine cu verde.

**Probează revenirea înainte de lansare:** publici un commit mai vechi, vezi că ajunge pe site, apoi publici din nou ultimul commit.

## Dacă ai deja un cloudflared

Șterge rîndul `COMPOSE_PROFILES=tunel` din `.env`. Apoi, după cum rulează:

**Direct pe server, ca serviciu.** Creează `/opt/romania-delta20/compose.override.yml`, care deschide portul doar pentru server:

```yaml
services:
  web:
    ports: ["127.0.0.1:5322:8080"]
```

În tunelul existent adaugi o aplicație publicată către `localhost:5322`.

**În Docker.** Află rețeaua lui cu `docker network ls`, apoi creează `/opt/romania-delta20/compose.override.yml`:

```yaml
services:
  web:
    networks:
      default:
      tunel: { aliases: [romania-delta20] }
networks:
  tunel: { external: true, name: NUMELE_RETELEI }
```

În tunel, adresa este `romania-delta20:8080`.

## În fiecare zi

| Vreau să | Comanda |
|---|---|
| văd ce s-a întîmplat | `journalctl -u romania-delta20.service -n 50` |
| văd cînd verifică din nou | `systemctl list-timers romania-delta20.timer` |
| actualizez acum | `sudo systemctl start romania-delta20.service` |
| opresc actualizările | `sudo systemctl stop romania-delta20.timer` (repornesc la restartul serverului) |
| văd jurnalul site-ului | `sudo docker logs --tail 50 romania-delta20-web-1` |

**O versiune respinsă** nu mai e încercată, ca site-ul să nu se întrerupă la fiecare 2 minute. Dacă vina a fost a serverului, de exemplu discul plin, o reîncerci astfel:

```bash
sudo rm /var/lib/romania-delta20/respinsa
```

**La actualizare** containerul se înlocuiește, deci site-ul lipsește cîteva secunde. Dacă versiunea nouă se blochează la pornire, poate lipsi pînă la un minut, cît durează pînă la revenire.

**Fișierele din `deploy/server`** nu se actualizează singure. Cînd se schimbă, repeți pasul 1, fără rîndul cu `exemplu.env`, apoi `sudo systemctl daemon-reload`.

**`cloudflared`** are versiunea fixată în `compose.yml` și nu se actualizează singur. Cînd apare una nouă, schimbi eticheta și digestul în proiect, repeți pasul 1 și comanda care pornește tunelul.

## Ce am probat

Pe un Ubuntu 24.04 simulat, cu systemd, Docker 29 și un registru local:

- instalarea, actualizarea și revenirea cerută din GitHub;
- o imagine care nu pornește și una care servește altă versiune: în ambele cazuri, site-ul a revenit singur;
- registrul căzut, containerul oprit și repornirea serverului;
- timerul și ambele variante pentru un `cloudflared` existent, fără tunelul propriu-zis.

**Nu am probat:** un tunel Cloudflare real și descărcarea din GHCR. Se verifică la instalare.

## Surse

- [Cloudflare: parametrii tunelului](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/run-parameters/)
- [Cloudflare: tunelul și firewall-ul](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/tunnel-with-firewall/)

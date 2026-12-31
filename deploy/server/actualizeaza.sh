#!/usr/bin/env bash
# Preia imaginea cu eticheta „production”. Dacă nu pornește bine, revine singur la cea dinainte.
# Rulat de romania-delta20.timer; se poate rula și de mînă. Nu atinge alte containere sau imagini.
set -Eeuo pipefail
cd "$(dirname "$(readlink -f "$0")")"

stare=${STATE_DIRECTORY:-/var/lib/romania-delta20}
mkdir -p "$stare"
exec 9> "$stare/blocaj"
flock -n 9 || { echo "Altă actualizare este în curs."; exit 0; }

imagine=$(sed -n 's/^IMAGINE=//p' .env)
[[ "$imagine" =~ ^[a-z0-9./:_-]+$ ]] || { echo "IMAGINE lipsește din .env sau nu e scrisă cu litere mici."; exit 1; }

id() { docker image inspect -f '{{.Id}}' "$imagine:$1" 2> /dev/null || true; }
versiune() { docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$1"; }
# containerul e sănătos și servește chiar versiunea din imagine
porneste() {
  docker compose up -d --wait --wait-timeout 60 web 2>&1 | tail -n 3 || return 1
  local servit
  servit=$(docker compose exec -T web wget -q -O - http://127.0.0.1:8080/version.json) || return 1
  [[ "$servit" == *"\"$(versiune "$imagine:activ")\""* ]] || { echo "Containerul servește altă versiune: $servit"; return 1; }
}

docker pull -q "$imagine:production" > /dev/null || { echo "Imaginea nu a putut fi descărcată. Site-ul rămîne cum e."; exit 1; }
nou=$(id production)
activ=$(id activ)

if [[ "$nou" == "$activ" ]]; then
  [[ -n "$(docker compose ps -q --status running web)" ]] && exit 0
  echo "Containerul e oprit. Îl pornesc."
  porneste
  exit
fi
[[ "$nou" == "$(cat "$stare/respinsa" 2> /dev/null || true)" ]] && exit 0 # a eșuat deja; așteptăm altă versiune

echo "Versiune nouă: $(versiune "$nou")"
docker tag "$nou" "$imagine:activ"
if porneste; then
  rm -f "$stare/respinsa"
  vechi=$(id anterior)
  if [[ -n "$activ" ]]; then
    docker tag "$activ" "$imagine:anterior"
    # păstrăm doar versiunea activă și pe cea dinainte
    [[ -z "$vechi" || "$vechi" == "$activ" || "$vechi" == "$nou" ]] || docker image rm "$vechi" > /dev/null || true
  fi
  echo "Pe site: $(versiune "$nou")"
  exit 0
fi

echo "$nou" > "$stare/respinsa"
docker compose logs --no-log-prefix --tail 20 web || true
if [[ -z "$activ" ]]; then echo "Prima versiune nu a pornit."; exit 1; fi
echo "Versiunea nouă nu a pornit. Revin la $(versiune "$activ")."
docker tag "$activ" "$imagine:activ"
porneste || { echo "Nici versiunea veche nu pornește. E nevoie de intervenție."; exit 2; }
echo "Site-ul merge din nou cu versiunea veche."
exit 1

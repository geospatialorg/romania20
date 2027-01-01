# syntax=docker/dockerfile:1
# Imaginile de bază sînt fixate la digest, ca aceeași sursă să dea mereu același rezultat.

FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS constructie
WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --ignore-scripts --no-audit --no-fund
COPY web/ ./
ARG ADRESA=
RUN npm run build
# comprimăm o singură dată, aici; PMTiles și WebP rămîn cum sînt
RUN find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.json' -o -name '*.geojson' -o -name '*.md' -o -name '*.txt' \) -size +1k -exec gzip -9 -k {} +
ARG VERSIUNE=local
RUN printf '{"versiune":"%s"}\n' "$VERSIUNE" > dist/version.json

FROM nginxinc/nginx-unprivileged:1.30.6-alpine-slim@sha256:5d8bb9437d74a600ec5dbf90c035451c724dc33eac8d3a71078f6f8612c345f6
ARG VERSIUNE=local
LABEL org.opencontainers.image.title="România Δ20" org.opencontainers.image.revision="$VERSIUNE"
COPY deploy/nginx.conf /etc/nginx/nginx.conf
COPY --from=constructie /app/dist /usr/share/nginx/html
USER 101
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --start-interval=1s CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
# fără scripturile de pornire ale imaginii: ele vor să scrie în /etc, care e doar pentru citire
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]

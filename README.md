# FitCorner 40+ — Amazon-ready

Tienda afiliada para productos de mini gimnasio en casa, enfocada en personas 40+ y espacios pequeños.

## 1) Vista rápida sin instalar nada

Abre directamente:

```txt
ABRIR_AQUI_PREVIEW.html
```

Esta vista usa productos de prueba y enlaces de búsqueda con `TU-TAG-21`.

## 2) Modo servidor Node para Amazon

```bash
npm install
cp .env.example .env
npm start
```

Abre:

```txt
http://localhost:3000
```

## 3) Configurar Amazon Afiliados

Edita `.env`:

```txt
AMAZON_ASSOCIATE_TAG=tu-tag-real-21
AMAZON_API_MODE=mock
```

Con `mock`, la tienda funciona con `data/products.json` y enlaces de Amazon con tu tag.

Cuando tengas Creators API:

```txt
AMAZON_API_MODE=creators
AMAZON_CREATORS_BASE_URL=...
AMAZON_CREATORS_TOKEN=...
AMAZON_CREATORS_SEARCH_PATH=/search
AMAZON_CREATORS_ITEMS_PATH=/items
```

IMPORTANTE: las claves van solo en `.env`, nunca en HTML ni JS público.

## 4) Sincronizar productos

Automático según `SYNC_SCHEDULE` o manual:

```bash
curl -X POST "http://localhost:3000/api/sync" \
  -H "x-admin-token: cambia-esto-por-un-token-largo"
```

También puedes lanzar:

```bash
npm run sync
```

## 5) Categorías SEO

Edita:

```txt
data/categories.json
```

Para añadir keywords como:

- mejores cintas de correr plegables
- bandas elásticas calidad precio
- mancuernas ajustables para casa
- kit gimnasio casa principiantes

## 6) Productos exactos por ASIN

Edita:

```txt
data/asins.json
```

Añade ASINs reales si quieres mantener productos concretos actualizados.

## 7) Avisos legales y Amazon

- No hacer scraping.
- No inventar precios, disponibilidad ni descuentos reales.
- Si muestras precios o disponibilidad procedentes de Amazon API, incluye fecha/hora de actualización y disclaimer.
- Revisa las condiciones actuales de Amazon Associates y Creators API antes de producción.
- El usuario compra en Amazon; Amazon gestiona precio final, disponibilidad, envío y atención al cliente.

## 8) Archivos principales

```txt
public/index.html
public/styles.css
public/app.js
server.js
src/amazonCreatorsApi.js
src/sync.js
src/normalize.js
data/products.json
data/categories.json
data/asins.json
.env.example
```

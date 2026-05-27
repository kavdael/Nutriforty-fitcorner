require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const { readJson } = require('./src/storage');
const { syncProducts } = require('./src/sync');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = __dirname;
const DATA_PRODUCTS = path.join(ROOT, 'data', 'products.json');
const DATA_CATEGORIES = path.join(ROOT, 'data', 'categories.json');

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(ROOT, 'public')));
app.use('/assets', express.static(path.join(ROOT, 'public', 'assets')));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    shop: 'FitCorner 40+',
    mode: process.env.AMAZON_API_MODE || 'mock',
    marketplace: process.env.AMAZON_MARKETPLACE || 'amazon.es',
    has_associate_tag: Boolean(process.env.AMAZON_ASSOCIATE_TAG && !String(process.env.AMAZON_ASSOCIATE_TAG).includes('TU-TAG')),
    synced_from: 'data/products.json'
  });
});

app.get('/api/categories', async (_req, res) => {
  res.json(await readJson(DATA_CATEGORIES, []));
});

app.get('/api/products', async (req, res) => {
  const products = await readJson(DATA_PRODUCTS, []);
  const category = String(req.query.category || '').trim().toLowerCase();
  const q = String(req.query.q || '').trim().toLowerCase();
  const goal = String(req.query.goal || '').trim().toLowerCase();

  let filtered = products;

  if (category) {
    filtered = filtered.filter((p) => String(p.category_slug || p.category || '').toLowerCase() === category);
  }

  if (goal) {
    filtered = filtered.filter((p) => String(p.goal || '').toLowerCase().includes(goal));
  }

  if (q) {
    filtered = filtered.filter((p) => {
      const haystack = `${p.title || ''} ${p.brand || ''} ${p.category || ''} ${p.keyword || ''} ${p.goal || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }

  res.json({
    count: filtered.length,
    updated_at: products[0]?.last_checked || null,
    products: filtered
  });
});

app.get('/api/products/:asin', async (req, res) => {
  const products = await readJson(DATA_PRODUCTS, []);
  const product = products.find((p) => String(p.asin).toLowerCase() === String(req.params.asin).toLowerCase());
  if (!product) return res.status(404).json({ ok: false, error: 'Producto no encontrado' });
  res.json({ ok: true, product });
});

app.post('/api/sync', async (req, res) => {
  const token = req.headers['x-admin-token'];
  if (!process.env.ADMIN_SYNC_TOKEN || token !== process.env.ADMIN_SYNC_TOKEN) {
    return res.status(401).json({ ok: false, error: 'Unauthorized sync request' });
  }

  try {
    const result = await syncProducts();
    res.json({ ok: true, ...result });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(ROOT, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`FitCorner 40+ Amazon-ready running on http://localhost:${PORT}`);

  const schedule = process.env.SYNC_SCHEDULE || '0 */6 * * *';
  if (cron.validate(schedule)) {
    cron.schedule(schedule, async () => {
      try {
        const result = await syncProducts();
        console.log('Automatic sync completed:', result);
      } catch (error) {
        console.error('Automatic sync failed:', error.message);
      }
    });
    console.log(`Automatic sync active: ${schedule}`);
  }

  if (String(process.env.SYNC_ON_START || 'false').toLowerCase() === 'true') {
    syncProducts()
      .then((result) => console.log('Initial sync completed:', result))
      .catch((error) => console.error('Initial sync failed:', error.message));
  }
});

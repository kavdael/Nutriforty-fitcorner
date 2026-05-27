const state = { products: [], category: '', q: '', sort: 'featured' };
const els = {
  grid: document.getElementById('productGrid'),
  status: document.getElementById('status'),
  search: document.getElementById('searchInput'),
  category: document.getElementById('categorySelect'),
  sort: document.getElementById('sortSelect'),
  health: document.getElementById('apiHealth')
};

init();

async function init() {
  const params = new URLSearchParams(location.search);
  state.category = params.get('category') || '';
  state.q = params.get('q') || '';
  if (els.search) els.search.value = state.q;
  if (els.category) els.category.value = state.category;

  await loadHealth();
  await loadProducts();
  wireEvents();
}

async function loadHealth() {
  if (!els.health) return;
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    els.health.innerHTML = `<strong>Modo:</strong> ${escapeHtml(data.mode)} · <strong>Marketplace:</strong> ${escapeHtml(data.marketplace)} · <strong>Tag real:</strong> ${data.has_associate_tag ? 'sí' : 'pendiente'}`;
  } catch (_error) {
    els.health.textContent = 'Modo preview: abre con servidor Node para conectar Amazon.';
  }
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    if (!res.ok) throw new Error('No se pudo cargar /api/products');
    const data = await res.json();
    state.products = data.products || [];
    render();
  } catch (error) {
    if (window.__PREVIEW_PRODUCTS__) {
      state.products = window.__PREVIEW_PRODUCTS__;
      render();
    } else if (els.status) {
      els.status.textContent = 'No se pudo cargar el catálogo. Ejecuta npm install y npm start, o abre el archivo ABRIR_AQUI_PREVIEW.html.';
    }
  }
}

function wireEvents() {
  els.search?.addEventListener('input', () => { state.q = els.search.value.trim().toLowerCase(); render(); });
  els.category?.addEventListener('change', () => { state.category = els.category.value; render(); });
  els.sort?.addEventListener('change', () => { state.sort = els.sort.value; render(); });
  document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
    state.category = btn.dataset.filter;
    if (els.category) els.category.value = state.category;
    render();
  }));
}

function render() {
  if (!els.grid) return;
  let filtered = state.products.filter((p) => {
    const categoryOk = !state.category || String(p.category_slug || p.category).toLowerCase() === state.category;
    const haystack = `${p.title || ''} ${p.brand || ''} ${p.category || ''} ${p.keyword || ''} ${p.goal || ''}`.toLowerCase();
    const queryOk = !state.q || haystack.includes(state.q);
    return categoryOk && queryOk;
  });

  if (state.sort === 'rating') filtered = filtered.sort((a,b)=>(b.rating||0)-(a.rating||0));
  if (state.sort === 'reviews') filtered = filtered.sort((a,b)=>(b.review_count||0)-(a.review_count||0));
  if (state.sort === 'category') filtered = filtered.sort((a,b)=>String(a.category).localeCompare(String(b.category)));

  if (els.status) els.status.textContent = filtered.length
    ? `${filtered.length} productos preparados para Amazon Afiliados.`
    : 'No hay productos para este filtro.';

  els.grid.innerHTML = filtered.map(productCard).join('');
}

function productCard(p) {
  const title = escapeHtml(p.title || 'Producto Amazon');
  let imageValue = p.image_url || '/assets/mock-1.svg';
  if (location.protocol === 'file:' && String(imageValue).startsWith('/assets/')) imageValue = 'public' + imageValue;
  const image = escapeAttribute(imageValue);
  const url = escapeAttribute(p.affiliate_url || p.product_url || '#');
  const price = escapeHtml(p.price || 'Consultar precio en Amazon');
  const category = escapeHtml(p.category || 'Amazon');
  const badge = escapeHtml(p.badge || 'Recomendado');
  const availability = escapeHtml(p.availability || 'Consultar disponibilidad en Amazon');
  const updated = p.last_checked ? new Date(p.last_checked).toLocaleString('es-ES') : '';
  const rating = p.rating ? `★ ${Number(p.rating).toFixed(1)} · ${Number(p.review_count || 0)} opiniones` : 'Valoración en Amazon';

  return `<article class="product">
    <a class="product-media" href="${url}" target="_blank" rel="nofollow sponsored noopener">
      <span class="tag">${badge}</span><img src="${image}" alt="${title}" loading="lazy">
    </a>
    <div class="product-body">
      <span class="kicker">${category}</span>
      <h3>${title}</h3>
      <div class="facts"><span>${escapeHtml(p.space || 'Poco espacio')}</span><span>${escapeHtml(p.level || '40+')}</span><span>${escapeHtml(p.goal || 'Entrenar en casa')}</span></div>
      <div class="rating">${escapeHtml(rating)}</div>
      <div class="price">${price}</div>
      <div class="mini">${availability}${updated ? ` · Datos: ${escapeHtml(updated)}` : ''}</div>
      <div class="actions"><a class="btn light" href="${location.protocol === 'file:' ? '#' : '/api/products/' + escapeAttribute(p.asin || '')}" target="_blank">Datos</a><a class="btn primary" href="${url}" target="_blank" rel="nofollow sponsored noopener">Ver en Amazon</a></div>
      <p class="mini">Enlace afiliado. Precio final y disponibilidad se confirman en Amazon.</p>
    </div>
  </article>`;
}

function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#039;','"':'&quot;'}[char])); }
function escapeAttribute(value) { return escapeHtml(value).replace(/`/g, '&#096;'); }

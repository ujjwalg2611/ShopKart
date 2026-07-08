/* ============================================================
   ShopKart — Product Card Component
============================================================ */

function productCardHtml(p) {
  const disc = discountPercent(p.price, p.mrp);
  const img = (p.images && p.images[0]) || 'https://via.placeholder.com/200?text=No+Image';
  const isWishlisted = store.wishlist?.includes(p._id);
  return `
  <div class="product-card" data-id="${p._id}" onclick="if(!event.target.closest('.add-to-cart-btn') && !event.target.closest('.product-wishlist-btn')) navigateTo('product.html?id=${p._id}')">
    <div class="product-img-wrap">
      <img src="${img}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.src='https://via.placeholder.com/200?text=No+Image'">
      <button class="product-wishlist-btn ${isWishlisted ? 'active' : ''}" data-id="${p._id}" title="Add to wishlist">${isWishlisted ? '♥' : '♡'}</button>
    </div>
    <div class="product-brand">${escapeHtml(p.brand)}</div>
    <div class="product-name">${escapeHtml(p.name)}</div>
    ${p.rating >= 4.5 ? `<div class="assured-badge">ShopKart Assured</div>` : ''}
    ${p.rating > 0 ? `
    <div class="product-rating">
      <span class="rating-badge">${p.rating.toFixed(1)} ★</span>
      <span class="rating-count">(${p.numReviews})</span>
    </div>` : ''}
    <div class="product-price">
      <span class="price-current">${formatPrice(p.price)}</span>
      ${p.mrp > p.price ? `<span class="price-mrp">${formatPrice(p.mrp)}</span><span class="price-discount">${disc}% off</span>` : ''}
    </div>
    ${p.stock === 0 ? '<div class="text-danger fw-600 mt-8">Out of Stock</div>' : `
    <button class="add-to-cart-btn" data-id="${p._id}">
      <span>🛒</span> Add to Cart
    </button>`}
  </div>`;
}

function bindProductCardEvents(container) {
  container.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      addToCart(btn.dataset.id, 1);
    });
  });
  container.querySelectorAll('.product-wishlist-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!store.isLoggedIn()) {
        showToast('Please login to add to wishlist', 'warning');
        setTimeout(() => navigateTo('login.html'), 1000);
        return;
      }
      const id = btn.dataset.id;
      try {
        if (btn.classList.contains('active')) {
          await api.delete(`/wishlist/${id}`);
          btn.classList.remove('active');
          btn.textContent = '♡';
          showToast('Removed from wishlist', 'info');
        } else {
          await api.post('/wishlist', { productId: id });
          btn.classList.add('active');
          btn.textContent = '♥';
          showToast('Added to wishlist', 'success');
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

function renderProductCards(container, products) {
  if (!container) return;
  if (products.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">📦</div><h2>No products found</h2><p>Try adjusting your search or filters</p></div>`;
    return;
  }
  container.innerHTML = products.map(productCardHtml).join('');
  bindProductCardEvents(container);
}

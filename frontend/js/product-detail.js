/* ============================================================
   ShopKart — Product Detail Page
============================================================ */

let currentProduct = null;
let selectedVariant = '';
let selectedQty = 1;
let currentImgIndex = 0;

async function loadProductDetail() {
  const id = getQueryParam('id');
  const root = document.getElementById('productDetailRoot');
  if (!id) {
    root.innerHTML = `<div class="empty-state"><div class="empty-icon">❓</div><h2>Product not found</h2><a href="index.html" class="empty-cta">Go Home</a></div>`;
    return;
  }
  try {
    const data = await api.get(`/products/${id}`);
    currentProduct = data.product;
    document.getElementById('pageTitle').textContent = `${currentProduct.name} — ShopKart`;
    addRecentlyViewed(currentProduct);
    renderProductDetail();
    loadSimilarProducts();
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h2>Could not load product</h2><p>${escapeHtml(err.message)}</p><a href="index.html" class="empty-cta">Go Home</a></div>`;
  }
}

function renderProductDetail() {
  const p = currentProduct;
  const disc = discountPercent(p.price, p.mrp);
  const root = document.getElementById('productDetailRoot');

  const variantTypes = [...new Set((p.variants || []).map(v => v.type))];

  root.innerHTML = `
  <div class="detail-layout">
    <div class="detail-gallery">
      <div class="gallery-main" id="galleryMain">
        <img src="${p.images[0] || ''}" alt="${escapeHtml(p.name)}" id="mainImage" onerror="this.src='https://via.placeholder.com/400?text=No+Image'">
      </div>
      <div class="gallery-thumbs" id="galleryThumbs">
        ${p.images.map((img, i) => `<img src="${img}" class="gallery-thumb ${i === 0 ? 'active' : ''}" data-i="${i}" onerror="this.style.display='none'">`).join('')}
      </div>
      <div class="detail-ctas mt-16">
        <button class="btn-add-cart" id="addCartBtn">🛒 Add to Cart</button>
        <button class="btn-buy-now" id="buyNowBtn">⚡ Buy Now</button>
      </div>
    </div>

    <div class="detail-info">
      <div class="detail-brand">${escapeHtml(p.brand)}</div>
      <h1 class="detail-name">${escapeHtml(p.name)}</h1>
      ${p.rating >= 4.5 ? `<div class="assured-badge mt-8" style="margin-bottom:8px">ShopKart Assured</div>` : ''}
      <div class="detail-rating">
        ${p.rating > 0 ? `<span class="rating-badge">${p.rating.toFixed(1)} ★</span>` : ''}
        <span class="rating-count">${p.numReviews} Ratings & Reviews</span>
      </div>

      <div class="detail-price-section">
        <span class="detail-price">${formatPrice(p.price)}</span>
        ${p.mrp > p.price ? `<span class="detail-mrp">${formatPrice(p.mrp)}</span><span class="detail-discount">${disc}% off</span>` : ''}
      </div>

      ${variantTypes.map(type => `
        <div class="variant-section">
          <div class="variant-label">${type.charAt(0).toUpperCase() + type.slice(1)}: <strong id="selected-${type}">—</strong></div>
          <div class="variant-options" data-type="${type}">
            ${p.variants.filter(v => v.type === type).map(v => `
              <button class="variant-btn ${v.stock === 0 ? 'out-of-stock' : ''}" data-type="${type}" data-value="${v.value}" ${v.stock === 0 ? 'disabled' : ''}>${v.value}</button>
            `).join('')}
          </div>
        </div>
      `).join('')}

      <div class="qty-selector">
        <button class="qty-btn" id="qtyMinus">−</button>
        <span class="qty-display" id="qtyDisplay">1</span>
        <button class="qty-btn" id="qtyPlus">+</button>
      </div>

      <div class="pincode-section">
        <strong>Delivery</strong>
        <div class="pincode-input-wrap">
          <input type="text" class="pincode-input" id="pincodeInput" placeholder="Enter pincode" maxlength="6">
          <button class="pincode-check-btn" id="pincodeCheckBtn">Check</button>
        </div>
        <div class="pincode-result hidden" id="pincodeResult"></div>
      </div>

      ${p.highlights?.length ? `
      <div>
        <strong>Highlights</strong>
        <ul class="highlights-list mt-8">
          ${p.highlights.map(h => `<li>${escapeHtml(h)}</li>`).join('')}
        </ul>
      </div>` : ''}

      <div class="mt-16">
        <strong>Description</strong>
        <p class="mt-8" style="color:var(--text-secondary); line-height:1.6">${escapeHtml(p.description)}</p>
      </div>

      ${p.specs?.length ? `
      <div class="mt-16">
        <strong>Specifications</strong>
        <table class="specs-table mt-8">
          ${p.specs.map(s => `<tr><td>${escapeHtml(s.key)}</td><td>${escapeHtml(s.value)}</td></tr>`).join('')}
        </table>
      </div>` : ''}
    </div>
  </div>

  <div class="reviews-section">
    <h2>Ratings & Reviews</h2>
    <div class="rating-breakdown mt-16" id="ratingBreakdown"></div>
    <div class="flex" style="justify-content:space-between;align-items:center;margin:16px 0">
      <h3>Customer Reviews</h3>
      <button class="admin-btn admin-btn-primary" id="writeReviewBtn">✎ Write a Review</button>
    </div>
    <div id="reviewsList"></div>
  </div>

  <div class="section mt-16" id="similarSection" style="display:none">
    <div class="section-header">
      <div class="section-title">Similar <span>Products</span></div>
    </div>
    <div class="products-scroll" id="similarScroll"></div>
  </div>

  <!-- Review Modal -->
  <div class="modal-overlay" id="reviewModal">
    <div class="modal">
      <div class="modal-header">
        <span class="modal-title">Write a Review</span>
        <span class="modal-close" id="closeReviewModal">&times;</span>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label class="form-label">Your Rating</label>
          <div id="starRatingInput" style="font-size:28px;color:var(--warning);cursor:pointer;margin:8px 0">
            ${[1,2,3,4,5].map(i => `<span data-star="${i}">☆</span>`).join('')}
          </div>
        </div>
        <div class="form-group mt-16">
          <label class="form-label">Your Review</label>
          <textarea class="form-input" id="reviewComment" rows="4" placeholder="Share your experience with this product..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="admin-btn admin-btn-outline" id="cancelReviewBtn">Cancel</button>
        <button class="admin-btn admin-btn-primary" id="submitReviewBtn">Submit Review</button>
      </div>
    </div>
  </div>
  `;

  bindDetailEvents();
  renderRatingBreakdown();
  renderReviews();
}

function bindDetailEvents() {
  // Gallery
  document.querySelectorAll('.gallery-thumb').forEach(thumb => {
    thumb.addEventListener('click', () => {
      currentImgIndex = Number(thumb.dataset.i);
      document.getElementById('mainImage').src = currentProduct.images[currentImgIndex];
      document.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
      thumb.classList.add('active');
    });
  });

  // Zoom on hover (mouse move parallax-style zoom)
  const galleryMain = document.getElementById('galleryMain');
  const mainImg = document.getElementById('mainImage');
  galleryMain.addEventListener('mousemove', (e) => {
    const rect = galleryMain.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    mainImg.style.transformOrigin = `${x}% ${y}%`;
  });

  // Variants
  document.querySelectorAll('.variant-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const type = btn.dataset.type;
      document.querySelectorAll(`.variant-btn[data-type="${type}"]`).forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`selected-${type}`).textContent = btn.dataset.value;
      selectedVariant = btn.dataset.value;
    });
  });

  // Quantity
  document.getElementById('qtyMinus').addEventListener('click', () => {
    if (selectedQty > 1) { selectedQty--; document.getElementById('qtyDisplay').textContent = selectedQty; }
  });
  document.getElementById('qtyPlus').addEventListener('click', () => {
    if (selectedQty < (currentProduct.stock || 10)) { selectedQty++; document.getElementById('qtyDisplay').textContent = selectedQty; }
  });

  // Add to cart / Buy now
  document.getElementById('addCartBtn').addEventListener('click', async () => {
    const ok = await addToCart(currentProduct._id, selectedQty, selectedVariant);
    if (ok) updateCartBadge();
  });
  document.getElementById('buyNowBtn').addEventListener('click', async () => {
    if (!store.isLoggedIn()) { showToast('Please login to continue', 'warning'); setTimeout(() => navigateTo('login.html'), 1000); return; }
    const ok = await addToCart(currentProduct._id, selectedQty, selectedVariant, { silent: true });
    if (ok) navigateTo('checkout.html');
  });

  // Pincode check
  document.getElementById('pincodeCheckBtn').addEventListener('click', () => {
    const val = document.getElementById('pincodeInput').value.trim();
    const resultEl = document.getElementById('pincodeResult');
    if (!/^\d{6}$/.test(val)) {
      resultEl.textContent = 'Please enter a valid 6-digit pincode';
      resultEl.style.color = 'var(--danger)';
      resultEl.classList.remove('hidden');
      return;
    }
    const days = Math.floor(Math.random() * 4) + 2;
    const date = new Date();
    date.setDate(date.getDate() + days);
    resultEl.style.color = 'var(--success)';
    resultEl.textContent = `Delivery by ${formatDate(date)} • Free delivery available`;
    resultEl.classList.remove('hidden');
  });

  // Review modal
  const modal = document.getElementById('reviewModal');
  let selectedStars = 0;
  document.getElementById('writeReviewBtn').addEventListener('click', () => {
    if (!store.isLoggedIn()) { showToast('Please login to write a review', 'warning'); setTimeout(() => navigateTo('login.html'), 1000); return; }
    modal.classList.add('active');
  });
  document.getElementById('closeReviewModal').addEventListener('click', () => modal.classList.remove('active'));
  document.getElementById('cancelReviewBtn').addEventListener('click', () => modal.classList.remove('active'));

  document.querySelectorAll('#starRatingInput span').forEach(star => {
    star.addEventListener('click', () => {
      selectedStars = Number(star.dataset.star);
      document.querySelectorAll('#starRatingInput span').forEach((s, i) => {
        s.textContent = i < selectedStars ? '★' : '☆';
      });
    });
  });

  document.getElementById('submitReviewBtn').addEventListener('click', async () => {
    const comment = document.getElementById('reviewComment').value.trim();
    if (selectedStars === 0) { showToast('Please select a rating', 'error'); return; }
    if (!comment) { showToast('Please write a review comment', 'error'); return; }
    try {
      await api.post('/reviews', { productId: currentProduct._id, rating: selectedStars, comment });
      showToast('Review submitted successfully!', 'success');
      modal.classList.remove('active');
      loadProductDetail();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });
}

function renderRatingBreakdown() {
  const p = currentProduct;
  const breakdown = [5, 4, 3, 2, 1].map(star => p.reviews.filter(r => r.rating === star).length);
  const max = Math.max(...breakdown, 1);

  document.getElementById('ratingBreakdown').innerHTML = `
    <div class="rating-big">
      <div class="num">${p.rating.toFixed(1)}</div>
      <div class="stars-row">${starsHtml(p.rating)}</div>
      <div class="total">${p.numReviews} ratings</div>
    </div>
    <div class="rating-bars">
      ${[5,4,3,2,1].map((star, i) => `
        <div class="rating-bar-row">
          <span class="rating-bar-label">${star}★</span>
          <div class="rating-bar-track"><div class="rating-bar-fill" style="width:${(breakdown[i]/max)*100}%"></div></div>
          <span class="rating-bar-count">${breakdown[i]}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderReviews() {
  const p = currentProduct;
  const container = document.getElementById('reviewsList');
  if (p.reviews.length === 0) {
    container.innerHTML = `<p style="color:var(--text-secondary);padding:20px 0">No reviews yet. Be the first to review this product!</p>`;
    return;
  }
  container.innerHTML = p.reviews.slice().reverse().map(r => `
    <div class="review-card">
      <div class="review-header">
        <div class="review-avatar">${getInitials(r.name)}</div>
        <div>
          <div class="review-user">${escapeHtml(r.name)}</div>
          <div class="review-date">${starsHtml(r.rating)} · ${timeAgo(r.createdAt)}</div>
        </div>
      </div>
      <div class="review-comment">${escapeHtml(r.comment)}</div>
      <div class="review-helpful">
        <button class="helpful-btn" data-review-id="${r._id}">👍 Helpful (${r.helpful})</button>
      </div>
    </div>
  `).join('');

  container.querySelectorAll('.helpful-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!store.isLoggedIn()) { showToast('Please login to mark helpful', 'warning'); return; }
      try {
        const data = await api.post(`/reviews/${currentProduct._id}/${btn.dataset.reviewId}/helpful`);
        btn.textContent = `👍 Helpful (${data.helpful})`;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  });
}

async function loadSimilarProducts() {
  try {
    const data = await api.get(`/products?category=${encodeURIComponent(currentProduct.category)}&limit=8`);
    const similar = data.products.filter(p => p._id !== currentProduct._id);
    if (similar.length === 0) return;
    document.getElementById('similarSection').style.display = 'block';
    renderProductCards(document.getElementById('similarScroll'), similar);
  } catch (err) { console.error(err); }
}

document.addEventListener('DOMContentLoaded', () => {
  loadProductDetail();
  const socket = initSocket();
  if (socket) {
    socket.on('stockUpdate', (data) => {
      if (currentProduct && data.productId === currentProduct._id) {
        currentProduct.stock = data.stock;
        if (data.stock <= 5 && data.stock > 0) {
          showToast(`Only ${data.stock} left in stock!`, 'warning');
        }
      }
    });
  }
});

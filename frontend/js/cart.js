/* ============================================================
   ShopKart — Cart Page Logic
============================================================ */

let appliedCoupon = null;

async function loadCartPage() {
  const root = document.getElementById('cartRoot');
  if (!store.isLoggedIn()) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔒</div>
        <h2>Please login to view your cart</h2>
        <p>Sign in to see items you've added</p>
        <a href="login.html" class="empty-cta">Login</a>
      </div>`;
    return;
  }

  try {
    const data = await api.get('/cart');
    store.cart = data.cart;
    renderCart();
  } catch (err) {
    root.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h2>Could not load cart</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function calculateSummary() {
  const items = store.cart.items || [];
  const mrpTotal = items.reduce((acc, i) => acc + (i.product?.mrp || 0) * i.quantity, 0);
  const priceTotal = items.reduce((acc, i) => acc + (i.product?.price || i.price || 0) * i.quantity, 0);
  const productDiscount = mrpTotal - priceTotal;
  const couponDiscount = appliedCoupon?.discountAmount || 0;
  const afterDiscount = priceTotal - couponDiscount;
  const shipping = afterDiscount > 499 || afterDiscount === 0 ? 0 : 49;
  const total = afterDiscount + shipping;
  return { mrpTotal, priceTotal, productDiscount, couponDiscount, shipping, total, itemCount: items.length };
}

function renderCart() {
  const root = document.getElementById('cartRoot');
  const items = store.cart.items || [];

  if (items.length === 0) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🛒</div>
        <h2>Your cart is empty</h2>
        <p>Add items to get started</p>
        <a href="index.html" class="empty-cta">Shop Now</a>
      </div>`;
    return;
  }

  const summary = calculateSummary();

  root.innerHTML = `
  <div class="cart-layout">
    <div class="cart-items">
      <div style="background:white;padding:12px 16px;margin-bottom:8px;border-radius:4px;font-weight:600">
        My Cart (${summary.itemCount} item${summary.itemCount > 1 ? 's' : ''})
      </div>
      ${items.map(item => renderCartItem(item)).join('')}
    </div>
    <div class="price-summary">
      <div class="price-summary-header">Price Details</div>
      <div class="price-row"><span>Price (${summary.itemCount} items)</span><span>${formatPrice(summary.mrpTotal)}</span></div>
      <div class="price-row discount"><span>Discount</span><span>− ${formatPrice(summary.productDiscount)}</span></div>
      ${appliedCoupon ? `<div class="price-row discount"><span>Coupon (${appliedCoupon.code})</span><span>− ${formatPrice(summary.couponDiscount)}</span></div>` : ''}
      <div class="price-row"><span>Delivery Charges</span><span>${summary.shipping === 0 ? '<span class="text-success">FREE</span>' : formatPrice(summary.shipping)}</span></div>
      <div class="price-row total"><span>Total Amount</span><span>${formatPrice(summary.total)}</span></div>
      <div class="price-row savings">You will save ${formatPrice(summary.productDiscount + summary.couponDiscount)} on this order</div>

      <div class="coupon-section">
        <strong style="font-size:13px">Apply Coupon</strong>
        <div class="coupon-input-wrap">
          <input type="text" class="coupon-input" id="couponInput" placeholder="Enter coupon code" value="${appliedCoupon?.code || ''}">
          <button class="coupon-apply-btn" id="couponApplyBtn">${appliedCoupon ? 'Remove' : 'Apply'}</button>
        </div>
        <div class="coupon-result hidden" id="couponResult"></div>
        <div style="font-size:12px;color:var(--text-secondary);margin-top:6px">Try: WELCOME10, FLAT200, SAVE50</div>
      </div>

      <a href="checkout.html" class="place-order-btn">Place Order</a>
    </div>
  </div>
  `;

  bindCartEvents();
}

function renderCartItem(item) {
  const p = item.product;
  if (!p) return '';
  const disc = discountPercent(p.price, p.mrp);
  return `
  <div class="cart-item" data-item-id="${item._id}">
    <img src="${p.images?.[0] || ''}" class="cart-item-img" onclick="navigateTo('product.html?id=${p._id}')" onerror="this.src='https://via.placeholder.com/96?text=No+Image'">
    <div class="cart-item-info">
      <div class="cart-item-name" onclick="navigateTo('product.html?id=${p._id}')">${escapeHtml(p.name)}</div>
      <div class="cart-item-brand">${escapeHtml(p.brand)} ${item.variant ? `• ${escapeHtml(item.variant)}` : ''}</div>
      <div class="cart-item-price">
        ${formatPrice(p.price)}
        ${p.mrp > p.price ? `<span class="cart-item-mrp">${formatPrice(p.mrp)}</span><span class="cart-item-discount">${disc}% off</span>` : ''}
      </div>
      <div class="cart-item-actions">
        <div class="qty-selector" style="margin-bottom:0">
          <button class="qty-btn cart-qty-minus" data-id="${item._id}" data-qty="${item.quantity}">−</button>
          <span class="qty-display">${item.quantity}</span>
          <button class="qty-btn cart-qty-plus" data-id="${item._id}" data-qty="${item.quantity}" data-stock="${p.stock}">+</button>
        </div>
        <span class="remove-btn" data-id="${item._id}">🗑 Remove</span>
      </div>
    </div>
  </div>`;
}

function bindCartEvents() {
  document.querySelectorAll('.cart-qty-plus').forEach(btn => {
    btn.addEventListener('click', async () => {
      const newQty = Number(btn.dataset.qty) + 1;
      const stock = Number(btn.dataset.stock);
      if (newQty > stock) { showToast('Maximum stock reached', 'warning'); return; }
      await updateCartItem(btn.dataset.id, newQty);
    });
  });
  document.querySelectorAll('.cart-qty-minus').forEach(btn => {
    btn.addEventListener('click', async () => {
      const newQty = Number(btn.dataset.qty) - 1;
      await updateCartItem(btn.dataset.id, newQty);
    });
  });
  document.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        const data = await api.delete(`/cart/${btn.dataset.id}`);
        store.cart = data.cart;
        updateCartBadge();
        showToast('Item removed from cart', 'info');
        renderCart();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  const couponBtn = document.getElementById('couponApplyBtn');
  couponBtn.addEventListener('click', async () => {
    if (appliedCoupon) {
      appliedCoupon = null;
      renderCart();
      return;
    }
    const code = document.getElementById('couponInput').value.trim();
    if (!code) return;
    const resultEl = document.getElementById('couponResult');
    try {
      const summary = calculateSummary();
      const data = await api.post('/coupons/validate', { code, orderAmount: summary.priceTotal });
      appliedCoupon = data.coupon;
      resultEl.className = 'coupon-result success';
      resultEl.textContent = `Coupon applied! You saved ${formatPrice(data.coupon.discountAmount)}`;
      resultEl.classList.remove('hidden');
      showToast('Coupon applied successfully!', 'success');
      renderCart();
    } catch (err) {
      resultEl.className = 'coupon-result error';
      resultEl.textContent = err.message;
      resultEl.classList.remove('hidden');
    }
  });
}

async function updateCartItem(itemId, qty) {
  try {
    const data = await api.put(`/cart/${itemId}`, { quantity: qty });
    store.cart = data.cart;
    updateCartBadge();
    renderCart();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Store coupon for checkout page
function persistCouponForCheckout() {
  if (appliedCoupon) {
    sessionStorage.setItem('shopkart_coupon', JSON.stringify(appliedCoupon));
  } else {
    sessionStorage.removeItem('shopkart_coupon');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadCartPage();
});

// Persist coupon whenever place order clicked
document.addEventListener('click', (e) => {
  if (e.target.closest('.place-order-btn')) persistCouponForCheckout();
});

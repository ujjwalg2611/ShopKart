/* ============================================================
   ShopKart — Checkout Flow
============================================================ */

let checkoutStep = 1;
let selectedAddress = null;
let selectedPayment = 'UPI';
let checkoutCart = null;
let checkoutCoupon = JSON.parse(sessionStorage.getItem('shopkart_coupon') || 'null');

async function initCheckout() {
  if (!store.isLoggedIn()) {
    showToast('Please login to checkout', 'warning');
    setTimeout(() => navigateTo('login.html'), 1000);
    return;
  }
  try {
    const [cartData, userData] = await Promise.all([api.get('/cart'), api.get('/auth/me')]);
    checkoutCart = cartData.cart;
    store.user = userData.user;

    if (!checkoutCart.items || checkoutCart.items.length === 0) {
      document.querySelector('.checkout-layout').innerHTML = `
        <div class="empty-state" style="width:100%">
          <div class="empty-icon">🛒</div>
          <h2>Your cart is empty</h2>
          <a href="index.html" class="empty-cta">Shop Now</a>
        </div>`;
      return;
    }

    renderAddressStep();
    renderSummary();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function calcCheckoutSummary() {
  const items = checkoutCart.items || [];
  const itemsPrice = items.reduce((acc, i) => acc + (i.product?.price || 0) * i.quantity, 0);
  const couponDiscount = checkoutCoupon?.discountAmount || 0;
  const afterDiscount = itemsPrice - couponDiscount;
  const shipping = afterDiscount > 499 ? 0 : 49;
  const total = afterDiscount + shipping;
  return { itemsPrice, couponDiscount, shipping, total, count: items.length };
}

function renderSummary() {
  const s = calcCheckoutSummary();
  document.getElementById('checkoutSummary').innerHTML = `
    <div class="price-summary-header">Order Summary</div>
    <div class="price-row"><span>Items (${s.count})</span><span>${formatPrice(s.itemsPrice)}</span></div>
    ${checkoutCoupon ? `<div class="price-row discount"><span>Coupon (${checkoutCoupon.code})</span><span>− ${formatPrice(s.couponDiscount)}</span></div>` : ''}
    <div class="price-row"><span>Delivery</span><span>${s.shipping === 0 ? '<span class="text-success">FREE</span>' : formatPrice(s.shipping)}</span></div>
    <div class="price-row total"><span>Total</span><span>${formatPrice(s.total)}</span></div>
  `;
}

function updateStepUI() {
  for (let i = 1; i <= 3; i++) {
    const circle = document.getElementById(`step${i}Circle`);
    circle.classList.remove('active', 'done');
    if (i < checkoutStep) circle.classList.add('done');
    else if (i === checkoutStep) circle.classList.add('active');
  }
  document.getElementById('line1').classList.toggle('done', checkoutStep > 1);
  document.getElementById('line2').classList.toggle('done', checkoutStep > 2);
}

// ---------- STEP 1: Address ----------
function renderAddressStep() {
  checkoutStep = 1;
  updateStepUI();
  const addresses = store.user.addresses || [];

  document.getElementById('checkoutStepContent').innerHTML = `
    <div class="checkout-card">
      <h3>Select Delivery Address</h3>
      ${addresses.length > 0 ? `
      <div id="savedAddresses">
        ${addresses.map(a => `
          <div class="filter-checkbox" style="align-items:flex-start;padding:12px;border:1px solid var(--border);border-radius:4px;margin-bottom:8px">
            <input type="radio" name="savedAddr" id="addr_${a._id}" value="${a._id}" ${a.isDefault ? 'checked' : ''}>
            <label for="addr_${a._id}" style="cursor:pointer">
              <strong>${escapeHtml(a.name)}</strong> <span style="text-transform:uppercase;font-size:11px;background:var(--bg);padding:2px 6px;border-radius:2px;margin-left:6px">${a.type}</span><br>
              <span style="font-size:13px;color:var(--text-secondary)">${escapeHtml(a.address)}, ${escapeHtml(a.city)}, ${escapeHtml(a.state)} - ${escapeHtml(a.pincode)}</span><br>
              <span style="font-size:13px;color:var(--text-secondary)">Phone: ${escapeHtml(a.phone)}</span>
            </label>
          </div>
        `).join('')}
      </div>
      <button class="admin-btn admin-btn-outline mt-8" id="addNewAddrBtn">+ Add New Address</button>
      ` : `<p style="color:var(--text-secondary);margin-bottom:16px">No saved addresses. Please add one to continue.</p>`}

      <div id="newAddressForm" class="hidden mt-16">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" id="addrName" value="${store.user.name}"></div>
          <div class="form-group"><label class="form-label">Phone Number</label><input class="form-input" id="addrPhone" value="${store.user.phone || ''}"></div>
          <div class="form-group full"><label class="form-label">Address (House No, Street, Area)</label><input class="form-input" id="addrLine"></div>
          <div class="form-group"><label class="form-label">City</label><input class="form-input" id="addrCity"></div>
          <div class="form-group"><label class="form-label">State</label><input class="form-input" id="addrState"></div>
          <div class="form-group"><label class="form-label">Pincode</label><input class="form-input" id="addrPincode" maxlength="6"></div>
          <div class="form-group">
            <label class="form-label">Address Type</label>
            <div class="address-type-btns">
              <button type="button" class="type-btn active" data-type="home">Home</button>
              <button type="button" class="type-btn" data-type="work">Work</button>
            </div>
          </div>
        </div>
        <button class="admin-btn admin-btn-primary mt-16" id="saveAddrBtn">Save Address</button>
      </div>

      <button class="place-order-btn mt-16" style="width:auto;display:inline-block;margin:16px 0 0" id="continueToPaymentBtn">Deliver Here</button>
    </div>
  `;

  const addNewBtn = document.getElementById('addNewAddrBtn');
  if (addNewBtn) addNewBtn.addEventListener('click', () => document.getElementById('newAddressForm').classList.remove('hidden'));
  if (addresses.length === 0) document.getElementById('newAddressForm')?.classList.remove('hidden');

  let selectedAddrType = 'home';
  document.querySelectorAll('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedAddrType = btn.dataset.type;
    });
  });

  document.getElementById('saveAddrBtn')?.addEventListener('click', async () => {
    const payload = {
      name: document.getElementById('addrName').value.trim(),
      phone: document.getElementById('addrPhone').value.trim(),
      address: document.getElementById('addrLine').value.trim(),
      city: document.getElementById('addrCity').value.trim(),
      state: document.getElementById('addrState').value.trim(),
      pincode: document.getElementById('addrPincode').value.trim(),
      type: selectedAddrType,
      isDefault: addresses.length === 0,
    };
    if (!payload.name || !payload.phone || !payload.address || !payload.city || !payload.state || !payload.pincode) {
      showToast('Please fill all address fields', 'error');
      return;
    }
    try {
      const data = await api.post('/auth/addresses', payload);
      store.user.addresses = data.addresses;
      showToast('Address saved', 'success');
      renderAddressStep();
    } catch (err) { showToast(err.message, 'error'); }
  });

  document.getElementById('continueToPaymentBtn').addEventListener('click', () => {
    const checked = document.querySelector('input[name="savedAddr"]:checked');
    if (!checked) { showToast('Please select or add a delivery address', 'error'); return; }
    selectedAddress = store.user.addresses.find(a => a._id === checked.value);
    renderPaymentStep();
  });
}

// ---------- STEP 2: Payment ----------
function renderPaymentStep() {
  checkoutStep = 2;
  updateStepUI();

  document.getElementById('checkoutStepContent').innerHTML = `
    <div class="checkout-card">
      <h3>Delivering to</h3>
      <p style="font-size:14px;margin-bottom:16px">
        <strong>${escapeHtml(selectedAddress.name)}</strong>, ${escapeHtml(selectedAddress.address)}, ${escapeHtml(selectedAddress.city)}, ${escapeHtml(selectedAddress.state)} - ${escapeHtml(selectedAddress.pincode)}
        <a href="#" id="changeAddrLink" style="color:var(--primary);margin-left:8px">Change</a>
      </p>
    </div>

    <div class="checkout-card">
      <h3>Select Payment Method</h3>

      <div class="payment-option active" data-method="UPI">
        <div class="payment-option-header"><input type="radio" name="payMethod" checked><span class="payment-option-label">UPI</span></div>
        <div class="payment-option-body">
          <input class="form-input" placeholder="Enter UPI ID (e.g. name@upi)" style="max-width:300px">
        </div>
      </div>

      <div class="payment-option" data-method="Card">
        <div class="payment-option-header"><input type="radio" name="payMethod"><span class="payment-option-label">Credit / Debit Card</span></div>
        <div class="payment-option-body">
          <div class="form-grid">
            <div class="form-group full"><input class="form-input" placeholder="Card Number"></div>
            <div class="form-group"><input class="form-input" placeholder="MM/YY"></div>
            <div class="form-group"><input class="form-input" placeholder="CVV" maxlength="3"></div>
          </div>
        </div>
      </div>

      <div class="payment-option" data-method="NetBanking">
        <div class="payment-option-header"><input type="radio" name="payMethod"><span class="payment-option-label">Net Banking</span></div>
        <div class="payment-option-body">
          <select class="form-select">
            <option>State Bank of India</option>
            <option>HDFC Bank</option>
            <option>ICICI Bank</option>
            <option>Axis Bank</option>
          </select>
        </div>
      </div>

      <div class="payment-option" data-method="COD">
        <div class="payment-option-header"><input type="radio" name="payMethod"><span class="payment-option-label">Cash on Delivery</span></div>
        <div class="payment-option-body">
          <p style="font-size:13px;color:var(--text-secondary)">Pay with cash when your order is delivered.</p>
        </div>
      </div>

      <button class="place-order-btn mt-16" style="width:auto;display:inline-block" id="confirmOrderBtn">Confirm Order</button>
    </div>
  `;

  document.getElementById('changeAddrLink').addEventListener('click', (e) => { e.preventDefault(); renderAddressStep(); });

  document.querySelectorAll('.payment-option').forEach(opt => {
    opt.addEventListener('click', () => {
      document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      opt.querySelector('input[type="radio"]').checked = true;
      selectedPayment = opt.dataset.method;
    });
  });

  document.getElementById('confirmOrderBtn').addEventListener('click', placeOrder);
}

// ---------- Place Order ----------
async function placeOrder() {
  const btn = document.getElementById('confirmOrderBtn');
  btn.disabled = true;
  btn.textContent = 'Placing Order...';

  const items = checkoutCart.items.map(i => ({
    product: i.product._id,
    name: i.product.name,
    image: i.product.images?.[0] || '',
    brand: i.product.brand,
    price: i.product.price,
    mrp: i.product.mrp,
    quantity: i.quantity,
    variant: i.variant || '',
  }));

  const payload = {
    items,
    shippingAddress: {
      name: selectedAddress.name,
      phone: selectedAddress.phone,
      address: selectedAddress.address,
      city: selectedAddress.city,
      state: selectedAddress.state,
      pincode: selectedAddress.pincode,
      type: selectedAddress.type,
    },
    paymentMethod: selectedPayment,
    couponCode: checkoutCoupon?.code || '',
  };

  try {
    const data = await api.post('/orders', payload);
    sessionStorage.removeItem('shopkart_coupon');
    store.cart = { items: [] };
    updateCartBadge();
    renderConfirmationStep(data.order);
  } catch (err) {
    showToast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Confirm Order';
  }
}

// ---------- STEP 3: Confirmation ----------
function renderConfirmationStep(order) {
  checkoutStep = 3;
  updateStepUI();

  document.getElementById('checkoutSummary').innerHTML = '';
  document.querySelector('.checkout-layout').style.display = 'block';

  document.getElementById('checkoutStepContent').innerHTML = `
    <div class="checkout-card order-success">
      <span class="success-icon">✅</span>
      <h2>Order Placed Successfully!</h2>
      <p class="order-id mt-16">Order ID: <strong>#${order._id.slice(-10).toUpperCase()}</strong></p>
      <p class="delivery-date">Expected delivery by ${formatDate(order.expectedDelivery)}</p>
      <div style="max-width:400px;margin:0 auto;text-align:left;background:var(--bg);padding:16px;border-radius:8px">
        ${order.items.map(i => `
          <div class="flex" style="justify-content:space-between;padding:6px 0;font-size:14px">
            <span>${escapeHtml(i.name)} × ${i.quantity}</span>
            <span>${formatPrice(i.price * i.quantity)}</span>
          </div>
        `).join('')}
        <div class="flex" style="justify-content:space-between;padding-top:8px;margin-top:8px;border-top:1px solid var(--border);font-weight:700">
          <span>Total Paid</span>
          <span>${formatPrice(order.totalAmount)}</span>
        </div>
      </div>
      <div class="flex gap-8" style="justify-content:center;margin-top:24px">
        <a href="orders.html" class="empty-cta">View Orders</a>
        <a href="index.html" class="admin-btn admin-btn-outline" style="padding:12px 32px">Continue Shopping</a>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', initCheckout);

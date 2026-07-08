/* ============================================================
   ShopKart — Admin Panel Logic
============================================================ */

let adminView = 'dashboard';
let revenueChartInstance = null;
let categoryChartInstance = null;

async function initAdmin() {
  if (!store.isLoggedIn() || !store.isAdmin()) {
    showToast('Admin access required', 'error');
    setTimeout(() => navigateTo(store.isLoggedIn() ? 'index.html' : 'login.html'), 1000);
    return;
  }
  document.getElementById('adminUserLabel').textContent = `${store.user.name} (Admin)`;
  bindAdminNav();
  initLogoutHandler();
  renderAdminView();
}

function bindAdminNav() {
  document.querySelectorAll('.admin-nav-item[data-view]').forEach(item => {
    item.addEventListener('click', () => {
      document.querySelectorAll('.admin-nav-item[data-view]').forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      adminView = item.dataset.view;
      document.getElementById('adminPageTitle').textContent = item.textContent.trim();
      renderAdminView();
    });
  });
}

function renderAdminView() {
  const map = {
    dashboard: renderDashboard,
    products: renderProductsView,
    orders: renderOrdersView,
    users: renderUsersView,
    categories: renderCategoriesView,
    coupons: renderCouponsView,
  };
  (map[adminView] || renderDashboard)();
}

// ============================================================
// DASHBOARD
// ============================================================
async function renderDashboard() {
  const content = document.getElementById('adminContent');
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;
  try {
    const data = await api.get('/admin/stats');
    const s = data.stats;
    content.innerHTML = `
      <div class="stat-cards">
        <div class="stat-card"><div class="stat-value">${formatPrice(s.totalRevenue)}</div><div class="stat-label">Total Revenue</div></div>
        <div class="stat-card"><div class="stat-value">${s.todayOrders}</div><div class="stat-label">Orders Today</div></div>
        <div class="stat-card"><div class="stat-value">${s.totalProducts}</div><div class="stat-label">Total Products</div></div>
        <div class="stat-card"><div class="stat-value">${s.totalUsers}</div><div class="stat-label">Active Users</div></div>
      </div>

      <div style="display:grid;grid-template-columns:2fr 1fr;gap:16px;margin-bottom:24px">
        <div class="admin-table-wrap" style="padding:20px">
          <strong>Revenue Trend (Last 6 Months)</strong>
          <canvas id="revenueChart" height="220" class="mt-16"></canvas>
        </div>
        <div class="admin-table-wrap" style="padding:20px">
          <strong>Top Brands by Revenue</strong>
          <canvas id="categoryChart" height="220" class="mt-16"></canvas>
        </div>
      </div>

      <div class="admin-table-wrap">
        <strong style="display:block;padding:16px 16px 0">Recent Orders</strong>
        <table class="admin-table mt-16">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>
            ${s.recentOrders.map(o => `
              <tr>
                <td>#${o._id.slice(-8).toUpperCase()}</td>
                <td>${escapeHtml(o.user?.name || 'N/A')}</td>
                <td>${formatPrice(o.totalAmount)}</td>
                <td><span class="order-status ${statusClassMapAdmin(o.status)}">${o.status}</span></td>
                <td>${formatDate(o.createdAt)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    renderRevenueChart(s.monthlyRevenue);
    renderCategoryChart(s.categoryRevenue);
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><h2>Error loading dashboard</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function statusClassMapAdmin(status) {
  const map = { Processing: 'status-processing', Confirmed: 'status-confirmed', Shipped: 'status-shipped', 'Out for Delivery': 'status-out', Delivered: 'status-delivered', Cancelled: 'status-cancelled', Returned: 'status-returned' };
  return map[status] || 'status-processing';
}

function renderRevenueChart(monthlyRevenue) {
  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const labels = monthlyRevenue.map(m => monthNames[m._id.month - 1]);
  const data = monthlyRevenue.map(m => m.revenue);
  const ctx = document.getElementById('revenueChart');
  if (!ctx) return;
  if (revenueChartInstance) revenueChartInstance.destroy();
  revenueChartInstance = new Chart(ctx, {
    type: 'line',
    data: { labels, datasets: [{ label: 'Revenue', data, borderColor: '#2874f0', backgroundColor: 'rgba(40,116,240,0.1)', fill: true, tension: 0.4 }] },
    options: { responsive: true, plugins: { legend: { display: false } } },
  });
}

function renderCategoryChart(categoryRevenue) {
  const ctx = document.getElementById('categoryChart');
  if (!ctx) return;
  if (categoryChartInstance) categoryChartInstance.destroy();
  categoryChartInstance = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: categoryRevenue.map(c => c._id || 'Other'),
      datasets: [{ data: categoryRevenue.map(c => c.revenue), backgroundColor: ['#2874f0', '#fb641b', '#26a541', '#ff9f00', '#7B2D8B'] }],
    },
    options: { responsive: true, plugins: { legend: { position: 'bottom' } } },
  });
}

// ============================================================
// PRODUCTS MANAGEMENT
// ============================================================
async function renderProductsView() {
  const content = document.getElementById('adminContent');
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;
  try {
    const data = await api.get('/products?limit=100');
    content.innerHTML = `
      <div class="flex" style="justify-content:space-between;margin-bottom:16px">
        <strong>All Products (${data.total})</strong>
        <button class="admin-btn admin-btn-primary" id="addProductBtn">+ Add Product</button>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Image</th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th></tr></thead>
          <tbody>
            ${data.products.map(p => `
              <tr>
                <td><img src="${p.images[0] || ''}" style="width:40px;height:40px;object-fit:contain" onerror="this.style.display='none'"></td>
                <td>${escapeHtml(p.name)}</td>
                <td>${escapeHtml(p.category)}</td>
                <td>${formatPrice(p.price)}</td>
                <td>${p.stock}</td>
                <td>${p.rating.toFixed(1)} ★</td>
                <td>
                  <button class="admin-btn admin-btn-outline" data-edit="${p._id}">Edit</button>
                  <button class="admin-btn admin-btn-danger" data-delete="${p._id}">Delete</button>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      ${renderProductModal()}
    `;

    document.getElementById('addProductBtn').addEventListener('click', () => openProductModal());
    content.querySelectorAll('[data-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = data.products.find(pr => pr._id === btn.dataset.edit);
        openProductModal(p);
      });
    });
    content.querySelectorAll('[data-delete]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this product permanently?')) return;
        try {
          await api.delete(`/products/${btn.dataset.delete}`);
          showToast('Product deleted', 'success');
          renderProductsView();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><h2>Error loading products</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function renderProductModal() {
  return `
  <div class="modal-overlay" id="productModal">
    <div class="modal" style="max-width:640px">
      <div class="modal-header"><span class="modal-title" id="productModalTitle">Add Product</span><span class="modal-close" id="closeProductModal">&times;</span></div>
      <div class="modal-body">
        <input type="hidden" id="prodId">
        <div class="form-grid">
          <div class="form-group full"><label class="form-label">Product Name</label><input class="form-input" id="prodName"></div>
          <div class="form-group"><label class="form-label">Brand</label><input class="form-input" id="prodBrand"></div>
          <div class="form-group"><label class="form-label">Category</label>
            <select class="form-select" id="prodCategory">
              ${ALL_CATEGORIES_ADMIN.map(c => `<option>${c}</option>`).join('')}
            </select>
          </div>
          <div class="form-group"><label class="form-label">Price (₹)</label><input type="number" class="form-input" id="prodPrice"></div>
          <div class="form-group"><label class="form-label">MRP (₹)</label><input type="number" class="form-input" id="prodMrp"></div>
          <div class="form-group"><label class="form-label">Stock</label><input type="number" class="form-input" id="prodStock"></div>
          <div class="form-group"><label class="form-label">Featured?</label>
            <select class="form-select" id="prodFeatured"><option value="false">No</option><option value="true">Yes</option></select>
          </div>
          <div class="form-group full"><label class="form-label">Image URL</label><input class="form-input" id="prodImage" placeholder="https://..."></div>
          <div class="form-group full"><label class="form-label">Description</label><textarea class="form-input" id="prodDescription" rows="3"></textarea></div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="admin-btn admin-btn-outline" id="cancelProductBtn">Cancel</button>
        <button class="admin-btn admin-btn-primary" id="saveProductBtn">Save Product</button>
      </div>
    </div>
  </div>`;
}

const ALL_CATEGORIES_ADMIN = ['Electronics', 'Fashion', 'Home & Kitchen', 'Beauty', 'Sports', 'Books', 'Toys', 'Grocery'];

function openProductModal(product = null) {
  const modal = document.getElementById('productModal');
  document.getElementById('productModalTitle').textContent = product ? 'Edit Product' : 'Add Product';
  document.getElementById('prodId').value = product?._id || '';
  document.getElementById('prodName').value = product?.name || '';
  document.getElementById('prodBrand').value = product?.brand || '';
  document.getElementById('prodCategory').value = product?.category || ALL_CATEGORIES_ADMIN[0];
  document.getElementById('prodPrice').value = product?.price || '';
  document.getElementById('prodMrp').value = product?.mrp || '';
  document.getElementById('prodStock').value = product?.stock ?? '';
  document.getElementById('prodFeatured').value = String(product?.isFeatured || false);
  document.getElementById('prodImage').value = product?.images?.[0] || '';
  document.getElementById('prodDescription').value = product?.description || '';
  modal.classList.add('active');

  document.getElementById('closeProductModal').onclick = () => modal.classList.remove('active');
  document.getElementById('cancelProductBtn').onclick = () => modal.classList.remove('active');
  document.getElementById('saveProductBtn').onclick = saveProduct;
}

async function saveProduct() {
  const id = document.getElementById('prodId').value;
  const payload = {
    name: document.getElementById('prodName').value.trim(),
    brand: document.getElementById('prodBrand').value.trim(),
    category: document.getElementById('prodCategory').value,
    price: Number(document.getElementById('prodPrice').value),
    mrp: Number(document.getElementById('prodMrp').value),
    stock: Number(document.getElementById('prodStock').value),
    isFeatured: document.getElementById('prodFeatured').value === 'true',
    images: [document.getElementById('prodImage').value.trim() || 'https://via.placeholder.com/400?text=Product'],
    description: document.getElementById('prodDescription').value.trim(),
  };
  if (!payload.name || !payload.brand || !payload.price || !payload.mrp) { showToast('Please fill required fields', 'error'); return; }

  try {
    if (id) await api.put(`/products/${id}`, payload);
    else await api.post('/products', payload);
    showToast(`Product ${id ? 'updated' : 'created'} successfully`, 'success');
    document.getElementById('productModal').classList.remove('active');
    renderProductsView();
  } catch (err) { showToast(err.message, 'error'); }
}

// ============================================================
// ORDERS MANAGEMENT
// ============================================================
async function renderOrdersView() {
  const content = document.getElementById('adminContent');
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;
  try {
    const data = await api.get('/admin/orders?limit=50');
    content.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Amount</th><th>Status</th><th>Date</th><th>Update</th></tr></thead>
          <tbody>
            ${data.orders.map(o => `
              <tr>
                <td>#${o._id.slice(-8).toUpperCase()}</td>
                <td>${escapeHtml(o.user?.name || 'N/A')}<br><span style="font-size:11px;color:var(--text-secondary)">${escapeHtml(o.user?.email || '')}</span></td>
                <td>${o.items.length}</td>
                <td>${formatPrice(o.totalAmount)}</td>
                <td><span class="order-status ${statusClassMapAdmin(o.status)}">${o.status}</span></td>
                <td>${formatDate(o.createdAt)}</td>
                <td>
                  <select class="form-select" style="padding:4px 8px;font-size:12px" data-order-status="${o._id}">
                    ${['Processing','Confirmed','Shipped','Out for Delivery','Delivered','Cancelled','Returned'].map(s => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
                  </select>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    content.querySelectorAll('[data-order-status]').forEach(sel => {
      sel.addEventListener('change', async () => {
        try {
          await api.put(`/admin/orders/${sel.dataset.orderStatus}/status`, { status: sel.value });
          showToast('Order status updated', 'success');
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><h2>Error loading orders</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

// ============================================================
// USERS MANAGEMENT
// ============================================================
async function renderUsersView() {
  const content = document.getElementById('adminContent');
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;
  try {
    const data = await api.get('/admin/users?limit=100');
    content.innerHTML = `
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            ${data.users.map(u => `
              <tr>
                <td>${escapeHtml(u.name)}</td>
                <td>${escapeHtml(u.email)}</td>
                <td>${escapeHtml(u.phone || '—')}</td>
                <td>${formatDate(u.createdAt)}</td>
                <td>${u.isBanned ? '<span class="order-status status-cancelled">Banned</span>' : '<span class="order-status status-delivered">Active</span>'}</td>
                <td><button class="admin-btn ${u.isBanned ? 'admin-btn-success' : 'admin-btn-danger'}" data-ban="${u._id}">${u.isBanned ? 'Unban' : 'Ban'}</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
    content.querySelectorAll('[data-ban]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api.put(`/admin/users/${btn.dataset.ban}/ban`);
          showToast('User status updated', 'success');
          renderUsersView();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><h2>Error loading users</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

// ============================================================
// CATEGORIES MANAGEMENT
// ============================================================
async function renderCategoriesView() {
  const content = document.getElementById('adminContent');
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;
  try {
    const data = await api.get('/categories');
    content.innerHTML = `
      <div class="flex" style="justify-content:space-between;margin-bottom:16px">
        <strong>Categories</strong>
        <button class="admin-btn admin-btn-primary" id="addCatBtn">+ Add Category</button>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Icon</th><th>Name</th><th>Slug</th><th>Actions</th></tr></thead>
          <tbody>
            ${data.categories.map(c => `
              <tr>
                <td style="font-size:20px">${c.icon}</td>
                <td>${escapeHtml(c.name)}</td>
                <td>${escapeHtml(c.slug)}</td>
                <td><button class="admin-btn admin-btn-danger" data-del-cat="${c._id}">Delete</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="modal-overlay" id="catModal">
        <div class="modal">
          <div class="modal-header"><span class="modal-title">Add Category</span><span class="modal-close" id="closeCatModal">&times;</span></div>
          <div class="modal-body">
            <div class="form-group"><label class="form-label">Name</label><input class="form-input" id="catName"></div>
            <div class="form-group mt-16"><label class="form-label">Icon (emoji)</label><input class="form-input" id="catIcon" placeholder="🛍️"></div>
          </div>
          <div class="modal-footer">
            <button class="admin-btn admin-btn-outline" id="cancelCatBtn">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="saveCatBtn">Save</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('addCatBtn').onclick = () => document.getElementById('catModal').classList.add('active');
    document.getElementById('closeCatModal').onclick = () => document.getElementById('catModal').classList.remove('active');
    document.getElementById('cancelCatBtn').onclick = () => document.getElementById('catModal').classList.remove('active');
    document.getElementById('saveCatBtn').onclick = async () => {
      const name = document.getElementById('catName').value.trim();
      const icon = document.getElementById('catIcon').value.trim() || '🛍️';
      if (!name) { showToast('Please enter a category name', 'error'); return; }
      try {
        await api.post('/categories', { name, icon, slug: name.toLowerCase().replace(/\s+/g, '-') });
        showToast('Category added', 'success');
        renderCategoriesView();
      } catch (err) { showToast(err.message, 'error'); }
    };
    content.querySelectorAll('[data-del-cat]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this category?')) return;
        try {
          await api.delete(`/categories/${btn.dataset.delCat}`);
          showToast('Category deleted', 'success');
          renderCategoriesView();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><h2>Error loading categories</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

// ============================================================
// COUPONS MANAGEMENT
// ============================================================
async function renderCouponsView() {
  const content = document.getElementById('adminContent');
  content.innerHTML = `<div class="loading-overlay"><div class="spinner"></div></div>`;
  try {
    const data = await api.get('/coupons');
    content.innerHTML = `
      <div class="flex" style="justify-content:space-between;margin-bottom:16px">
        <strong>Coupons</strong>
        <button class="admin-btn admin-btn-primary" id="addCouponBtn">+ Add Coupon</button>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead><tr><th>Code</th><th>Type</th><th>Value</th><th>Min Order</th><th>Expiry</th><th>Used</th><th>Actions</th></tr></thead>
          <tbody>
            ${data.coupons.map(c => `
              <tr>
                <td><strong>${escapeHtml(c.code)}</strong></td>
                <td>${c.discountType}</td>
                <td>${c.discountType === 'percentage' ? c.discountValue + '%' : formatPrice(c.discountValue)}</td>
                <td>${formatPrice(c.minOrderValue)}</td>
                <td>${formatDate(c.expiry)}</td>
                <td>${c.usedCount}/${c.usageLimit}</td>
                <td><button class="admin-btn admin-btn-danger" data-del-coupon="${c._id}">Delete</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
      <div class="modal-overlay" id="couponModal">
        <div class="modal">
          <div class="modal-header"><span class="modal-title">Add Coupon</span><span class="modal-close" id="closeCouponModal">&times;</span></div>
          <div class="modal-body">
            <div class="form-grid">
              <div class="form-group full"><label class="form-label">Coupon Code</label><input class="form-input" id="couponCode" placeholder="SAVE20"></div>
              <div class="form-group"><label class="form-label">Discount Type</label>
                <select class="form-select" id="couponType"><option value="percentage">Percentage</option><option value="flat">Flat</option></select>
              </div>
              <div class="form-group"><label class="form-label">Discount Value</label><input type="number" class="form-input" id="couponValue"></div>
              <div class="form-group"><label class="form-label">Min Order Value</label><input type="number" class="form-input" id="couponMinOrder" value="0"></div>
              <div class="form-group"><label class="form-label">Max Discount</label><input type="number" class="form-input" id="couponMaxDiscount" value="9999"></div>
              <div class="form-group full"><label class="form-label">Expiry Date</label><input type="date" class="form-input" id="couponExpiry"></div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="admin-btn admin-btn-outline" id="cancelCouponBtn">Cancel</button>
            <button class="admin-btn admin-btn-primary" id="saveCouponBtn">Save Coupon</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('addCouponBtn').onclick = () => document.getElementById('couponModal').classList.add('active');
    document.getElementById('closeCouponModal').onclick = () => document.getElementById('couponModal').classList.remove('active');
    document.getElementById('cancelCouponBtn').onclick = () => document.getElementById('couponModal').classList.remove('active');
    document.getElementById('saveCouponBtn').onclick = async () => {
      const payload = {
        code: document.getElementById('couponCode').value.trim().toUpperCase(),
        discountType: document.getElementById('couponType').value,
        discountValue: Number(document.getElementById('couponValue').value),
        minOrderValue: Number(document.getElementById('couponMinOrder').value),
        maxDiscount: Number(document.getElementById('couponMaxDiscount').value),
        expiry: document.getElementById('couponExpiry').value,
      };
      if (!payload.code || !payload.discountValue || !payload.expiry) { showToast('Please fill all fields', 'error'); return; }
      try {
        await api.post('/coupons', payload);
        showToast('Coupon created', 'success');
        renderCouponsView();
      } catch (err) { showToast(err.message, 'error'); }
    };
    content.querySelectorAll('[data-del-coupon]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this coupon?')) return;
        try {
          await api.delete(`/coupons/${btn.dataset.delCoupon}`);
          showToast('Coupon deleted', 'success');
          renderCouponsView();
        } catch (err) { showToast(err.message, 'error'); }
      });
    });
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><h2>Error loading coupons</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

document.addEventListener('DOMContentLoaded', initAdmin);

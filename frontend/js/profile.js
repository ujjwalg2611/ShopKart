/* ============================================================
   ShopKart — Profile Page Logic
============================================================ */

let profileUser = null;
let activeProfileTab = 'info';

async function loadProfile() {
  if (!store.isLoggedIn()) {
    showToast('Please login to view your profile', 'warning');
    setTimeout(() => navigateTo('login.html'), 1000);
    return;
  }
  try {
    const data = await api.get('/auth/me');
    profileUser = data.user;
    store.user = profileUser;
    renderProfileLayout();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function renderProfileLayout() {
  const root = document.getElementById('profileRoot');
  root.innerHTML = `
    <aside class="profile-sidebar">
      <div class="profile-user-card">
        <div class="profile-avatar">${getInitials(profileUser.name)}</div>
        <div class="profile-name">${escapeHtml(profileUser.name)}</div>
        <div class="profile-email">${escapeHtml(profileUser.email)}</div>
      </div>
      <div class="profile-nav-item ${activeProfileTab === 'info' ? 'active' : ''}" data-tab="info">👤 Profile Information</div>
      <div class="profile-nav-item ${activeProfileTab === 'addresses' ? 'active' : ''}" data-tab="addresses">📍 Saved Addresses</div>
      <div class="profile-nav-item ${activeProfileTab === 'wishlist' ? 'active' : ''}" data-tab="wishlist">♥ Wishlist</div>
      <div class="profile-nav-item ${activeProfileTab === 'orders' ? 'active' : ''}" data-tab="orders">📦 My Orders</div>
      <div class="profile-nav-item ${activeProfileTab === 'settings' ? 'active' : ''}" data-tab="settings">⚙ Account Settings</div>
      <div class="profile-nav-item" data-logout style="color:var(--danger)">🚪 Logout</div>
    </aside>
    <div class="profile-content" id="profileContent"></div>
  `;

  root.querySelectorAll('.profile-nav-item[data-tab]').forEach(item => {
    item.addEventListener('click', () => {
      activeProfileTab = item.dataset.tab;
      renderProfileLayout();
    });
  });
  initLogoutHandler();

  renderProfileContent();
}

function renderProfileContent() {
  const container = document.getElementById('profileContent');
  if (activeProfileTab === 'info') renderInfoTab(container);
  else if (activeProfileTab === 'addresses') renderAddressesTab(container);
  else if (activeProfileTab === 'wishlist') renderWishlistTab(container);
  else if (activeProfileTab === 'orders') { navigateTo('orders.html'); }
  else if (activeProfileTab === 'settings') renderSettingsTab(container);
}

function renderInfoTab(container) {
  container.innerHTML = `
    <div class="profile-section">
      <h3>Personal Information</h3>
      <div class="form-grid">
        <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" id="editName" value="${escapeHtml(profileUser.name)}"></div>
        <div class="form-group"><label class="form-label">Email</label><input class="form-input" value="${escapeHtml(profileUser.email)}" disabled></div>
        <div class="form-group"><label class="form-label">Phone</label><input class="form-input" id="editPhone" value="${escapeHtml(profileUser.phone || '')}"></div>
      </div>
      <button class="admin-btn admin-btn-primary mt-16" id="saveProfileBtn">Save Changes</button>
    </div>
  `;
  document.getElementById('saveProfileBtn').addEventListener('click', async () => {
    try {
      const data = await api.put('/auth/profile', { name: document.getElementById('editName').value, phone: document.getElementById('editPhone').value });
      profileUser = data.user;
      store.user = profileUser;
      localStorage.setItem('shopkart_user', JSON.stringify(profileUser));
      showToast('Profile updated successfully', 'success');
      renderProfileLayout();
    } catch (err) { showToast(err.message, 'error'); }
  });
}

function renderAddressesTab(container) {
  const addresses = profileUser.addresses || [];
  container.innerHTML = `
    <div class="profile-section">
      <h3>Saved Addresses</h3>
      ${addresses.length === 0 ? '<p style="color:var(--text-secondary)">No addresses saved yet.</p>' : addresses.map(a => `
        <div style="border:1px solid var(--border);border-radius:6px;padding:14px;margin-bottom:10px">
          <div class="flex" style="justify-content:space-between">
            <div>
              <strong>${escapeHtml(a.name)}</strong> <span style="text-transform:uppercase;font-size:11px;background:var(--bg);padding:2px 6px;border-radius:2px;margin-left:6px">${a.type}</span>
              ${a.isDefault ? '<span style="color:var(--success);font-size:11px;margin-left:6px">DEFAULT</span>' : ''}
              <p style="font-size:13px;color:var(--text-secondary);margin-top:4px">${escapeHtml(a.address)}, ${escapeHtml(a.city)}, ${escapeHtml(a.state)} - ${escapeHtml(a.pincode)}</p>
              <p style="font-size:13px;color:var(--text-secondary)">Phone: ${escapeHtml(a.phone)}</p>
            </div>
            <div>
              <button class="admin-btn admin-btn-danger" data-id="${a._id}" data-action="delete-addr">Delete</button>
            </div>
          </div>
        </div>
      `).join('')}
      <button class="admin-btn admin-btn-primary mt-16" id="addAddrBtn">+ Add New Address</button>
      <div id="addrFormWrap" class="hidden mt-16">
        <div class="form-grid">
          <div class="form-group"><label class="form-label">Full Name</label><input class="form-input" id="newAddrName" value="${escapeHtml(profileUser.name)}"></div>
          <div class="form-group"><label class="form-label">Phone</label><input class="form-input" id="newAddrPhone"></div>
          <div class="form-group full"><label class="form-label">Address</label><input class="form-input" id="newAddrLine"></div>
          <div class="form-group"><label class="form-label">City</label><input class="form-input" id="newAddrCity"></div>
          <div class="form-group"><label class="form-label">State</label><input class="form-input" id="newAddrState"></div>
          <div class="form-group"><label class="form-label">Pincode</label><input class="form-input" id="newAddrPincode" maxlength="6"></div>
        </div>
        <button class="admin-btn admin-btn-primary mt-16" id="submitAddrBtn">Save Address</button>
      </div>
    </div>
  `;

  document.getElementById('addAddrBtn').addEventListener('click', () => document.getElementById('addrFormWrap').classList.remove('hidden'));

  container.querySelectorAll('[data-action="delete-addr"]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        const data = await api.delete(`/auth/addresses/${btn.dataset.id}`);
        profileUser.addresses = data.addresses;
        showToast('Address removed', 'info');
        renderAddressesTab(container);
      } catch (err) { showToast(err.message, 'error'); }
    });
  });

  document.getElementById('submitAddrBtn').addEventListener('click', async () => {
    const payload = {
      name: document.getElementById('newAddrName').value.trim(),
      phone: document.getElementById('newAddrPhone').value.trim(),
      address: document.getElementById('newAddrLine').value.trim(),
      city: document.getElementById('newAddrCity').value.trim(),
      state: document.getElementById('newAddrState').value.trim(),
      pincode: document.getElementById('newAddrPincode').value.trim(),
      type: 'home',
      isDefault: addresses.length === 0,
    };
    if (!payload.name || !payload.phone || !payload.address || !payload.city || !payload.state || !payload.pincode) {
      showToast('Please fill all fields', 'error'); return;
    }
    try {
      const data = await api.post('/auth/addresses', payload);
      profileUser.addresses = data.addresses;
      showToast('Address added', 'success');
      renderAddressesTab(container);
    } catch (err) { showToast(err.message, 'error'); }
  });
}

async function renderWishlistTab(container) {
  container.innerHTML = `<div class="profile-section"><h3>My Wishlist</h3><div class="products-scroll" id="wishlistGrid" style="flex-wrap:wrap"></div></div>`;
  try {
    const data = await api.get('/wishlist');
    store.wishlist = data.wishlist.map(p => p._id);
    const grid = document.getElementById('wishlistGrid');
    if (data.wishlist.length === 0) {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon">♡</div><h2>Your wishlist is empty</h2><a href="index.html" class="empty-cta">Explore Products</a></div>`;
      return;
    }
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(200px, 1fr))';
    renderProductCards(grid, data.wishlist);
  } catch (err) { showToast(err.message, 'error'); }
}

function renderSettingsTab(container) {
  container.innerHTML = `
    <div class="profile-section">
      <h3>Change Password</h3>
      <div class="form-grid">
        <div class="form-group full"><label class="form-label">Current Password</label><input type="password" class="form-input" id="currentPass"></div>
        <div class="form-group full"><label class="form-label">New Password</label><input type="password" class="form-input" id="newPass"></div>
      </div>
      <button class="admin-btn admin-btn-primary mt-16" id="changePassBtn">Update Password</button>
    </div>
  `;
  document.getElementById('changePassBtn').addEventListener('click', async () => {
    const currentPassword = document.getElementById('currentPass').value;
    const newPassword = document.getElementById('newPass').value;
    if (!currentPassword || newPassword.length < 6) { showToast('Please fill fields correctly (min 6 chars)', 'error'); return; }
    try {
      await api.put('/auth/password', { currentPassword, newPassword });
      showToast('Password updated successfully', 'success');
      document.getElementById('currentPass').value = '';
      document.getElementById('newPass').value = '';
    } catch (err) { showToast(err.message, 'error'); }
  });
}

document.addEventListener('DOMContentLoaded', loadProfile);

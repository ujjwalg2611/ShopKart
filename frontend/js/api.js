/* ============================================================
   ShopKart — API Client & Core Utilities
============================================================ */

// In local development the frontend (e.g. http-server on :3000) and backend
// (Express on :5000) run on different ports. We detect "dev mode" by port
// rather than hostname, so this works whether you open the site via
// localhost, 127.0.0.1, or your machine's LAN IP.
const BACKEND_PORT = 5000;
const isDevFrontend = window.location.port && window.location.port !== String(BACKEND_PORT);
const devHost = window.location.hostname || 'localhost';
const devProtocol = window.location.protocol === 'file:' ? 'http:' : window.location.protocol;

// ADD THIS — your live Render backend URL, filled in after Step 5
const PROD_BACKEND_URL = 'https://your-app-name.onrender.com';

const API_BASE = isDevFrontend ? `${devProtocol}//${devHost}:${BACKEND_PORT}/api` : `${PROD_BACKEND_URL}/api`;
const SOCKET_URL = isDevFrontend ? `${devProtocol}//${devHost}:${BACKEND_PORT}` : PROD_BACKEND_URL;

// ---------- API wrapper ----------
const api = {
  async request(method, endpoint, body = null) {
    const token = localStorage.getItem('shopkart_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers,
        credentials: 'include',
        body: body ? JSON.stringify(body) : null,
      });

      // Read as text first — some responses (server restart mid-request,
      // crashed route, proxy hiccup) come back with an empty or non-JSON body.
      const raw = await res.text();
      let data = null;
      if (raw) {
        try { data = JSON.parse(raw); }
        catch (parseErr) {
          throw new Error(
            res.ok
              ? 'Server returned an unexpected response. Please try again.'
              : `Server error (${res.status}). Please try again in a moment.`
          );
        }
      }

      if (!res.ok) {
        if (res.status === 401 && token) {
          // Stale/invalid token (e.g. the user it belonged to was deleted by
          // a database reseed). Clear it so we don't keep resending a dead
          // token on every subsequent request.
          localStorage.removeItem('shopkart_token');
          localStorage.removeItem('shopkart_user');
          if (typeof store !== 'undefined') store.user = null;
          if (typeof renderNavAuth === 'function') renderNavAuth();
        }
        throw new Error((data && data.message) || `Request failed (${res.status})`);
      }
      if (data === null) {
        // 2xx with an empty body — treat as a generic success object
        return { success: true };
      }
      return data;
    } catch (err) {
      if (err.message === 'Failed to fetch') {
        throw new Error('Cannot connect to server. Make sure the backend is running on port 5000.');
      }
      throw err;
    }
  },
  get(endpoint) { return this.request('GET', endpoint); },
  post(endpoint, body) { return this.request('POST', endpoint, body); },
  put(endpoint, body) { return this.request('PUT', endpoint, body); },
  delete(endpoint) { return this.request('DELETE', endpoint); },
};

// ---------- State management (simple global store) ----------
const store = {
  user: JSON.parse(localStorage.getItem('shopkart_user') || 'null'),
  cart: { items: [] },
  wishlist: [],
  theme: localStorage.getItem('shopkart_theme') || 'light',

  setUser(user, token) {
    this.user = user;
    localStorage.setItem('shopkart_user', JSON.stringify(user));
    if (token) localStorage.setItem('shopkart_token', token);
    renderNavAuth();
  },
  clearUser() {
    this.user = null;
    this.cart = { items: [] };
    localStorage.removeItem('shopkart_user');
    localStorage.removeItem('shopkart_token');
    renderNavAuth();
    updateCartBadge();
  },
  isLoggedIn() { return !!this.user; },
  isAdmin() { return this.user?.role === 'admin'; },
};

// ---------- Toast notifications ----------
function ensureToastContainer() {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

function showToast(message, type = 'info', duration = 3000) {
  const container = ensureToastContainer();
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type] || icons.info}</span>
    <span class="toast-msg">${escapeHtml(message)}</span>
    <span class="toast-close">&times;</span>
  `;
  container.appendChild(toast);
  toast.querySelector('.toast-close').onclick = () => removeToast(toast);
  setTimeout(() => removeToast(toast), duration);
}

function removeToast(toast) {
  if (!toast.parentNode) return;
  toast.style.animation = 'fadeOut 0.3s ease forwards';
  setTimeout(() => toast.remove(), 300);
}

// ---------- Helpers ----------
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(str);
  return div.innerHTML;
}

function formatPrice(num) {
  return '₹' + Number(num).toLocaleString('en-IN');
}

function discountPercent(price, mrp) {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}

function starsHtml(rating) {
  const full = Math.floor(rating);
  const half = rating - full >= 0.5;
  let html = '★'.repeat(full);
  if (half) html += '☆';
  html += '☆'.repeat(5 - full - (half ? 1 : 0));
  return html;
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} month${months > 1 ? 's' : ''} ago`;
  return `${Math.floor(months / 12)} year${Math.floor(months / 12) > 1 ? 's' : ''} ago`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function debounce(fn, delay = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(p => p[0]).join('').slice(0, 2).toUpperCase();
}

function navigateTo(url) {
  window.location.href = url;
}

function getQueryParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// ---------- Cart badge & nav state ----------
async function loadCart() {
  if (!store.isLoggedIn()) {
    store.cart = JSON.parse(localStorage.getItem('shopkart_guest_cart') || '{"items":[]}');
    updateCartBadge();
    return;
  }
  try {
    const data = await api.get('/cart');
    store.cart = data.cart;
    updateCartBadge();
  } catch (err) {
    console.error('Failed to load cart', err);
  }
}

function updateCartBadge() {
  const badge = document.querySelector('.cart-badge');
  if (!badge) return;
  const count = (store.cart.items || []).reduce((acc, i) => acc + i.quantity, 0);
  badge.textContent = count;
  badge.style.display = count > 0 ? 'flex' : 'none';
}

function renderNavAuth() {
  const authBtn = document.querySelector('.nav-account-btn');
  if (!authBtn) return;
  if (store.isLoggedIn()) {
    authBtn.innerHTML = `<span class="nav-icon">👤</span><span>${escapeHtml(store.user.name.split(' ')[0])}</span>`;
    authBtn.href = 'profile.html';
  } else {
    authBtn.innerHTML = `<span class="nav-icon">👤</span><span>Login</span>`;
    authBtn.href = 'login.html';
  }
}

// ---------- Add to cart (shared) ----------
async function addToCart(productId, quantity = 1, variant = '', options = {}) {
  if (!store.isLoggedIn()) {
    // Guest cart fallback in localStorage
    let guestCart = JSON.parse(localStorage.getItem('shopkart_guest_cart') || '{"items":[]}');
    const existing = guestCart.items.find(i => i.product === productId && i.variant === variant);
    if (existing) existing.quantity += quantity;
    else guestCart.items.push({ product: productId, quantity, variant, _id: 'guest_' + Date.now() });
    localStorage.setItem('shopkart_guest_cart', JSON.stringify(guestCart));
    store.cart = guestCart;
    updateCartBadge();
    if (!options.silent) showToast('Please login to complete your purchase. Item saved locally.', 'warning');
    return true;
  }
  try {
    const data = await api.post('/cart', { productId, quantity, variant });
    store.cart = data.cart;
    updateCartBadge();
    if (!options.silent) showToast('Added to cart!', 'success');
    return true;
  } catch (err) {
    showToast(err.message, 'error');
    return false;
  }
}

// ---------- Recently viewed (localStorage) ----------
function addRecentlyViewed(product) {
  let recent = JSON.parse(localStorage.getItem('shopkart_recently_viewed') || '[]');
  recent = recent.filter(p => p._id !== product._id);
  recent.unshift({ _id: product._id, name: product.name, price: product.price, mrp: product.mrp, images: product.images, brand: product.brand, rating: product.rating });
  recent = recent.slice(0, 10);
  localStorage.setItem('shopkart_recently_viewed', JSON.stringify(recent));
}

function getRecentlyViewed() {
  return JSON.parse(localStorage.getItem('shopkart_recently_viewed') || '[]');
}

// ---------- Back to top ----------
function initBackToTop() {
  const btn = document.createElement('button');
  btn.className = 'back-to-top';
  btn.innerHTML = '↑';
  btn.setAttribute('aria-label', 'Back to top');
  document.body.appendChild(btn);
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  });
  btn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- Dark mode ----------
function initTheme() {
  document.documentElement.setAttribute('data-theme', store.theme);
}

function toggleTheme() {
  store.theme = store.theme === 'light' ? 'dark' : 'light';
  localStorage.setItem('shopkart_theme', store.theme);
  document.documentElement.setAttribute('data-theme', store.theme);
}

// ---------- Socket.io real-time stock ----------
let socketInstance = null;
function initSocket() {
  if (typeof io === 'undefined') return null;
  socketInstance = io(SOCKET_URL, { transports: ['websocket', 'polling'] });
  return socketInstance;
}

// ---------- Init on every page ----------
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  renderNavAuth();
  loadCart();
  initBackToTop();
  initSearchSuggestions();
  initLogoutHandler();
});

function initLogoutHandler() {
  const logoutBtns = document.querySelectorAll('[data-logout]');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      try { await api.post('/auth/logout'); } catch (e) {}
      store.clearUser();
      showToast('Logged out successfully', 'success');
      setTimeout(() => navigateTo('index.html'), 800);
    });
  });
}

// ---------- Search with autocomplete ----------
function initSearchSuggestions() {
  const input = document.querySelector('.search-input');
  const suggestionsBox = document.querySelector('.search-suggestions');
  if (!input || !suggestionsBox) return;

  const search = debounce(async (query) => {
    if (!query.trim()) { suggestionsBox.classList.remove('active'); return; }
    try {
      const data = await api.get(`/products/search-suggestions?q=${encodeURIComponent(query)}`);
      if (data.suggestions.length === 0) { suggestionsBox.classList.remove('active'); return; }
      suggestionsBox.innerHTML = data.suggestions.map(p => `
        <div class="suggestion-item" data-id="${p._id}">
          <img src="${p.images[0] || ''}" alt="${escapeHtml(p.name)}" onerror="this.style.display='none'">
          <div>
            <div class="suggestion-name">${escapeHtml(p.name)}</div>
            <div class="suggestion-price">${formatPrice(p.price)}</div>
          </div>
        </div>
      `).join('');
      suggestionsBox.classList.add('active');
      suggestionsBox.querySelectorAll('.suggestion-item').forEach(item => {
        item.onclick = () => navigateTo(`product.html?id=${item.dataset.id}`);
      });
    } catch (err) { console.error(err); }
  }, 300);

  input.addEventListener('input', (e) => search(e.target.value));
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && input.value.trim()) {
      navigateTo(`listing.html?search=${encodeURIComponent(input.value.trim())}`);
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrapper')) suggestionsBox.classList.remove('active');
  });

  const searchBtn = document.querySelector('.search-btn');
  if (searchBtn) {
    searchBtn.onclick = () => {
      if (input.value.trim()) navigateTo(`listing.html?search=${encodeURIComponent(input.value.trim())}`);
    };
  }
}

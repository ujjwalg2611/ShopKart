/* ============================================================
   ShopKart — Shared Layout Components (Navbar, Category Bar, Footer)
============================================================ */

const CATEGORIES = [
  { name: 'Electronics', icon: '💻' },
  { name: 'Fashion', icon: '👗' },
  { name: 'Home & Kitchen', icon: '🏠' },
  { name: 'Beauty', icon: '💄' },
  { name: 'Sports', icon: '⚽' },
  { name: 'Books', icon: '📚' },
  { name: 'Toys', icon: '🧸' },
  { name: 'Grocery', icon: '🛒' },
];

function renderNavbar() {
  return `
  <nav class="navbar">
    <a href="index.html" class="navbar-logo">
      <span class="logo-text">ShopKart</span>
      <span class="logo-italic">Explore<br>Plus</span>
    </a>
    <div class="search-wrapper">
      <input type="text" class="search-input" placeholder="Search for products, brands and more">
      <button class="search-btn" aria-label="Search">🔍</button>
      <div class="search-suggestions"></div>
    </div>
    <div class="nav-actions">
      <a href="login.html" class="nav-btn nav-account-btn"><span class="nav-icon">👤</span><span>Login</span></a>
      <a href="wishlist.html" class="nav-btn"><span class="nav-icon">♡</span><span>Wishlist</span></a>
      <a href="cart.html" class="nav-btn">
        <span class="nav-icon">🛒</span><span>Cart</span>
        <span class="cart-badge" style="display:none">0</span>
      </a>
      <button class="nav-btn" id="themeToggleBtn"><span class="nav-icon">🌙</span><span>Theme</span></button>
    </div>
  </nav>
  <div class="cat-bar">
    <div class="cat-bar-inner">
      ${CATEGORIES.map(c => `
        <a href="listing.html?category=${encodeURIComponent(c.name)}" class="cat-item">
          <span class="cat-icon">${c.icon}</span>
          <span>${c.name}</span>
        </a>
      `).join('')}
    </div>
  </div>
  `;
}

function renderFooter() {
  return `
  <footer class="footer">
    <div class="footer-main">
      <div class="footer-col">
        <h4>About</h4>
        <div class="footer-links">
          <a href="#">Contact Us</a>
          <a href="#">About ShopKart</a>
          <a href="#">Careers</a>
          <a href="#">ShopKart Stories</a>
          <a href="#">Press</a>
          <a href="#">Corporate Information</a>
        </div>
      </div>
      <div class="footer-col">
        <h4>Help</h4>
        <div class="footer-links">
          <a href="orders.html">Track Order</a>
          <a href="#">Shipping</a>
          <a href="#">Cancellation & Returns</a>
          <a href="#">FAQ</a>
          <a href="#">Report Infringement</a>
        </div>
      </div>
      <div class="footer-col">
        <h4>Policy</h4>
        <div class="footer-links">
          <a href="#">Return Policy</a>
          <a href="#">Terms Of Use</a>
          <a href="#">Security</a>
          <a href="#">Privacy</a>
          <a href="#">Sitemap</a>
        </div>
      </div>
      <div class="footer-col">
        <h4>Stay Connected</h4>
        <div class="footer-newsletter">
          <input type="email" placeholder="Your email address" id="newsletterEmail">
          <button onclick="subscribeNewsletter()">Subscribe</button>
        </div>
        <div class="social-icons mt-16">
          <span class="social-icon">f</span>
          <span class="social-icon">𝕏</span>
          <span class="social-icon">📷</span>
          <span class="social-icon">▶</span>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© 2026 ShopKart.com — Built with Node.js, Express & MongoDB</span>
      <span>Made for portfolio demonstration purposes</span>
    </div>
  </footer>
  `;
}

function subscribeNewsletter() {
  const input = document.getElementById('newsletterEmail');
  if (input && input.value) {
    showToast('Subscribed successfully! 🎉', 'success');
    input.value = '';
  } else {
    showToast('Please enter a valid email', 'error');
  }
}

function injectLayout() {
  const navMount = document.getElementById('navbar-mount');
  const footerMount = document.getElementById('footer-mount');
  if (navMount) navMount.innerHTML = renderNavbar();
  if (footerMount) footerMount.innerHTML = renderFooter();

  // Re-bind events that depend on injected DOM
  initSearchSuggestions();
  renderNavAuth();
  updateCartBadge();
  const themeBtn = document.getElementById('themeToggleBtn');
  if (themeBtn) themeBtn.onclick = toggleTheme;
}

document.addEventListener('DOMContentLoaded', injectLayout);

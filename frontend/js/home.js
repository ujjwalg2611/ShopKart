/* ============================================================
   ShopKart — Home Page Logic
============================================================ */

const homeCategoryGridData = [
  { name: 'Electronics', icon: '💻', sub: 'Top deals' },
  { name: 'Fashion', icon: '👗', sub: 'New arrivals' },
  { name: 'Home & Kitchen', icon: '🏠', sub: 'Up to 60% off' },
  { name: 'Beauty', icon: '💄', sub: 'Trending now' },
  { name: 'Sports', icon: '⚽', sub: 'Gear up' },
  { name: 'Books', icon: '📚', sub: 'Bestsellers' },
  { name: 'Toys', icon: '🧸', sub: 'For kids' },
  { name: 'Grocery', icon: '🛒', sub: 'Daily needs' },
];

function renderCategoryGrid() {
  const grid = document.getElementById('categoryGrid');
  if (!grid) return;
  grid.innerHTML = homeCategoryGridData.map(c => `
    <div class="cat-grid-item" onclick="navigateTo('listing.html?category=${encodeURIComponent(c.name)}')">
      <div class="cat-grid-icon">${c.icon}</div>
      <div class="cat-grid-name">${c.name}</div>
      <div class="cat-grid-sub">${c.sub}</div>
    </div>
  `).join('');
}

// Carousel logic
let carouselIndex = 0;
let carouselTimer = null;

function initCarousel() {
  const track = document.getElementById('carouselTrack');
  const dotsContainer = document.getElementById('carouselDots');
  if (!track) return;
  const slides = track.children;
  const total = slides.length;

  dotsContainer.innerHTML = Array.from(slides).map((_, i) =>
    `<button class="carousel-dot ${i === 0 ? 'active' : ''}" data-i="${i}"></button>`
  ).join('');

  function goTo(i) {
    carouselIndex = (i + total) % total;
    track.style.transform = `translateX(-${carouselIndex * 100}%)`;
    dotsContainer.querySelectorAll('.carousel-dot').forEach((d, idx) => d.classList.toggle('active', idx === carouselIndex));
  }

  document.getElementById('carouselNext').onclick = () => { goTo(carouselIndex + 1); resetTimer(); };
  document.getElementById('carouselPrev').onclick = () => { goTo(carouselIndex - 1); resetTimer(); };
  dotsContainer.querySelectorAll('.carousel-dot').forEach(dot => {
    dot.onclick = () => { goTo(Number(dot.dataset.i)); resetTimer(); };
  });

  function resetTimer() {
    clearInterval(carouselTimer);
    carouselTimer = setInterval(() => goTo(carouselIndex + 1), 4000);
  }
  resetTimer();
}

// Countdown timer for deals
function initCountdown() {
  const endTime = new Date();
  endTime.setHours(23, 59, 59, 999);

  function update() {
    const diff = endTime - new Date();
    if (diff <= 0) { endTime.setDate(endTime.getDate() + 1); return; }
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    const s = Math.floor((diff % 60000) / 1000);
    document.getElementById('cdHours').textContent = String(h).padStart(2, '0');
    document.getElementById('cdMins').textContent = String(m).padStart(2, '0');
    document.getElementById('cdSecs').textContent = String(s).padStart(2, '0');
  }
  update();
  setInterval(update, 1000);
}

async function loadHomeData() {
  try {
    const [featuredRes, allRes] = await Promise.all([
      api.get('/products?featured=true&limit=10'),
      api.get('/products?limit=8'),
    ]);

    renderProductCards(document.getElementById('dealsScroll'), featuredRes.products.slice(0, 6));
    renderProductCards(document.getElementById('featuredScroll'), featuredRes.products);
    renderProductCards(document.getElementById('allProductsGrid'), allRes.products);
  } catch (err) {
    console.error(err);
    showToast(err.message, 'error');
    document.getElementById('allProductsGrid').innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">⚠️</div><h2>Could not load products</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function loadRecentlyViewed() {
  const recent = getRecentlyViewed();
  if (recent.length === 0) return;
  document.getElementById('recentlyViewedSection').classList.remove('hidden');
  renderProductCards(document.getElementById('recentlyViewedScroll'), recent);
}

document.addEventListener('DOMContentLoaded', () => {
  renderCategoryGrid();
  initCarousel();
  initCountdown();
  loadHomeData();
  loadRecentlyViewed();

  // Real-time stock updates
  const socket = initSocket();
  if (socket) {
    socket.on('stockUpdate', (data) => {
      console.log('Stock updated', data);
    });
  }
});

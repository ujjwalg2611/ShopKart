/* ============================================================
   ShopKart — Listing Page Logic
============================================================ */

const ALL_CATEGORIES = ['Electronics', 'Fashion', 'Home & Kitchen', 'Beauty', 'Sports', 'Books', 'Toys', 'Grocery'];
const ALL_BRANDS = ['Samsung', 'Apple', 'Sony', 'Nike', "Levi's", 'Instant Pot', 'Dyson', 'LEGO', "L'Oreal", 'Liforme', 'Morgan Housel'];

let listingState = {
  category: getQueryParam('category') || '',
  brand: '',
  minPrice: '',
  maxPrice: '',
  rating: '',
  search: getQueryParam('search') || '',
  sort: 'relevance',
  page: 1,
  limit: 12,
};

function renderCategoryFilters() {
  const container = document.getElementById('categoryFilters');
  container.innerHTML = ALL_CATEGORIES.map(c => `
    <div class="filter-checkbox">
      <input type="radio" name="categoryFilter" id="cat_${c}" value="${c}" ${listingState.category === c ? 'checked' : ''}>
      <label for="cat_${c}">${c}</label>
    </div>
  `).join('');
  container.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', () => {
      listingState.category = input.value;
      listingState.page = 1;
      loadListing();
    });
  });
}

function renderBrandFilters() {
  const container = document.getElementById('brandFilters');
  container.innerHTML = ALL_BRANDS.map(b => `
    <div class="filter-checkbox">
      <input type="checkbox" id="brand_${b}" value="${b}">
      <label for="brand_${b}">${b}</label>
    </div>
  `).join('');
  container.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', () => {
      const checked = Array.from(container.querySelectorAll('input:checked')).map(i => i.value);
      listingState.brand = checked.join(',');
      listingState.page = 1;
      loadListing();
    });
  });
}

function bindRatingFilters() {
  document.querySelectorAll('input[name="rating"]').forEach(input => {
    input.addEventListener('change', () => {
      listingState.rating = input.value;
      listingState.page = 1;
      loadListing();
    });
  });
}

function bindOtherControls() {
  document.getElementById('applyPriceBtn').addEventListener('click', () => {
    listingState.minPrice = document.getElementById('minPriceInput').value;
    listingState.maxPrice = document.getElementById('maxPriceInput').value;
    listingState.page = 1;
    loadListing();
  });

  document.getElementById('sortSelect').addEventListener('change', (e) => {
    listingState.sort = e.target.value;
    listingState.page = 1;
    loadListing();
  });

  document.getElementById('clearFiltersBtn').addEventListener('click', () => {
    listingState = { category: '', brand: '', minPrice: '', maxPrice: '', rating: '', search: '', sort: 'relevance', page: 1, limit: 12 };
    document.querySelectorAll('input[type="checkbox"]').forEach(i => i.checked = false);
    document.querySelectorAll('input[type="radio"]').forEach(i => i.checked = false);
    document.getElementById('minPriceInput').value = '';
    document.getElementById('maxPriceInput').value = '';
    document.getElementById('sortSelect').value = 'relevance';
    loadListing();
  });

  const mobileToggle = document.getElementById('mobileFilterToggle');
  if (window.innerWidth <= 768) {
    mobileToggle.style.display = 'inline-block';
    mobileToggle.addEventListener('click', () => {
      document.getElementById('filterSidebar').classList.toggle('open');
    });
  }
}

async function loadListing() {
  const grid = document.getElementById('listingGrid');
  grid.innerHTML = Array(8).fill('<div class="skeleton skeleton-card"><div class="skeleton skeleton-img"></div><div class="skeleton skeleton-line"></div></div>').join('');

  const params = new URLSearchParams();
  if (listingState.category) params.set('category', listingState.category);
  if (listingState.brand) params.set('brand', listingState.brand.split(',')[0]); // simple single-brand API support
  if (listingState.minPrice) params.set('minPrice', listingState.minPrice);
  if (listingState.maxPrice) params.set('maxPrice', listingState.maxPrice);
  if (listingState.rating) params.set('rating', listingState.rating);
  if (listingState.search) params.set('search', listingState.search);
  if (listingState.sort) params.set('sort', listingState.sort);
  params.set('page', listingState.page);
  params.set('limit', listingState.limit);

  try {
    const data = await api.get(`/products?${params.toString()}`);
    renderProductCards(grid, data.products);
    document.getElementById('resultsCount').textContent = data.total;
    document.getElementById('resultsLabel').textContent = listingState.search
      ? `Showing results for "${listingState.search}"`
      : (listingState.category ? `Showing ${listingState.category}` : 'Showing all products');
    renderPagination(data.pages, data.page);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">⚠️</div><h2>Could not load products</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function renderPagination(pages, currentPage) {
  const container = document.getElementById('paginationControls');
  if (pages <= 1) { container.innerHTML = ''; return; }
  let html = `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} data-p="${currentPage - 1}">‹</button>`;
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - currentPage) <= 1) {
      html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-p="${i}">${i}</button>`;
    } else if (Math.abs(i - currentPage) === 2) {
      html += `<span style="padding:0 4px">...</span>`;
    }
  }
  html += `<button class="page-btn" ${currentPage === pages ? 'disabled' : ''} data-p="${currentPage + 1}">›</button>`;
  container.innerHTML = html;
  container.querySelectorAll('.page-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      listingState.page = Number(btn.dataset.p);
      loadListing();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderCategoryFilters();
  renderBrandFilters();
  bindRatingFilters();
  bindOtherControls();
  loadListing();

  const socket = initSocket();
  if (socket) socket.on('stockUpdate', () => loadListing());
});

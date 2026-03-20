// frontend/js/app.js
'use strict';

// ── Session (mock auth) ───────────────────────────────────────────────────────
let SESSION = JSON.parse(localStorage.getItem('lb_session') || 'null');
if (!SESSION) {
  SESSION = {
    userId:   'u_' + Math.random().toString(36).slice(2, 8),
    username: 'Guest_' + Math.floor(Math.random() * 9000 + 1000),
  };
  localStorage.setItem('lb_session', JSON.stringify(SESSION));
}

// ── State ─────────────────────────────────────────────────────────────────────
let allListings   = [];
let activeFilters = {};
let currentSort   = 'newest';
let activeChatRoom = null;

// ── DOM refs ──────────────────────────────────────────────────────────────────
const $ = (sel) => document.querySelector(sel);
const listingsGrid      = $('#listings-grid');
const searchInput       = $('#search-input');
const filterCategory    = $('#filter-category');
const filterCondition   = $('#filter-condition');
const filterCity        = $('#filter-city');
const filterStatus      = $('#filter-status');
const filterMinPrice    = $('#filter-min-price');
const filterMaxPrice    = $('#filter-max-price');
const sortSelect        = $('#sort-select');
const statsBar          = $('#stats-bar');
const loadingOverlay    = $('#loading-overlay');
const toast             = $('#toast');

// ── Helpers ───────────────────────────────────────────────────────────────────
function showLoading(v) { loadingOverlay.classList.toggle('hidden', !v); }

let toastTimer;
function showToast(msg, type = 'success') {
  toast.textContent = msg;
  toast.className   = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

function formatPrice(p) {
  return '₹' + Number(p).toLocaleString('en-IN');
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr + 'Z').getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

const CONDITION_LABEL = {
  new: 'New', like_new: 'Like New', good: 'Good', fair: 'Fair', poor: 'Poor'
};
const CONDITION_CLASS = {
  new: 'badge-new', like_new: 'badge-like-new', good: 'badge-good', fair: 'badge-fair', poor: 'badge-poor'
};
const CATEGORY_ICON = {
  electronics: '📱', furniture: '🪑', clothing: '👕', vehicles: '🚗',
  books: '📚', sports: '⚽', other: '📦'
};

// ── Render listings ───────────────────────────────────────────────────────────
function renderListings(items) {
  if (!items.length) {
    listingsGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h3>No listings found</h3>
        <p>Try adjusting your filters or be the first to post in this category!</p>
      </div>`;
    return;
  }

  listingsGrid.innerHTML = items.map(item => `
    <div class="listing-card ${item.status === 'sold' ? 'sold' : ''}" data-id="${item.id}">
      <div class="card-image-wrap">
        <img
          src="${item.image_url || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&q=80'}"
          alt="${item.title}"
          loading="lazy"
          onerror="this.src='https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&q=80'"
        />
        ${item.status === 'sold' ? '<div class="sold-ribbon">SOLD</div>' : ''}
        <span class="card-category">${CATEGORY_ICON[item.category] || '📦'} ${item.category}</span>
      </div>
      <div class="card-body">
        <div class="card-top">
          <h3 class="card-title">${escHtml(item.title)}</h3>
          <span class="card-price">${formatPrice(item.price)}</span>
        </div>
        <p class="card-desc">${escHtml(item.description).slice(0, 90)}${item.description.length > 90 ? '…' : ''}</p>
        <div class="card-meta">
          <span class="badge ${CONDITION_CLASS[item.condition]}">${CONDITION_LABEL[item.condition]}</span>
          <span class="card-city">📍 ${escHtml(item.city)}</span>
          <span class="card-time">${timeAgo(item.created_at)}</span>
        </div>
        <div class="card-seller">
          <div class="seller-avatar">${item.seller_name.charAt(0).toUpperCase()}</div>
          <span>${escHtml(item.seller_name)}</span>
          <span class="card-views">👁 ${item.views}</span>
        </div>
        <div class="card-actions">
          <button class="btn btn-outline btn-sm" onclick="openDetail(${item.id})">View Details</button>
          ${item.status === 'available' && item.seller_id !== SESSION.userId
            ? `<button class="btn btn-primary btn-sm" onclick="openChat(${item.id}, '${escHtml(item.seller_id)}', '${escHtml(item.seller_name)}')">💬 Chat</button>`
            : ''}
          ${item.seller_id === SESSION.userId
            ? `<button class="btn btn-danger btn-sm" onclick="deleteListing(${item.id})">Delete</button>`
            : ''}
        </div>
      </div>
    </div>
  `).join('');
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Load listings ─────────────────────────────────────────────────────────────
async function loadListings() {
  showLoading(true);
  try {
    const params = { ...activeFilters, sort: currentSort };
    Object.keys(params).forEach(k => (!params[k] && params[k] !== 0) && delete params[k]);
    const data = await API.getListings(params);
    allListings = data.data;
    renderListings(allListings);
    loadStats();
  } catch (e) {
    showToast('Failed to load listings: ' + e.message, 'error');
  } finally {
    showLoading(false);
  }
}

async function loadStats() {
  try {
    const { data } = await API.getStats();
    statsBar.innerHTML = `
      <div class="stat-item"><span class="stat-num">${data.total}</span><span class="stat-label">Total</span></div>
      <div class="stat-item"><span class="stat-num green">${data.available}</span><span class="stat-label">Available</span></div>
      <div class="stat-item"><span class="stat-num grey">${data.sold}</span><span class="stat-label">Sold</span></div>
      <div class="stat-item"><span class="stat-num">${formatPrice(data.avg_price || 0)}</span><span class="stat-label">Avg Price</span></div>
      <div class="stat-item"><span class="stat-num">${data.electronics}</span><span class="stat-label">📱 Electronics</span></div>
      <div class="stat-item"><span class="stat-num">${data.vehicles}</span><span class="stat-label">🚗 Vehicles</span></div>
    `;
  } catch (_) {}
}

// ── Filters & search ──────────────────────────────────────────────────────────
let searchDebounce;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    activeFilters.search = searchInput.value.trim();
    loadListings();
  }, 350);
});

[filterCategory, filterCondition, filterCity, filterStatus, sortSelect].forEach(el => {
  el.addEventListener('change', applyFilters);
});

filterMinPrice.addEventListener('change', applyFilters);
filterMaxPrice.addEventListener('change', applyFilters);

function applyFilters() {
  activeFilters = {
    search:    searchInput.value.trim(),
    category:  filterCategory.value,
    condition: filterCondition.value,
    city:      filterCity.value.trim(),
    status:    filterStatus.value,
    minPrice:  filterMinPrice.value,
    maxPrice:  filterMaxPrice.value,
  };
  currentSort = sortSelect.value;
  loadListings();
}

$('#btn-clear-filters').addEventListener('click', () => {
  searchInput.value = '';
  filterCategory.value = '';
  filterCondition.value = '';
  filterCity.value = '';
  filterStatus.value = '';
  filterMinPrice.value = '';
  filterMaxPrice.value = '';
  sortSelect.value = 'newest';
  activeFilters = {};
  currentSort   = 'newest';
  loadListings();
});

// ── Detail modal ──────────────────────────────────────────────────────────────
async function openDetail(id) {
  try {
    const { data: item } = await API.getListing(id);
    const modal = $('#detail-modal');
    $('#detail-body').innerHTML = `
      <div class="detail-layout">
        <div class="detail-img-wrap">
          <img src="${item.image_url || 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&q=80'}"
               alt="${escHtml(item.title)}"
               onerror="this.src='https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&q=80'" />
          ${item.status === 'sold' ? '<div class="sold-ribbon">SOLD</div>' : ''}
        </div>
        <div class="detail-info">
          <span class="badge ${CONDITION_CLASS[item.condition]}">${CONDITION_LABEL[item.condition]}</span>
          <h2>${escHtml(item.title)}</h2>
          <div class="detail-price">${formatPrice(item.price)}</div>
          <p class="detail-desc">${escHtml(item.description)}</p>
          <div class="detail-grid">
            <div><strong>Category</strong><span>${CATEGORY_ICON[item.category]} ${item.category}</span></div>
            <div><strong>City</strong><span>📍 ${escHtml(item.city)}</span></div>
            <div><strong>Posted</strong><span>${timeAgo(item.created_at)}</span></div>
            <div><strong>Views</strong><span>👁 ${item.views}</span></div>
          </div>
          <div class="detail-seller">
            <div class="seller-avatar lg">${item.seller_name.charAt(0).toUpperCase()}</div>
            <div>
              <strong>${escHtml(item.seller_name)}</strong><br>
              ${item.seller_phone ? `<a href="tel:${item.seller_phone}">📞 ${item.seller_phone}</a>` : ''}
            </div>
          </div>
          ${item.status === 'available' && item.seller_id !== SESSION.userId ? `
            <div class="detail-actions">
              <button class="btn btn-primary" onclick="openChat(${item.id}, '${escHtml(item.seller_id)}', '${escHtml(item.seller_name)}'); closeModal('detail-modal')">
                💬 Chat with Seller
              </button>
            </div>` : ''}
          ${item.seller_id === SESSION.userId ? `
            <div class="detail-actions">
              <button class="btn btn-outline" onclick="toggleSoldStatus(${item.id}, '${item.status}')">
                ${item.status === 'available' ? '✅ Mark as Sold' : '🔄 Mark as Available'}
              </button>
            </div>` : ''}
        </div>
      </div>`;
    modal.classList.remove('hidden');
    modal.classList.add('open');
  } catch (e) {
    showToast('Failed to load listing: ' + e.message, 'error');
  }
}

async function toggleSoldStatus(id, currentStatus) {
  try {
    const newStatus = currentStatus === 'available' ? 'sold' : 'available';
    await API.updateListing(id, { status: newStatus });
    showToast(`Marked as ${newStatus}!`);
    closeModal('detail-modal');
    loadListings();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

function closeModal(id) {
  const m = $(`#${id}`);
  m.classList.remove('open');
  setTimeout(() => m.classList.add('hidden'), 250);
}

// Close modals on backdrop click
document.querySelectorAll('.modal-backdrop').forEach(el => {
  el.addEventListener('click', (e) => {
    if (e.target === el) closeModal(el.id);
  });
});
document.querySelectorAll('.modal-close').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.closest('.modal-backdrop').id));
});

// ── Sell form ─────────────────────────────────────────────────────────────────
$('#btn-sell').addEventListener('click', () => {
  $('#sell-modal').classList.remove('hidden');
  $('#sell-modal').classList.add('open');
});

$('#sell-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const btn  = form.querySelector('[type=submit]');
  btn.disabled   = true;
  btn.textContent = 'Posting…';
  try {
    await API.createListing({
      title:        form.title.value.trim(),
      description:  form.description.value.trim(),
      price:        +form.price.value,
      category:     form.category.value,
      condition:    form.condition.value,
      city:         form.city.value.trim(),
      seller_id:    SESSION.userId,
      seller_name:  SESSION.username,
      seller_phone: form.phone.value.trim(),
      image_url:    form.image_url.value.trim() || undefined,
    });
    showToast('🎉 Listing posted!');
    form.reset();
    closeModal('sell-modal');
    loadListings();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    btn.disabled    = false;
    btn.textContent = 'Post Listing';
  }
});

// ── Delete listing ────────────────────────────────────────────────────────────
async function deleteListing(id) {
  if (!confirm('Delete this listing?')) return;
  try {
    await API.deleteListing(id);
    showToast('Listing deleted');
    loadListings();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

// ── Chat ──────────────────────────────────────────────────────────────────────
window.openDetail = openDetail;
window.openChat   = openChat;
window.deleteListing = deleteListing;

function openChat(listingId, sellerId, sellerName) {
  // Room = sorted pair of userIds + listing
  const users = [SESSION.userId, sellerId].sort();
  activeChatRoom = `listing_${listingId}_${users[0]}_${users[1]}`;
  window.ChatModule.open({
    roomId:     activeChatRoom,
    listingId,
    sellerId,
    sellerName,
  });
}

// ── Init ──────────────────────────────────────────────────────────────────────
$('#user-display').textContent = SESSION.username;
loadListings();

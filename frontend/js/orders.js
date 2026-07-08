/* ============================================================
   ShopKart — Orders Page (My Orders)
============================================================ */

const statusClassMap = {
  Processing: 'status-processing',
  Confirmed: 'status-confirmed',
  Shipped: 'status-shipped',
  'Out for Delivery': 'status-out',
  Delivered: 'status-delivered',
  Cancelled: 'status-cancelled',
  Returned: 'status-returned',
};

async function loadOrders() {
  const container = document.getElementById('ordersList');
  if (!store.isLoggedIn()) {
    container.innerHTML = `<div class="empty-state"><div class="empty-icon">🔒</div><h2>Please login to view orders</h2><a href="login.html" class="empty-cta">Login</a></div>`;
    return;
  }
  try {
    const data = await api.get('/orders/my');
    if (data.orders.length === 0) {
      container.innerHTML = `<div class="empty-state"><div class="empty-icon">📦</div><h2>No orders yet</h2><p>When you place an order, it will appear here</p><a href="index.html" class="empty-cta">Start Shopping</a></div>`;
      return;
    }
    container.innerHTML = data.orders.map(renderOrderCard).join('');
    bindOrderEvents();
  } catch (err) {
    container.innerHTML = `<div class="empty-state"><h2>Could not load orders</h2><p>${escapeHtml(err.message)}</p></div>`;
  }
}

function renderOrderCard(order) {
  const statusClass = statusClassMap[order.status] || 'status-processing';
  return `
  <div class="order-card">
    <div class="order-card-header">
      <div>
        <strong>Order #${order._id.slice(-10).toUpperCase()}</strong>
        <div style="font-size:12px;color:var(--text-secondary)">Placed on ${formatDate(order.createdAt)}</div>
      </div>
      <span class="order-status ${statusClass}">${order.status}</span>
    </div>
    <div style="padding:16px">
      ${order.items.slice(0, 2).map(i => `
        <div class="flex gap-8" style="margin-bottom:8px;align-items:center">
          <img src="${i.image}" style="width:48px;height:48px;object-fit:contain" onerror="this.style.display='none'">
          <div style="flex:1">
            <div style="font-size:14px">${escapeHtml(i.name)}</div>
            <div style="font-size:12px;color:var(--text-secondary)">Qty: ${i.quantity} ${i.variant ? `• ${escapeHtml(i.variant)}` : ''}</div>
          </div>
          <div style="font-weight:600">${formatPrice(i.price * i.quantity)}</div>
        </div>
      `).join('')}
      ${order.items.length > 2 ? `<div style="font-size:13px;color:var(--text-secondary)">+ ${order.items.length - 2} more item(s)</div>` : ''}

      <div class="flex" style="justify-content:space-between;align-items:center;margin-top:12px;padding-top:12px;border-top:1px solid var(--border)">
        <div>
          <strong>${formatPrice(order.totalAmount)}</strong>
          <span style="font-size:12px;color:var(--text-secondary);margin-left:8px">${order.paymentMethod}</span>
        </div>
        <div class="flex gap-8">
          <button class="admin-btn admin-btn-outline" data-toggle-details="${order._id}">View Details</button>
          ${!['Delivered', 'Cancelled'].includes(order.status) ? `<button class="admin-btn admin-btn-danger" data-cancel="${order._id}">Cancel Order</button>` : ''}
        </div>
      </div>

      <div class="hidden mt-16" id="details_${order._id}">
        <strong style="font-size:13px">Order Timeline</strong>
        <div style="margin-top:8px">
          ${order.statusHistory.map(h => `
            <div style="font-size:13px;padding:6px 0;border-left:2px solid var(--primary);padding-left:12px;margin-left:6px;position:relative">
              <strong>${h.status}</strong> — ${formatDate(h.updatedAt)}
              ${h.note ? `<div style="color:var(--text-secondary)">${escapeHtml(h.note)}</div>` : ''}
            </div>
          `).join('')}
        </div>
        <strong style="font-size:13px;display:block;margin-top:12px">Delivery Address</strong>
        <p style="font-size:13px;color:var(--text-secondary);margin-top:4px">
          ${escapeHtml(order.shippingAddress.name)}, ${escapeHtml(order.shippingAddress.address)}, ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} - ${escapeHtml(order.shippingAddress.pincode)}<br>
          Phone: ${escapeHtml(order.shippingAddress.phone)}
        </p>
      </div>
    </div>
  </div>`;
}

function bindOrderEvents() {
  document.querySelectorAll('[data-toggle-details]').forEach(btn => {
    btn.addEventListener('click', () => {
      const el = document.getElementById(`details_${btn.dataset.toggleDetails}`);
      el.classList.toggle('hidden');
      btn.textContent = el.classList.contains('hidden') ? 'View Details' : 'Hide Details';
    });
  });
  document.querySelectorAll('[data-cancel]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('Are you sure you want to cancel this order?')) return;
      try {
        await api.put(`/orders/${btn.dataset.cancel}/cancel`);
        showToast('Order cancelled successfully', 'success');
        loadOrders();
      } catch (err) { showToast(err.message, 'error'); }
    });
  });
}

document.addEventListener('DOMContentLoaded', loadOrders);

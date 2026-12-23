// modules/orders.js – Complete Master Order Management Module for Phase 3

import {
  getAll,
  addItem,
  updateItem,
  generateNextOrderNumber,
  incrementOrderSequence,
  logActivity,
  convertOrderToBill,
  getCategoryPriority
} from '../js/mock-data.js';
import { getSession } from '../js/auth.js';
import { showToast, formatCurrency } from '../js/utils/ui.js';
import { uploadBillImageToDrive, GOOGLE_DRIVE_FOLDER_URL } from '../js/drive-service.js';
import { printDocumentOnly } from './bills.js';

let state = {
  searchQuery: '',
  statusFilter: 'all',
  customerFilter: 'all',
  amountRangeFilter: 'all',
  orderDateFilter: '',
  deliveryDateFilter: '',
  sortBy: 'date_desc',
  currentPage: 1,
  pageSize: 7
};

function renderOrdersModule(container) {
  const session = getSession() || { name: 'Alex Morgan', role: 'admin' };
  const orders = getAll('orders');

  const pendingCount = orders.filter(o => o.status === 'Pending').length;
  const confirmedCount = orders.filter(o => o.status === 'Confirmed').length;
  const inProgressCount = orders.filter(o => o.status === 'In Progress').length;
  const completedCount = orders.filter(o => o.status === 'Completed').length;
  const cancelledCount = orders.filter(o => o.status === 'Cancelled').length;

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Page Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Orders</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Sales order tracking, dynamic itemized carts, status workflows, and billing conversions.
          </p>
        </div>
        <div>
          <button id="createNewOrderBtn" class="btn btn-primary">
            <i data-lucide="plus" style="width: 16px; height: 16px;"></i>
            <span>Create New Order</span>
          </button>
        </div>
      </div>

      <!-- Quick Metrics Strip -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px;">
        <div class="card" style="padding: 12px 16px; text-align: center;">
          <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">Total Orders</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: var(--color-text-main);">${orders.length}</div>
        </div>
        <div class="card" style="padding: 12px 16px; text-align: center; border-left: 3px solid #f59e0b;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #d97706; text-transform: uppercase;">Pending</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #d97706;">${pendingCount}</div>
        </div>
        <div class="card" style="padding: 12px 16px; text-align: center; border-left: 3px solid #3b82f6;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #2563eb; text-transform: uppercase;">Confirmed</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #2563eb;">${confirmedCount}</div>
        </div>
        <div class="card" style="padding: 12px 16px; text-align: center; border-left: 3px solid #8b5cf6;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #7c3aed; text-transform: uppercase;">In Progress</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #7c3aed;">${inProgressCount}</div>
        </div>
        <div class="card" style="padding: 12px 16px; text-align: center; border-left: 3px solid #059669;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #059669; text-transform: uppercase;">Completed</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #059669;">${completedCount}</div>
        </div>
        <div class="card" style="padding: 12px 16px; text-align: center; border-left: 3px solid #dc2626;">
          <span style="font-size: 0.72rem; font-weight: 700; color: #dc2626; text-transform: uppercase;">Cancelled</span>
          <div style="font-size: 1.3rem; font-weight: 800; color: #dc2626;">${cancelledCount}</div>
        </div>
      </div>

      <!-- Main Listing Card -->
      <div class="card">
        <!-- Filter & Search Bar -->
        <div class="filters-bar">
          <div class="filter-group-left">
            <div class="search-input-wrapper">
              <i data-lucide="search" style="width: 15px; height: 15px;"></i>
              <input
                type="text"
                id="ordersSearchInput"
                class="search-input"
                placeholder="Search by order #, customer, phone..."
                value="${state.searchQuery}"
              />
            </div>

            <!-- Status Filter -->
            <select id="orderStatusFilter" class="filter-select">
              <option value="all" ${state.statusFilter === 'all' ? 'selected' : ''}>Status: All</option>
              <option value="Pending" ${state.statusFilter === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="Confirmed" ${state.statusFilter === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
              <option value="In Progress" ${state.statusFilter === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Completed" ${state.statusFilter === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Cancelled" ${state.statusFilter === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>

            <!-- Customer Filter -->
            <select id="orderCustomerFilter" class="filter-select">
              <option value="all">Customer: All</option>
            </select>

            <!-- Amount Range -->
            <select id="orderAmountFilter" class="filter-select">
              <option value="all" ${state.amountRangeFilter === 'all' ? 'selected' : ''}>Amount: All</option>
              <option value="under_5000" ${state.amountRangeFilter === 'under_5000' ? 'selected' : ''}>Under ₹5,000</option>
              <option value="5000_15000" ${state.amountRangeFilter === '5000_15000' ? 'selected' : ''}>₹5,000 – ₹15,000</option>
              <option value="above_15000" ${state.amountRangeFilter === 'above_15000' ? 'selected' : ''}>Above ₹15,000</option>
            </select>

            <!-- Order Date Filter -->
            <div style="display: flex; align-items: center; gap: 4px;">
              <span style="font-size: 0.74rem; color: var(--color-text-muted); font-weight: 600;">Date:</span>
              <input type="date" id="orderDateFilterInput" class="filter-select" style="padding: 6px 8px;" value="${state.orderDateFilter}" />
            </div>

            <button id="clearOrdersFiltersBtn" class="btn btn-ghost btn-sm" title="Clear all filters">
              <i data-lucide="x-circle" style="width: 14px; height: 14px;"></i>
              <span>Clear</span>
            </button>
          </div>

          <div class="filter-group-right">
            <label style="font-size: 0.8rem; color: var(--color-text-secondary); font-weight: 600;">Sort:</label>
            <select id="orderSortSelect" class="filter-select">
              <option value="date_desc" ${state.sortBy === 'date_desc' ? 'selected' : ''}>Date (Newest First)</option>
              <option value="date_asc" ${state.sortBy === 'date_asc' ? 'selected' : ''}>Date (Oldest First)</option>
              <option value="amount_desc" ${state.sortBy === 'amount_desc' ? 'selected' : ''}>Amount (High–Low)</option>
              <option value="amount_asc" ${state.sortBy === 'amount_asc' ? 'selected' : ''}>Amount (Low–High)</option>
              <option value="order_desc" ${state.sortBy === 'order_desc' ? 'selected' : ''}>Order # (Desc)</option>
            </select>
          </div>
        </div>

        <!-- Table Container -->
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>ORDER NUMBER</th>
                <th>CUSTOMER NAME</th>
                <th>CONTACT</th>
                <th>ORDER DATE</th>
                <th>DELIVERY DATE</th>
                <th>TOTAL AMOUNT</th>
                <th>ADVANCE PAID</th>
                <th>REMAINING</th>
                <th>STATUS</th>
                <th>CREATED BY</th>
                <th style="text-align: right;">ACTIONS</th>
              </tr>
            </thead>
            <tbody id="ordersTableBody"></tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination-bar" id="ordersPaginationBar"></div>
      </div>
    </div>

    <!-- Modals Host -->
    <div id="orderModal" class="modal-overlay"></div>
  `;

  populateCustomerDropdown(container);
  attachEventListeners(container, session);
  renderTableRows(container, session);

  if (window.lucide) window.lucide.createIcons();
}

function populateCustomerDropdown(container) {
  const customers = getAll('customers');
  const custSelect = container.querySelector('#orderCustomerFilter');
  custSelect.innerHTML = `
    <option value="all">Customer: All</option>
    ${customers.map(c => `<option value="${c.name}" ${state.customerFilter === c.name ? 'selected' : ''}>${c.name}</option>`).join('')}
  `;
}

function getFilteredAndSortedOrders() {
  const raw = getAll('orders');
  const q = state.searchQuery.trim().toLowerCase();

  let filtered = raw.filter(o => {
    // Search query
    const matchSearch =
      !q ||
      (o.id && o.id.toLowerCase().includes(q)) ||
      (o.customer && o.customer.toLowerCase().includes(q)) ||
      (o.phone && o.phone.toLowerCase().includes(q));

    if (!matchSearch) return false;

    // Status filter
    if (state.statusFilter !== 'all' && o.status !== state.statusFilter) return false;

    // Customer filter
    if (state.customerFilter !== 'all' && o.customer !== state.customerFilter) return false;

    // Order date filter
    if (state.orderDateFilter && o.date !== state.orderDateFilter) return false;

    // Delivery date filter
    if (state.deliveryDateFilter && (!o.deliveryDateTime || !o.deliveryDateTime.startsWith(state.deliveryDateFilter))) return false;

    // Amount range filter
    const amt = Number(o.amount || 0);
    if (state.amountRangeFilter === 'under_5000' && amt >= 5000) return false;
    if (state.amountRangeFilter === '5000_15000' && (amt < 5000 || amt > 15000)) return false;
    if (state.amountRangeFilter === 'above_15000' && amt <= 15000) return false;

    return true;
  });

  // Sorting
  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'date_asc':
        return (a.date || '').localeCompare(b.date || '');
      case 'amount_desc':
        return (b.amount || 0) - (a.amount || 0);
      case 'amount_asc':
        return (a.amount || 0) - (b.amount || 0);
      case 'order_desc':
        return (b.id || '').localeCompare(a.id || '');
      case 'date_desc':
      default:
        return (b.date || '').localeCompare(a.date || '');
    }
  });

  return filtered;
}

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Completed': return 'badge-completed';
    case 'In Progress': return 'badge-progress';
    case 'Confirmed': return 'badge-progress';
    case 'Pending': return 'badge-pending';
    case 'Cancelled': return 'badge-unpaid';
    default: return 'badge-pending';
  }
}

function renderTableRows(container, session) {
  const tbody = container.querySelector('#ordersTableBody');
  const paginationBar = container.querySelector('#ordersPaginationBar');
  const orders = getFilteredAndSortedOrders();
  const bills = getAll('bills');

  const total = orders.length;
  const totalPages = Math.ceil(total / state.pageSize) || 1;
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageItems = orders.slice(startIdx, startIdx + state.pageSize);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align: center; padding: 48px 16px; color: var(--color-text-muted);">
          <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
            <i data-lucide="shopping-cart" style="width: 32px; height: 32px; opacity: 0.5;"></i>
            <span style="font-size: 0.95rem; font-weight: 600;">No orders found matching filters</span>
            <span style="font-size: 0.8rem;">Try clearing your filters or create a new order.</span>
          </div>
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems.map(o => {
      const isCompleted = o.status === 'Completed';
      const hasBill = Boolean((o.hasBill || o.billId) && bills.some(b => b.orderId === o.id || b.id === o.billId));
      const canGenerateBill = isCompleted && !hasBill;

      return `
        <tr>
          <td>
            <div style="display: flex; flex-direction: column;">
              <span style="font-weight: 700; color: var(--color-text-main); font-size: 0.88rem; font-family: var(--font-mono);">${o.id}</span>
              ${hasBill ? `<span style="font-size: 0.7rem; color: #059669; font-weight: 600;">Billed: ${o.billId}</span>` : ''}
              ${o.language === 'ta' ? `<span class="badge tamil-badge" style="width: fit-content; font-size: 0.65rem; margin-top: 2px;">தமிழ்</span>` : ''}
            </div>
          </td>
          <td>
            <span style="font-weight: 600; color: var(--color-text-main);">${o.customer}</span>
            ${o.customer_ta ? `<span style="display: block; font-size: 0.75rem; color: #0284c7; font-family: var(--font-tamil);">${o.customer_ta}</span>` : ''}
          </td>
          <td style="font-size: 0.82rem;">${o.phone || '—'}</td>
          <td style="font-size: 0.82rem; color: var(--color-text-secondary);">${o.date}</td>
          <td style="font-size: 0.8rem; color: var(--color-text-muted);">${o.deliveryDateTime ? o.deliveryDateTime.replace('T', ' ') : '—'}</td>
          <td>
            <span style="font-weight: 700; color: var(--color-text-main);">${formatCurrency(o.amount)}</span>
          </td>
          <td style="font-weight: 600; color: #059669;">
            ${formatCurrency(o.advancePaid || 0)}
          </td>
          <td>
            <span style="font-weight: 700; color: ${(o.remainingBalance || 0) > 0 ? '#d97706' : '#059669'};">
              ${formatCurrency(o.remainingBalance || 0)}
            </span>
          </td>
          <td>
            <!-- Interactive in-table status changer -->
            <select
              class="order-row-status-select badge ${getStatusBadgeClass(o.status)}"
              data-id="${o.id}"
              title="Click to update order status directly"
              style="cursor: pointer; border: 1px solid transparent; outline: none; font-family: inherit; font-size: 0.76rem; font-weight: 700; border-radius: 9999px; padding: 3px 8px;"
            >
              <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="Confirmed" ${o.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
              <option value="In Progress" ${o.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Completed" ${o.status === 'Completed' ? 'selected' : ''}>Completed</option>
              <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
          </td>
          <td style="font-size: 0.78rem; color: var(--color-text-muted);">${o.createdBy || 'Staff'}</td>
          <td style="text-align: right;">
            <div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px;">
              <!-- View Details -->
              <button class="btn btn-outline btn-sm action-view-order-btn" data-id="${o.id}" title="View Order Details">
                View
              </button>

              <!-- Edit Order (Only until billed) -->
              ${hasBill ? `
                <button class="btn btn-ghost btn-sm action-edit-order-btn" data-id="${o.id}" disabled title="Order is billed (${o.billId}). Delete the bill first to edit this order.">
                  <i data-lucide="lock" style="width: 14px; height: 14px; color: var(--color-text-muted);"></i>
                </button>
              ` : `
                <button class="btn btn-ghost btn-sm action-edit-order-btn" data-id="${o.id}" title="Edit Order">
                  <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
                </button>
              `}

              <!-- Generate Bill CTA -->
              <button
                class="btn ${canGenerateBill ? 'btn-primary' : 'btn-outline'} btn-sm action-generate-bill-btn"
                data-id="${o.id}"
                ${!canGenerateBill ? 'disabled' : ''}
                title="${canGenerateBill ? 'Generate Tax Invoice from Order' : (hasBill ? 'Bill already generated' : 'Available only for Completed orders')}"
              >
                <i data-lucide="${hasBill ? 'check' : 'file-text'}" style="width: 13px; height: 13px;"></i>
                <span>${hasBill ? 'Billed' : 'Bill'}</span>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Pagination bar
  paginationBar.innerHTML = `
    <span>Showing <strong>${total > 0 ? startIdx + 1 : 0}</strong> to <strong>${Math.min(startIdx + state.pageSize, total)}</strong> of <strong>${total}</strong> orders</span>
    <div class="pagination-controls">
      <button class="btn btn-outline btn-sm" id="prevOrderPageBtn" ${state.currentPage <= 1 ? 'disabled' : ''}>
        Previous
      </button>
      <span style="padding: 0 8px; font-weight: 600;">${state.currentPage} / ${totalPages}</span>
      <button class="btn btn-outline btn-sm" id="nextOrderPageBtn" ${state.currentPage >= totalPages ? 'disabled' : ''}>
        Next
      </button>
    </div>
  `;

  // Attach row actions
  tbody.querySelectorAll('.action-view-order-btn').forEach(b => {
    b.addEventListener('click', () => openOrderDetailModal(container, b.dataset.id, session));
  });

  tbody.querySelectorAll('.action-edit-order-btn').forEach(b => {
    b.addEventListener('click', () => openAddEditOrderModal(container, b.dataset.id, session));
  });

  tbody.querySelectorAll('.action-generate-bill-btn').forEach(b => {
    b.addEventListener('click', () => {
      const orderObj = orders.find(x => x.id === b.dataset.id);
      handleGenerateBill(container, b.dataset.id, session, orderObj ? orderObj.language : 'en');
    });
  });

  // Attach status change action directly from table
  tbody.querySelectorAll('.order-row-status-select').forEach(sel => {
    sel.addEventListener('change', (e) => {
      const orderId = e.target.dataset.id;
      const newStatus = e.target.value;
      const orderObj = orders.find(x => x.id === orderId);
      if (!orderObj) return;

      if (newStatus === 'Cancelled' && orderObj.status !== 'Cancelled') {
        if (!confirm(`Are you sure you want to cancel order ${orderObj.id}?`)) {
          e.target.value = orderObj.status;
          return;
        }
      }

      updateItem('orders', x => x.id === orderId, {
        status: newStatus,
        lastUpdated: new Date().toISOString()
      });

      logActivity(
        `Order ${orderId} status changed to "${newStatus}" by ${session.name}`,
        newStatus === 'Completed' ? 'green' : (newStatus === 'Cancelled' ? 'red' : 'blue'),
        orderId,
        session.name
      );

      showToast(`Order ${orderId} status updated to "${newStatus}".`);
      renderOrdersModule(container);
    });
  });

  const prevBtn = paginationBar.querySelector('#prevOrderPageBtn');
  const nextBtn = paginationBar.querySelector('#nextOrderPageBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (state.currentPage > 1) {
        state.currentPage--;
        renderTableRows(container, session);
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (state.currentPage < totalPages) {
        state.currentPage++;
        renderTableRows(container, session);
      }
    });
  }

  if (window.lucide) window.lucide.createIcons();
}

function attachEventListeners(container, session) {
  const searchInput = container.querySelector('#ordersSearchInput');
  const statusSelect = container.querySelector('#orderStatusFilter');
  const custSelect = container.querySelector('#orderCustomerFilter');
  const amountSelect = container.querySelector('#orderAmountFilter');
  const dateInput = container.querySelector('#orderDateFilterInput');
  const sortSelect = container.querySelector('#orderSortSelect');
  const clearBtn = container.querySelector('#clearOrdersFiltersBtn');
  const createBtn = container.querySelector('#createNewOrderBtn');

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session);
  });

  statusSelect.addEventListener('change', (e) => {
    state.statusFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session);
  });

  custSelect.addEventListener('change', (e) => {
    state.customerFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session);
  });

  amountSelect.addEventListener('change', (e) => {
    state.amountRangeFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session);
  });

  dateInput.addEventListener('change', (e) => {
    state.orderDateFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container, session);
  });

  sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderTableRows(container, session);
  });

  clearBtn.addEventListener('click', () => {
    state.searchQuery = '';
    state.statusFilter = 'all';
    state.customerFilter = 'all';
    state.amountRangeFilter = 'all';
    state.orderDateFilter = '';
    state.deliveryDateFilter = '';
    searchInput.value = '';
    statusSelect.value = 'all';
    custSelect.value = 'all';
    amountSelect.value = 'all';
    dateInput.value = '';
    state.currentPage = 1;
    renderTableRows(container, session);
    showToast('Filters cleared.');
  });

  createBtn.addEventListener('click', () => {
    openAddEditOrderModal(container, null, session);
  });
}

/** Open Create or Edit Order Modal */
function openAddEditOrderModal(container, orderId = null, session) {
  const modal = container.querySelector('#orderModal');
  const isEdit = orderId !== null;
  const orders = getAll('orders');
  const order = isEdit ? orders.find(o => o.id === orderId) : null;
  const bills = getAll('bills');
  const customers = getAll('customers').filter(c => c.status === 'active' || (order && order.customer === c.name));
  const products = getAll('products')
    .filter(p => p.status === 'active')
    .sort((a, b) => {
      const prioA = a.priority !== undefined ? Number(a.priority) : getCategoryPriority(a.category);
      const prioB = b.priority !== undefined ? Number(b.priority) : getCategoryPriority(b.category);
      if (prioA !== prioB) return prioA - prioB;
      return (a.name || '').localeCompare(b.name || '');
    });

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function createEmptyOrderItem() {
    return {
      productId: '',
      name: '',
      name_ta: '',
      category_ta: '',
      unit: '',
      unit_ta: '',
      price: 0,
      qty: 1,
      amount: 0
    };
  }

  function getItemPriority(item) {
    if (!item.productId && !item.name) return 9999;
    const p = products.find(prod => prod.id === item.productId || prod.name === item.name);
    if (p) {
      return p.priority !== undefined ? Number(p.priority) : getCategoryPriority(p.category);
    }
    return 99;
  }

  function sortOrderItemsByPriority(items) {
    return items.sort((a, b) => {
      const prioA = getItemPriority(a);
      const prioB = getItemPriority(b);
      if (prioA !== prioB) return prioA - prioB;
      return (a.name || '').localeCompare(b.name || '');
    });
  }

  const isBilled = Boolean(order && (order.hasBill || order.billId) && bills.some(b => b.orderId === order.id || b.id === order.billId));

  if (isEdit && isBilled) {
    showToast(`Order ${order.id} is already billed under ${order.billId} and cannot be edited. Delete the bill first to edit this order.`, 'error');
    return;
  }

  // Initial items: empty dropdown on new order, sorted by category priority
  let orderItems = (order && order.items && order.items.length > 0)
    ? JSON.parse(JSON.stringify(order.items))
    : [createEmptyOrderItem()];
  sortOrderItemsByPriority(orderItems);

  const today = new Date().toISOString().split('T')[0];
  const orderNumber = isEdit ? order.id : generateNextOrderNumber();

  modal.innerHTML = `
    <div class="modal-box modal-lg" style="max-width: 900px; display: flex; flex-direction: column; max-height: calc(100vh - 48px);">
      <div class="modal-header">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h3 style="margin: 0;">${isEdit ? `Edit Order (${order.id})` : 'Create New Sales Order'}</h3>
            <span class="badge" style="background:#f1f5f9; color:#475569; font-family:var(--font-mono); font-weight:700;">${orderNumber}</span>
          </div>
          <p style="font-size: 0.78rem; color: var(--color-text-muted); margin: 0;">Fill in customer billing details, line items, and advance payments.</p>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button type="button" id="headerSaveOrderBtn" class="btn btn-primary btn-sm" style="display: flex; align-items: center; gap: 5px;">
            <i data-lucide="save" style="width: 14px; height: 14px;"></i>
            <span>Save Order</span>
          </button>
          <button type="button" class="btn btn-ghost btn-icon modal-close-btn" title="Close">
            <i data-lucide="x" style="width: 18px; height: 18px;"></i>
          </button>
        </div>
      </div>

      <form id="orderForm" style="display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden;">
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 20px; overflow-y: auto; flex: 1 1 auto; min-height: 0;">
          ${isBilled ? `
            <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: var(--radius-md); padding: 12px; font-size: 0.82rem; color: #92400e;">
              <i data-lucide="alert-triangle" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>
              <strong>Financial Lock:</strong> This order has already been billed under <strong>${order.billId}</strong>. Item quantities, prices, and advance paid are locked to prevent ledger discrepancy.
            </div>
          ` : ''}

          <!-- SECTION A: CUSTOMER & DELIVERY DETAILS -->
          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 18px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; border-bottom: 1px solid var(--color-border-subtle); padding-bottom: 8px;">
              <h4 style="font-size: 0.92rem; font-weight: 700; color: var(--color-text-main); margin: 0;">A. Customer & Delivery Details</h4>
              <button type="button" id="quickAddCustBtn" class="btn btn-ghost btn-sm" style="color: var(--color-primary-700);">
                <i data-lucide="user-plus" style="width: 13px; height: 13px;"></i>
                <span>+ New Customer</span>
              </button>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">1. Customer <span class="required">*</span></label>
                <div class="prod-combobox-wrap" id="orderCustComboboxWrap">
                  <input type="hidden" id="orderCustSelect" value="${order ? escapeHtml(order.customer || '') : ''}" />
                  <input
                    type="text"
                    id="orderCustSearchInput"
                    class="form-input prod-combobox-input"
                    placeholder="-- Type to search or select customer --"
                    autocomplete="off"
                    value="${(() => {
                      if (!order || !order.customer) return '';
                      const c = customers.find(x => x.name === order.customer);
                      return escapeHtml(c && c.name_ta ? `${c.name} (${c.name_ta})` : order.customer);
                    })()}"
                  />
                  <div class="prod-combobox-actions">
                    <button type="button" id="orderCustClearBtn" class="prod-combobox-btn" title="Clear customer" style="display: ${order && order.customer ? 'inline-flex' : 'none'};">
                      <i data-lucide="x" style="width: 13px; height: 13px;"></i>
                    </button>
                    <button type="button" id="orderCustToggleBtn" class="prod-combobox-btn" title="Show customer list">
                      <i data-lucide="chevron-down" style="width: 14px; height: 14px;"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">4. Contact Phone Number <span class="required">*</span></label>
                <input
                  type="tel"
                  id="orderCustPhone"
                  class="form-input"
                  required
                  placeholder="+91 98765 43210"
                  value="${order ? order.phone || '' : ''}"
                />
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">3. Billing & Delivery Address</label>
                <textarea
                  id="orderCustAddress"
                  class="form-textarea"
                  style="min-height: 60px;"
                  placeholder="Complete street address, city, pincode..."
                >${order ? order.address || '' : ''}</textarea>
              </div>
              <div class="form-group">
                <label class="form-label" style="display: flex; align-items: center; gap: 6px;">
                  <span>3. முகவரி (Address in Tamil)</span>
                  <span class="badge tamil-badge" style="font-size: 0.65rem;">விருப்பத்தேர்வு / Optional</span>
                </label>
                <textarea
                  id="orderCustAddressTa"
                  class="form-textarea"
                  style="min-height: 60px;"
                  placeholder="முகவரி தமிழில் உள்ளிடவும்..."
                >${order ? order.address_ta || '' : ''}</textarea>
              </div>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">5. Order Date <span class="required">*</span></label>
                <input
                  type="date"
                  id="orderDateInput"
                  class="form-input"
                  required
                  value="${order ? order.date : today}"
                />
              </div>
              <div class="form-group">
                <label class="form-label">6. Expected Delivery Date & Time</label>
                <input
                  type="datetime-local"
                  id="orderDeliveryInput"
                  class="form-input"
                  value="${order && order.deliveryDateTime ? order.deliveryDateTime.substring(0, 16) : ''}"
                />
              </div>
            </div>
          </div>

          <!-- SECTION B: DYNAMIC ORDER ITEMS -->
          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 18px;">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; border-bottom: 1px solid var(--color-border-subtle); padding-bottom: 8px;">
              <h4 style="font-size: 0.92rem; font-weight: 700; color: var(--color-text-main); margin: 0;">B. Order Items</h4>
              <button type="button" id="addItemRowBtn" class="btn btn-outline btn-sm" ${isBilled ? 'disabled' : ''}>
                <i data-lucide="plus" style="width: 13px; height: 13px;"></i>
                <span>Add Item</span>
              </button>
            </div>

            <div class="table-responsive" style="margin-bottom: 8px;">
              <table class="data-table" style="background:#ffffff; border:1px solid var(--color-border); border-radius:var(--radius-md);">
                <thead>
                  <tr>
                    <th>7. PRODUCT / SERVICE</th>
                    <th style="width: 120px;">8. QTY / UNIT</th>
                    <th style="width: 130px;">9. PRICE (₹)</th>
                    <th style="width: 130px; text-align: right;">10. AMOUNT (₹)</th>
                    <th style="width: 50px; text-align: center;">DEL</th>
                  </tr>
                </thead>
                <tbody id="orderItemsTableBody"></tbody>
              </table>
            </div>
            <span class="form-hint">Prices automatically populate from catalog and can be adjusted per order line.</span>
          </div>

          <!-- SECTION C: NOTES & PAYMENT -->
          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-lg); padding: 18px;">
            <h4 style="font-size: 0.92rem; font-weight: 700; color: var(--color-text-main); margin: 0 0 14px 0; border-bottom: 1px solid var(--color-border-subtle); padding-bottom: 8px;">C. Notes & Payment Details</h4>

            <div class="form-row-2">
              <div class="form-group">
                <label class="form-label">11. Order Notes / Special Instructions</label>
                <textarea
                  id="orderNotesInput"
                  class="form-textarea"
                  style="min-height: 55px;"
                  placeholder="Delivery instructions, packaging requirements, token confirmation..."
                >${order ? order.notes || '' : ''}</textarea>
              </div>
              <div class="form-group">
                <label class="form-label" style="display: flex; align-items: center; gap: 6px;">
                  <span>11. குறிப்புகள் (Notes in Tamil)</span>
                  <span class="badge tamil-badge" style="font-size: 0.65rem;">விருப்பத்தேர்வு / Optional</span>
                </label>
                <textarea
                  id="orderNotesTaInput"
                  class="form-textarea"
                  style="min-height: 55px;"
                  placeholder="ஆர்டர் குறிப்புகள் தமிழில் உள்ளிடவும்..."
                >${order ? order.notes_ta || '' : ''}</textarea>
              </div>
            </div>

            <div class="form-row-3" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px;">
              <div class="form-group">
                <label class="form-label">Order Status</label>
                <select id="orderStatusInput" class="form-select">
                  <option value="Pending" ${order && order.status === 'Pending' ? 'selected' : ''}>Pending</option>
                  <option value="Confirmed" ${order && order.status === 'Confirmed' ? 'selected' : (!order ? 'selected' : '')}>Confirmed</option>
                  <option value="In Progress" ${order && order.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Completed" ${order && order.status === 'Completed' ? 'selected' : ''}>Completed</option>
                  <option value="Cancelled" ${order && order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">12. Advance Token Paid (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  id="orderAdvanceInput"
                  class="form-input"
                  value="${order ? order.advancePaid || 0 : 0}"
                  ${isBilled ? 'readonly' : ''}
                />
              </div>

              <div class="form-group">
                <label class="form-label" style="display: flex; align-items: center; gap: 6px;">
                  <i data-lucide="globe" style="width: 14px; height: 14px; color: var(--color-primary-600);"></i>
                  <span>Preferred Bill Language</span>
                </label>
                <select id="orderLanguageSelect" class="form-select">
                  <option value="en" ${(!order || order.language !== 'ta') ? 'selected' : ''}>English (Standard)</option>
                  <option value="ta" ${order && order.language === 'ta' ? 'selected' : ''}>தமிழ் (Tamil Invoice)</option>
                </select>
              </div>
            </div>

            <!-- Totals Live Box -->
            <div style="background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 16px; margin-top: 10px; display: flex; justify-content: flex-end;">
              <div style="width: 280px; display: flex; flex-direction: column; gap: 8px; font-size: 0.88rem;">
                <div style="display: flex; justify-content: space-between; color: var(--color-text-secondary);">
                  <span>13. Page Total:</span>
                  <span style="font-weight: 700; color: var(--color-text-main);" id="livePageTotal">₹0.00</span>
                </div>
                <div style="display: flex; justify-content: space-between; color: #059669;">
                  <span>Advance Received:</span>
                  <span style="font-weight: 700;" id="liveAdvancePaid">₹0.00</span>
                </div>
                <div style="display: flex; justify-content: space-between; border-top: 2px solid var(--color-border); padding-top: 8px; font-weight: 800; font-size: 1.05rem;">
                  <span>14. Remaining Balance:</span>
                  <span style="color: #d97706;" id="liveRemainingBalance">₹0.00</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="flex-shrink: 0;">
          <button type="button" class="btn btn-outline modal-close-btn">Cancel</button>
          <button type="submit" id="saveOrderBtn" class="btn btn-primary" style="display: flex; align-items: center; gap: 6px;">
            <i data-lucide="save" style="width: 16px; height: 16px;"></i>
            <span>Save Order</span>
          </button>
        </div>
      </form>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  const headerSaveBtn = modal.querySelector('#headerSaveOrderBtn');
  if (headerSaveBtn) {
    headerSaveBtn.addEventListener('click', () => {
      const submitBtn = modal.querySelector('#saveOrderBtn');
      if (submitBtn) submitBtn.click();
    });
  }

  const closeBtns = modal.querySelectorAll('.modal-close-btn');
  closeBtns.forEach(b => b.addEventListener('click', () => modal.classList.remove('active')));

  function positionFloatingPortal(portalEl, anchorEl, minWidth = 300) {
    const modalBox = modal.querySelector('.modal-box');
    const boxRect = modalBox ? modalBox.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
    const rect = anchorEl.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const dropdownWidth = Math.max(rect.width, minWidth);
    const relLeft = rect.left - boxRect.left;
    const maxLeft = Math.max(8, boxRect.width - dropdownWidth - 8);

    portalEl.style.position = 'absolute';
    portalEl.style.width = `${dropdownWidth}px`;
    portalEl.style.left = `${Math.min(relLeft, maxLeft)}px`;

    if (spaceBelow < 220 && rect.top > 240) {
      portalEl.style.top = 'auto';
      portalEl.style.bottom = `${boxRect.bottom - rect.top + 4}px`;
    } else {
      portalEl.style.bottom = 'auto';
      portalEl.style.top = `${rect.bottom - boxRect.top + 4}px`;
    }
  }

  // Searchable Customer Text + Dropdown Combobox
  const custSelect = modal.querySelector('#orderCustSelect');
  const custSearchInput = modal.querySelector('#orderCustSearchInput');
  const custClearBtn = modal.querySelector('#orderCustClearBtn');
  const custToggleBtn = modal.querySelector('#orderCustToggleBtn');
  const custPhoneInput = modal.querySelector('#orderCustPhone');
  const custAddressInput = modal.querySelector('#orderCustAddress');
  const custAddressTaInput = modal.querySelector('#orderCustAddressTa');

  const custDropdownPortal = document.createElement('div');
  custDropdownPortal.id = 'orderCustSearchDropdown';
  custDropdownPortal.className = 'prod-dropdown-portal';
  modal.querySelector('.modal-box')?.appendChild(custDropdownPortal);

  let custFilteredList = [];
  let custHighlightedIdx = -1;

  function getCustomerDisplayLabel(c) {
    if (!c) return '';
    return c.name_ta ? `${c.name} (${c.name_ta})` : c.name;
  }

  function closeCustomerDropdown(restoreText = true) {
    if (restoreText) {
      const selected = customers.find(c => c.name === custSelect.value);
      custSearchInput.value = selected ? getCustomerDisplayLabel(selected) : (custSelect.value || '');
    }
    custDropdownPortal.classList.remove('open');
    custHighlightedIdx = -1;
  }

  function selectCustomer(c) {
    if (!c) return;
    custSelect.value = c.name;
    custSearchInput.value = getCustomerDisplayLabel(c);
    if (custClearBtn) custClearBtn.style.display = 'inline-flex';
    custPhoneInput.value = c.phone || '';
    custAddressInput.value = c.address || '';
    if (custAddressTaInput) custAddressTaInput.value = c.address_ta || '';
    closeCustomerDropdown(false);
  }

  function renderCustomerDropdownOptions(queryText = '') {
    const q = queryText.trim().toLowerCase();
    const selectedName = custSelect.value;

    custFilteredList = !q
      ? customers
      : customers.filter(c =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.name_ta && c.name_ta.toLowerCase().includes(q)) ||
          (c.phone && c.phone.toLowerCase().includes(q))
        );

    if (custFilteredList.length === 0) {
      custDropdownPortal.innerHTML = `<div class="prod-dropdown-empty">No matching customers found for "${escapeHtml(queryText.trim())}"</div>`;
      custHighlightedIdx = -1;
    } else {
      if (custHighlightedIdx >= custFilteredList.length) custHighlightedIdx = 0;
      custDropdownPortal.innerHTML = custFilteredList.map((c, idx) => {
        const isSelected = selectedName === c.name;
        const isHighlighted = idx === custHighlightedIdx;
        return `
          <div class="prod-dropdown-option ${isSelected ? 'selected' : ''} ${isHighlighted ? 'highlighted' : ''}" data-cust-name="${escapeHtml(c.name)}">
            <div style="min-width: 0;">
              <div class="prod-dropdown-meta">
                <span style="font-weight: 600; color: var(--color-text-main);">${escapeHtml(c.name)}</span>
              </div>
              ${c.name_ta ? `<div style="font-size: 0.74rem; color: #0284c7; font-family: var(--font-tamil); margin-top: 2px;">${escapeHtml(c.name_ta)}</div>` : ''}
            </div>
            <div style="font-size: 0.76rem; color: var(--color-text-muted); white-space: nowrap;">${escapeHtml(c.phone || '')}</div>
          </div>
        `;
      }).join('');

      custDropdownPortal.querySelectorAll('.prod-dropdown-option').forEach(optEl => {
        optEl.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          const cName = optEl.dataset.custName;
          const found = customers.find(c => c.name === cName);
          if (found) selectCustomer(found);
        });
      });
    }
  }

  function openCustomerDropdown(queryText = '') {
    custHighlightedIdx = 0;
    positionFloatingPortal(custDropdownPortal, custSearchInput, 300);
    renderCustomerDropdownOptions(queryText);
    custDropdownPortal.classList.add('open');
  }

  custSearchInput.addEventListener('focus', () => {
    const selected = customers.find(c => c.name === custSelect.value);
    const currentLabel = selected ? getCustomerDisplayLabel(selected) : custSelect.value;
    const initialQuery = custSearchInput.value === currentLabel ? '' : custSearchInput.value;
    openCustomerDropdown(initialQuery);
    if (currentLabel && custSearchInput.value === currentLabel) {
      custSearchInput.select();
    }
  });

  custSearchInput.addEventListener('input', (e) => {
    const val = e.target.value;
    if (val.trim() === '') {
      custSelect.value = '';
      if (custClearBtn) custClearBtn.style.display = 'none';
    }
    openCustomerDropdown(val);
  });

  custSearchInput.addEventListener('keydown', (e) => {
    if (!custDropdownPortal.classList.contains('open')) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        openCustomerDropdown('');
      }
      return;
    }
    const selected = customers.find(c => c.name === custSelect.value);
    const currentLabel = selected ? getCustomerDisplayLabel(selected) : custSelect.value;
    const filterQ = custSearchInput.value === currentLabel ? '' : custSearchInput.value;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (custFilteredList.length > 0) {
        custHighlightedIdx = (custHighlightedIdx + 1) % custFilteredList.length;
        renderCustomerDropdownOptions(filterQ);
        const hl = custDropdownPortal.querySelector('.prod-dropdown-option.highlighted');
        if (hl) hl.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (custFilteredList.length > 0) {
        custHighlightedIdx = (custHighlightedIdx - 1 + custFilteredList.length) % custFilteredList.length;
        renderCustomerDropdownOptions(filterQ);
        const hl = custDropdownPortal.querySelector('.prod-dropdown-option.highlighted');
        if (hl) hl.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      if (custHighlightedIdx >= 0 && custFilteredList[custHighlightedIdx]) {
        e.preventDefault();
        selectCustomer(custFilteredList[custHighlightedIdx]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeCustomerDropdown(true);
      custSearchInput.blur();
    }
  });

  if (custToggleBtn) {
    custToggleBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (custDropdownPortal.classList.contains('open')) {
        closeCustomerDropdown(true);
      } else {
        custSearchInput.focus();
        openCustomerDropdown('');
      }
    });
  }

  if (custClearBtn) {
    custClearBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      custSelect.value = '';
      custSearchInput.value = '';
      custClearBtn.style.display = 'none';
      custPhoneInput.value = '';
      custAddressInput.value = '';
      if (custAddressTaInput) custAddressTaInput.value = '';
      custSearchInput.focus();
      openCustomerDropdown('');
    });
  }

  // Quick Add Customer trigger
  modal.querySelector('#quickAddCustBtn').addEventListener('click', () => {
    const newName = prompt('Enter New Customer / Business Name:');
    if (newName && newName.trim()) {
      const trimmed = newName.trim();
      const newPhone = prompt(`Enter Contact Number for "${trimmed}":`, '+91 ') || '';
      const newAddress = prompt(`Enter Address for "${trimmed}":`, '') || '';
      const todayDate = new Date().toISOString().split('T')[0];

      const newCustomer = {
        id: Date.now(),
        name: trimmed,
        phone: newPhone,
        address: newAddress,
        email: '',
        notes: 'Created on the fly during order entry.',
        status: 'active',
        createdDate: todayDate
      };
      addItem('customers', newCustomer);
      customers.unshift(newCustomer);
      selectCustomer(newCustomer);
      showToast(`New customer "${trimmed}" registered & selected.`);
    }
  });

  // Render & bind dynamic items table
  const itemsTbody = modal.querySelector('#orderItemsTableBody');
  const advanceInput = modal.querySelector('#orderAdvanceInput');
  const liveTotalEl = modal.querySelector('#livePageTotal');
  const liveAdvanceEl = modal.querySelector('#liveAdvancePaid');
  const liveBalanceEl = modal.querySelector('#liveRemainingBalance');

  function calculateTotals() {
    let subtotal = 0;
    orderItems.forEach(item => {
      const amt = item.amount !== undefined && item.amount !== null && item.amount !== ''
        ? Number(item.amount) || 0
        : (Number(item.qty) || 0) * (Number(item.price) || 0);
      item.amount = amt;
      subtotal += amt;
    });

    let advance = Number(advanceInput.value) || 0;
    if (advance < 0) {
      advance = 0;
      advanceInput.value = 0;
    }
    if (advance > subtotal && subtotal > 0) {
      advance = subtotal;
      advanceInput.value = advance;
    }

    const balance = Math.max(0, subtotal - advance);

    liveTotalEl.textContent = formatCurrency(subtotal);
    liveAdvanceEl.textContent = formatCurrency(advance);
    liveBalanceEl.textContent = formatCurrency(balance);
    liveBalanceEl.style.color = balance > 0 ? '#d97706' : '#059669';

    return { subtotal, advance, balance };
  }

  // Floating Searchable Product Dropdown Portal (prevents clipping inside table/modal scroll)
  const dropdownPortal = document.createElement('div');
  dropdownPortal.id = 'orderItemSearchDropdown';
  dropdownPortal.className = 'prod-dropdown-portal';
  modal.querySelector('.modal-box')?.appendChild(dropdownPortal);

  let activeRowIdx = null;
  let activeFilteredProducts = [];
  let highlightedOptionIdx = -1;

  function getItemDisplayLabel(item) {
    if (!item || (!item.productId && !item.name)) return '';
    const p = products.find(prod => prod.id === item.productId || prod.name === item.name);
    const prio = p ? (p.priority !== undefined ? p.priority : getCategoryPriority(p.category)) : 99;
    const cat = p ? (p.category || 'General') : 'General';
    const taSuffix = item.name_ta ? ` (${item.name_ta})` : '';
    return `[P${prio} • ${cat}] ${item.name}${taSuffix}`;
  }

  function closeProductDropdown(restoreInputText = true) {
    if (restoreInputText && activeRowIdx !== null && orderItems[activeRowIdx]) {
      const activeInp = itemsTbody.querySelector(`.item-prod-search[data-idx="${activeRowIdx}"]`);
      if (activeInp) {
        activeInp.value = getItemDisplayLabel(orderItems[activeRowIdx]);
      }
    }
    dropdownPortal.classList.remove('open');
    activeRowIdx = null;
    highlightedOptionIdx = -1;
  }

  function positionProductDropdown(anchorEl) {
    positionFloatingPortal(dropdownPortal, anchorEl, 320);
  }

  function selectProductForRow(rowIdx, product) {
    if (!orderItems[rowIdx] || !product) return;
    orderItems[rowIdx].productId = product.id;
    orderItems[rowIdx].name = product.name;
    orderItems[rowIdx].name_ta = product.name_ta || '';
    orderItems[rowIdx].category_ta = product.category_ta || '';
    orderItems[rowIdx].unit = product.unit || 'Piece';
    orderItems[rowIdx].unit_ta = product.unit_ta || '';
    orderItems[rowIdx].price = product.price || 0;
    orderItems[rowIdx].amount = (Number(orderItems[rowIdx].qty) || 0) * (Number(product.price) || 0);

    closeProductDropdown(false);
    sortOrderItemsByPriority(orderItems);
    renderItemRows();
  }

  function renderProductDropdownOptions(rowIdx, queryText = '') {
    const q = queryText.trim().toLowerCase();
    const selectedId = orderItems[rowIdx]?.productId;

    activeFilteredProducts = !q
      ? products
      : products.filter(p =>
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.name_ta && p.name_ta.toLowerCase().includes(q)) ||
          (p.category && p.category.toLowerCase().includes(q)) ||
          (p.category_ta && p.category_ta.toLowerCase().includes(q)) ||
          (p.sku && p.sku.toLowerCase().includes(q))
        );

    if (activeFilteredProducts.length === 0) {
      dropdownPortal.innerHTML = `<div class="prod-dropdown-empty">No matching products found for "${escapeHtml(queryText.trim())}"</div>`;
      highlightedOptionIdx = -1;
    } else {
      if (highlightedOptionIdx >= activeFilteredProducts.length) {
        highlightedOptionIdx = 0;
      }
      dropdownPortal.innerHTML = activeFilteredProducts.map((p, oIdx) => {
        const prio = p.priority !== undefined ? p.priority : getCategoryPriority(p.category);
        const isSelected = selectedId === p.id;
        const isHighlighted = oIdx === highlightedOptionIdx;
        return `
          <div class="prod-dropdown-option ${isSelected ? 'selected' : ''} ${isHighlighted ? 'highlighted' : ''}" data-prod-id="${p.id}" data-opt-idx="${oIdx}">
            <div style="min-width: 0;">
              <div class="prod-dropdown-meta">
                <span class="prod-dropdown-prio">P${prio}</span>
                <span style="font-weight: 600; color: var(--color-text-main);">${escapeHtml(p.name)}</span>
                <span class="prod-dropdown-cat">• ${escapeHtml(p.category || 'General')}</span>
              </div>
              ${p.name_ta ? `<div style="font-size: 0.74rem; color: #0284c7; font-family: var(--font-tamil); margin-top: 2px;">${escapeHtml(p.name_ta)}</div>` : ''}
            </div>
            <div class="prod-dropdown-price">${formatCurrency(p.price)}</div>
          </div>
        `;
      }).join('');

      dropdownPortal.querySelectorAll('.prod-dropdown-option').forEach(optEl => {
        optEl.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          const pid = Number(optEl.dataset.prodId);
          const prod = products.find(p => p.id === pid);
          if (prod && activeRowIdx !== null) {
            selectProductForRow(activeRowIdx, prod);
          }
        });
      });
    }
  }

  function openProductDropdown(rowIdx, anchorInput, filterQuery = '') {
    activeRowIdx = rowIdx;
    highlightedOptionIdx = 0;
    positionProductDropdown(anchorInput);
    renderProductDropdownOptions(rowIdx, filterQuery);
    dropdownPortal.classList.add('open');
  }

  // Close dropdowns when clicking outside combobox/portals or scrolling containers
  modal.onmousedown = (e) => {
    if (!e.target.closest('#orderCustComboboxWrap') && !e.target.closest('#orderCustSearchDropdown')) {
      closeCustomerDropdown(true);
    }
    if (!e.target.closest('.prod-combobox-wrap') || e.target.closest('#orderCustComboboxWrap')) {
      if (!e.target.closest('#orderItemSearchDropdown')) {
        closeProductDropdown(true);
      }
    }
  };
  const modalBodyScroll = modal.querySelector('.modal-body');
  if (modalBodyScroll) {
    modalBodyScroll.addEventListener('scroll', () => {
      closeCustomerDropdown(true);
      closeProductDropdown(true);
    });
  }
  const tableScroll = modal.querySelector('.table-responsive');
  if (tableScroll) {
    tableScroll.addEventListener('scroll', () => closeProductDropdown(true));
  }

  function renderItemRows(focusRowIdx = null) {
    closeProductDropdown(false);

    itemsTbody.innerHTML = orderItems.map((item, idx) => {
      const displayLabel = getItemDisplayLabel(item);
      const hasProduct = Boolean(item.productId || item.name);
      return `
      <tr>
        <td>
          <div class="prod-combobox-wrap">
            <input
              type="text"
              class="form-input prod-combobox-input item-prod-search"
              data-idx="${idx}"
              value="${escapeHtml(displayLabel)}"
              placeholder="-- Type to search or select item --"
              autocomplete="off"
              ${isBilled ? 'disabled' : ''}
            />
            <div class="prod-combobox-actions">
              ${!isBilled && hasProduct ? `
                <button type="button" class="prod-combobox-btn item-prod-clear-btn" data-idx="${idx}" title="Clear selection">
                  <i data-lucide="x" style="width: 13px; height: 13px;"></i>
                </button>
              ` : ''}
              <button type="button" class="prod-combobox-btn item-prod-toggle-btn" data-idx="${idx}" ${isBilled ? 'disabled' : ''} title="Show product list">
                <i data-lucide="chevron-down" style="width: 14px; height: 14px;"></i>
              </button>
            </div>
          </div>
        </td>
        <td>
          <div style="display: flex; align-items: center; gap: 4px;">
            <input
              type="number"
              step="any"
              min="0.01"
              class="form-input item-qty-input"
              data-idx="${idx}"
              value="${item.qty}"
              style="padding: 6px 8px;"
              ${isBilled ? 'readonly' : ''}
            />
            <span style="font-size: 0.76rem; color: var(--color-text-muted);" class="item-unit-label">${escapeHtml(item.unit || '—')}</span>
          </div>
        </td>
        <td>
          <input
            type="number"
            step="0.01"
            min="0"
            class="form-input item-price-input"
            data-idx="${idx}"
            value="${item.price}"
            style="padding: 6px 8px;"
            ${isBilled ? 'readonly' : ''}
          />
        </td>
        <td style="text-align: right;">
          <input
            type="number"
            step="0.01"
            min="0"
            class="form-input item-amount-input"
            data-idx="${idx}"
            value="${item.amount}"
            style="padding: 6px 8px; text-align: right; font-weight: 700;"
            ${isBilled ? 'readonly' : ''}
          />
        </td>
        <td style="text-align: center;">
          <button
            type="button"
            class="btn btn-ghost btn-icon item-remove-btn"
            data-idx="${idx}"
            style="color: #dc2626;"
            ${isBilled || orderItems.length <= 1 ? 'disabled' : ''}
            title="Remove item"
          >
            <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
          </button>
        </td>
      </tr>
    `;
    }).join('');

    if (window.lucide) window.lucide.createIcons();

    // Bind searchable text + dropdown events
    itemsTbody.querySelectorAll('.item-prod-search').forEach(inp => {
      const i = Number(inp.dataset.idx);

      inp.addEventListener('focus', () => {
        if (isBilled) return;
        const currentLabel = getItemDisplayLabel(orderItems[i]);
        // Show full catalog list on initial focus; user typing narrows dynamically
        const initialQuery = inp.value === currentLabel ? '' : inp.value;
        openProductDropdown(i, inp, initialQuery);
        if (currentLabel && inp.value === currentLabel) {
          inp.select();
        }
      });

      inp.addEventListener('input', (e) => {
        if (isBilled) return;
        const val = e.target.value;
        if (val.trim() === '') {
          const prevQty = orderItems[i].qty || 1;
          orderItems[i] = { ...createEmptyOrderItem(), qty: prevQty };
          const row = inp.closest('tr');
          if (row) {
            row.querySelector('.item-price-input').value = 0;
            row.querySelector('.item-unit-label').textContent = '—';
            const amtInp = row.querySelector('.item-amount-input');
            if (amtInp) amtInp.value = 0;
            const clearBtn = row.querySelector('.item-prod-clear-btn');
            if (clearBtn) clearBtn.style.display = 'none';
          }
          calculateTotals();
        }
        openProductDropdown(i, inp, val);
      });

      inp.addEventListener('keydown', (e) => {
        if (!dropdownPortal.classList.contains('open') || activeRowIdx !== i) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            openProductDropdown(i, inp, '');
          }
          return;
        }
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (activeFilteredProducts.length > 0) {
            highlightedOptionIdx = (highlightedOptionIdx + 1) % activeFilteredProducts.length;
            renderProductDropdownOptions(i, inp.value === getItemDisplayLabel(orderItems[i]) ? '' : inp.value);
            const hl = dropdownPortal.querySelector('.prod-dropdown-option.highlighted');
            if (hl) hl.scrollIntoView({ block: 'nearest' });
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (activeFilteredProducts.length > 0) {
            highlightedOptionIdx = (highlightedOptionIdx - 1 + activeFilteredProducts.length) % activeFilteredProducts.length;
            renderProductDropdownOptions(i, inp.value === getItemDisplayLabel(orderItems[i]) ? '' : inp.value);
            const hl = dropdownPortal.querySelector('.prod-dropdown-option.highlighted');
            if (hl) hl.scrollIntoView({ block: 'nearest' });
          }
        } else if (e.key === 'Enter') {
          if (highlightedOptionIdx >= 0 && activeFilteredProducts[highlightedOptionIdx]) {
            e.preventDefault();
            selectProductForRow(i, activeFilteredProducts[highlightedOptionIdx]);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closeProductDropdown(true);
          inp.blur();
        }
      });
    });

    itemsTbody.querySelectorAll('.item-prod-toggle-btn').forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const i = Number(btn.dataset.idx);
        const inp = itemsTbody.querySelector(`.item-prod-search[data-idx="${i}"]`);
        if (dropdownPortal.classList.contains('open') && activeRowIdx === i) {
          closeProductDropdown(true);
        } else if (inp) {
          inp.focus();
          openProductDropdown(i, inp, '');
        }
      });
    });

    itemsTbody.querySelectorAll('.item-prod-clear-btn').forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const i = Number(btn.dataset.idx);
        const prevQty = orderItems[i]?.qty || 1;
        orderItems[i] = { ...createEmptyOrderItem(), qty: prevQty };
        renderItemRows(i);
      });
    });

    itemsTbody.querySelectorAll('.item-qty-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = Number(e.target.dataset.idx);
        orderItems[i].qty = parseFloat(e.target.value) || 0;
        orderItems[i].amount = orderItems[i].qty * (Number(orderItems[i].price) || 0);
        calculateTotals();
        const row = e.target.closest('tr');
        const amtInp = row.querySelector('.item-amount-input');
        if (amtInp) amtInp.value = orderItems[i].amount;
      });
    });

    itemsTbody.querySelectorAll('.item-price-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = Number(e.target.dataset.idx);
        orderItems[i].price = parseFloat(e.target.value) || 0;
        orderItems[i].amount = (Number(orderItems[i].qty) || 0) * orderItems[i].price;
        calculateTotals();
        const row = e.target.closest('tr');
        const amtInp = row.querySelector('.item-amount-input');
        if (amtInp) amtInp.value = orderItems[i].amount;
      });
    });

    itemsTbody.querySelectorAll('.item-amount-input').forEach(inp => {
      inp.addEventListener('input', (e) => {
        const i = Number(e.target.dataset.idx);
        orderItems[i].amount = parseFloat(e.target.value) || 0;
        calculateTotals();
      });
    });

    itemsTbody.querySelectorAll('.item-remove-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const i = Number(btn.dataset.idx);
        if (orderItems.length > 1) {
          orderItems.splice(i, 1);
          renderItemRows();
        }
      });
    });

    calculateTotals();

    if (focusRowIdx !== null) {
      const targetInp = itemsTbody.querySelector(`.item-prod-search[data-idx="${focusRowIdx}"]`);
      if (targetInp) targetInp.focus();
    }
  }

  modal.querySelector('#addItemRowBtn').addEventListener('click', () => {
    orderItems.push(createEmptyOrderItem());
    const newRowIdx = orderItems.length - 1;
    renderItemRows(newRowIdx);
  });

  advanceInput.addEventListener('input', calculateTotals);
  renderItemRows();

  // Form submit handler
  const form = modal.querySelector('#orderForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const customer = custSelect.value.trim();
    const foundCust = customers.find(c => c.name === customer);
    const customer_ta = (foundCust ? foundCust.name_ta : '') || (order ? order.customer_ta : '') || '';
    const phone = custPhoneInput.value.trim();
    const address = custAddressInput.value.trim();
    const address_ta = modal.querySelector('#orderCustAddressTa')?.value.trim() || '';
    const orderDate = modal.querySelector('#orderDateInput').value;
    const deliveryDateTime = modal.querySelector('#orderDeliveryInput').value;
    const notes = modal.querySelector('#orderNotesInput').value.trim();
    const notes_ta = modal.querySelector('#orderNotesTaInput')?.value.trim() || '';
    const language = modal.querySelector('#orderLanguageSelect')?.value || 'en';
    const status = modal.querySelector('#orderStatusInput').value;

    if (!customer) {
      showToast('Please select a customer.', 'error');
      custSearchInput.focus();
      return;
    }

    if (!phone) {
      showToast('Contact phone number is required.', 'error');
      custPhoneInput.focus();
      return;
    }

    if (orderItems.length === 0 || orderItems.some(item => !item.productId || !item.name)) {
      showToast('Please select a product for every item row.', 'error');
      const emptyIdx = orderItems.findIndex(item => !item.productId || !item.name);
      if (emptyIdx >= 0) {
        const emptyInp = itemsTbody.querySelector(`.item-prod-search[data-idx="${emptyIdx}"]`);
        if (emptyInp) emptyInp.focus();
      }
      return;
    }

    if (orderItems.some(item => !item.qty || item.qty <= 0)) {
      showToast('Each item row must have a quantity greater than zero.', 'error');
      return;
    }

    sortOrderItemsByPriority(orderItems);
    const { subtotal, advance, balance } = calculateTotals();

    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 16);

    if (isEdit) {
      // Validate cancellation confirmation if transitioning to Cancelled
      if (status === 'Cancelled' && order.status !== 'Cancelled') {
        const confirmCancel = confirm(`Are you sure you want to cancel order ${order.id}? Cancelled orders cannot be billed.`);
        if (!confirmCancel) return;
      }

      updateItem('orders', o => o.id === orderId, {
        customer,
        customer_ta,
        phone,
        address,
        address_ta,
        date: orderDate,
        deliveryDateTime,
        items: orderItems,
        amount: subtotal,
        advancePaid: advance,
        remainingBalance: balance,
        notes,
        notes_ta,
        language,
        status,
        lastUpdated: timestamp
      });

      logActivity(
        `Order ${order.id} updated for ${customer} (Status: ${status})`,
        status === 'Cancelled' ? 'red' : 'blue',
        order.id,
        session.name
      );

      showToast(`Order ${order.id} updated successfully.`);
    } else {
      const newOrderId = orderNumber;
      const newOrder = {
        id: newOrderId,
        customer,
        customer_ta,
        phone,
        address,
        address_ta,
        date: orderDate,
        deliveryDateTime,
        items: orderItems,
        amount: subtotal,
        advancePaid: advance,
        remainingBalance: balance,
        status,
        notes,
        notes_ta,
        language,
        createdBy: session.name,
        createdDate: orderDate,
        lastUpdated: timestamp,
        hasBill: false,
        billId: null
      };

      addItem('orders', newOrder);
      incrementOrderSequence();

      logActivity(
        `Order ${newOrderId} created for ${customer} (Total: ${formatCurrency(subtotal)})`,
        'green',
        newOrderId,
        session.name
      );

      showToast(`Order ${newOrderId} created successfully!`);
    }

    modal.classList.remove('active');
    populateCustomerDropdown(container);
    renderTableRows(container, session);
  });
}

/** Open Detailed Order View Modal */
function openOrderDetailModal(container, orderId, session) {
  const modal = container.querySelector('#orderModal');
  const orders = getAll('orders');
  const order = orders.find(o => o.id === orderId);
  if (!order) return;

  const bills = getAll('bills');
  const allProducts = getAll('products');
  const isCompleted = order.status === 'Completed';
  const hasBill = Boolean((order.hasBill || order.billId) && bills.some(b => b.orderId === order.id || b.id === order.billId));
  const canGenerateBill = isCompleted && !hasBill;

  const sortedItems = [...(order.items || [])].sort((a, b) => {
    const pa = allProducts.find(p => p.id === a.productId || p.name === a.name);
    const pb = allProducts.find(p => p.id === b.productId || p.name === b.name);
    const prioA = pa ? (pa.priority !== undefined ? Number(pa.priority) : getCategoryPriority(pa.category)) : 99;
    const prioB = pb ? (pb.priority !== undefined ? Number(pb.priority) : getCategoryPriority(pb.category)) : 99;
    if (prioA !== prioB) return prioA - prioB;
    return (a.name || '').localeCompare(b.name || '');
  });

  modal.innerHTML = `
    <div class="modal-box modal-lg" style="max-width: 860px; display: flex; flex-direction: column; max-height: calc(100vh - 48px);">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 40px; height: 40px; border-radius: var(--radius-md); background: var(--color-primary-50); color: var(--color-primary-700); font-weight: 800; display: flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 1rem; border: 1px solid var(--color-primary-200);">
            #
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <h3 style="margin: 0; font-family: var(--font-mono);">${order.id}</h3>
              <span class="badge ${getStatusBadgeClass(order.status)}">${order.status}</span>
              ${hasBill ? `<span class="badge badge-paid">Billed: ${order.billId}</span>` : ''}
            </div>
            <p style="font-size: 0.78rem; color: var(--color-text-muted); margin: 0;">Created by ${order.createdBy || 'Staff'} on ${order.date} • Last updated ${order.lastUpdated || order.date}</p>
          </div>
        </div>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <div class="modal-body" style="display: flex; flex-direction: column; gap: 18px; overflow-y: auto; flex: 1 1 auto; min-height: 0;">
        <div id="printableOrderDocument" style="background: #ffffff; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 20px; display: flex; flex-direction: column; gap: 16px;">
          <!-- Sales Order Voucher Banner -->
          <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px;">
            <div>
              <div style="font-size: 1.15rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.01em;">SALES ORDER VOUCHER</div>
              <div style="font-size: 0.78rem; color: var(--color-text-muted); margin-top: 2px;">Created by ${order.createdBy || 'Staff'} • ${order.date}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-family: var(--font-mono); font-weight: 800; font-size: 1rem; color: var(--color-primary-700);">${order.id}</div>
              <span class="badge ${getStatusBadgeClass(order.status)}" style="margin-top: 4px;">${order.status}</span>
            </div>
          </div>

        <!-- Customer & Delivery Summary -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 16px;">
          <div>
            <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">Customer Information</span>
            <div style="font-weight: 700; font-size: 1rem; color: var(--color-text-main); margin-top: 2px;">
              ${order.customer}
              ${order.customer_ta ? `<span style="font-size: 0.84rem; font-weight: 600; color: #0284c7; font-family: var(--font-tamil);">(${order.customer_ta})</span>` : ''}
            </div>
            <div style="font-size: 0.84rem; color: var(--color-text-secondary); margin-top: 2px;">Ph: ${order.phone || '—'}</div>
            <div style="font-size: 0.82rem; color: var(--color-text-muted); margin-top: 4px; line-height: 1.4;">
              ${order.address || 'No shipping address specified.'}
              ${order.address_ta ? `<br/><span style="font-family: var(--font-tamil); color: #0369a1;">${order.address_ta}</span>` : ''}
            </div>
          </div>
          <div>
            <span style="font-size: 0.72rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">Fulfillment & Timings</span>
            <div style="font-size: 0.84rem; margin-top: 4px;"><strong>Order Date:</strong> ${order.date}</div>
            <div style="font-size: 0.84rem; margin-top: 2px;"><strong>Delivery Target:</strong> ${order.deliveryDateTime ? order.deliveryDateTime.replace('T', ' ') : 'Not scheduled'}</div>
            <div style="font-size: 0.82rem; color: var(--color-text-secondary); margin-top: 6px;">
              <strong>Notes:</strong> ${order.notes || 'None'}
              ${order.notes_ta ? `<br/><span style="font-family: var(--font-tamil); color: #0369a1;">${order.notes_ta}</span>` : ''}
            </div>
            <div style="font-size: 0.8rem; margin-top: 6px; display: flex; align-items: center; gap: 6px;">
              <strong>Preferred Bill Language:</strong>
              <span class="badge ${order.language === 'ta' ? 'tamil-badge' : ''}" style="font-weight: 700;">
                ${order.language === 'ta' ? 'தமிழ் (Tamil)' : 'English'}
              </span>
            </div>
          </div>
        </div>

        <!-- Itemized Cart Table -->
        <div>
          <h4 style="font-size: 0.92rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 8px;">Order Line Items (${(order.items || []).length})</h4>
          <div class="table-responsive" style="border: 1px solid var(--color-border); border-radius: var(--radius-md);">
            <table class="data-table">
              <thead>
                <tr>
                  <th style="width: 70px;">PRIORITY</th>
                  <th>PRODUCT / SERVICE</th>
                  <th style="width: 100px; text-align: center;">QUANTITY</th>
                  <th style="width: 100px;">UNIT</th>
                  <th style="width: 120px; text-align: right;">UNIT PRICE</th>
                  <th style="width: 130px; text-align: right;">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                ${sortedItems.map(item => {
                  const p = allProducts.find(prod => prod.id === item.productId || prod.name === item.name);
                  const prio = p ? (p.priority !== undefined ? p.priority : getCategoryPriority(p.category)) : 99;
                  const cat = p ? p.category : '';
                  return `
                  <tr>
                    <td>
                      <span class="badge" style="background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-weight: 700; font-family: var(--font-mono);">P${prio}</span>
                    </td>
                    <td>
                      <div style="font-weight: 600; color: var(--color-text-main);">${item.name}</div>
                      ${item.name_ta ? `<div style="font-size: 0.74rem; color: #0284c7; font-family: var(--font-tamil);">${item.name_ta}</div>` : ''}
                      ${cat ? `<div style="font-size: 0.74rem; color: var(--color-text-muted);">${cat}</div>` : ''}
                    </td>
                    <td style="text-align: center; font-weight: 700;">${item.qty}</td>
                    <td style="color: var(--color-text-muted); font-size: 0.82rem;">${item.unit || 'Piece'}</td>
                    <td style="text-align: right;">${formatCurrency(item.price)}</td>
                    <td style="text-align: right; font-weight: 700; color: var(--color-text-main);">${formatCurrency(item.amount)}</td>
                  </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Financial Summary Banner -->
        <div style="display: flex; justify-content: flex-end;">
          <div style="width: 300px; background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px; font-size: 0.88rem; display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; justify-content: space-between; color: var(--color-text-secondary);">
              <span>Page Total Amount:</span>
              <span style="font-weight: 700; color: var(--color-text-main);">${formatCurrency(order.amount)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; color: #059669;">
              <span>Advance Paid:</span>
              <span style="font-weight: 700;">${formatCurrency(order.advancePaid || 0)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 2px solid var(--color-border); padding-top: 6px; font-weight: 800; font-size: 1.05rem;">
              <span>Remaining Balance:</span>
              <span style="color: ${(order.remainingBalance || 0) > 0 ? '#d97706' : '#059669'};">
                ${formatCurrency(order.remainingBalance || 0)}
              </span>
            </div>
          </div>
        </div>
        </div>
      </div>

      <div class="modal-footer" style="justify-content: space-between; flex-shrink: 0;">
        <!-- Left Quick Transition Actions -->
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 0.8rem; font-weight: 600; color: var(--color-text-muted);">Status:</span>
          <select id="quickStatusSelect" class="filter-select" style="padding: 4px 10px; font-size: 0.8rem;">
            <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Confirmed" ${order.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="In Progress" ${order.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>Completed</option>
            <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
          <button id="quickUpdateStatusBtn" class="btn btn-outline btn-sm">Update</button>
        </div>

        <!-- Right Workflow Actions -->
        <div style="display: flex; align-items: center; gap: 8px;">
          <button id="saveOrderAsImageBtn" type="button" class="btn btn-outline btn-sm" title="Save sales order voucher as PNG image locally">
            <i data-lucide="image" style="width: 14px; height: 14px;"></i>
            <span>Save as Image</span>
          </button>

          <button id="printOrderBtn" class="btn btn-outline btn-sm" title="Print sales voucher">
            <i data-lucide="printer" style="width: 14px; height: 14px;"></i>
            <span>Print</span>
          </button>

          ${hasBill ? `
            <button id="detailEditOrderBtn" class="btn btn-outline btn-sm" disabled title="Order is already billed (${order.billId}). Delete bill to edit.">
              <i data-lucide="lock" style="width: 14px; height: 14px; opacity: 0.6;"></i>
              <span>Locked (Billed)</span>
            </button>
          ` : `
            <button id="detailEditOrderBtn" class="btn btn-outline btn-sm">
              <i data-lucide="edit" style="width: 14px; height: 14px;"></i>
              <span>Edit</span>
            </button>
          `}

          <!-- Generate Bill Button (Primary Workflow) with Language Selection -->
          ${canGenerateBill ? `
            <div style="display: flex; align-items: center; gap: 4px;">
              <select id="detailGenBillLangSelect" class="filter-select" style="padding: 4px 8px; font-size: 0.8rem;" title="Choose bill generation language">
                <option value="en" ${(!order.language || order.language === 'en') ? 'selected' : ''}>English Bill</option>
                <option value="ta" ${order.language === 'ta' ? 'selected' : ''}>தமிழ் பில் (Tamil)</option>
              </select>
            </div>
          ` : ''}

          <button
            id="detailGenerateBillBtn"
            class="btn ${canGenerateBill ? 'btn-primary' : 'btn-outline'} btn-sm"
            ${!canGenerateBill ? 'disabled' : ''}
            title="${canGenerateBill ? 'Generate Tax Invoice from Order' : (hasBill ? 'Bill already generated' : 'Order must be Completed to generate bill')}"
          >
            <i data-lucide="file-plus" style="width: 14px; height: 14px;"></i>
            <span>${hasBill ? `Billed (${order.billId})` : 'Generate Bill'}</span>
          </button>
        </div>
      </div>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  modal.querySelectorAll('.modal-close-btn').forEach(b => {
    b.addEventListener('click', () => modal.classList.remove('active'));
  });

  // Edit action
  modal.querySelector('#detailEditOrderBtn').addEventListener('click', () => {
    modal.classList.remove('active');
    openAddEditOrderModal(container, order.id, session);
  });

  // Save Order as Image (PNG) to local computer
  modal.querySelector('#saveOrderAsImageBtn').addEventListener('click', async () => {
    const exportBtn = modal.querySelector('#saveOrderAsImageBtn');
    exportBtn.disabled = true;
    exportBtn.innerHTML = '<i data-lucide="loader" style="width:14px;height:14px;"></i> <span>Saving PNG...</span>';

    try {
      const docElement = modal.querySelector('#printableOrderDocument');
      if (!window.html2canvas) {
        throw new Error('html2canvas library is loading. Please try again.');
      }

      const canvas = await window.html2canvas(docElement, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const dataUrl = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = dataUrl;
      downloadLink.download = `${order.id}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      showToast(`Order ${order.id}.png saved to your computer!`);
    } catch (err) {
      console.error('Order image export failed:', err);
      showToast('Image export failed: ' + err.message, 'error');
    } finally {
      exportBtn.disabled = false;
      exportBtn.innerHTML = '<i data-lucide="image" style="width: 14px; height: 14px;"></i> <span>Save as Image</span>';
      if (window.lucide) window.lucide.createIcons();
    }
  });

  // Print Order Action – print only the actual order voucher
  modal.querySelector('#printOrderBtn').addEventListener('click', () => {
    const docElement = modal.querySelector('#printableOrderDocument');
    printDocumentOnly(docElement, `Order ${order.id}`);
  });

  // Quick Status Update
  modal.querySelector('#quickUpdateStatusBtn').addEventListener('click', () => {
    const newStatus = modal.querySelector('#quickStatusSelect').value;
    if (newStatus === order.status) return;

    if (newStatus === 'Cancelled') {
      const confirmCancel = confirm(`Confirm cancelling order ${order.id}? Cancelled orders cannot be billed.`);
      if (!confirmCancel) return;
    }

    updateItem('orders', o => o.id === order.id, {
      status: newStatus,
      lastUpdated: new Date().toISOString().replace('T', ' ').substring(0, 16)
    });

    logActivity(`Order ${order.id} status updated from ${order.status} to ${newStatus}`, newStatus === 'Cancelled' ? 'red' : 'blue', order.id, session.name);
    showToast(`Order ${order.id} marked as "${newStatus}".`);
    modal.classList.remove('active');
    renderTableRows(container, session);
  });

  // Generate Bill CTA
  const genBtn = modal.querySelector('#detailGenerateBillBtn');
  if (genBtn && canGenerateBill) {
    genBtn.addEventListener('click', () => {
      const langSel = modal.querySelector('#detailGenBillLangSelect');
      const selectedLang = langSel ? langSel.value : (order.language || 'en');
      modal.classList.remove('active');
      handleGenerateBill(container, order.id, session, selectedLang);
    });
  }
}

/** Complete Order -> Generate Bill Transformation */
function handleGenerateBill(container, orderId, session, language = 'en') {
  const result = convertOrderToBill(orderId, session.name, language);

  if (!result.success) {
    showToast(result.message, 'error');
    return;
  }

  showToast(result.message, 'success');

  // Display conversion success dialog
  const modal = container.querySelector('#orderModal');
  const b = result.bill;

  modal.innerHTML = `
    <div class="modal-box" style="text-align: center; max-width: 520px; padding: 32px 24px;">
      <div style="width: 56px; height: 56px; border-radius: var(--radius-full); background: var(--color-primary-50); color: var(--color-primary-600); display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto; border: 1px solid var(--color-primary-200);">
        <i data-lucide="check-circle" style="width: 28px; height: 28px;"></i>
      </div>
      <h3 style="font-size: 1.3rem; font-weight: 800; color: var(--color-text-main); margin-bottom: 6px;">
        Invoice Generated!
      </h3>
      <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-bottom: 18px;">
        Order <strong>${orderId}</strong> has been converted into Bill <strong>${b.id}</strong>.
      </p>

      <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px; text-align: left; font-size: 0.84rem; margin-bottom: 24px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span style="color: var(--color-text-muted);">Customer:</span>
          <strong>${b.customer}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span style="color: var(--color-text-muted);">Total Invoiced:</span>
          <strong>${formatCurrency(b.amount)}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span style="color: var(--color-text-muted);">Advance Credited:</span>
          <span style="color: #059669; font-weight: 700;">${formatCurrency(b.paidAmount)}</span>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span style="color: var(--color-text-muted);">Outstanding Balance:</span>
          <span style="color: ${b.balance > 0 ? '#d97706' : '#059669'}; font-weight: 700;">${formatCurrency(b.balance)}</span>
        </div>
      </div>

      <!-- Google Drive Sync Status Box -->
      <div id="driveSyncStatusBox" style="margin-bottom: 20px; padding: 10px 14px; border-radius: var(--radius-md); font-size: 0.82rem; background: #f0f9ff; border: 1px solid #bae6fd; color: #0369a1; display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <i data-lucide="cloud-upload" style="width: 16px; height: 16px;"></i>
          <span id="driveSyncStatusText">Rendering & saving invoice image to Google Drive...</span>
        </div>
        <a href="${GOOGLE_DRIVE_FOLDER_URL}" target="_blank" rel="noopener noreferrer" style="font-weight: 700; color: #0284c7; text-decoration: underline;">
          Drive Folder
        </a>
      </div>

      <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
        <button class="btn btn-outline modal-close-btn">Close</button>
        <a href="${GOOGLE_DRIVE_FOLDER_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-outline" style="color: #0284c7; border-color: #bae6fd;">
          <i data-lucide="folder-up" style="width: 15px; height: 15px;"></i>
          <span>Open Google Drive Folder</span>
        </a>
        <a href="#billCustomization" class="btn btn-primary">
          <i data-lucide="eye" style="width: 15px; height: 15px;"></i>
          <span>View Customizer / Preview</span>
        </a>
      </div>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  modal.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('active'));
  });

  renderTableRows(container, session);

  // Automatically render and save the bill image to the Google Drive folder
  uploadBillImageToDrive(b, language)
    .then(res => {
      const statusBox = modal.querySelector('#driveSyncStatusBox');
      const statusText = modal.querySelector('#driveSyncStatusText');
      if (statusBox && statusText) {
        if (res.success) {
          statusBox.style.background = '#ecfdf5';
          statusBox.style.borderColor = '#a7f3d0';
          statusBox.style.color = '#065f46';
          statusText.innerHTML = `<strong>Uploaded:</strong> Image ${res.fileName} stored in Google Drive!`;
        } else {
          statusBox.style.background = '#fffbeb';
          statusBox.style.borderColor = '#fde68a';
          statusBox.style.color = '#92400e';
          statusText.innerHTML = `Image downloaded. <a href="${GOOGLE_DRIVE_FOLDER_URL}" target="_blank" style="text-decoration:underline; font-weight:700;">Open Drive Folder</a> or connect Webhook in Bill Customization.`;
        }
      }
      showToast(res.message, res.success ? 'success' : 'info');
    })
    .catch(err => {
      console.warn('Auto bill image save/upload failed:', err);
      const statusText = modal.querySelector('#driveSyncStatusText');
      if (statusText) statusText.textContent = 'Auto-upload to Drive encountered an error.';
    });
}

export { renderOrdersModule };

// modules/customers.js – Master Customers Management Module for Phase 2

import { getAll, addItem, updateItem, deleteItem, getCustomerMetrics } from '../js/mock-data.js';
import { showToast, formatCurrency } from '../js/utils/ui.js';

let state = {
  searchQuery: '',
  balanceFilter: 'all',
  ordersFilter: 'all',
  statusFilter: 'all',
  sortBy: 'name_asc',
  currentPage: 1,
  pageSize: 6
};

function renderCustomerModule(container) {
  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Page Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Customers</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Manage customer directories, account profiles, billing history, and balances.
          </p>
        </div>
        <div>
          <button id="addCustomerBtn" class="btn btn-primary">
            <i data-lucide="user-plus" style="width: 16px; height: 16px;"></i>
            <span>Add Customer</span>
          </button>
        </div>
      </div>

      <!-- Main Listing Card -->
      <div class="card">
        <!-- Search and Filter Bar -->
        <div class="filters-bar">
          <div class="filter-group-left">
            <div class="search-input-wrapper">
              <i data-lucide="search" style="width: 15px; height: 15px;"></i>
              <input
                type="text"
                id="customerSearchInput"
                class="search-input"
                placeholder="Search by name, phone, or email..."
                value="${state.searchQuery}"
              />
            </div>

            <!-- Balance Filter -->
            <select id="balanceFilterSelect" class="filter-select">
              <option value="all" ${state.balanceFilter === 'all' ? 'selected' : ''}>Balance: All</option>
              <option value="has_balance" ${state.balanceFilter === 'has_balance' ? 'selected' : ''}>With Outstanding (> ₹0)</option>
              <option value="zero_balance" ${state.balanceFilter === 'zero_balance' ? 'selected' : ''}>Cleared / Zero Balance</option>
            </select>

            <!-- Orders Count Filter -->
            <select id="ordersFilterSelect" class="filter-select">
              <option value="all" ${state.ordersFilter === 'all' ? 'selected' : ''}>Orders: All</option>
              <option value="has_orders" ${state.ordersFilter === 'has_orders' ? 'selected' : ''}>Has Orders (1+)</option>
              <option value="no_orders" ${state.ordersFilter === 'no_orders' ? 'selected' : ''}>No Orders (0)</option>
            </select>

            <!-- Status Filter -->
            <select id="statusFilterSelect" class="filter-select">
              <option value="all" ${state.statusFilter === 'all' ? 'selected' : ''}>Status: All</option>
              <option value="active" ${state.statusFilter === 'active' ? 'selected' : ''}>Active</option>
              <option value="inactive" ${state.statusFilter === 'inactive' ? 'selected' : ''}>Archived / Inactive</option>
            </select>
          </div>

          <div class="filter-group-right">
            <label style="font-size: 0.8rem; color: var(--color-text-secondary); font-weight: 600;">Sort:</label>
            <select id="sortBySelect" class="filter-select">
              <option value="name_asc" ${state.sortBy === 'name_asc' ? 'selected' : ''}>Name (A–Z)</option>
              <option value="name_desc" ${state.sortBy === 'name_desc' ? 'selected' : ''}>Name (Z–A)</option>
              <option value="billed_desc" ${state.sortBy === 'billed_desc' ? 'selected' : ''}>Total Billed (High–Low)</option>
              <option value="balance_desc" ${state.sortBy === 'balance_desc' ? 'selected' : ''}>Outstanding (High–Low)</option>
              <option value="date_desc" ${state.sortBy === 'date_desc' ? 'selected' : ''}>Newest First</option>
            </select>
          </div>
        </div>

        <!-- Table Container -->
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>CUSTOMER NAME</th>
                <th>CONTACT NUMBER</th>
                <th>EMAIL</th>
                <th>ADDRESS</th>
                <th style="text-align: center;">TOTAL ORDERS</th>
                <th>TOTAL BILLED</th>
                <th>OUTSTANDING</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody id="customersTableBody"></tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination-bar" id="customersPaginationBar"></div>
      </div>
    </div>

    <!-- Modal Container for Add/Edit and Details -->
    <div id="customerModal" class="modal-overlay"></div>
  `;

  attachListEventListeners(container);
  renderTableRows(container);

  if (window.lucide) window.lucide.createIcons();
}

function getFilteredAndSortedCustomers() {
  const raw = getAll('customers');

  // Compute live metrics for each
  const list = raw.map(c => {
    const metrics = getCustomerMetrics(c.name);
    return {
      ...c,
      totalOrders: metrics.totalOrders,
      totalBilled: metrics.totalBilled,
      outstandingBalance: metrics.outstandingBalance,
      metrics
    };
  });

  // Filter Search
  const q = state.searchQuery.trim().toLowerCase();
  let filtered = list.filter(c => {
    const matchSearch =
      !q ||
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.phone && c.phone.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.address && c.address.toLowerCase().includes(q));

    if (!matchSearch) return false;

    // Balance filter
    if (state.balanceFilter === 'has_balance' && c.outstandingBalance <= 0) return false;
    if (state.balanceFilter === 'zero_balance' && c.outstandingBalance > 0) return false;

    // Orders filter
    if (state.ordersFilter === 'has_orders' && c.totalOrders === 0) return false;
    if (state.ordersFilter === 'no_orders' && c.totalOrders > 0) return false;

    // Status filter
    if (state.statusFilter !== 'all' && c.status !== state.statusFilter) return false;

    return true;
  });

  // Sort
  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'billed_desc':
        return b.totalBilled - a.totalBilled;
      case 'balance_desc':
        return b.outstandingBalance - a.outstandingBalance;
      case 'date_desc':
        return (b.createdDate || '').localeCompare(a.createdDate || '');
      case 'name_asc':
      default:
        return a.name.localeCompare(b.name);
    }
  });

  return filtered;
}

function renderTableRows(container) {
  const tbody = container.querySelector('#customersTableBody');
  const paginationBar = container.querySelector('#customersPaginationBar');
  const customers = getFilteredAndSortedCustomers();

  const total = customers.length;
  const totalPages = Math.ceil(total / state.pageSize) || 1;
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageItems = customers.slice(startIdx, startIdx + state.pageSize);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 48px 16px; color: var(--color-text-muted);">
          <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
            <i data-lucide="users" style="width: 32px; height: 32px; opacity: 0.5;"></i>
            <span style="font-size: 0.95rem; font-weight: 600;">No customers found</span>
            <span style="font-size: 0.8rem;">Try clearing search or filters to see all accounts.</span>
          </div>
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems.map(c => `
      <tr>
        <td>
          <div style="display: flex; flex-direction: column;">
            <div style="display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap;">
              <span style="font-weight: 700; color: var(--color-text-main); font-size: 0.88rem;">${c.name}</span>
              ${c.name_ta ? `<span class="tamil-badge" style="font-family: var(--font-tamil);">${c.name_ta}</span>` : ''}
            </div>
            <span style="font-size: 0.72rem; color: var(--color-text-muted);">Added ${c.createdDate || 'N/A'}</span>
          </div>
        </td>
        <td style="font-size: 0.84rem;">${c.phone || '—'}</td>
        <td style="font-size: 0.84rem; color: var(--color-text-secondary);">${c.email || '—'}</td>
        <td style="font-size: 0.8rem; color: var(--color-text-muted); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${c.address || ''}">
          ${c.address || '—'}
        </td>
        <td style="text-align: center; font-weight: 600;">${c.totalOrders}</td>
        <td style="font-weight: 700; color: var(--color-text-main);">${formatCurrency(c.totalBilled)}</td>
        <td style="font-weight: 700; color: ${c.outstandingBalance > 0 ? '#d97706' : '#059669'};">
          ${formatCurrency(c.outstandingBalance)}
        </td>
        <td>
          <span class="badge ${c.status === 'active' ? 'badge-active' : 'badge-inactive'}">
            ${c.status || 'active'}
          </span>
        </td>
        <td>
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
            <button class="btn btn-outline btn-sm action-view-btn" data-id="${c.id}" title="View 360 Account Details">
              View
            </button>
            <button class="btn btn-ghost btn-sm action-edit-btn" data-id="${c.id}" title="Edit Profile">
              <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  // Render pagination
  paginationBar.innerHTML = `
    <span>Showing <strong>${total > 0 ? startIdx + 1 : 0}</strong> to <strong>${Math.min(startIdx + state.pageSize, total)}</strong> of <strong>${total}</strong> customers</span>
    <div class="pagination-controls">
      <button class="btn btn-outline btn-sm" id="prevPageBtn" ${state.currentPage <= 1 ? 'disabled' : ''}>
        Previous
      </button>
      <span style="padding: 0 8px; font-weight: 600;">${state.currentPage} / ${totalPages}</span>
      <button class="btn btn-outline btn-sm" id="nextPageBtn" ${state.currentPage >= totalPages ? 'disabled' : ''}>
        Next
      </button>
    </div>
  `;

  // Bind row actions
  tbody.querySelectorAll('.action-view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      openCustomerDetailModal(container, id);
    });
  });

  tbody.querySelectorAll('.action-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.id);
      openAddEditCustomerModal(container, id);
    });
  });

  const prevBtn = paginationBar.querySelector('#prevPageBtn');
  const nextBtn = paginationBar.querySelector('#nextPageBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (state.currentPage > 1) {
        state.currentPage--;
        renderTableRows(container);
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (state.currentPage < totalPages) {
        state.currentPage++;
        renderTableRows(container);
      }
    });
  }

  if (window.lucide) window.lucide.createIcons();
}

function attachListEventListeners(container) {
  const searchInput = container.querySelector('#customerSearchInput');
  const balanceSelect = container.querySelector('#balanceFilterSelect');
  const ordersSelect = container.querySelector('#ordersFilterSelect');
  const statusSelect = container.querySelector('#statusFilterSelect');
  const sortSelect = container.querySelector('#sortBySelect');
  const addBtn = container.querySelector('#addCustomerBtn');

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  balanceSelect.addEventListener('change', (e) => {
    state.balanceFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  ordersSelect.addEventListener('change', (e) => {
    state.ordersFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  statusSelect.addEventListener('change', (e) => {
    state.statusFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderTableRows(container);
  });

  addBtn.addEventListener('click', () => {
    openAddEditCustomerModal(container, null);
  });
}

function openAddEditCustomerModal(container, customerId = null) {
  const modal = container.querySelector('#customerModal');
  const isEdit = customerId !== null;
  const customers = getAll('customers');
  const customer = isEdit ? customers.find(c => c.id === customerId) : null;

  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>${isEdit ? 'Edit Customer Account' : 'Add New Customer'}</h3>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <form id="customerForm">
        <div class="modal-body">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Customer / Business Name <span class="required">*</span></label>
              <input
                type="text"
                id="custName"
                class="form-input"
                required
                placeholder="e.g. Green Leaf Cafe or Acme Corp"
                value="${customer ? customer.name : ''}"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Customer Name (Tamil / தமிழ்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <input
                type="text"
                id="custNameTa"
                class="form-input"
                style="font-family: var(--font-tamil);"
                placeholder="எ.கா. கிரீன் லீஃப் கஃபே"
                value="${customer ? customer.name_ta || '' : ''}"
              />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Contact Number</label>
              <input
                type="tel"
                id="custPhone"
                class="form-input"
                placeholder="+91 98765 43210"
                value="${customer ? customer.phone || '' : ''}"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Email Address</label>
              <input
                type="email"
                id="custEmail"
                class="form-input"
                placeholder="billing@example.com"
                value="${customer ? customer.email || '' : ''}"
              />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Billing & Shipping Address</label>
              <textarea
                id="custAddress"
                class="form-textarea"
                placeholder="Building, street, area, city, pincode..."
              >${customer ? customer.address || '' : ''}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Address (Tamil / தமிழ் முகவரி) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <textarea
                id="custAddressTa"
                class="form-textarea"
                style="font-family: var(--font-tamil);"
                placeholder="கட்டிடம், தெரு, பகுதி, நகரம், அஞ்சல் குறியீடு..."
              >${customer ? customer.address_ta || '' : ''}</textarea>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Internal Account Notes</label>
              <textarea
                id="custNotes"
                class="form-textarea"
                style="min-height: 60px;"
                placeholder="Payment terms, special tax requirements, contact person..."
              >${customer ? customer.notes || '' : ''}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Notes (Tamil / தமிழ் குறிப்புகள்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <textarea
                id="custNotesTa"
                class="form-textarea"
                style="min-height: 60px; font-family: var(--font-tamil);"
                placeholder="கட்டண விதிமுறைகள், சிறப்புக் குறிப்புகள்..."
              >${customer ? customer.notes_ta || '' : ''}</textarea>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Account Status</label>
            <select id="custStatus" class="form-select">
              <option value="active" ${customer && customer.status === 'active' ? 'selected' : ''}>Active</option>
              <option value="inactive" ${customer && customer.status === 'inactive' ? 'selected' : ''}>Archived / Inactive</option>
            </select>
            <span class="form-hint">Inactive customers will be hidden from new order dropdowns.</span>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline modal-close-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">
            <i data-lucide="check" style="width: 16px; height: 16px;"></i>
            <span>${isEdit ? 'Save Changes' : 'Create Customer'}</span>
          </button>
        </div>
      </form>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  const closeBtns = modal.querySelectorAll('.modal-close-btn');
  closeBtns.forEach(b => b.addEventListener('click', () => modal.classList.remove('active')));

  const form = modal.querySelector('#customerForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = modal.querySelector('#custName').value.trim();
    const name_ta = modal.querySelector('#custNameTa').value.trim();
    const phone = modal.querySelector('#custPhone').value.trim();
    const email = modal.querySelector('#custEmail').value.trim();
    const address = modal.querySelector('#custAddress').value.trim();
    const address_ta = modal.querySelector('#custAddressTa').value.trim();
    const notes = modal.querySelector('#custNotes').value.trim();
    const notes_ta = modal.querySelector('#custNotesTa').value.trim();
    const status = modal.querySelector('#custStatus').value;

    if (!name) {
      showToast('Customer Name is required', 'error');
      return;
    }

    if (isEdit) {
      updateItem('customers', c => c.id === customerId, {
        name,
        name_ta,
        phone,
        email,
        address,
        address_ta,
        notes,
        notes_ta,
        status
      });
      showToast(`Customer "${name}" updated successfully.`);
    } else {
      const today = new Date().toISOString().split('T')[0];
      const newCust = {
        id: Date.now(),
        name,
        name_ta,
        phone,
        email,
        address,
        address_ta,
        notes,
        notes_ta,
        status,
        createdDate: today
      };
      addItem('customers', newCust);
      showToast(`Customer "${name}" added successfully.`);
    }

    modal.classList.remove('active');
    renderTableRows(container);
  });
}

function openCustomerDetailModal(container, customerId) {
  const modal = container.querySelector('#customerModal');
  const customers = getAll('customers');
  const customer = customers.find(c => c.id === customerId);
  if (!customer) return;

  const metrics = getCustomerMetrics(customer.name);

  modal.innerHTML = `
    <div class="modal-box modal-lg">
      <div class="modal-header">
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 40px; height: 40px; border-radius: var(--radius-full); background: var(--color-primary-50); color: var(--color-primary-700); font-weight: 700; display: flex; align-items: center; justify-content: center; font-size: 1.1rem; border: 1px solid var(--color-primary-200);">
            ${customer.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <h3 style="margin: 0;">${customer.name}</h3>
              ${customer.name_ta ? `<span class="tamil-badge" style="font-family: var(--font-tamil); font-size: 0.82rem;">${customer.name_ta}</span>` : ''}
              <span class="badge ${customer.status === 'active' ? 'badge-active' : 'badge-inactive'}">
                ${customer.status || 'active'}
              </span>
            </div>
            <p style="font-size: 0.76rem; color: var(--color-text-muted); margin: 0;">Customer ID: #CUST-${customer.id} • Added on ${customer.createdDate || 'N/A'}</p>
          </div>
        </div>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <div class="modal-body" style="display: flex; flex-direction: column; gap: 20px;">
        <!-- Metrics Row -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px;">
          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px; text-align: center;">
            <span style="font-size: 0.74rem; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase;">Total Orders</span>
            <div style="font-size: 1.4rem; font-weight: 800; color: var(--color-text-main); margin-top: 4px;">${metrics.totalOrders}</div>
            <span style="font-size: 0.72rem; color: var(--color-primary-600); font-weight: 600;">${metrics.completedOrders} completed</span>
          </div>

          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px; text-align: center;">
            <span style="font-size: 0.74rem; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase;">Total Invoiced</span>
            <div style="font-size: 1.4rem; font-weight: 800; color: var(--color-text-main); margin-top: 4px;">${formatCurrency(metrics.totalBilled)}</div>
            <span style="font-size: 0.72rem; color: var(--color-text-muted);">Across ${metrics.bills.length} bills</span>
          </div>

          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px; text-align: center;">
            <span style="font-size: 0.74rem; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase;">Total Paid</span>
            <div style="font-size: 1.4rem; font-weight: 800; color: #059669; margin-top: 4px;">${formatCurrency(metrics.totalPaid)}</div>
            <span style="font-size: 0.72rem; color: #059669; font-weight: 600;">Received</span>
          </div>

          <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 14px; text-align: center;">
            <span style="font-size: 0.74rem; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase;">Outstanding</span>
            <div style="font-size: 1.4rem; font-weight: 800; color: ${metrics.outstandingBalance > 0 ? '#d97706' : '#059669'}; margin-top: 4px;">
              ${formatCurrency(metrics.outstandingBalance)}
            </div>
            <span style="font-size: 0.72rem; color: ${metrics.outstandingBalance > 0 ? '#d97706' : '#059669'}; font-weight: 600;">
              ${metrics.outstandingBalance > 0 ? 'Pending collection' : 'Fully settled'}
            </span>
          </div>
        </div>

        <!-- Contact & Notes Details -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px; background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 16px;">
          <div>
            <h4 style="font-size: 0.82rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 8px;">Contact & Location</h4>
            <p style="font-size: 0.84rem; margin-bottom: 4px;"><strong>Phone:</strong> ${customer.phone || 'None provided'}</p>
            <p style="font-size: 0.84rem; margin-bottom: 4px;"><strong>Email:</strong> ${customer.email || 'None provided'}</p>
            <p style="font-size: 0.84rem; margin-bottom: 4px;"><strong>Address:</strong> ${customer.address || 'No billing address provided'}</p>
            ${customer.address_ta ? `<p style="font-size: 0.84rem; font-family: var(--font-tamil); color: var(--color-primary-800); background: #ecfdf5; padding: 4px 8px; border-radius: var(--radius-xs);"><strong>முகவரி (Tamil):</strong> ${customer.address_ta}</p>` : ''}
          </div>
          <div>
            <h4 style="font-size: 0.82rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 8px;">Internal Notes</h4>
            <p style="font-size: 0.84rem; color: var(--color-text-secondary); line-height: 1.5; margin-bottom: 6px;">${customer.notes || 'No special notes recorded.'}</p>
            ${customer.notes_ta ? `<p style="font-size: 0.84rem; font-family: var(--font-tamil); color: var(--color-primary-800); background: #ecfdf5; padding: 4px 8px; border-radius: var(--radius-xs); line-height: 1.5;"><strong>குறிப்புகள் (Tamil):</strong> ${customer.notes_ta}</p>` : ''}
          </div>
        </div>

        <!-- Order History List -->
        <div>
          <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 8px;">Order History (${metrics.orders.length})</h4>
          <div class="table-responsive" style="max-height: 160px; overflow-y: auto; border: 1px solid var(--color-border); border-radius: var(--radius-md);">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ORDER ID</th>
                  <th>DATE</th>
                  <th>ITEMS</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                ${metrics.orders.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding: 16px; color: var(--color-text-muted);">No orders recorded yet.</td></tr>' : metrics.orders.map(o => `
                  <tr>
                    <td style="font-weight: 700; color: var(--color-text-main);">${o.id}</td>
                    <td>${o.date}</td>
                    <td>${o.itemsCount || 1} items</td>
                    <td style="font-weight: 600;">${formatCurrency(o.amount)}</td>
                    <td><span class="badge ${o.status === 'Completed' ? 'badge-completed' : 'badge-pending'}">${o.status}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Bill History List -->
        <div>
          <h4 style="font-size: 0.95rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 8px;">Bill / Invoice History (${metrics.bills.length})</h4>
          <div class="table-responsive" style="max-height: 160px; overflow-y: auto; border: 1px solid var(--color-border); border-radius: var(--radius-md);">
            <table class="data-table">
              <thead>
                <tr>
                  <th>BILL NO.</th>
                  <th>DATE</th>
                  <th>BILLED</th>
                  <th>BALANCE</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                ${metrics.bills.length === 0 ? '<tr><td colspan="5" style="text-align:center; padding: 16px; color: var(--color-text-muted);">No bills issued yet.</td></tr>' : metrics.bills.map(b => `
                  <tr>
                    <td style="font-weight: 700; color: var(--color-text-main);">${b.id}</td>
                    <td>${b.date}</td>
                    <td style="font-weight: 600;">${formatCurrency(b.amount)}</td>
                    <td style="font-weight: 600; color: ${b.balance > 0 ? '#d97706' : '#059669'};">${formatCurrency(b.balance)}</td>
                    <td><span class="badge ${b.status === 'Paid' ? 'badge-paid' : (b.status === 'Partially paid' ? 'badge-partially-paid' : 'badge-unpaid')}">${b.status}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="modal-footer" style="justify-content: space-between;">
        <div>
          <button id="deleteCustomerBtn" class="btn btn-outline" style="color: #dc2626; border-color: #fca5a5;">
            <i data-lucide="trash-2" style="width: 15px; height: 15px;"></i>
            <span>Delete / Archive</span>
          </button>
        </div>
        <div style="display: flex; gap: 10px;">
          <button class="btn btn-outline modal-close-btn">Close</button>
          <button id="detailEditBtn" class="btn btn-primary">
            <i data-lucide="edit-3" style="width: 15px; height: 15px;"></i>
            <span>Edit Customer</span>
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

  // Edit from detail view
  modal.querySelector('#detailEditBtn').addEventListener('click', () => {
    modal.classList.remove('active');
    openAddEditCustomerModal(container, customer.id);
  });

  // Safe Delete / Archive with protection
  modal.querySelector('#deleteCustomerBtn').addEventListener('click', () => {
    const hasTransactions = metrics.totalOrders > 0 || metrics.bills.length > 0;

    if (hasTransactions) {
      const confirmArchive = confirm(
        `Customer "${customer.name}" has ${metrics.totalOrders} historical order(s) and ${metrics.bills.length} bill(s).\n\nTo preserve historical transaction records and billing integrity, permanent deletion is prevented.\n\nWould you like to ARCHIVE / DEACTIVATE this customer instead? (They will be hidden from new order selection).`
      );
      if (confirmArchive) {
        updateItem('customers', c => c.id === customer.id, { status: 'inactive' });
        showToast(`Customer "${customer.name}" archived successfully.`);
        modal.classList.remove('active');
        renderTableRows(container);
      }
    } else {
      const confirmDelete = confirm(
        `Are you sure you want to permanently delete customer "${customer.name}"? This account has no transactions.`
      );
      if (confirmDelete) {
        deleteItem('customers', c => c.id === customer.id);
        showToast(`Customer "${customer.name}" deleted.`);
        modal.classList.remove('active');
        renderTableRows(container);
      }
    }
  });
}

export { renderCustomerModule };

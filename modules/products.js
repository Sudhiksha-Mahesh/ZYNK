// modules/products.js – Master Products & Services Catalog Module for Phase 2

import {
  getAll,
  addItem,
  updateItem,
  deleteItem,
  DEFAULT_UNITS,
  getCategoryPriorities,
  saveCategoryPriorities,
  getCategoryPriority,
  getCategoryTamilMap,
  saveCategoryTamilMap,
  getCategoryTamil,
  getUnitTamil,
  logActivity
} from '../js/mock-data.js';
import { showToast, formatCurrency } from '../js/utils/ui.js';

let state = {
  searchQuery: '',
  categoryFilter: 'all',
  statusFilter: 'all',
  priceRangeFilter: 'all',
  sortBy: 'name_asc',
  currentPage: 1,
  pageSize: 6
};

function renderProductsModule(container) {
  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Page Header -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Products & Services</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Manage your inventory catalog, billable services, custom units, and pricing tiers.
          </p>
        </div>
        <div style="display: flex; gap: 10px;">
          <button id="manageCategoryPrioritiesBtn" type="button" class="btn btn-outline" style="display: flex; align-items: center; gap: 6px;">
            <i data-lucide="sliders" style="width: 15px; height: 15px;"></i>
            <span>Category Priorities</span>
          </button>
          <button id="addProductBtn" class="btn btn-primary">
            <i data-lucide="plus" style="width: 16px; height: 16px;"></i>
            <span>Add Product</span>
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
                id="productSearchInput"
                class="search-input"
                placeholder="Search by name, SKU, or category..."
                value="${state.searchQuery}"
              />
            </div>

            <!-- Category Filter -->
            <select id="categoryFilterSelect" class="filter-select">
              <option value="all">Category: All</option>
            </select>

            <!-- Status Filter -->
            <select id="statusFilterSelect" class="filter-select">
              <option value="all" ${state.statusFilter === 'all' ? 'selected' : ''}>Status: All</option>
              <option value="active" ${state.statusFilter === 'active' ? 'selected' : ''}>Active Only</option>
              <option value="inactive" ${state.statusFilter === 'inactive' ? 'selected' : ''}>Inactive / Archived</option>
            </select>

            <!-- Price Range Filter -->
            <select id="priceFilterSelect" class="filter-select">
              <option value="all" ${state.priceRangeFilter === 'all' ? 'selected' : ''}>Price: All</option>
              <option value="under_1000" ${state.priceRangeFilter === 'under_1000' ? 'selected' : ''}>Under ₹1,000</option>
              <option value="1000_5000" ${state.priceRangeFilter === '1000_5000' ? 'selected' : ''}>₹1,000 – ₹5,000</option>
              <option value="above_5000" ${state.priceRangeFilter === 'above_5000' ? 'selected' : ''}>Above ₹5,000</option>
            </select>
          </div>

          <div class="filter-group-right">
            <label style="font-size: 0.8rem; color: var(--color-text-secondary); font-weight: 600;">Sort:</label>
            <select id="productSortSelect" class="filter-select">
              <option value="priority_asc" ${state.sortBy === 'priority_asc' ? 'selected' : ''}>Priority (P1 Top)</option>
              <option value="priority_desc" ${state.sortBy === 'priority_desc' ? 'selected' : ''}>Priority (Lowest First)</option>
              <option value="name_asc" ${state.sortBy === 'name_asc' ? 'selected' : ''}>Name (A–Z)</option>
              <option value="name_desc" ${state.sortBy === 'name_desc' ? 'selected' : ''}>Name (Z–A)</option>
              <option value="price_asc" ${state.sortBy === 'price_asc' ? 'selected' : ''}>Price (Low–High)</option>
              <option value="price_desc" ${state.sortBy === 'price_desc' ? 'selected' : ''}>Price (High–Low)</option>
              <option value="sku_asc" ${state.sortBy === 'sku_asc' ? 'selected' : ''}>SKU Code</option>
            </select>
          </div>
        </div>

        <!-- Table Container -->
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>PRODUCT / SERVICE</th>
                <th>SKU CODE</th>
                <th>CATEGORY</th>
                <th>PRIORITY</th>
                <th>UNIT</th>
                <th>PRICE PER UNIT</th>
                <th>STATUS</th>
                <th>CREATED</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody id="productsTableBody"></tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pagination-bar" id="productsPaginationBar"></div>
      </div>
    </div>

    <!-- Modal Container for Add/Edit and Details -->
    <div id="productModal" class="modal-overlay"></div>
  `;

  populateCategoryDropdown(container);
  attachEventListeners(container);
  renderTableRows(container);

  if (window.lucide) window.lucide.createIcons();
}

function populateCategoryDropdown(container) {
  const products = getAll('products');
  const catSelect = container.querySelector('#categoryFilterSelect');
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))].sort();

  catSelect.innerHTML = `
    <option value="all">Category: All</option>
    ${categories.map(c => `<option value="${c}" ${state.categoryFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
  `;
}

function getFilteredAndSortedProducts() {
  const raw = getAll('products');
  const q = state.searchQuery.trim().toLowerCase();

  let filtered = raw.filter(p => {
    const matchSearch =
      !q ||
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.sku && p.sku.toLowerCase().includes(q)) ||
      (p.category && p.category.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q));

    if (!matchSearch) return false;

    if (state.categoryFilter !== 'all' && p.category !== state.categoryFilter) return false;
    if (state.statusFilter !== 'all' && p.status !== state.statusFilter) return false;

    const price = Number(p.price || 0);
    if (state.priceRangeFilter === 'under_1000' && price >= 1000) return false;
    if (state.priceRangeFilter === '1000_5000' && (price < 1000 || price > 5000)) return false;
    if (state.priceRangeFilter === 'above_5000' && price <= 5000) return false;

    return true;
  });

  filtered.sort((a, b) => {
    switch (state.sortBy) {
      case 'priority_asc': {
        const prioA = a.priority !== undefined ? Number(a.priority) : getCategoryPriority(a.category);
        const prioB = b.priority !== undefined ? Number(b.priority) : getCategoryPriority(b.category);
        if (prioA !== prioB) return prioA - prioB;
        return a.name.localeCompare(b.name);
      }
      case 'priority_desc': {
        const prioA = a.priority !== undefined ? Number(a.priority) : getCategoryPriority(a.category);
        const prioB = b.priority !== undefined ? Number(b.priority) : getCategoryPriority(b.category);
        if (prioA !== prioB) return prioB - prioA;
        return a.name.localeCompare(b.name);
      }
      case 'name_desc':
        return b.name.localeCompare(a.name);
      case 'price_asc':
        return (a.price || 0) - (b.price || 0);
      case 'price_desc':
        return (b.price || 0) - (a.price || 0);
      case 'sku_asc':
        return (a.sku || '').localeCompare(b.sku || '');
      case 'name_asc':
      default:
        return a.name.localeCompare(b.name);
    }
  });

  return filtered;
}

function renderTableRows(container) {
  const tbody = container.querySelector('#productsTableBody');
  const paginationBar = container.querySelector('#productsPaginationBar');
  const products = getFilteredAndSortedProducts();

  const total = products.length;
  const totalPages = Math.ceil(total / state.pageSize) || 1;
  if (state.currentPage > totalPages) state.currentPage = totalPages;

  const startIdx = (state.currentPage - 1) * state.pageSize;
  const pageItems = products.slice(startIdx, startIdx + state.pageSize);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" style="text-align: center; padding: 48px 16px; color: var(--color-text-muted);">
          <div style="display: flex; flex-direction: column; align-items: center; gap: 8px;">
            <i data-lucide="package-x" style="width: 32px; height: 32px; opacity: 0.5;"></i>
            <span style="font-size: 0.95rem; font-weight: 600;">No products found</span>
            <span style="font-size: 0.8rem;">Adjust your search or filter options.</span>
          </div>
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems.map(p => `
      <tr>
        <td>
          <div style="display: flex; flex-direction: column;">
            <div style="display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap;">
              <span style="font-weight: 700; color: var(--color-text-main); font-size: 0.88rem;">${p.name}</span>
              ${p.name_ta ? `<span class="tamil-badge" style="font-family: var(--font-tamil);">${p.name_ta}</span>` : ''}
            </div>
            <span style="font-size: 0.74rem; color: var(--color-text-muted); max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${p.description || ''}">
              ${p.description || 'No description'}
            </span>
          </div>
        </td>
        <td>
          <span style="font-family: var(--font-mono); font-size: 0.8rem; font-weight: 600; background: #f1f5f9; padding: 2px 6px; border-radius: var(--radius-xs);">
            ${p.sku || '—'}
          </span>
        </td>
        <td>
          <span class="badge" style="background: #f8fafc; border: 1px solid var(--color-border); color: var(--color-text-secondary);">
            ${p.category || 'General'}
            ${p.category_ta || getCategoryTamil(p.category) ? `<span style="font-family: var(--font-tamil); font-size: 0.72rem; color: var(--color-primary-700); margin-left: 3px;">(${p.category_ta || getCategoryTamil(p.category)})</span>` : ''}
          </span>
        </td>
        <td>
          <span class="badge" style="background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-weight: 700; font-family: var(--font-mono);">
            P${p.priority !== undefined ? p.priority : getCategoryPriority(p.category)}
          </span>
        </td>
        <td style="font-size: 0.84rem;">
          ${p.unit || 'Piece'}
          ${p.unit_ta || getUnitTamil(p.unit) ? `<div style="font-size: 0.72rem; color: var(--color-text-muted); font-family: var(--font-tamil);">${p.unit_ta || getUnitTamil(p.unit)}</div>` : ''}
        </td>
        <td>
          <span style="font-weight: 700; color: var(--color-text-main);">${formatCurrency(p.price)}</span>
        </td>
        <td>
          <span class="badge ${p.status === 'active' ? 'badge-active' : 'badge-inactive'}">
            ${p.status || 'active'}
          </span>
        </td>
        <td style="font-size: 0.8rem; color: var(--color-text-muted);">${p.createdDate || '—'}</td>
        <td>
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
            <button class="btn btn-outline btn-sm action-view-btn" data-id="${p.id}" title="View Product Details">
              View
            </button>
            <button class="btn btn-ghost btn-sm action-edit-btn" data-id="${p.id}" title="Edit Product">
              <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  // Pagination bar
  paginationBar.innerHTML = `
    <span>Showing <strong>${total > 0 ? startIdx + 1 : 0}</strong> to <strong>${Math.min(startIdx + state.pageSize, total)}</strong> of <strong>${total}</strong> products</span>
    <div class="pagination-controls">
      <button class="btn btn-outline btn-sm" id="prevProductPageBtn" ${state.currentPage <= 1 ? 'disabled' : ''}>
        Previous
      </button>
      <span style="padding: 0 8px; font-weight: 600;">${state.currentPage} / ${totalPages}</span>
      <button class="btn btn-outline btn-sm" id="nextProductPageBtn" ${state.currentPage >= totalPages ? 'disabled' : ''}>
        Next
      </button>
    </div>
  `;

  // Bind actions
  tbody.querySelectorAll('.action-view-btn').forEach(b => {
    b.addEventListener('click', () => {
      openProductDetailModal(container, Number(b.dataset.id));
    });
  });

  tbody.querySelectorAll('.action-edit-btn').forEach(b => {
    b.addEventListener('click', () => {
      openAddEditProductModal(container, Number(b.dataset.id));
    });
  });

  const prevBtn = paginationBar.querySelector('#prevProductPageBtn');
  const nextBtn = paginationBar.querySelector('#nextProductPageBtn');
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

function attachEventListeners(container) {
  const searchInput = container.querySelector('#productSearchInput');
  const catSelect = container.querySelector('#categoryFilterSelect');
  const statusSelect = container.querySelector('#statusFilterSelect');
  const priceSelect = container.querySelector('#priceFilterSelect');
  const sortSelect = container.querySelector('#productSortSelect');
  const addBtn = container.querySelector('#addProductBtn');

  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  catSelect.addEventListener('change', (e) => {
    state.categoryFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  statusSelect.addEventListener('change', (e) => {
    state.statusFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  priceSelect.addEventListener('change', (e) => {
    state.priceRangeFilter = e.target.value;
    state.currentPage = 1;
    renderTableRows(container);
  });

  sortSelect.addEventListener('change', (e) => {
    state.sortBy = e.target.value;
    renderTableRows(container);
  });

  addBtn.addEventListener('click', () => {
    openAddEditProductModal(container, null);
  });

  const managePrioBtn = container.querySelector('#manageCategoryPrioritiesBtn');
  if (managePrioBtn) {
    managePrioBtn.addEventListener('click', () => {
      openCategoryPrioritiesModal(container);
    });
  }
}

function openCategoryPrioritiesModal(container) {
  const modal = container.querySelector('#productModal');
  const products = getAll('products');
  const priorities = getCategoryPriorities();
  const tamilMap = getCategoryTamilMap();
  const distinctCategories = [...new Set([...Object.keys(priorities), ...products.map(p => p.category).filter(Boolean)])].sort();

  modal.innerHTML = `
      <div class="modal-box modal-lg" style="max-width: 780px; display: flex; flex-direction: column; max-height: calc(100vh - 48px);">
      <div class="modal-header">
        <div>
          <h3 style="margin: 0;">Category Priorities & Tamil Translations</h3>
          <p style="font-size: 0.78rem; color: var(--color-text-muted); margin: 0;">Edit category names, Tamil translations, priorities, or delete unused categories.</p>
        </div>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <form id="categoryPrioritiesForm" style="display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden;">
        <div class="modal-body" style="display: flex; flex-direction: column; gap: 16px; overflow-y: auto; flex: 1 1 auto; min-height: 0;">
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: var(--radius-md); padding: 12px 14px; font-size: 0.8rem; color: #1e40af;">
            <i data-lucide="info" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>
            <strong>Priority Order:</strong> Lower numbers (e.g. 1 = Highest) are listed first when creating sales orders.
          </div>

          <div class="table-responsive" style="border: 1px solid var(--color-border); border-radius: var(--radius-md);">
            <table class="data-table" style="font-size: 0.86rem;">
              <thead>
                <tr>
                  <th>CATEGORY NAME</th>
                  <th style="width: 190px;">TAMIL NAME (தமிழ் பெயர்)</th>
                  <th style="width: 110px;">PRIORITY (1=TOP)</th>
                  <th style="width: 60px; text-align: center;">ITEMS</th>
                  <th style="width: 55px; text-align: center;">DEL</th>
                </tr>
              </thead>
              <tbody id="catPrioritiesTbody">
                ${distinctCategories.map(cat => {
                  const prodCount = products.filter(p => p.category === cat).length;
                  const currentPrio = priorities[cat] !== undefined ? priorities[cat] : 5;
                  const currentTa = tamilMap[cat] || getCategoryTamil(cat) || '';
                  return `
                    <tr class="cat-priority-row" data-old-category="${cat}">
                      <td>
                        <input
                          type="text"
                          class="form-input cat-name-input"
                          data-old-category="${cat}"
                          required
                          value="${cat}"
                          style="padding: 4px 8px; font-weight: 600;"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          class="form-input cat-tamil-input"
                          placeholder="எ.கா. வன்பொருள்"
                          value="${currentTa}"
                          style="padding: 4px 8px; font-family: var(--font-tamil);"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          class="form-input cat-prio-input"
                          min="1"
                          max="99"
                          required
                          value="${currentPrio}"
                          style="padding: 4px 8px; width: 75px; font-weight: 700; font-family: var(--font-mono);"
                        />
                      </td>
                      <td style="color: var(--color-text-muted); font-size: 0.8rem; text-align: center;">
                        ${prodCount}
                      </td>
                      <td style="text-align: center;">
                        <button
                          type="button"
                          class="btn btn-ghost btn-icon cat-delete-btn"
                          data-category="${cat}"
                          data-count="${prodCount}"
                          style="color: #dc2626;"
                          title="Delete category"
                        >
                          <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                        </button>
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="modal-footer" style="flex-shrink: 0;">
          <button type="button" class="btn btn-outline modal-close-btn">Cancel</button>
          <button type="submit" class="btn btn-primary" style="display: flex; align-items: center; gap: 6px;">
            <i data-lucide="check" style="width: 15px; height: 15px;"></i>
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  modal.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => modal.classList.remove('active'));
  });

  // Delete category button handler
  modal.querySelectorAll('.cat-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.category;
      const count = Number(btn.dataset.count) || 0;
      const msg = count > 0
        ? `Delete category "${cat}"? ${count} product(s) using this category will be reassigned to "General".`
        : `Delete category "${cat}"?`;
      if (!confirm(msg)) return;

      const nextPriorities = { ...priorities };
      const nextTamilMap = { ...tamilMap };
      delete nextPriorities[cat];
      delete nextTamilMap[cat];

      saveCategoryPriorities(nextPriorities);
      saveCategoryTamilMap(nextTamilMap);

      if (count > 0) {
        const fallbackPrio = nextPriorities['General'] !== undefined ? nextPriorities['General'] : 5;
        const fallbackTa = nextTamilMap['General'] || getCategoryTamil('General') || '';
        getAll('products').forEach(p => {
          if (p.category === cat) {
            updateItem('products', prod => prod.id === p.id, {
              category: 'General',
              priority: fallbackPrio,
              category_ta: fallbackTa
            });
          }
        });
      }

      logActivity(`Category "${cat}" deleted`, 'red', 'categories', 'Alex Morgan');
      showToast(`Category "${cat}" deleted.`);
      populateCategoryDropdown(container);
      renderTableRows(container);
      openCategoryPrioritiesModal(container);
    });
  });

  const form = modal.querySelector('#categoryPrioritiesForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const rows = [...modal.querySelectorAll('.cat-priority-row')];
    const updatedPriorities = {};
    const updatedTamilMap = {};
    const renameMap = {};
    const seenNames = new Set();

    for (const row of rows) {
      const oldCat = row.dataset.oldCategory;
      const newCat = row.querySelector('.cat-name-input').value.trim();
      const catTa = row.querySelector('.cat-tamil-input').value.trim();
      const rank = parseInt(row.querySelector('.cat-prio-input').value, 10) || 5;

      if (!newCat) {
        showToast('Category name cannot be empty.', 'error');
        row.querySelector('.cat-name-input').focus();
        return;
      }
      if (seenNames.has(newCat.toLowerCase())) {
        showToast(`Duplicate category name "${newCat}".`, 'error');
        row.querySelector('.cat-name-input').focus();
        return;
      }
      seenNames.add(newCat.toLowerCase());

      updatedPriorities[newCat] = rank;
      updatedTamilMap[newCat] = catTa;
      if (oldCat !== newCat) {
        renameMap[oldCat] = newCat;
      }
    }

    saveCategoryPriorities(updatedPriorities);
    saveCategoryTamilMap(updatedTamilMap);

    // Synchronize renamed category, priority, and category_ta on existing products
    const prods = getAll('products');
    prods.forEach(p => {
      const targetCat = renameMap[p.category] || p.category;
      const prio = updatedPriorities[targetCat] !== undefined ? updatedPriorities[targetCat] : 99;
      const catTa = updatedTamilMap[targetCat] || '';
      updateItem('products', prod => prod.id === p.id, {
        category: targetCat,
        priority: prio,
        category_ta: catTa
      });
    });

    logActivity('Category names, priorities, and Tamil translations updated', 'blue', 'categories', 'Alex Morgan');
    showToast('Category configuration saved successfully!');
    modal.classList.remove('active');
    populateCategoryDropdown(container);
    renderTableRows(container);
  });
}

function openAddEditProductModal(container, productId = null) {
  const modal = container.querySelector('#productModal');
  const isEdit = productId !== null;
  const products = getAll('products');
  const product = isEdit ? products.find(p => p.id === productId) : null;
  const priorities = getCategoryPriorities();
  const distinctCategories = [...new Set([...Object.keys(priorities), ...products.map(p => p.category).filter(Boolean)])].sort();

  const currentCat = product ? (product.category || 'General') : (distinctCategories[0] || 'General');
  const currentPriority = product && product.priority !== undefined ? product.priority : getCategoryPriority(currentCat);

  // Compile list of units including default and custom
  const existingUnits = [...new Set([...DEFAULT_UNITS, ...(product ? [product.unit] : [])])];

  modal.innerHTML = `
    <div class="modal-box" style="display: flex; flex-direction: column; max-height: calc(100vh - 48px);">
      <div class="modal-header">
        <h3>${isEdit ? 'Edit Product / Service' : 'Add New Product or Service'}</h3>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <form id="productForm" style="display: flex; flex-direction: column; flex: 1 1 auto; min-height: 0; overflow: hidden;">
        <div class="modal-body" style="overflow-y: auto; flex: 1 1 auto; min-height: 0;">
          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Product / Service Name <span class="required">*</span></label>
              <input
                type="text"
                id="prodName"
                class="form-input"
                required
                placeholder="e.g. Wireless Thermal Receipt Printer"
                value="${product ? product.name : ''}"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Product Name (Tamil / தமிழ் பெயர்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <input
                type="text"
                id="prodNameTa"
                class="form-input"
                style="font-family: var(--font-tamil);"
                placeholder="எ.கா. வயர்லெஸ் ரசீது பிரிண்டர்"
                value="${product ? product.name_ta || '' : ''}"
              />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Product Code / SKU</label>
              <input
                type="text"
                id="prodSku"
                class="form-input"
                placeholder="e.g. PRD-008"
                value="${product ? product.sku || '' : 'PRD-' + Math.floor(100 + Math.random() * 900)}"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Category <span class="required">*</span></label>
              <div style="display: flex; gap: 6px;">
                <select id="prodCategorySelect" class="form-select" style="flex: 1;" required>
                  ${distinctCategories.map(c => `
                    <option value="${c}" ${currentCat === c ? 'selected' : ''}>
                      ${c} (P${getCategoryPriority(c)})
                    </option>
                  `).join('')}
                  <option value="__new__">+ New category...</option>
                </select>
                <input
                  type="text"
                  id="prodCategoryNewInput"
                  class="form-input"
                  placeholder="New category name"
                  style="display: none; flex: 1;"
                />
              </div>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Category (Tamil / தமிழ் வகை) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <input
                type="text"
                id="prodCategoryTa"
                class="form-input"
                style="font-family: var(--font-tamil);"
                placeholder="எ.கா. வன்பொருள்"
                value="${product ? (product.category_ta || getCategoryTamil(currentCat)) : getCategoryTamil(currentCat)}"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Category Priority Rank <span class="required">*</span></label>
              <input
                type="number"
                id="prodCategoryPriority"
                class="form-input"
                min="1"
                max="99"
                required
                value="${currentPriority}"
              />
              <span class="form-hint">Rank 1 = Highest. Orders list items based on this priority.</span>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Price per Unit (₹) <span class="required">*</span></label>
              <input
                type="number"
                step="0.01"
                min="0"
                id="prodPrice"
                class="form-input"
                required
                placeholder="0.00"
                value="${product ? product.price : ''}"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Catalog Status</label>
              <select id="prodStatus" class="form-select">
                <option value="active" ${product && product.status === 'active' ? 'selected' : ''}>Active (Available for Orders)</option>
                <option value="inactive" ${product && product.status === 'inactive' ? 'selected' : ''}>Inactive / Archived (Hidden from new orders)</option>
              </select>
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Measurement Unit</label>
              <div style="display: flex; gap: 6px;">
                <select id="prodUnitSelect" class="form-select" style="flex: 1;">
                  ${existingUnits.map(u => `<option value="${u}" ${product && product.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
                  <option value="__custom__">+ Custom unit...</option>
                </select>
                <input
                  type="text"
                  id="prodCustomUnit"
                  class="form-input"
                  placeholder="Unit name"
                  style="display: none; flex: 1;"
                />
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">Measurement Unit (Tamil / தமிழ் அலகு) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <input
                type="text"
                id="prodUnitTa"
                class="form-input"
                style="font-family: var(--font-tamil);"
                placeholder="எ.கா. எண்ணிக்கை"
                value="${product ? (product.unit_ta || getUnitTamil(product.unit)) : getUnitTamil(existingUnits[0])}"
              />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Product Description</label>
              <textarea
                id="prodDescription"
                class="form-textarea"
                style="min-height: 65px;"
                placeholder="Item specifications, billing details, warranty terms..."
              >${product ? product.description || '' : ''}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Description (Tamil / தமிழ் விளக்கம்) <span style="font-size:0.75rem; color:var(--color-text-muted); font-weight:normal;">(Optional)</span></label>
              <textarea
                id="prodDescriptionTa"
                class="form-textarea"
                style="min-height: 65px; font-family: var(--font-tamil);"
                placeholder="பொருள் விவரக்குறிப்புகள், உத்தரவாத விதிமுறைகள்..."
              >${product ? product.description_ta || '' : ''}</textarea>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="flex-shrink: 0;">
          <button type="button" class="btn btn-outline modal-close-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">
            <i data-lucide="check" style="width: 16px; height: 16px;"></i>
            <span>${isEdit ? 'Save Changes' : 'Create Product'}</span>
          </button>
        </div>
      </form>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  const closeBtns = modal.querySelectorAll('.modal-close-btn');
  closeBtns.forEach(b => b.addEventListener('click', () => modal.classList.remove('active')));

  const unitSelect = modal.querySelector('#prodUnitSelect');
  const customUnitInput = modal.querySelector('#prodCustomUnit');
  const catSelect = modal.querySelector('#prodCategorySelect');
  const catNewInput = modal.querySelector('#prodCategoryNewInput');
  const catPrioInput = modal.querySelector('#prodCategoryPriority');
  const catTaInput = modal.querySelector('#prodCategoryTa');
  const unitTaInput = modal.querySelector('#prodUnitTa');

  catSelect.addEventListener('change', () => {
    if (catSelect.value === '__new__') {
      catNewInput.style.display = 'block';
      catNewInput.focus();
      catPrioInput.value = 5;
      if (catTaInput) catTaInput.value = '';
    } else {
      catNewInput.style.display = 'none';
      catPrioInput.value = getCategoryPriority(catSelect.value);
      if (catTaInput) catTaInput.value = getCategoryTamil(catSelect.value);
    }
  });

  unitSelect.addEventListener('change', () => {
    if (unitSelect.value === '__custom__') {
      customUnitInput.style.display = 'block';
      customUnitInput.focus();
    } else {
      customUnitInput.style.display = 'none';
      if (unitTaInput) unitTaInput.value = getUnitTamil(unitSelect.value);
    }
  });

  const form = modal.querySelector('#productForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = modal.querySelector('#prodName').value.trim();
    const name_ta = modal.querySelector('#prodNameTa').value.trim();
    const sku = modal.querySelector('#prodSku').value.trim();
    let category = catSelect.value;
    if (category === '__new__') {
      category = catNewInput.value.trim() || 'General';
    }
    const category_ta = (catTaInput ? catTaInput.value.trim() : '') || getCategoryTamil(category);
    const priority = parseInt(catPrioInput.value, 10) || getCategoryPriority(category);
    const price = parseFloat(modal.querySelector('#prodPrice').value);
    const description = modal.querySelector('#prodDescription').value.trim();
    const description_ta = modal.querySelector('#prodDescriptionTa').value.trim();
    const status = modal.querySelector('#prodStatus').value;

    let unit = unitSelect.value;
    if (unit === '__custom__') {
      unit = customUnitInput.value.trim() || 'Piece';
    }
    const unit_ta = (unitTaInput ? unitTaInput.value.trim() : '') || getUnitTamil(unit);

    if (!name) {
      showToast('Product Name is required', 'error');
      return;
    }
    if (isNaN(price) || price < 0) {
      showToast('Please enter a valid positive price', 'error');
      return;
    }

    // Save category priority & Tamil translation
    saveCategoryPriorities({
      ...getCategoryPriorities(),
      [category]: priority
    });

    if (category_ta) {
      saveCategoryTamilMap({
        ...getCategoryTamilMap(),
        [category]: category_ta
      });
    }

    if (isEdit) {
      updateItem('products', p => p.id === productId, {
        name,
        name_ta,
        sku,
        category,
        category_ta,
        priority,
        price,
        unit,
        unit_ta,
        description,
        description_ta,
        status
      });
      showToast(`Product "${name}" updated successfully.`);
    } else {
      const today = new Date().toISOString().split('T')[0];
      const newProd = {
        id: Date.now(),
        name,
        name_ta,
        sku,
        category,
        category_ta,
        priority,
        price,
        unit,
        unit_ta,
        description,
        description_ta,
        status,
        createdDate: today
      };
      addItem('products', newProd);
      showToast(`Product "${name}" added to catalog.`);
    }

    modal.classList.remove('active');
    populateCategoryDropdown(container);
    renderTableRows(container);
  });
}

function openProductDetailModal(container, productId) {
  const modal = container.querySelector('#productModal');
  const products = getAll('products');
  const product = products.find(p => p.id === productId);
  if (!product) return;

  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <h3 style="margin: 0;">${product.name}</h3>
            ${product.name_ta ? `<span class="tamil-badge" style="font-family: var(--font-tamil); font-size: 0.82rem;">${product.name_ta}</span>` : ''}
            <span class="badge ${product.status === 'active' ? 'badge-active' : 'badge-inactive'}">
              ${product.status || 'active'}
            </span>
          </div>
          <p style="font-size: 0.78rem; color: var(--color-text-muted); margin: 0;">SKU: ${product.sku || 'N/A'} • Created ${product.createdDate || 'N/A'}</p>
        </div>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <div class="modal-body" style="display: flex; flex-direction: column; gap: 16px;">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 16px;">
          <div>
            <span style="font-size: 0.74rem; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase;">Standard Price</span>
            <div style="font-size: 1.4rem; font-weight: 800; color: var(--color-primary-700); margin-top: 4px;">
              ${formatCurrency(product.price)}
              <span style="font-size: 0.8rem; font-weight: 500; color: var(--color-text-secondary);">/ ${product.unit || 'Piece'} ${product.unit_ta ? `(${product.unit_ta})` : ''}</span>
            </div>
          </div>
          <div>
            <span style="font-size: 0.74rem; font-weight: 600; color: var(--color-text-muted); text-transform: uppercase;">Category & Priority</span>
            <div style="display: flex; align-items: center; gap: 8px; margin-top: 6px; flex-wrap: wrap;">
              <span style="font-size: 1rem; font-weight: 700; color: var(--color-text-main);">${product.category || 'General'}</span>
              ${product.category_ta || getCategoryTamil(product.category) ? `<span class="tamil-badge">${product.category_ta || getCategoryTamil(product.category)}</span>` : ''}
              <span class="badge" style="background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-weight: 700; font-family: var(--font-mono);">Priority #${product.priority !== undefined ? product.priority : getCategoryPriority(product.category)}</span>
            </div>
          </div>
        </div>

        <div>
          <h4 style="font-size: 0.84rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 6px;">Description & Specs</h4>
          <p style="font-size: 0.86rem; color: var(--color-text-secondary); line-height: 1.6; background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 12px; margin-bottom: 8px;">
            ${product.description || 'No detailed specifications recorded for this item.'}
          </p>
          ${product.description_ta ? `
            <div style="font-size: 0.84rem; font-family: var(--font-tamil); color: var(--color-primary-900); background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: var(--radius-md); padding: 10px 12px; line-height: 1.6;">
              <strong>விளக்கம் (Tamil):</strong> ${product.description_ta}
            </div>
          ` : ''}
        </div>

        <div style="background: var(--color-primary-50); border: 1px solid var(--color-primary-200); border-radius: var(--radius-md); padding: 12px; font-size: 0.8rem; color: var(--color-primary-900);">
          <i data-lucide="info" style="width: 14px; height: 14px; display: inline-block; vertical-align: middle; margin-right: 4px;"></i>
          <strong>Integrity notice:</strong> Invoices and historical orders preserve this product's name, unit, and unit price at the time of order creation, even if future catalog edits are made.
        </div>
      </div>

      <div class="modal-footer" style="justify-content: space-between;">
        <div>
          <button id="toggleArchiveProductBtn" class="btn btn-outline" style="color: ${product.status === 'active' ? '#d97706' : '#059669'}; border-color: currentColor;">
            <i data-lucide="${product.status === 'active' ? 'archive' : 'check-circle'}" style="width: 15px; height: 15px;"></i>
            <span>${product.status === 'active' ? 'Archive Product' : 'Reactivate Product'}</span>
          </button>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="btn btn-outline modal-close-btn">Close</button>
          <button id="editProductFromDetailBtn" class="btn btn-primary">
            <i data-lucide="edit" style="width: 15px; height: 15px;"></i>
            <span>Edit Product</span>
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

  modal.querySelector('#editProductFromDetailBtn').addEventListener('click', () => {
    modal.classList.remove('active');
    openAddEditProductModal(container, product.id);
  });

  modal.querySelector('#toggleArchiveProductBtn').addEventListener('click', () => {
    const newStatus = product.status === 'active' ? 'inactive' : 'active';
    updateItem('products', p => p.id === product.id, { status: newStatus });
    showToast(`Product "${product.name}" marked as ${newStatus}.`);
    modal.classList.remove('active');
    renderTableRows(container);
  });
}

export { renderProductsModule };

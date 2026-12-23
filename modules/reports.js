// modules/reports.js – Complete Reports & Activity Auditing Module for Phase 4

import { getAll } from '../js/mock-data.js';
import { formatCurrency, showToast } from '../js/utils/ui.js';

let activeTab = 'reports'; // 'reports' or 'activity'
let reportRange = 'month'; // 'today', 'week', 'month', 'year', 'all'
let customStartDate = '';
let customEndDate = '';

let activityState = {
  searchQuery: '',
  userFilter: 'all',
  moduleFilter: 'all',
  actionFilter: 'all',
  currentPage: 1,
  pageSize: 10
};

let chartOrdersDist = null;
let chartRevenueBreakdown = null;

function renderReportsModule(container) {
  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Page Header & Tab Switcher -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Reports & Activity</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Comprehensive analytics, product volume metrics, cashier logs, and real-time audit trail.
          </p>
        </div>

        <!-- Subpage Tabs Switcher -->
        <div style="display: flex; background: #e2e8f0; padding: 4px; border-radius: var(--radius-md);">
          <button id="tabReportsBtn" class="btn ${activeTab === 'reports' ? 'btn-primary' : 'btn-ghost'}" style="padding: 6px 16px; font-size: 0.84rem;">
            <i data-lucide="bar-chart-2" style="width: 15px; height: 15px;"></i>
            <span>Analytics & Reports</span>
          </button>
          <button id="tabActivityBtn" class="btn ${activeTab === 'activity' ? 'btn-primary' : 'btn-ghost'}" style="padding: 6px 16px; font-size: 0.84rem;">
            <i data-lucide="history" style="width: 15px; height: 15px;"></i>
            <span>Activity Logs</span>
          </button>
        </div>
      </div>

      <!-- Tab Content Area -->
      <div id="reportsTabContent"></div>
    </div>
  `;

  const contentArea = container.querySelector('#reportsTabContent');
  const tabReportsBtn = container.querySelector('#tabReportsBtn');
  const tabActivityBtn = container.querySelector('#tabActivityBtn');

  tabReportsBtn.addEventListener('click', () => {
    activeTab = 'reports';
    tabReportsBtn.className = 'btn btn-primary';
    tabActivityBtn.className = 'btn btn-ghost';
    renderActiveTab(contentArea);
    if (window.lucide) window.lucide.createIcons();
  });

  tabActivityBtn.addEventListener('click', () => {
    activeTab = 'activity';
    tabActivityBtn.className = 'btn btn-primary';
    tabReportsBtn.className = 'btn btn-ghost';
    renderActiveTab(contentArea);
    if (window.lucide) window.lucide.createIcons();
  });

  renderActiveTab(contentArea);
  if (window.lucide) window.lucide.createIcons();
}

function renderActiveTab(contentArea) {
  if (activeTab === 'reports') {
    renderReportsSubpage(contentArea);
  } else {
    renderActivitySubpage(contentArea);
  }
}

// -------------------------------------------------------------
// SUBPAGE A: REPORTS & ANALYTICS
// -------------------------------------------------------------
function renderReportsSubpage(container) {
  const allOrders = getAll('orders');
  const allBills = getAll('bills');
  const allProducts = getAll('products');

  // Filter dataset by range
  const { filteredOrders, filteredBills } = filterDataByRange(allOrders, allBills, reportRange, customStartDate, customEndDate);

  // Compute Order Stats
  const totalOrders = filteredOrders.length;
  const pendingOrders = filteredOrders.filter(o => o.status === 'Pending').length;
  const confirmedOrders = filteredOrders.filter(o => o.status === 'Confirmed').length;
  const inProgressOrders = filteredOrders.filter(o => o.status === 'In Progress').length;
  const completedOrders = filteredOrders.filter(o => o.status === 'Completed').length;
  const cancelledOrders = filteredOrders.filter(o => o.status === 'Cancelled').length;

  // Compute Billing Stats
  const totalBills = filteredBills.length;
  const totalBilled = filteredBills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const totalCollected = filteredBills.reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);
  const outstanding = filteredBills.reduce((sum, b) => sum + (Number(b.balance) || 0), 0);
  const paidBills = filteredBills.filter(b => b.status === 'Paid').length;
  const partialBills = filteredBills.filter(b => b.status === 'Partially paid').length;
  const unpaidBills = filteredBills.filter(b => b.status === 'Unpaid').length;

  // Compute Product Stats
  const productStats = computeProductStats(filteredOrders, allProducts);

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 24px;">
      <!-- Filter Controls & CSV Export Bar -->
      <div class="card" style="padding: 14px 20px;">
        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px;">
          <!-- Date Filter Pills -->
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span style="font-size: 0.8rem; font-weight: 700; color: var(--color-text-secondary); text-transform: uppercase;">Period:</span>
            <button class="filter-pill ${reportRange === 'today' ? 'active' : ''}" data-range="today">Today</button>
            <button class="filter-pill ${reportRange === 'week' ? 'active' : ''}" data-range="week">This Week</button>
            <button class="filter-pill ${reportRange === 'month' ? 'active' : ''}" data-range="month">This Month</button>
            <button class="filter-pill ${reportRange === 'year' ? 'active' : ''}" data-range="year">This Year</button>
            <button class="filter-pill ${reportRange === 'all' ? 'active' : ''}" data-range="all">All Time</button>

            <!-- Custom date range inputs -->
            <div style="display: flex; align-items: center; gap: 6px; margin-left: 8px;">
              <input type="date" id="reportStartDate" class="form-input" style="padding: 4px 8px; font-size: 0.78rem;" value="${customStartDate}" />
              <span style="font-size: 0.78rem; color: var(--color-text-muted);">to</span>
              <input type="date" id="reportEndDate" class="form-input" style="padding: 4px 8px; font-size: 0.78rem;" value="${customEndDate}" />
              <button id="applyCustomDateBtn" class="btn btn-outline btn-sm">Apply</button>
            </div>
          </div>

          <!-- CSV Export Button -->
          <button id="exportCsvBtn" class="btn btn-outline btn-sm">
            <i data-lucide="download" style="width: 14px; height: 14px;"></i>
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      <!-- KPI Summary Cards -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px;">
        <div class="card" style="padding: 18px 20px; border-left: 4px solid var(--color-primary-600);">
          <span style="font-size: 0.74rem; font-weight: 700; color: var(--color-text-muted); text-transform: uppercase;">Total Billed Revenue</span>
          <div style="font-size: 1.6rem; font-weight: 800; color: var(--color-text-main); margin-top: 4px;">${formatCurrency(totalBilled)}</div>
          <span style="font-size: 0.76rem; color: var(--color-text-secondary);">${totalBills} total bills issued</span>
        </div>

        <div class="card" style="padding: 18px 20px; border-left: 4px solid #059669;">
          <span style="font-size: 0.74rem; font-weight: 700; color: #059669; text-transform: uppercase;">Collections Received</span>
          <div style="font-size: 1.6rem; font-weight: 800; color: #059669; margin-top: 4px;">${formatCurrency(totalCollected)}</div>
          <span style="font-size: 0.76rem; color: #059669; font-weight: 600;">${paidBills} fully settled bills</span>
        </div>

        <div class="card" style="padding: 18px 20px; border-left: 4px solid #d97706;">
          <span style="font-size: 0.74rem; font-weight: 700; color: #d97706; text-transform: uppercase;">Outstanding Dues</span>
          <div style="font-size: 1.6rem; font-weight: 800; color: #d97706; margin-top: 4px;">${formatCurrency(outstanding)}</div>
          <span style="font-size: 0.76rem; color: #d97706; font-weight: 600;">${partialBills} partial • ${unpaidBills} unpaid</span>
        </div>

        <div class="card" style="padding: 18px 20px; border-left: 4px solid #3b82f6;">
          <span style="font-size: 0.74rem; font-weight: 700; color: #2563eb; text-transform: uppercase;">Total Order Volume</span>
          <div style="font-size: 1.6rem; font-weight: 800; color: var(--color-text-main); margin-top: 4px;">${totalOrders}</div>
          <span style="font-size: 0.76rem; color: #2563eb; font-weight: 600;">${completedOrders} fulfilled • ${inProgressOrders} active</span>
        </div>
      </div>

      <!-- Charts Section (Dual Charts) -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 18px;">
        <!-- Chart 1: Order Status Breakdown (Doughnut) -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Order Status Distribution</h3>
              <p>Breakdown across execution stages</p>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container-fixed" style="height: 240px;">
              <canvas id="orderStatusDoughnut"></canvas>
            </div>
          </div>
        </div>

        <!-- Chart 2: Billing & Collection (Bar) -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <h3>Billing & Collection Comparison (₹)</h3>
              <p>Billed vs Received vs Outstanding</p>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-container-fixed" style="height: 240px;">
              <canvas id="billingComparisonBar"></canvas>
            </div>
          </div>
        </div>
      </div>

      <!-- Product Reports Table: Top Selling Products -->
      <div class="card">
        <div class="card-header">
          <div class="card-title-group">
            <h3>Product & Service Sales Performance</h3>
            <p>Units sold and revenue generated per catalog offering</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>PRODUCT / SERVICE</th>
                <th>CATEGORY</th>
                <th>UNIT</th>
                <th style="text-align: center;">QUANTITY SOLD</th>
                <th>CATALOG PRICE</th>
                <th style="text-align: right;">TOTAL REVENUE</th>
              </tr>
            </thead>
            <tbody>
              ${productStats.map(p => `
                <tr>
                  <td style="font-weight: 700; color: var(--color-text-main);">${p.name}</td>
                  <td><span class="badge" style="background:#f8fafc; border:1px solid var(--color-border);">${p.category}</span></td>
                  <td style="font-size:0.82rem; color:var(--color-text-muted);">${p.unit}</td>
                  <td style="text-align: center; font-weight: 700; color: var(--color-primary-700);">${p.qtySold}</td>
                  <td>${formatCurrency(p.price)}</td>
                  <td style="text-align: right; font-weight: 800; color: var(--color-text-main);">${formatCurrency(p.revenue)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Attach Period Listeners
  container.querySelectorAll('.filter-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      reportRange = btn.dataset.range;
      renderReportsSubpage(container);
    });
  });

  const customBtn = container.querySelector('#applyCustomDateBtn');
  if (customBtn) {
    customBtn.addEventListener('click', () => {
      customStartDate = container.querySelector('#reportStartDate').value;
      customEndDate = container.querySelector('#reportEndDate').value;
      reportRange = 'custom';
      renderReportsSubpage(container);
    });
  }

  // CSV Export action
  container.querySelector('#exportCsvBtn').addEventListener('click', () => {
    exportToCsv(filteredOrders, filteredBills, productStats);
  });

  // Render Charts
  setTimeout(() => {
    renderReportCharts(completedOrders, inProgressOrders, confirmedOrders, pendingOrders, cancelledOrders, totalBilled, totalCollected, outstanding);
  }, 100);

  if (window.lucide) window.lucide.createIcons();
}

function computeProductStats(orders, products) {
  const statMap = {};
  products.forEach(p => {
    statMap[p.name] = {
      name: p.name,
      category: p.category || 'General',
      unit: p.unit || 'Piece',
      price: p.price || 0,
      qtySold: 0,
      revenue: 0
    };
  });

  orders.forEach(o => {
    (o.items || []).forEach(item => {
      if (!statMap[item.name]) {
        statMap[item.name] = {
          name: item.name,
          category: 'Item',
          unit: item.unit || 'Piece',
          price: item.price || 0,
          qtySold: 0,
          revenue: 0
        };
      }
      statMap[item.name].qtySold += Number(item.qty || 0);
      statMap[item.name].revenue += Number(item.amount || 0);
    });
  });

  return Object.values(statMap).sort((a, b) => b.revenue - a.revenue);
}

function filterDataByRange(orders, bills, range, start, end) {
  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  function matches(dateStr) {
    if (!dateStr) return true;
    if (range === 'all') return true;
    if (range === 'today') return dateStr === todayStr;
    if (range === 'week') {
      const d = new Date(dateStr);
      const diff = (now - d) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 7;
    }
    if (range === 'month') {
      return dateStr.startsWith(todayStr.substring(0, 7));
    }
    if (range === 'year') {
      return dateStr.startsWith(todayStr.substring(0, 4));
    }
    if (range === 'custom' && start && end) {
      return dateStr >= start && dateStr <= end;
    }
    return true;
  }

  return {
    filteredOrders: orders.filter(o => matches(o.date)),
    filteredBills: bills.filter(b => matches(b.date))
  };
}

function renderReportCharts(completed, inProgress, confirmed, pending, cancelled, billed, collected, outstanding) {
  if (!window.Chart) return;

  if (chartOrdersDist) chartOrdersDist.destroy();
  if (chartRevenueBreakdown) chartRevenueBreakdown.destroy();

  const pieCtx = document.getElementById('orderStatusDoughnut')?.getContext('2d');
  const barCtx = document.getElementById('billingComparisonBar')?.getContext('2d');

  if (pieCtx) {
    chartOrdersDist = new Chart(pieCtx, {
      type: 'doughnut',
      data: {
        labels: ['Completed', 'In Progress', 'Confirmed', 'Pending', 'Cancelled'],
        datasets: [{
          data: [completed, inProgress, confirmed, pending, cancelled],
          backgroundColor: ['#059669', '#8b5cf6', '#3b82f6', '#f59e0b', '#ef4444'],
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'right', labels: { boxWidth: 12, font: { size: 11 } } }
        }
      }
    });
  }

  if (barCtx) {
    chartRevenueBreakdown = new Chart(barCtx, {
      type: 'bar',
      data: {
        labels: ['Total Invoiced', 'Collected Amount', 'Outstanding Dues'],
        datasets: [{
          data: [billed, collected, outstanding],
          backgroundColor: ['#10b981', '#059669', '#f59e0b'],
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback: v => '₹' + (v >= 1000 ? (v / 1000) + 'k' : v),
              color: '#94a3b8',
              font: { size: 11 }
            },
            grid: { color: '#f1f5f9' }
          },
          x: {
            grid: { display: false },
            ticks: { color: '#475569', font: { size: 11, weight: '600' } }
          }
        }
      }
    });
  }
}

function exportToCsv(orders, bills, products) {
  let csv = 'ZYNK FINANCIAL & ORDER PERFORMANCE REPORT\n\n';

  csv += '--- BILLING SUMMARY ---\n';
  csv += 'Bill Number,Order Number,Customer,Bill Date,Total Amount,Amount Paid,Balance,Status\n';
  bills.forEach(b => {
    csv += `"${b.id}","${b.orderId || ''}","${b.customer}","${b.date}",${b.amount},${b.paidAmount},${b.balance},"${b.status}"\n`;
  });

  csv += '\n--- ORDER SUMMARY ---\n';
  csv += 'Order Number,Customer,Phone,Order Date,Total Amount,Advance Paid,Remaining Balance,Status\n';
  orders.forEach(o => {
    csv += `"${o.id}","${o.customer}","${o.phone || ''}","${o.date}",${o.amount},${o.advancePaid || 0},${o.remainingBalance || 0},"${o.status}"\n`;
  });

  csv += '\n--- PRODUCT SALES PERFORMANCE ---\n';
  csv += 'Product Name,Category,Unit,Quantity Sold,Catalog Price,Total Revenue\n';
  products.forEach(p => {
    csv += `"${p.name}","${p.category}","${p.unit}",${p.qtySold},${p.price},${p.revenue}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `zynk_financial_report_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  showToast('Financial CSV Report downloaded successfully!');
}

// -------------------------------------------------------------
// SUBPAGE B: ACTIVITY AUDIT LOGS
// -------------------------------------------------------------
function renderActivitySubpage(container) {
  container.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title-group">
          <h3>Activity Audit Logs</h3>
          <p>Chronological transaction log across Orders, Bills, Customers, Settings and Users</p>
        </div>
      </div>

      <!-- Filters & Search Bar -->
      <div class="filters-bar">
        <div class="filter-group-left">
          <div class="search-input-wrapper">
            <i data-lucide="search" style="width: 15px; height: 15px;"></i>
            <input
              type="text"
              id="actSearchInput"
              class="search-input"
              placeholder="Search description, entity ID..."
              value="${activityState.searchQuery}"
            />
          </div>

          <select id="actUserFilter" class="filter-select">
            <option value="all">User: All</option>
            <option value="Alex Morgan">Alex Morgan (Admin)</option>
            <option value="Taylor Swift">Taylor Swift (Staff)</option>
          </select>

          <select id="actModuleFilter" class="filter-select">
            <option value="all">Module: All</option>
            <option value="Orders">Orders</option>
            <option value="Bills">Bills</option>
            <option value="Customers">Customers</option>
            <option value="Products">Products</option>
            <option value="Administration">Administration</option>
          </select>

          <select id="actActionFilter" class="filter-select">
            <option value="all">Action: All</option>
            <option value="Payment">Payment</option>
            <option value="Bill Generation">Bill Generation</option>
            <option value="Status Update">Status Update</option>
            <option value="Edit">Edit</option>
            <option value="Config Update">Config Update</option>
          </select>

          <button id="clearActFiltersBtn" class="btn btn-ghost btn-sm" title="Clear filters">
            <i data-lucide="x-circle" style="width: 14px; height: 14px;"></i>
            <span>Clear</span>
          </button>
        </div>
      </div>

      <!-- Table Container -->
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th style="width: 110px;">ID</th>
              <th style="width: 140px;">USER</th>
              <th style="width: 110px;">MODULE</th>
              <th style="width: 140px;">ACTION</th>
              <th style="width: 110px;">ENTITY ID</th>
              <th>DESCRIPTION</th>
              <th style="width: 150px; text-align: right;">TIMESTAMP</th>
            </tr>
          </thead>
          <tbody id="actTableBody"></tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div class="pagination-bar" id="actPaginationBar"></div>
    </div>
  `;

  attachActivityListeners(container);
  renderActivityTableRows(container);

  if (window.lucide) window.lucide.createIcons();
}

function getFilteredActivities() {
  const raw = getAll('activities');
  const q = activityState.searchQuery.trim().toLowerCase();

  return raw.filter(act => {
    const matchSearch =
      !q ||
      (act.text && act.text.toLowerCase().includes(q)) ||
      (act.entityId && act.entityId.toLowerCase().includes(q)) ||
      (act.action && act.action.toLowerCase().includes(q));

    if (!matchSearch) return false;

    if (activityState.userFilter !== 'all' && act.user !== activityState.userFilter) return false;
    if (activityState.moduleFilter !== 'all' && act.module !== activityState.moduleFilter) return false;
    if (activityState.actionFilter !== 'all' && act.action !== activityState.actionFilter) return false;

    return true;
  });
}

function renderActivityTableRows(container) {
  const tbody = container.querySelector('#actTableBody');
  const paginationBar = container.querySelector('#actPaginationBar');
  const list = getFilteredActivities();

  const total = list.length;
  const totalPages = Math.ceil(total / activityState.pageSize) || 1;
  if (activityState.currentPage > totalPages) activityState.currentPage = totalPages;

  const startIdx = (activityState.currentPage - 1) * activityState.pageSize;
  const pageItems = list.slice(startIdx, startIdx + activityState.pageSize);

  if (pageItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--color-text-muted);">
          No activity logs match your filter criteria.
        </td>
      </tr>
    `;
  } else {
    tbody.innerHTML = pageItems.map(act => `
      <tr>
        <td style="font-family: var(--font-mono); font-size: 0.78rem; color: var(--color-text-muted);">#ACT-${String(act.id).slice(-4)}</td>
        <td style="font-weight: 600; color: var(--color-text-main); font-size: 0.84rem;">${act.user || 'System'}</td>
        <td><span class="badge" style="background:#f1f5f9; color:#475569;">${act.module || 'General'}</span></td>
        <td style="font-size: 0.82rem; font-weight: 600;">${act.action || 'Event'}</td>
        <td style="font-family: var(--font-mono); font-size: 0.8rem; font-weight: 700; color: var(--color-primary-700);">${act.entityId || '—'}</td>
        <td style="font-size: 0.84rem; color: var(--color-text-secondary);">${act.text}</td>
        <td style="text-align: right; font-size: 0.78rem; color: var(--color-text-muted);">${act.timestamp || act.time}</td>
      </tr>
    `).join('');
  }

  paginationBar.innerHTML = `
    <span>Showing <strong>${total > 0 ? startIdx + 1 : 0}</strong> to <strong>${Math.min(startIdx + activityState.pageSize, total)}</strong> of <strong>${total}</strong> logs</span>
    <div class="pagination-controls">
      <button class="btn btn-outline btn-sm" id="prevActPageBtn" ${activityState.currentPage <= 1 ? 'disabled' : ''}>
        Previous
      </button>
      <span style="padding: 0 8px; font-weight: 600;">${activityState.currentPage} / ${totalPages}</span>
      <button class="btn btn-outline btn-sm" id="nextActPageBtn" ${activityState.currentPage >= totalPages ? 'disabled' : ''}>
        Next
      </button>
    </div>
  `;

  const prevBtn = paginationBar.querySelector('#prevActPageBtn');
  const nextBtn = paginationBar.querySelector('#nextActPageBtn');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      if (activityState.currentPage > 1) {
        activityState.currentPage--;
        renderActivityTableRows(container);
      }
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (activityState.currentPage < totalPages) {
        activityState.currentPage++;
        renderActivityTableRows(container);
      }
    });
  }
}

function attachActivityListeners(container) {
  const searchInput = container.querySelector('#actSearchInput');
  const userSelect = container.querySelector('#actUserFilter');
  const modSelect = container.querySelector('#actModuleFilter');
  const actSelect = container.querySelector('#actActionFilter');
  const clearBtn = container.querySelector('#clearActFiltersBtn');

  searchInput.addEventListener('input', (e) => {
    activityState.searchQuery = e.target.value;
    activityState.currentPage = 1;
    renderActivityTableRows(container);
  });

  userSelect.addEventListener('change', (e) => {
    activityState.userFilter = e.target.value;
    activityState.currentPage = 1;
    renderActivityTableRows(container);
  });

  modSelect.addEventListener('change', (e) => {
    activityState.moduleFilter = e.target.value;
    activityState.currentPage = 1;
    renderActivityTableRows(container);
  });

  actSelect.addEventListener('change', (e) => {
    activityState.actionFilter = e.target.value;
    activityState.currentPage = 1;
    renderActivityTableRows(container);
  });

  clearBtn.addEventListener('click', () => {
    activityState.searchQuery = '';
    activityState.userFilter = 'all';
    activityState.moduleFilter = 'all';
    activityState.actionFilter = 'all';
    searchInput.value = '';
    userSelect.value = 'all';
    modSelect.value = 'all';
    actSelect.value = 'all';
    activityState.currentPage = 1;
    renderActivityTableRows(container);
    showToast('Activity filters reset.');
  });
}

export { renderReportsModule };

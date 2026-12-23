// modules/dashboard.js – High-Fidelity SaaS Dashboard

import { getAll, updateItem, logActivity, KEYS } from '../js/mock-data.js';
import { getSession } from '../js/auth.js';
import { showToast } from '../js/utils/ui.js';

function formatINR(val) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2
  }).format(val || 0);
}

function getGreeting(name) {
  const hour = new Date().getHours();
  let timeStr = 'Good morning';
  if (hour >= 12 && hour < 17) timeStr = 'Good afternoon';
  else if (hour >= 17) timeStr = 'Good evening';
  return `${timeStr}, ${name || 'there'} 👏`;
}

let activeChartInstanceLine = null;
let activeChartInstanceBar = null;

function renderHero(container, session) {
  const hero = document.createElement('div');
  hero.className = 'dashboard-hero';
  hero.innerHTML = `
    <div class="hero-left">
      <h1>${getGreeting(session.name)}</h1>
      <p>Here is what is happening in your billing workspace.</p>
    </div>
    <div class="hero-actions">
      <a href="#orders" class="btn btn-outline">
        <i data-lucide="plus" style="width:16px;height:16px;"></i>
        <span>New order</span>
      </a>
      <a href="#bills" class="btn btn-primary">
        <i data-lucide="plus" style="width:16px;height:16px;"></i>
        <span>Create new bill</span>
      </a>
    </div>
  `;
  container.appendChild(hero);
}

function renderMetrics(container) {
  const todayStr = new Date().toISOString().split('T')[0];
  const bills = getAll(KEYS.bills).filter(b => b.date === todayStr);
  const orders = getAll(KEYS.orders).filter(o => o.date === todayStr);

  const totalBilled = bills.reduce((sum, b) => sum + (Number(b.amount) || 0), 0);
  const totalBalance = bills.reduce((sum, b) => sum + (Number(b.balance) || 0), 0);
  const billsCount = bills.length;
  const openOrdersCount = orders.filter(o => o.status === 'Pending' || o.status === 'In Progress' || o.status === 'Confirmed').length;
  const readyToBillCount = orders.filter(o => o.status === 'Completed' && !o.hasBill).length;

  const metricsGrid = document.createElement('div');
  metricsGrid.className = 'metrics-grid';

  if (sessionStorage.getItem('zynk_just_logged_in') === '1') {
    sessionStorage.removeItem('zynk_just_logged_in');
    container.classList.add('dashboard-enter-anim');
  }

  metricsGrid.innerHTML = `
    <!-- Card 1: Today's Billed -->
    <div class="metric-card">
      <div class="metric-top">
        <span class="metric-label">Today's billed</span>
        <div class="metric-icon-badge green">
          <span>₹</span>
        </div>
      </div>
      <div class="metric-value">${formatINR(totalBilled)}</div>
      <div class="metric-subtext">Across ${billsCount} bills today</div>
    </div>

    <!-- Card 2: Today's Outstanding -->
    <div class="metric-card">
      <div class="metric-top">
        <span class="metric-label">Today's outstanding</span>
        <div class="metric-icon-badge amber">
          <i data-lucide="clock" style="width:16px;height:16px;"></i>
        </div>
      </div>
      <div class="metric-value">${formatINR(totalBalance)}</div>
      <div class="metric-subtext highlight-amber">Awaiting payment today</div>
    </div>

    <!-- Card 3: Bills Created Today -->
    <div class="metric-card">
      <div class="metric-top">
        <span class="metric-label">Bills created today</span>
        <div class="metric-icon-badge blue">
          <i data-lucide="file-text" style="width:16px;height:16px;"></i>
        </div>
      </div>
      <div class="metric-value">${billsCount}</div>
      <div class="metric-subtext">${todayStr}</div>
    </div>

    <!-- Card 4: Today's Open Orders -->
    <div class="metric-card">
      <div class="metric-top">
        <span class="metric-label">Today's open orders</span>
        <div class="metric-icon-badge purple">
          <i data-lucide="layers" style="width:16px;height:16px;"></i>
        </div>
      </div>
      <div class="metric-value">${openOrdersCount}</div>
      <div class="metric-subtext highlight-green">${readyToBillCount} ready to bill today</div>
    </div>
  `;

  container.appendChild(metricsGrid);
}

function getOrderStatusBadgeClass(status) {
  switch (status) {
    case 'Completed': return 'badge-completed';
    case 'In Progress': return 'badge-progress';
    case 'Confirmed': return 'badge-progress';
    case 'Pending': return 'badge-pending';
    case 'Cancelled': return 'badge-unpaid';
    default: return 'badge-pending';
  }
}

function renderRecentOrdersTable(parentCol, session) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <div class="card-header">
      <div class="card-title-group">
        <h3>Recent orders</h3>
        <p>Edit order status directly from the dashboard</p>
      </div>
      <div class="filter-pills-row" id="ordersFilterPills">
        <button class="filter-pill active" data-filter="all">All</button>
        <button class="filter-pill" data-filter="Pending">Pending</button>
        <button class="filter-pill" data-filter="In Progress">In Progress</button>
        <button class="filter-pill" data-filter="Completed">Completed</button>
      </div>
    </div>
    <div class="table-responsive">
      <table class="data-table" id="recentOrdersTable">
        <thead>
          <tr>
            <th>ORDER NO.</th>
            <th>CUSTOMER</th>
            <th>DATE</th>
            <th>AMOUNT</th>
            <th>STATUS (EDITABLE)</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody id="recentOrdersTableBody"></tbody>
      </table>
    </div>
  `;

  parentCol.appendChild(card);

  const tbody = card.querySelector('#recentOrdersTableBody');
  const pills = card.querySelectorAll('#ordersFilterPills .filter-pill');
  let currentFilter = 'all';

  function renderRows() {
    const allOrders = getAll(KEYS.orders);
    const list = currentFilter === 'all'
      ? allOrders.slice(0, 7)
      : allOrders.filter(o => o.status.toLowerCase() === currentFilter.toLowerCase()).slice(0, 7);

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align:center; padding: 28px; color: var(--color-text-muted);">
            No orders found under this filter.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(o => `
      <tr>
        <td>
          <div class="bill-number-cell">
            <span class="bill-id" style="font-family: var(--font-mono); font-weight: 700;">${o.id}</span>
            ${o.hasBill ? `<span class="bill-source" style="color: #059669;">Billed: ${o.billId}</span>` : ''}
          </div>
        </td>
        <td>
          <span class="customer-name">${o.customer}</span>
        </td>
        <td style="font-size:0.82rem; color:var(--color-text-secondary);">${o.date}</td>
        <td>
          <span class="amount-val">${formatINR(o.amount)}</span>
        </td>
        <td>
          <!-- Editable status select directly in the dashboard -->
          <select
            class="dashboard-order-status-select badge ${getOrderStatusBadgeClass(o.status)}"
            data-id="${o.id}"
            title="Edit status directly in dashboard"
            style="cursor: pointer; border: 1px solid transparent; outline: none; font-family: inherit; font-size: 0.76rem; font-weight: 700; border-radius: 9999px; padding: 3px 8px;"
          >
            <option value="Pending" ${o.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Confirmed" ${o.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="In Progress" ${o.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option value="Completed" ${o.status === 'Completed' ? 'selected' : ''}>Completed</option>
            <option value="Cancelled" ${o.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td>
          <a href="#orders" class="btn-view-pill">
            View
          </a>
        </td>
      </tr>
    `).join('');

    tbody.querySelectorAll('.dashboard-order-status-select').forEach(sel => {
      sel.addEventListener('change', (e) => {
        const orderId = e.target.dataset.id;
        const newStatus = e.target.value;

        updateItem('orders', ord => ord.id === orderId, {
          status: newStatus,
          lastUpdated: new Date().toISOString()
        });

        logActivity(
          `Order ${orderId} status changed to "${newStatus}" from Dashboard by ${session.name}`,
          newStatus === 'Completed' ? 'green' : (newStatus === 'Cancelled' ? 'red' : 'blue'),
          orderId,
          session.name
        );

        showToast(`Order ${orderId} status updated to "${newStatus}"`);
        sel.className = `dashboard-order-status-select badge ${getOrderStatusBadgeClass(newStatus)}`;
      });
    });
  }

  pills.forEach(p => {
    p.addEventListener('click', () => {
      pills.forEach(btn => btn.classList.remove('active'));
      p.classList.add('active');
      currentFilter = p.dataset.filter;
      renderRows();
    });
  });

  renderRows();
}

function renderRecentBillsTable(parentCol) {
  const allBills = getAll(KEYS.bills);

  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <div class="card-header">
      <div class="card-title-group">
        <h3>Recent bills</h3>
        <p>Latest billing activity across customers</p>
      </div>
      <div class="filter-pills-row" id="billsFilterPills">
        <button class="filter-pill active" data-filter="all">All</button>
        <button class="filter-pill" data-filter="Partially paid">Partial</button>
        <button class="filter-pill" data-filter="Unpaid">Unpaid</button>
        <button class="filter-pill" data-filter="Paid">Paid</button>
      </div>
    </div>
    <div class="table-responsive">
      <table class="data-table" id="recentBillsTable">
        <thead>
          <tr>
            <th>BILL NO.</th>
            <th>CUSTOMER</th>
            <th>DATE</th>
            <th>AMOUNT</th>
            <th>BALANCE</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>
        <tbody id="recentBillsTableBody"></tbody>
      </table>
    </div>
  `;

  parentCol.appendChild(card);

  const tbody = card.querySelector('#recentBillsTableBody');
  const pills = card.querySelectorAll('.filter-pill');

  function renderRows(filter = 'all') {
    const list = filter === 'all'
      ? allBills
      : allBills.filter(b => b.status.toLowerCase() === filter.toLowerCase());

    if (list.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align:center; padding: 32px; color: var(--color-text-muted);">
            No bills found under this filter.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = list.map(bill => {
      let badgeClass = 'badge-unpaid';
      if (bill.status === 'Paid') badgeClass = 'badge-paid';
      else if (bill.status === 'Partially paid') badgeClass = 'badge-partially-paid';

      return `
        <tr>
          <td>
            <div class="bill-number-cell">
              <span class="bill-id">${bill.id}</span>
              ${bill.orderId ? `<span class="bill-source">from ${bill.orderId}</span>` : ''}
            </div>
          </td>
          <td>
            <span class="customer-name">${bill.customer}</span>
          </td>
          <td style="font-size:0.82rem; color:var(--color-text-secondary);">${bill.date}</td>
          <td>
            <span class="amount-val">${formatINR(bill.amount)}</span>
          </td>
          <td style="font-weight:600; color:${bill.balance > 0 ? '#d97706' : '#059669'};">
            ${formatINR(bill.balance)}
          </td>
          <td>
            <span class="badge ${badgeClass}">${bill.status}</span>
          </td>
          <td>
            <a href="#bills" class="btn-view-pill">
              View
            </a>
          </td>
        </tr>
      `;
    }).join('');
  }

  pills.forEach(p => {
    p.addEventListener('click', () => {
      pills.forEach(btn => btn.classList.remove('active'));
      p.classList.add('active');
      renderRows(p.dataset.filter);
    });
  });

  renderRows('all');
}

function renderAnalyticsCharts(parentCol) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <div class="card-header">
      <div class="card-title-group">
        <h3>Billing & Revenue Trends</h3>
        <p>Order volumes and payment collections over time</p>
      </div>
      <div class="filter-pills-row" id="timeFilterPills">
        <button class="filter-pill" data-range="today">Today</button>
        <button class="filter-pill" data-range="week">This Week</button>
        <button class="filter-pill" data-range="month">This Month</button>
        <button class="filter-pill" data-range="year">This Year</button>
        <button class="filter-pill active" data-range="all">All Time</button>
      </div>
    </div>
    <div class="card-body">
      <div class="charts-dual-row">
        <div class="chart-card-inner">
          <h4>Orders Completed vs In Progress</h4>
          <div class="chart-container-fixed">
            <canvas id="ordersTrendChart"></canvas>
          </div>
        </div>
        <div class="chart-card-inner">
          <h4>Revenue Collected (₹)</h4>
          <div class="chart-container-fixed">
            <canvas id="revenueTrendChart"></canvas>
          </div>
        </div>
      </div>
    </div>
  `;

  parentCol.appendChild(card);

  // Initialize Chart.js
  function matchesDashboardRange(dateStr, range) {
    if (range === 'all' || !dateStr) return range === 'all';
    const todayStr = new Date().toISOString().split('T')[0];
    if (range === 'today') return dateStr === todayStr;
    if (range === 'week') {
      const diff = (new Date(todayStr) - new Date(dateStr)) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 7;
    }
    if (range === 'month') return dateStr.startsWith(todayStr.substring(0, 7));
    if (range === 'year') return dateStr.startsWith(todayStr.substring(0, 4));
    return true;
  }

  function renderDashboardCharts(range = 'all') {
    if (!window.Chart) return;

    if (activeChartInstanceLine) activeChartInstanceLine.destroy();
    if (activeChartInstanceBar) activeChartInstanceBar.destroy();

    const lineCtx = document.getElementById('ordersTrendChart')?.getContext('2d');
    const barCtx = document.getElementById('revenueTrendChart')?.getContext('2d');

    const orders = getAll(KEYS.orders).filter(o => matchesDashboardRange(o.date, range));
    const completedByDate = {};
    const inProgressByDate = {};
    const allOrderDates = new Set();

    orders.forEach(o => {
      const d = o.date;
      if (!d) return;
      allOrderDates.add(d);
      if (o.status === 'Completed') {
        completedByDate[d] = (completedByDate[d] || 0) + 1;
      } else if (o.status === 'In Progress') {
        inProgressByDate[d] = (inProgressByDate[d] || 0) + 1;
      }
    });

    const orderLabels = [...allOrderDates].sort();
    const completedCounts = orderLabels.map(d => completedByDate[d] || 0);
    const inProgressCounts = orderLabels.map(d => inProgressByDate[d] || 0);

    const bills = getAll(KEYS.bills).filter(b => matchesDashboardRange(b.date, range));
    const revenueDates = {};
    bills.forEach(b => {
      const d = b.date;
      if (!d) return;
      revenueDates[d] = (revenueDates[d] || 0) + (Number(b.paidAmount) || 0);
    });
    const revLabels = Object.keys(revenueDates).sort();
    const revValues = revLabels.map(l => revenueDates[l]);

    if (lineCtx) {
      activeChartInstanceLine = new Chart(lineCtx, {
        type: 'line',
        data: {
          labels: orderLabels,
          datasets: [
            {
              label: 'Completed',
              data: completedCounts,
              borderColor: '#059669',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#059669',
              pointRadius: 3
            },
            {
              label: 'In Progress',
              data: inProgressCounts,
              borderColor: '#7c3aed',
              backgroundColor: 'rgba(124, 58, 237, 0.10)',
              fill: true,
              tension: 0.35,
              borderWidth: 2.5,
              pointBackgroundColor: '#7c3aed',
              pointRadius: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true,
              position: 'top',
              labels: { boxWidth: 10, font: { size: 11 } }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: '#f1f5f9' },
              ticks: { stepSize: 1, color: '#94a3b8', font: { size: 11 } }
            },
            x: {
              grid: { display: false },
              ticks: { color: '#94a3b8', font: { size: 11 } }
            }
          }
        }
      });
    }

    if (barCtx) {
      activeChartInstanceBar = new Chart(barCtx, {
        type: 'bar',
        data: {
          labels: revLabels,
          datasets: [{
            label: 'Collected (₹)',
            data: revValues,
            backgroundColor: '#10b981',
            borderRadius: 6,
            hoverBackgroundColor: '#059669'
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
              grid: { color: '#f1f5f9' },
              ticks: {
                color: '#94a3b8',
                font: { size: 10 },
                callback: v => '₹' + (v >= 1000 ? (v / 1000) + 'k' : v)
              }
            },
            x: {
              grid: { display: false },
              ticks: { color: '#94a3b8', font: { size: 11 } }
            }
          }
        }
      });
    }
  }

  setTimeout(() => {
    renderDashboardCharts('all');

    // Bind time filter clicks
    card.querySelectorAll('#timeFilterPills .filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        card.querySelectorAll('#timeFilterPills .filter-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderDashboardCharts(btn.dataset.range || 'all');
      });
    });
  }, 100);
}

function renderQuickActionsCard(parentCol, session) {
  const card = document.createElement('div');
  card.className = 'card';

  const actions = [
    { label: 'Create an order', hash: '#orders', icon: 'plus' },
    { label: 'Order dashboard', hash: '#orders', icon: 'shopping-cart' },
    { label: 'Create a bill directly', hash: '#bills', icon: 'file-plus' },
    { label: 'Browse all bills', hash: '#bills', icon: 'file-text' },
    { label: 'Manage products & pricing', hash: '#products', icon: 'tag' }
  ];

  if (session.role === 'admin') {
    actions.push({ label: 'Update organization profile', hash: '#organization', icon: 'building' });
    actions.push({ label: 'Bill customization template', hash: '#billCustomization', icon: 'sliders' });
  }

  card.innerHTML = `
    <div class="card-header">
      <div class="card-title-group">
        <h3>Quick actions</h3>
        <p>Common tasks for your role</p>
      </div>
    </div>
    <div class="card-body">
      <div class="quick-action-list">
        ${actions.map(a => `
          <a href="${a.hash}" class="quick-action-item">
            <div class="action-left">
              <i data-lucide="${a.icon}" style="width: 17px; height: 17px;"></i>
              <span>${a.label}</span>
            </div>
            <i data-lucide="chevron-right" class="action-arrow" style="width: 14px; height: 14px;"></i>
          </a>
        `).join('')}
      </div>
    </div>
  `;

  parentCol.appendChild(card);
}

function renderActivityTimeline(parentCol) {
  const activities = getAll(KEYS.activities);
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `
    <div class="card-header">
      <div class="card-title-group">
        <h3>Live Activity</h3>
        <p>Audit trail of transactions & events</p>
      </div>
    </div>
    <div class="card-body">
      <ul class="activity-timeline">
        ${activities.map(act => `
          <li class="timeline-item">
            <span class="timeline-dot ${act.type || 'green'}"></span>
            <div class="timeline-content">
              <span class="timeline-text">${act.text}</span>
              <span class="timeline-time">${act.time}</span>
            </div>
          </li>
        `).join('')}
      </ul>
    </div>
  `;

  parentCol.appendChild(card);
}

function renderDashboard(container) {
  const session = getSession() || { name: 'Alex Morgan', role: 'admin' };

  container.innerHTML = '';
  const root = document.createElement('div');
  root.className = 'dashboard-root';

  // 1. Hero greeting
  renderHero(root, session);

  // 2. Metrics 4-grid
  renderMetrics(root);

  // 3. Two-column main grid
  const mainGrid = document.createElement('div');
  mainGrid.className = 'dashboard-main-grid';

  const colLeft = document.createElement('div');
  colLeft.className = 'grid-col-left';

  const colRight = document.createElement('div');
  colRight.className = 'grid-col-right';

  // Left col: Recent orders (with direct status editing) + Recent bills + Analytics charts
  renderRecentOrdersTable(colLeft, session);
  renderRecentBillsTable(colLeft);
  renderAnalyticsCharts(colLeft);

  // Right col: Quick actions + Activity timeline
  renderQuickActionsCard(colRight, session);
  renderActivityTimeline(colRight);

  mainGrid.appendChild(colLeft);
  mainGrid.appendChild(colRight);
  root.appendChild(mainGrid);

  container.appendChild(root);

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

export { renderDashboard };

/* router.js – Client-side Hash Router with Role Protection & Dynamic Module Dispatch */

import { getSession } from './auth.js';
import { checkPermission } from './permissions.js';

const MODULE_META = {
  dashboard: { title: 'Dashboard', category: 'Workspace', icon: 'layout-dashboard' },
  customers: { title: 'Customers', category: 'Workspace', icon: 'users' },
  products: { title: 'Products & Pricing', category: 'Workspace', icon: 'tag' },
  organization: { title: 'Organization Profile', category: 'Administration', icon: 'building' },
  billCustomization: { title: 'Bill Customization', category: 'Administration', icon: 'sliders' },
  orders: {
    title: 'Orders',
    category: 'Workspace',
    icon: 'shopping-cart',
    desc: 'Manage customer sales orders, line-item cart configurations, and fulfillment workflows scheduled for Phase 3.'
  },
  bills: {
    title: 'Bills',
    category: 'Workspace',
    icon: 'file-text',
    desc: 'Generate printable GST tax invoices, record customer payments, and manage balances scheduled for Phase 3.'
  },
  usersRoles: {
    title: 'Users & Roles',
    category: 'Administration',
    icon: 'user-check',
    desc: 'Manage staff accounts, assign granular role permissions, and track login audits.'
  },
  reports: {
    title: 'Reports & Activity',
    category: 'Administration',
    icon: 'bar-chart-2',
    desc: 'Financial ledger statements, GST export sheets, and cashier reconciliation reports.'
  }
};

function updateBreadcrumb(pageKey) {
  const meta = MODULE_META[pageKey] || { title: pageKey, category: 'Workspace' };
  const trail = document.getElementById('breadcrumbTrail');
  if (trail) {
    trail.innerHTML = `
      <span>${meta.category}</span>
      <span style="opacity:0.4;">/</span>
      <span class="crumb-active">${meta.title}</span>
    `;
  }
}

function renderPlaceholder(container, pageKey) {
  const meta = MODULE_META[pageKey] || {
    title: pageKey.charAt(0).toUpperCase() + pageKey.slice(1),
    category: 'Workspace',
    icon: 'layers',
    desc: 'This module is scheduled for the upcoming phase.'
  };

  container.innerHTML = `
    <div class="card" style="padding: 48px 32px; text-align: center; max-width: 640px; margin: 40px auto;">
      <div style="width: 64px; height: 64px; border-radius: var(--radius-full); background: var(--color-primary-50); color: var(--color-primary-600); display: flex; align-items: center; justify-content: center; margin: 0 auto 20px auto; border: 1px solid var(--color-primary-200);">
        <i data-lucide="${meta.icon}" style="width: 30px; height: 30px;"></i>
      </div>
      <span class="badge" style="background:#f1f5f9; color:#475569; margin-bottom: 12px;">Phase 3 Module</span>
      <h2 style="font-size: 1.5rem; font-weight: 700; color: var(--color-text-main); margin-bottom: 10px;">${meta.title}</h2>
      <p style="color: var(--color-text-secondary); font-size: 0.95rem; line-height: 1.6; margin-bottom: 24px;">${meta.desc}</p>
      <div style="display: flex; justify-content: center; gap: 12px;">
        <a href="#dashboard" class="btn btn-primary">
          <i data-lucide="arrow-left" style="width: 16px; height: 16px;"></i> Return to Dashboard
        </a>
      </div>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

function renderAccessDenied(container) {
  container.innerHTML = `
    <div class="card" style="padding: 48px 32px; text-align: center; max-width: 520px; margin: 40px auto; border-color: #fecaca;">
      <div style="width: 56px; height: 56px; border-radius: var(--radius-full); background: #fef2f2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto;">
        <i data-lucide="shield-alert" style="width: 28px; height: 28px;"></i>
      </div>
      <h3 style="font-size: 1.3rem; font-weight: 700; color: #991b1b; margin-bottom: 8px;">Access Restricted</h3>
      <p style="color: var(--color-text-secondary); font-size: 0.9rem; margin-bottom: 20px;">
        Your current role does not have permission to access this administrative module. Please contact an administrator.
      </p>
      <a href="#dashboard" class="btn btn-outline">Back to Dashboard</a>
    </div>
  `;
  if (window.lucide) window.lucide.createIcons();
}

function loadPage(page) {
  const pageKey = page || 'dashboard';
  const session = getSession();
  const content = document.getElementById('mainContent');
  if (!content) return;

  // Clear container
  content.innerHTML = '';
  updateBreadcrumb(pageKey);

  // Check role-based permission
  if (session && !checkPermission(session.role, pageKey)) {
    renderAccessDenied(content);
    return;
  }

  // Route to corresponding module
  switch (pageKey) {
    case 'dashboard':
      import('../modules/dashboard.js')
        .then(mod => mod.renderDashboard(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load dashboard: ${err.message}</div>`;
        });
      break;

    case 'orders':
      import('../modules/orders.js')
        .then(mod => mod.renderOrdersModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load orders module: ${err.message}</div>`;
        });
      break;

    case 'bills':
      import('../modules/bills.js')
        .then(mod => mod.renderBillsModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load bills module: ${err.message}</div>`;
        });
      break;

    case 'customers':
      import('../modules/customers.js')
        .then(mod => mod.renderCustomerModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load customers module: ${err.message}</div>`;
        });
      break;

    case 'products':
      import('../modules/products.js')
        .then(mod => mod.renderProductsModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load products module: ${err.message}</div>`;
        });
      break;

    case 'organization':
      import('../modules/organization.js')
        .then(mod => mod.renderOrganizationModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load organization profile: ${err.message}</div>`;
        });
      break;

    case 'billCustomization':
      import('../modules/bill-customization.js')
        .then(mod => mod.renderBillCustomizationModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load bill customization: ${err.message}</div>`;
        });
      break;

    case 'reports':
      import('../modules/reports.js')
        .then(mod => mod.renderReportsModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load reports module: ${err.message}</div>`;
        });
      break;

    case 'usersRoles':
      import('../modules/users-roles.js')
        .then(mod => mod.renderUsersRolesModule(content))
        .catch(err => {
          content.innerHTML = `<div class="card" style="padding: 24px; color: var(--color-danger-text);">Failed to load users & roles module: ${err.message}</div>`;
        });
      break;

    default:
      renderPlaceholder(content, pageKey);
      break;
  }
}

function initRouter() {
  window.addEventListener('hashchange', () => {
    const page = location.hash.replace('#', '');
    loadPage(page);
  });

  const initPage = location.hash.replace('#', '') || 'dashboard';
  loadPage(initPage);
}

export { initRouter, loadPage };

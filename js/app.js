/* app.js – Main Application Shell Orchestrator */

import { getSession, logout } from './auth.js';
import { seedDemoData, syncWithSupabase, getAll, getSettings, KEYS } from './mock-data.js';
import { getAccessibleNavSections } from './permissions.js';
import { initRouter } from './router.js';

// Ensure data is seeded locally, then hydrate/sync with Supabase
seedDemoData();
await syncWithSupabase();

const session = getSession();
if (!session) {
  window.location.href = 'login.html';
}

const sidebar = document.getElementById('sidebar');
const header = document.getElementById('header');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');

function renderSidebar() {
  const sections = getAccessibleNavSections(session.role);

  let html = `
    <!-- Brand Header -->
    <div class="sidebar-header">
      <a href="#dashboard" class="sidebar-brand-link" title="Zynk Dashboard">
        <img src="assets/logo-white.svg" alt="zynk" class="sidebar-logo-img" />
      </a>
    </div>

    <!-- Workspace Selector -->
    <div class="workspace-selector-card" title="Switch workspace">
      <span class="workspace-label">WORKSPACE</span>
      <div class="workspace-name-wrap">
        <span id="sidebarWorkspaceName">${getSettings('org')?.name || 'Northstar Studio'}</span>
        <i data-lucide="chevron-down" style="width: 14px; height: 14px; opacity: 0.7;"></i>
      </div>
    </div>

    <!-- Nav Sections -->
    <div class="sidebar-nav-container">
  `;

  sections.forEach(sec => {
    html += `
      <div class="nav-section">
        <div class="nav-section-title">${sec.section}</div>
        <ul class="nav-list">
          ${sec.items.map(item => `
            <li>
              <a href="#${item.key}" class="nav-item" data-key="${item.key}">
                <i data-lucide="${item.icon}"></i>
                <span>${item.label}</span>
              </a>
            </li>
          `).join('')}
        </ul>
      </div>
    `;
  });

  html += `
    </div>

    <!-- User Profile Footer -->
    <div class="sidebar-footer">
      <div class="user-profile-pill">
        <div class="user-avatar">${session.initials || 'US'}</div>
        <div class="user-meta">
          <span class="user-display-name">${session.name}</span>
          <span class="user-role-badge">${session.roleLabel || session.role}</span>
        </div>
      </div>
      <button id="sidebarLogoutBtn" class="logout-icon-btn" title="Sign out">
        <i data-lucide="log-out" style="width: 18px; height: 18px;"></i>
      </button>
    </div>
  `;

  sidebar.innerHTML = html;

  // Bind logout
  const logoutBtn = document.getElementById('sidebarLogoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => logout());
  }

  // Activate icons
  if (window.lucide) window.lucide.createIcons();
  setActiveLink();
}

function renderHeader() {
  header.innerHTML = `
    <div class="header-left">
      <button id="menuToggleBtn" class="menu-toggle-btn" aria-label="Toggle menu">
        <i data-lucide="menu" style="width: 20px; height: 20px;"></i>
      </button>
      <div id="breadcrumbTrail" class="breadcrumb-trail">
        <span>Workspace</span>
        <span style="opacity:0.4;">/</span>
        <span class="crumb-active">Dashboard</span>
      </div>
    </div>

    <div class="header-right">
      <button class="btn btn-ghost btn-icon" title="Notifications">
        <i data-lucide="bell" style="width: 18px; height: 18px;"></i>
      </button>
      <button id="headerLogoutBtn" class="btn btn-outline btn-sm" style="display:flex; align-items:center; gap:6px;">
        <i data-lucide="log-out" style="width: 14px; height: 14px;"></i>
        <span>Logout</span>
      </button>
    </div>
  `;

  document.getElementById('headerLogoutBtn').addEventListener('click', () => logout());

  // Mobile toggle
  const toggleBtn = document.getElementById('menuToggleBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      if (sidebarBackdrop) sidebarBackdrop.classList.toggle('active');
    });
  }

  if (sidebarBackdrop) {
    sidebarBackdrop.addEventListener('click', () => {
      sidebar.classList.remove('open');
      sidebarBackdrop.classList.remove('active');
    });
  }

  if (window.lucide) window.lucide.createIcons();
}

function setActiveLink() {
  const current = location.hash.replace('#', '') || 'dashboard';
  const links = sidebar.querySelectorAll('.nav-item');
  links.forEach(l => {
    l.classList.toggle('active', l.dataset.key === current);
  });
}

window.addEventListener('hashchange', () => {
  setActiveLink();
  // Close mobile sidebar on nav
  if (sidebar.classList.contains('open')) {
    sidebar.classList.remove('open');
    if (sidebarBackdrop) sidebarBackdrop.classList.remove('active');
  }
});

window.addEventListener('org-profile-updated', () => {
  const el = document.getElementById('sidebarWorkspaceName');
  if (el) {
    el.textContent = getSettings('org')?.name || 'Northstar Studio';
  }
});

function initApp() {
  renderSidebar();
  renderHeader();
  initRouter();
}

initApp();

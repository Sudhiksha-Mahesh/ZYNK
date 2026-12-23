// modules/users-roles.js – Master Users & Role Permissions Administration for Phase 4

import { getAll, addItem, updateItem, deleteItem, logActivity } from '../js/mock-data.js';
import { getSession } from '../js/auth.js';
import {
  ALL_PERMISSIONS,
  getStaffPermissions,
  saveStaffPermissions
} from '../js/permissions.js';
import { showToast } from '../js/utils/ui.js';

let activeSection = 'users'; // 'users' or 'permissions'

function renderUsersRolesModule(container) {
  const session = getSession() || { name: 'Alex Morgan', role: 'admin' };

  container.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 20px;">
      <!-- Page Header & Tab Bar -->
      <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
        <div>
          <h1 style="font-size: 1.5rem; font-weight: 800; color: var(--color-text-main); letter-spacing: -0.02em;">Users & Roles</h1>
          <p style="font-size: 0.88rem; color: var(--color-text-secondary); margin-top: 2px;">
            Manage staff accounts, credentials, role assignments, and granular RBAC permissions.
          </p>
        </div>

        <div style="display: flex; gap: 10px;">
          <!-- View Switcher -->
          <div style="display: flex; background: #e2e8f0; padding: 4px; border-radius: var(--radius-md);">
            <button id="viewUsersBtn" class="btn ${activeSection === 'users' ? 'btn-primary' : 'btn-ghost'}" style="padding: 6px 14px; font-size: 0.84rem;">
              <i data-lucide="users" style="width: 14px; height: 14px;"></i>
              <span>User Accounts</span>
            </button>
            <button id="viewPermsBtn" class="btn ${activeSection === 'permissions' ? 'btn-primary' : 'btn-ghost'}" style="padding: 6px 14px; font-size: 0.84rem;">
              <i data-lucide="shield" style="width: 14px; height: 14px;"></i>
              <span>Staff Permissions Matrix</span>
            </button>
          </div>

          ${activeSection === 'users' ? `
            <button id="addUserBtn" class="btn btn-primary">
              <i data-lucide="user-plus" style="width: 15px; height: 15px;"></i>
              <span>Add User</span>
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Main Content Container -->
      <div id="usersRolesContent"></div>

      <!-- Modals Host -->
      <div id="userModal" class="modal-overlay"></div>
    </div>
  `;

  const contentArea = container.querySelector('#usersRolesContent');
  const viewUsersBtn = container.querySelector('#viewUsersBtn');
  const viewPermsBtn = container.querySelector('#viewPermsBtn');

  viewUsersBtn.addEventListener('click', () => {
    activeSection = 'users';
    renderUsersRolesModule(container);
  });

  viewPermsBtn.addEventListener('click', () => {
    activeSection = 'permissions';
    renderUsersRolesModule(container);
  });

  if (activeSection === 'users') {
    renderUserList(contentArea, container, session);
    const addBtn = container.querySelector('#addUserBtn');
    if (addBtn) addBtn.addEventListener('click', () => openAddEditUserModal(container, null, session));
  } else {
    renderPermissionsMatrix(contentArea, session);
  }

  if (window.lucide) window.lucide.createIcons();
}

// -------------------------------------------------------------
// 1. USER LISTING
// -------------------------------------------------------------
function renderUserList(target, container, session) {
  const users = getAll('users');

  target.innerHTML = `
    <div class="card">
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>FULL NAME</th>
              <th>EMAIL ADDRESS</th>
              <th>ROLE</th>
              <th>STATUS</th>
              <th>DATE CREATED</th>
              <th>LAST LOGIN</th>
              <th style="text-align: right;">ACTIONS</th>
            </tr>
          </thead>
          <tbody id="usersTableBody">
            ${users.map(u => `
              <tr>
                <td>
                  <div style="display: flex; align-items: center; gap: 10px;">
                    <div style="width: 32px; height: 32px; border-radius: var(--radius-full); background: ${u.role === 'admin' ? 'linear-gradient(135deg, var(--color-primary-600), var(--color-primary-800))' : '#475569'}; color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.8rem;">
                      ${u.initials || u.name.charAt(0)}
                    </div>
                    <div style="display: flex; flex-direction: column;">
                      <span style="font-weight: 700; color: var(--color-text-main); font-size: 0.88rem;">${u.name}</span>
                      <span style="font-size: 0.72rem; color: var(--color-text-muted);">${u.email}</span>
                    </div>
                  </div>
                </td>
                <td style="font-size: 0.84rem; color: var(--color-text-secondary);">${u.email}</td>
                <td>
                  <span class="badge" style="background: ${u.role === 'admin' ? 'var(--color-primary-50)' : '#f1f5f9'}; color: ${u.role === 'admin' ? 'var(--color-primary-800)' : '#475569'}; border: 1px solid ${u.role === 'admin' ? 'var(--color-primary-200)' : '#cbd5e1'}; font-weight: 700;">
                    ${u.role.toUpperCase()}
                  </span>
                </td>
                <td>
                  <span class="badge ${u.status === 'active' ? 'badge-active' : 'badge-inactive'}">
                    ${u.status}
                  </span>
                </td>
                <td style="font-size: 0.8rem; color: var(--color-text-muted);">${u.createdDate || '—'}</td>
                <td style="font-size: 0.8rem; color: var(--color-text-muted);">${u.lastLogin || 'Never'}</td>
                <td style="text-align: right;">
                  <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
                    <button class="btn btn-outline btn-sm action-edit-user-btn" data-id="${u.id}" title="Edit User Profile">
                      Edit
                    </button>
                    <button class="btn btn-ghost btn-sm action-toggle-status-btn" data-id="${u.id}" title="${u.status === 'active' ? 'Deactivate user' : 'Activate user'}">
                      <i data-lucide="${u.status === 'active' ? 'user-x' : 'user-check'}" style="width: 14px; height: 14px; color: ${u.status === 'active' ? '#dc2626' : '#059669'};"></i>
                    </button>
                    <button class="btn btn-ghost btn-sm action-reset-pwd-btn" data-id="${u.id}" title="Reset Demo Password">
                      <i data-lucide="key" style="width: 14px; height: 14px; color: #475569;"></i>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Attach actions
  target.querySelectorAll('.action-edit-user-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openAddEditUserModal(container, Number(btn.dataset.id), session);
    });
  });

  target.querySelectorAll('.action-toggle-status-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      toggleUserStatus(container, Number(btn.dataset.id), session);
    });
  });

  target.querySelectorAll('.action-reset-pwd-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      resetUserPassword(Number(btn.dataset.id), session);
    });
  });
}

function toggleUserStatus(container, userId, session) {
  const users = getAll('users');
  const user = users.find(u => u.id === userId);
  if (!user) return;

  // Safeguard: Do not allow the last active Admin to be deactivated
  if (user.role === 'admin' && user.status === 'active') {
    const activeAdmins = users.filter(u => u.role === 'admin' && u.status === 'active');
    if (activeAdmins.length <= 1) {
      showToast('Action Denied: You cannot deactivate the last remaining active Administrator.', 'error');
      return;
    }
  }

  const nextStatus = user.status === 'active' ? 'inactive' : 'active';
  updateItem('users', u => u.id === userId, { status: nextStatus });
  logActivity(`User ${user.name} (${user.email}) marked as ${nextStatus}`, nextStatus === 'active' ? 'green' : 'amber', String(user.id), session.name, 'Administration', 'Status Change', 'User');
  showToast(`User "${user.name}" is now ${nextStatus}.`);
  renderUsersRolesModule(container);
}

function resetUserPassword(userId, session) {
  const users = getAll('users');
  const user = users.find(u => u.id === userId);
  if (!user) return;

  const newPass = prompt(`Set new password for ${user.name}:`, user.role === 'admin' ? 'Admin@123' : 'Staff@123');
  if (newPass && newPass.trim()) {
    updateItem('users', u => u.id === userId, { password: newPass.trim() });
    logActivity(`Password reset for user ${user.name}`, 'blue', String(user.id), session.name, 'Administration', 'Password Reset', 'User');
    showToast(`Password updated for ${user.name}.`);
  }
}

function openAddEditUserModal(container, userId = null, session) {
  const modal = container.querySelector('#userModal');
  const isEdit = userId !== null;
  const users = getAll('users');
  const user = isEdit ? users.find(u => u.id === userId) : null;

  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>${isEdit ? `Edit User Account (${user.name})` : 'Add New User'}</h3>
        <button class="btn btn-ghost btn-icon modal-close-btn" title="Close">
          <i data-lucide="x" style="width: 18px; height: 18px;"></i>
        </button>
      </div>

      <form id="userForm">
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Full Name <span class="required">*</span></label>
            <input type="text" id="usrFullName" class="form-input" required placeholder="e.g. Jordan Lee" value="${user ? user.name : ''}" />
          </div>

          <div class="form-group">
            <label class="form-label">Email Address <span class="required">*</span></label>
            <input type="email" id="usrEmail" class="form-input" required placeholder="user@zynk.demo" value="${user ? user.email : ''}" />
          </div>

          <div class="form-group">
            <label class="form-label">Demo Password <span class="required">*</span></label>
            <input type="password" id="usrPassword" class="form-input" required placeholder="••••••••" value="${user ? user.password : 'Staff@123'}" />
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="form-label">Application Role <span class="required">*</span></label>
              <select id="usrRole" class="form-select">
                <option value="staff" ${user && user.role === 'staff' ? 'selected' : ''}>Staff Member</option>
                <option value="admin" ${user && user.role === 'admin' ? 'selected' : ''}>Administrator (Full Access)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Account Status</label>
              <select id="usrStatus" class="form-select">
                <option value="active" ${user && user.status === 'active' ? 'selected' : ''}>Active</option>
                <option value="inactive" ${user && user.status === 'inactive' ? 'selected' : ''}>Inactive / Suspended</option>
              </select>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button type="button" class="btn btn-outline modal-close-btn">Cancel</button>
          <button type="submit" class="btn btn-primary">
            <i data-lucide="check" style="width: 15px; height: 15px;"></i>
            <span>${isEdit ? 'Save Changes' : 'Create User'}</span>
          </button>
        </div>
      </form>
    </div>
  `;

  modal.classList.add('active');
  if (window.lucide) window.lucide.createIcons();

  modal.querySelectorAll('.modal-close-btn').forEach(b => {
    b.addEventListener('click', () => modal.classList.remove('active'));
  });

  const form = modal.querySelector('#userForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = modal.querySelector('#usrFullName').value.trim();
    const email = modal.querySelector('#usrEmail').value.trim();
    const password = modal.querySelector('#usrPassword').value;
    const role = modal.querySelector('#usrRole').value;
    const status = modal.querySelector('#usrStatus').value;

    if (!name || !email) {
      showToast('Name and Email are required.', 'error');
      return;
    }

    if (isEdit) {
      // Check last admin safeguard
      if (user.role === 'admin' && (role !== 'admin' || status === 'inactive')) {
        const activeAdmins = users.filter(u => u.role === 'admin' && u.status === 'active' && u.id !== userId);
        if (activeAdmins.length === 0) {
          showToast('Cannot change role or deactivate the last Administrator.', 'error');
          return;
        }
      }

      updateItem('users', u => u.id === userId, { name, email, password, role, status });
      logActivity(`User ${name} profile updated`, 'blue', String(userId), session.name, 'Administration', 'User Update', 'User');
      showToast(`User ${name} updated.`);
    } else {
      const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'US';
      const newUser = {
        id: Date.now(),
        name,
        email,
        password,
        role,
        status,
        createdDate: new Date().toISOString().split('T')[0],
        lastLogin: 'Never',
        initials
      };
      addItem('users', newUser);
      logActivity(`New user ${name} (${role}) added`, 'green', String(newUser.id), session.name, 'Administration', 'User Creation', 'User');
      showToast(`User ${name} created successfully!`);
    }

    modal.classList.remove('active');
    renderUsersRolesModule(container);
  });
}

// -------------------------------------------------------------
// 2. ROLE PERMISSIONS MATRIX
// -------------------------------------------------------------
function renderPermissionsMatrix(target, session) {
  const currentStaffPerms = getStaffPermissions();

  // Group permissions by module
  const groups = {};
  ALL_PERMISSIONS.forEach(p => {
    if (!groups[p.module]) groups[p.module] = [];
    groups[p.module].push(p);
  });

  target.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div class="card-title-group">
          <h3>Staff Role Permissions Matrix</h3>
          <p>Admins hold full unconditional access. Check or uncheck permissions to restrict Staff access across the application.</p>
        </div>
        <div style="display: flex; gap: 8px;">
          <button id="selectAllPermsBtn" class="btn btn-outline btn-sm">Select All</button>
          <button id="resetPermsDefaultsBtn" class="btn btn-outline btn-sm">Reset Defaults</button>
          <button id="savePermissionsMatrixBtn" class="btn btn-primary btn-sm">
            <i data-lucide="check" style="width: 14px; height: 14px;"></i>
            <span>Save Permissions</span>
          </button>
        </div>
      </div>

      <div class="card-body">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px;" id="permsGrid">
          ${Object.entries(groups).map(([mod, perms]) => `
            <div style="background: #fafbfc; border: 1px solid var(--color-border); border-radius: var(--radius-md); padding: 16px;">
              <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--color-border-subtle); padding-bottom: 8px; margin-bottom: 12px;">
                <h4 style="font-size: 0.9rem; font-weight: 700; color: var(--color-text-main); margin: 0;">${mod}</h4>
                <button type="button" class="btn btn-ghost btn-sm toggle-group-btn" data-module="${mod}" style="font-size: 0.72rem; padding: 2px 6px;">Toggle</button>
              </div>

              <div style="display: flex; flex-direction: column; gap: 10px;">
                ${perms.map(p => `
                  <label class="checkbox-custom-label">
                    <input type="checkbox" class="perm-checkbox" data-key="${p.key}" ${currentStaffPerms.includes(p.key) ? 'checked' : ''} />
                    <span style="font-size: 0.82rem;">${p.label}</span>
                  </label>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  // Select all
  target.querySelector('#selectAllPermsBtn').addEventListener('click', () => {
    target.querySelectorAll('.perm-checkbox').forEach(cb => cb.checked = true);
    showToast('All permissions checked.');
  });

  // Reset defaults
  target.querySelector('#resetPermsDefaultsBtn').addEventListener('click', () => {
    const defaults = [
      'view_dashboard', 'view_orders', 'create_orders', 'edit_orders',
      'complete_orders', 'generate_bills', 'view_bills', 'record_payments',
      'view_customers', 'create_customers', 'edit_customers',
      'view_products', 'create_products', 'view_reports', 'view_activity'
    ];
    target.querySelectorAll('.perm-checkbox').forEach(cb => {
      cb.checked = defaults.includes(cb.dataset.key);
    });
    showToast('Permissions reset to recommended Staff defaults.');
  });

  // Toggle group
  target.querySelectorAll('.toggle-group-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const card = btn.closest('div').parentElement;
      const boxes = card.querySelectorAll('.perm-checkbox');
      const allChecked = Array.from(boxes).every(b => b.checked);
      boxes.forEach(b => b.checked = !allChecked);
    });
  });

  // Save permissions
  target.querySelector('#savePermissionsMatrixBtn').addEventListener('click', () => {
    const selected = [];
    target.querySelectorAll('.perm-checkbox:checked').forEach(cb => {
      selected.push(cb.dataset.key);
    });

    saveStaffPermissions(selected);
    logActivity('Staff role permissions matrix updated by Admin', 'blue', 'RBAC', session.name, 'Administration', 'Config Update', 'Role');
    showToast('Staff role permissions matrix saved successfully!');
  });
}

export { renderUsersRolesModule };

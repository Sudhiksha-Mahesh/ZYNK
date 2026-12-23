/* permissions.js – Role‑based permission utilities & Granular Action Access Control */

import { get, set } from './storage.js';

const PERMISSIONS_STORAGE_KEY = 'staff_permissions';

// Standard 19 Granular Permissions
const ALL_PERMISSIONS = [
  { key: 'view_dashboard', label: 'View Dashboard', module: 'Dashboard' },
  { key: 'view_orders', label: 'View Orders', module: 'Orders' },
  { key: 'create_orders', label: 'Create Orders', module: 'Orders' },
  { key: 'edit_orders', label: 'Edit Orders', module: 'Orders' },
  { key: 'cancel_orders', label: 'Cancel Orders', module: 'Orders' },
  { key: 'complete_orders', label: 'Complete Orders', module: 'Orders' },
  { key: 'generate_bills', label: 'Generate Bills', module: 'Bills' },
  { key: 'view_bills', label: 'View Bills', module: 'Bills' },
  { key: 'record_payments', label: 'Record Payments', module: 'Bills' },
  { key: 'view_customers', label: 'View Customers', module: 'Customers' },
  { key: 'create_customers', label: 'Create Customers', module: 'Customers' },
  { key: 'edit_customers', label: 'Edit Customers', module: 'Customers' },
  { key: 'view_products', label: 'View Products', module: 'Products' },
  { key: 'create_products', label: 'Create Products', module: 'Products' },
  { key: 'edit_products', label: 'Edit Products', module: 'Products' },
  { key: 'view_reports', label: 'View Reports', module: 'Reports' },
  { key: 'view_activity', label: 'View Activity Logs', module: 'Reports' },
  { key: 'manage_organization', label: 'Manage Organization Profile', module: 'Administration' },
  { key: 'manage_bill_customization', label: 'Manage Bill Customization', module: 'Administration' },
  { key: 'manage_users', label: 'Manage Users & Roles', module: 'Administration' }
];

// Default permissions for staff
const DEFAULT_STAFF_PERMISSIONS = [
  'view_dashboard',
  'view_orders',
  'create_orders',
  'edit_orders',
  'complete_orders',
  'generate_bills',
  'view_bills',
  'record_payments',
  'view_customers',
  'create_customers',
  'edit_customers',
  'view_products',
  'create_products',
  'view_reports',
  'view_activity'
];

function getStaffPermissions() {
  const custom = get(PERMISSIONS_STORAGE_KEY);
  return custom ? custom : [...DEFAULT_STAFF_PERMISSIONS];
}

function saveStaffPermissions(perms) {
  set(PERMISSIONS_STORAGE_KEY, perms);
}

const NAV_STRUCTURE = [
  {
    section: 'WORKSPACE',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', requiredPerm: 'view_dashboard' },
      { key: 'bills', label: 'Bills', icon: 'file-text', requiredPerm: 'view_bills' },
      { key: 'orders', label: 'Orders', icon: 'shopping-cart', requiredPerm: 'view_orders' },
      { key: 'customers', label: 'Customers', icon: 'users', requiredPerm: 'view_customers' },
      { key: 'products', label: 'Products & pricing', icon: 'tag', requiredPerm: 'view_products' }
    ]
  },
  {
    section: 'ADMINISTRATION',
    items: [
      { key: 'organization', label: 'Organization profile', icon: 'building', requiredPerm: 'manage_organization' },
      { key: 'billCustomization', label: 'Bill customization', icon: 'sliders', requiredPerm: 'manage_bill_customization' },
      { key: 'usersRoles', label: 'Users & roles', icon: 'user-check', requiredPerm: 'manage_users' },
      { key: 'reports', label: 'Reports & activity', icon: 'bar-chart-2', requiredPerm: 'view_reports' }
    ]
  }
];

/**
 * Checks whether the given role has access to a feature/module/action.
 */
function checkPermission(role, actionOrModuleKey) {
  if (role === 'admin') return true;

  // Module key mapping to permission
  const modulePermMap = {
    dashboard: 'view_dashboard',
    bills: 'view_bills',
    orders: 'view_orders',
    customers: 'view_customers',
    products: 'view_products',
    organization: 'manage_organization',
    billCustomization: 'manage_bill_customization',
    usersRoles: 'manage_users',
    reports: 'view_reports'
  };

  const permKey = modulePermMap[actionOrModuleKey] || actionOrModuleKey;
  const staffPerms = getStaffPermissions();
  return staffPerms.includes(permKey);
}

/**
 * Returns filtered navigation groups based on user role.
 */
function getAccessibleNavSections(role) {
  return NAV_STRUCTURE.map(group => ({
    section: group.section,
    items: group.items.filter(item => checkPermission(role, item.requiredPerm))
  })).filter(group => group.items.length > 0);
}

export {
  checkPermission,
  getAccessibleNavSections,
  ALL_PERMISSIONS,
  DEFAULT_STAFF_PERMISSIONS,
  getStaffPermissions,
  saveStaffPermissions,
  NAV_STRUCTURE
};

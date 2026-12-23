/* auth.js – Authentication handling with Dynamic User Persistence & Status Checks */

import { getAll, updateItem } from './mock-data.js';

const DEMO_USERS = [
  {
    id: 1,
    email: 'admin@zynk.demo',
    password: 'Admin@123',
    role: 'admin',
    name: 'Alex Morgan',
    roleLabel: 'Administrator',
    initials: 'AM',
    status: 'active'
  },
  {
    id: 2,
    email: 'staff@zynk.demo',
    password: 'Staff@123',
    role: 'staff',
    name: 'Taylor Swift',
    roleLabel: 'Staff Member',
    initials: 'TS',
    status: 'active'
  }
];

function getSession() {
  const sess = localStorage.getItem('zynk_session');
  if (sess) {
    try { return JSON.parse(sess); } catch (e) { return null; }
  }
  const ss = sessionStorage.getItem('zynk_session');
  if (ss) {
    try { return JSON.parse(ss); } catch (e) { return null; }
  }
  return null;
}

function setSession(session, remember) {
  const str = JSON.stringify(session);
  if (remember) {
    localStorage.setItem('zynk_session', str);
  } else {
    sessionStorage.setItem('zynk_session', str);
  }
}

function clearSession() {
  localStorage.removeItem('zynk_session');
  sessionStorage.removeItem('zynk_session');
}

function login(email, password, remember = false) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const storedUsers = getAll('users');
  const userList = (storedUsers && storedUsers.length > 0) ? storedUsers : DEMO_USERS;

  const user = userList.find(u => u.email.toLowerCase() === normalizedEmail && u.password === password);

  if (!user) {
    return {
      success: false,
      message: 'Invalid email or password. Please check credentials.'
    };
  }

  if (user.status === 'inactive') {
    return {
      success: false,
      message: 'This account has been deactivated. Please contact an administrator.'
    };
  }

  // Update last login
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
  updateItem('users', u => u.id === user.id, { lastLogin: nowStr });

  const session = {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    roleLabel: user.role === 'admin' ? 'Administrator' : 'Staff Member',
    initials: user.initials || (user.name ? user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : 'US')
  };

  clearSession();
  setSession(session, remember);
  return { success: true, session };
}

function logout() {
  clearSession();
  window.location.href = 'login.html';
}

export { login, logout, getSession, DEMO_USERS };

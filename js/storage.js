/* storage.js – Simple wrapper around localStorage for namespaced data */

const STORAGE_PREFIX = 'zynk_';

function _key(name) {
  return STORAGE_PREFIX + name;
}

/** Retrieve JSON parsed data or null */
function get(name) {
  const raw = localStorage.getItem(_key(name));
  return raw ? JSON.parse(raw) : null;
}
/** Store data as JSON */
function set(name, value) {
  localStorage.setItem(_key(name), JSON.stringify(value));
}
/** Remove a key */
function remove(name) {
  localStorage.removeItem(_key(name));
}
/** Clear all Zynk prefixed keys */
function clearAll() {
  Object.keys(localStorage)
    .filter(k => k.startsWith(STORAGE_PREFIX))
    .forEach(k => localStorage.removeItem(k));
}

export { get, set, remove, clearAll };

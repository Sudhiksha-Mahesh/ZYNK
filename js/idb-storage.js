/* idb-storage.js – IndexedDB helper for storing high-capacity assets (e.g. Logo images) */

const DB_NAME = 'zynk_assets_db';
const DB_VERSION = 1;
const STORE_NAME = 'media_assets';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      resolve(null);
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      console.warn('IndexedDB failed to open, falling back to storage:', request.error);
      resolve(null);
    };
  });
}

/** Store a media asset (e.g. dataURL or blob) by key */
async function saveMediaAsset(key, data) {
  try {
    const db = await openDB();
    if (db) {
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(data, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    }
  } catch (err) {
    console.warn('IndexedDB save failed:', err);
  }
  // Fallback to localStorage
  try {
    localStorage.setItem(`zynk_asset_${key}`, data);
    return true;
  } catch (e) {
    console.error('LocalStorage asset storage failed (quota exceeded):', e);
    return false;
  }
}

/** Retrieve a media asset by key */
async function getMediaAsset(key) {
  try {
    const db = await openDB();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    }
  } catch (err) {
    console.warn('IndexedDB get failed:', err);
  }
  // Fallback
  return localStorage.getItem(`zynk_asset_${key}`);
}

/** Delete a media asset by key */
async function removeMediaAsset(key) {
  try {
    const db = await openDB();
    if (db) {
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    }
  } catch (err) {
    console.warn('IndexedDB remove failed:', err);
  }
  localStorage.removeItem(`zynk_asset_${key}`);
  return true;
}

export { saveMediaAsset, getMediaAsset, removeMediaAsset };

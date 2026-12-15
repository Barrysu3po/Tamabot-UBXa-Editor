'use strict';

const UbxaSoundLibrary = (() => {
  const databaseName = 'tamabot-ubxa-library';
  const storeName = 'preset-dumps';
  let database;

  function open() {
    if (!globalThis.indexedDB) return Promise.reject(new Error('Este navegador no permite guardar la biblioteca local.'));
    if (database) return Promise.resolve(database);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName, {keyPath:'id'});
      };
      request.onsuccess = () => { database = request.result; resolve(database); };
      request.onerror = () => reject(request.error || new Error('No se pudo abrir la biblioteca local.'));
    });
  }

  async function getAll() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
      request.onsuccess = () => resolve(request.result.sort((a,b) =>
        a.bank.localeCompare(b.bank) || a.slot - b.slot));
      request.onerror = () => reject(request.error || new Error('No se pudo leer la biblioteca.'));
    });
  }

  async function get(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('No se pudo leer el preset.'));
    });
  }

  async function put(patch) {
    const db = await open();
    const id = patch.id || patch.bank + '-' + String(patch.slot).padStart(3, '0');
    const record = {...patch, id, updatedAt:new Date().toISOString()};
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => reject(tx.error || new Error('No se pudo guardar el preset.'));
      tx.onabort = () => reject(tx.error || new Error('No se pudo guardar el preset.'));
    });
  }

  async function setAtrophyProfile(id, originalDump, atrophyProfile) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      let failure;
      const request = store.get(id);
      request.onsuccess = () => {
        const record = request.result;
        if (!record || record.dump.length !== originalDump.length ||
            !record.dump.every((byte, i) => byte === originalDump[i])) {
          failure = new Error('La copia del sonido cambió. Vuelve a seleccionarla.');
          tx.abort();
          return;
        }
        if (atrophyProfile) record.atrophyProfile = atrophyProfile;
        else delete record.atrophyProfile;
        store.put(record);
      };
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error('No se pudo guardar el perfil Atrophy.'));
      tx.onabort = () => reject(failure || tx.error || new Error('No se pudo guardar el perfil Atrophy.'));
    });
  }

  async function remove(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error('No se pudo eliminar de la biblioteca.'));
      tx.onabort = () => reject(tx.error || new Error('No se pudo eliminar de la biblioteca.'));
    });
  }

  async function replaceAll(records) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      store.clear();
      for (const record of records) store.put(record);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error || new Error('No se pudo restaurar la biblioteca.'));
      tx.onabort = () => reject(tx.error || new Error('No se pudo restaurar la biblioteca.'));
    });
  }

  return {getAll, get, put, setAtrophyProfile, remove, replaceAll};
})();

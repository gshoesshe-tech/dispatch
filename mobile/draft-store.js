export function createDraftStore(factory = indexedDB, name = '2fly-dispatch-draft') {
  let queue = Promise.resolve();
  const database = new Promise((resolve, reject) => {
    const request = factory.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('drafts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  function transact(write, work) {
    const operation = queue.then(async () => {
      const db = await database;
      return new Promise((resolve, reject) => {
        const transaction = db.transaction('drafts', write ? 'readwrite' : 'readonly');
        const request = work(transaction.objectStore('drafts'));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = transaction.onerror = () => reject(transaction.error || new Error('Draft storage unavailable.'));
      });
    });
    queue = operation.catch(() => {});
    return operation;
  }
  return {
    save(value) { return transact(true, store => store.put(value, 'active')); },
    clear() { return transact(true, store => store.delete('active')); },
    async load(ownerId) {
      const value = await transact(false, store => store.get('active'));
      if (!value) return null;
      if (value.ownerId !== ownerId || value.savedAt < Date.now() - 86400000) {
        await this.clear();
        return null;
      }
      return value;
    }
  };
}

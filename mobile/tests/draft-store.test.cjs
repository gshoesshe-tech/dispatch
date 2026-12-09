const test = require('node:test');
const assert = require('node:assert/strict');
const { IDBFactory } = require('fake-indexeddb');
const fs = require('node:fs');
async function store(factory = new IDBFactory()) {
  const source = fs.readFileSync(require.resolve('../draft-store.js'), 'utf8');
  const { createDraftStore } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
  return createDraftStore(factory);
}
test('compressed photo, order link and retry ID survive a new app instance', async () => {
  const factory = new IDBFactory();
  const one = await store(factory);
  const draft = { ownerId: 'benz', savedAt: Date.now(), draft: { numbers_order_id: 'order-one', operation: 'retry-one' }, files: [{ file: new Blob(['jpeg-bytes'], { type: 'image/jpeg' }), path: 'r2/photo' }] };
  await one.save(draft);
  const restored = await (await store(factory)).load('benz');
  assert.equal(restored.draft.numbers_order_id, 'order-one');
  assert.equal(restored.draft.operation, 'retry-one');
  assert.equal(restored.files[0].path, 'r2/photo');
  assert.equal(await restored.files[0].file.text(), 'jpeg-bytes');
});
test('another staff member cannot restore the previous draft', async () => {
  const one = await store();
  await one.save({ ownerId: 'benz', savedAt: Date.now() });
  assert.equal(await one.load('myra'), null);
  assert.equal(await one.load('benz'), null);
});
test('drafts older than 24 hours are removed', async () => {
  const one = await store();
  await one.save({ ownerId: 'benz', savedAt: Date.now() - 86400001 });
  assert.equal(await one.load('benz'), null);
});
test('clearing while a save is pending does not resurrect the draft', async () => {
  const one = await store();
  const pending = one.save({ ownerId: 'benz', savedAt: Date.now() });
  const clearing = one.clear();
  await Promise.all([pending, clearing]);
  assert.equal(await one.load('benz'), null);
});

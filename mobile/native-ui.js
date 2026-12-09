'use strict';
// This file is included only in the bundled Android app.
if (window.DispatchNative) {
  const native = window.DispatchNative;
  let context = null, restoreFor = null, draftTimer, picking = false, recovering = false;
  const originalOpen = openEditor;
  const editor = $('editor'), form = $('recordForm');
  const snapshot = () => ({
    ownerId: staff.id, savedAt: Date.now(), context, draft: { ...draft },
    values: Object.fromEntries([...form.elements].filter(el => el.name && el.type !== 'file').map(el => [el.name, el.value])),
    files: files.map(f => ({ file: f.file, path: f.path }))
  });
  async function persist() {
    if (staff && editor.open && context && draft) await native.saveDraft(snapshot());
  }
  const remember = () => {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => persist().catch(() => toast('Draft could not be saved on this device. Keep this screen open.')), 300);
  };
  openEditor = function(record = null, action = 'followup', sourceOrder = null) {
    originalOpen(record, action, sourceOrder);
    if (editor.open) { context = { record, action, sourceOrder }; remember(); }
  };
  function discard() {
    if (busy || processingPhotos || picking) { toast('Please wait for the photo or upload to finish.'); return; }
    if ((files.length || form.elements.notes.value || form.elements.missing.value) && !confirm('Discard this unsaved draft?')) return;
    editor.close();
  }
  editor.querySelectorAll('[data-close="editor"]').forEach(button => { button.onclick = discard; });
  editor.addEventListener('cancel', event => { event.preventDefault(); discard(); });
  editor.addEventListener('close', () => {
    clearTimeout(draftTimer); context = null;
    native.clearDraft().catch(() => {});
    files.forEach(f => URL.revokeObjectURL(f.url)); files = []; draft = null;
  });
  form.addEventListener('input', remember);
  $('files').addEventListener('click', remember);
  // Persist upload paths and the operation ID on failure, so retry remains idempotent.
  const originalSave = form.onsubmit;
  form.onsubmit = async event => { if (picking) { event.preventDefault(); return; } await originalSave(event); await persist().catch(() => {}); };

  async function recover() {
    if (!staff || recovering) return;
    recovering = true;
    try {
      const recovered = await native.recoverPhoto();
      if (!recovered.length) return;
      if (!editor.open || !context) { toast('Choose the order and take the photo again. No draft was available.'); return; }
      await addPhotoFiles(recovered); await persist();
    } catch (error) { toast(error.message); }
    finally { recovering = false; }
  }
  window.DispatchEditor = {
    persist,
    async restore() {
      if (restoreFor === staff.id) return;
      restoreFor = staff.id;
      try {
        const saved = await native.loadDraft(staff.id);
        if (saved?.context && saved.draft && Array.isArray(saved.files)) {
          const { record, action, sourceOrder } = saved.context;
          if (!record && !sourceOrder) throw Error('Draft has no selected order.');
          if (saved.draft.kind !== tab) setTab(saved.draft.kind);
          openEditor(record, action, sourceOrder);
          draft = saved.draft;
          for (const [name, value] of Object.entries(saved.values || {})) if (form.elements[name]) form.elements[name].value = value;
          files = saved.files.map(f => ({ ...f, url: URL.createObjectURL(f.file) }));
          renderFiles(); toast('Your unsaved draft has been restored.');
        }
      } catch { await native.clearDraft().catch(() => {}); toast('The previous draft could not be restored. Please select the order again.'); }
      await recover();
    }
  };
  window.addEventListener('dispatch-recover-camera', recover);
  async function pick(mode) {
    if (picking || processingPhotos || busy) return;
    if (files.length >= 4) { $('formError').textContent = 'Up to 4 photos per upload.'; return; }
    picking = true; $('save').disabled = true;
    try {
      await persist();
      const incoming = mode === 'camera' ? await native.takePhoto() : await native.choosePhotos(4 - files.length);
      await addPhotoFiles(incoming); await persist();
    } catch (error) { if (!/cancel/i.test(error.message)) $('formError').textContent = error.message || 'Could not open the camera. Try Choose photos.'; }
    finally { picking = false; $('save').disabled = false; }
  }
  for (const id of ['camera', 'gallery']) {
    const input = $(id), label = input.closest('label');
    label.setAttribute('role', 'button'); label.tabIndex = 0;
    label.onclick = event => { event.preventDefault(); pick(id); };
    label.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(id); } };
  }

  const viewer = document.createElement('dialog'); viewer.className = 'native-viewer'; viewer.id = 'nativeViewer';
  const close = document.createElement('button'); close.textContent = 'Close photo'; close.className = 'secondary'; close.onclick = () => viewer.close();
  const fullPhoto = document.createElement('img'); fullPhoto.alt = 'Shipment photo proof';
  viewer.append(close, fullPhoto); document.body.append(viewer);
  $('detailBody').addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || !link.href.startsWith('blob:')) return;
    event.preventDefault(); fullPhoto.src = link.href; viewer.showModal();
  });
  $('details').addEventListener('close', () => { viewer.close(); fullPhoto.removeAttribute('src'); });
  window.addEventListener('dispatch-back', () => {
    if (busy || processingPhotos || picking) { toast('Please wait for the photo or upload to finish.'); return; }
    const dialogs = [...document.querySelectorAll('dialog[open]')];
    const active = dialogs[dialogs.length - 1];
    if (active === editor) discard();
    else if (active) active.close();
    else native.minimize();
  });
  $('logout').addEventListener('click', () => { restoreFor = null; });
  const connection = () => { $('nativeOffline').hidden = navigator.onLine; };
  window.addEventListener('online', connection); window.addEventListener('offline', connection); connection();
  native.markReady();
}

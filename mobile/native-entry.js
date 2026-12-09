import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { createDraftStore } from './draft-store.js';

if (Capacitor.isNativePlatform()) {
  const vault = registerPlugin('DispatchSession');
  const drafts = createDraftStore();
  const recovered = [];
  let ready;
  const readyPromise = new Promise(resolve => { ready = resolve; });
  const photoOptions = { quality: 95, width: 2400, height: 2400, correctOrientation: true, saveToGallery: false };
  async function photoFiles(result) {
    const photos = result.photos || (result.webPath ? [result] : []);
    const files = [];
    for (const [index, photo] of photos.entries()) {
      if (!photo.webPath) throw Error('The selected photo could not be opened. Choose it again.');
      const response = await fetch(photo.webPath);
      if (!response.ok) throw Error('The photo could not be opened. Choose it again.');
      const blob = await response.blob();
      const mime = blob.type.startsWith('image/') ? blob.type : 'image/jpeg';
      files.push(new File([blob], 'dispatch-' + Date.now() + '-' + index + '.jpg', { type: mime }));
    }
    return files;
  }
  window.DispatchNative = {
    ready: readyPromise,
    markReady: ready,
    async restoreSession() {
      try {
        const { value } = await vault.getSession();
        const session = value ? JSON.parse(value) : null;
        if (session && /^[a-f0-9]{64}$/.test(session.access_token) && session.expires_at * 1000 > Date.now()) return session;
      } catch { /* An expired or unavailable device key requires a fresh login. */ }
      await vault.clearSession();
      return null;
    },
    async saveSession(session) {
      if (session) await vault.setSession({ value: JSON.stringify(session) });
      else { await vault.clearSession(); await drafts.clear(); }
    },
    saveDraft: value => drafts.save(value),
    loadDraft: ownerId => drafts.load(ownerId),
    clearDraft: () => drafts.clear(),
    async takePhoto() {
      return photoFiles(await Camera.getPhoto({ ...photoOptions, source: CameraSource.Camera, resultType: CameraResultType.Uri }));
    },
    async choosePhotos(limit) {
      return photoFiles(await Camera.pickImages({ ...photoOptions, limit }));
    },
    async recoverPhoto() {
      const result = recovered.shift();
      return result ? photoFiles(result) : [];
    },
    minimize: () => App.minimizeApp()
  };
  App.addListener('appRestoredResult', event => {
    if (event.pluginId === 'Camera' && event.success && event.data) {
      recovered.push(event.data);
      window.dispatchEvent(new Event('dispatch-recover-camera'));
    }
  });
  App.addListener('backButton', () => window.dispatchEvent(new Event('dispatch-back')));
  App.addListener('pause', () => window.DispatchEditor?.persist().catch(() => {}));
}

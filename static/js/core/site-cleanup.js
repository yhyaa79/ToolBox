// Retire the removed worker and its program caches; leave notes and other site data intact.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then(registrations => Promise.all(
    registrations.filter(registration => [registration.active, registration.waiting, registration.installing]
      .some(worker => worker && new URL(worker.scriptURL).origin === location.origin && new URL(worker.scriptURL).pathname === '/sw.js'))
      .map(registration => registration.unregister())
  )).catch(() => {});
}
if ('caches' in window) {
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('tbox-offline-')).map(key => caches.delete(key)))).catch(() => {});
}

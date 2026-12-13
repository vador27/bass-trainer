export function setupOffline(status, notice, activate) {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  let pending;
  let applying = false;
  const unavailable = 'Mode hors ligne indisponible.';
  function updateNotice(registration) {
    pending = navigator.serviceWorker.controller ? registration.waiting : null;
    notice.hidden = !pending;
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (applying) location.reload();
  });
  activate.addEventListener('click', () => {
    if (!pending || applying) return;
    const confirmed = window.confirm('Recharger avec la nouvelle version ? Termine d’abord tes exercices en cours et applique tes modifications dans le Lab.');
    if (!confirmed) return;
    applying = true;
    activate.disabled = true;
    pending.postMessage('activate-update');
    setTimeout(() => {
      if (applying) {
        applying = false;
        activate.disabled = false;
        status.textContent = 'Mise à jour prête. Ferme les autres onglets Bass Trainer et réessaie.';
      }
    }, 8000);
  });
  navigator.serviceWorker.register('./sw.js').then(registration => {
    const watch = worker => worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !registration.active) status.textContent = unavailable;
      if (worker.state === 'installed') updateNotice(registration);
    });
    updateNotice(registration);
    watch(registration.installing);
    registration.addEventListener('updatefound', () => watch(registration.installing));
    window.addEventListener('focus', () => registration.update().catch(() => {}));
    return navigator.serviceWorker.ready;
  }).then(() => { status.textContent = 'Prêt hors ligne.'; })
    .catch(() => { status.textContent = unavailable; });
}

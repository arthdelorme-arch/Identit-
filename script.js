(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const modal = $('#modal');
  const modalTitle = $('#modal-title');
  const modalContent = $('#modal-content');
  const cardFile = $('#card-file');
  const savedCards = $('#saved-cards');
  const status = $('#card-status');
  let stream = null;
  let scanFrame = 0;
  let objectUrls = [];
  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open('identite-maquette', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('cartes', {keyPath: 'id'});
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  function transact(mode, operation) {
    return database.then(db => new Promise((resolve, reject) => {
      const tx = db.transaction('cartes', mode);
      let result;
      try { result = operation(tx.objectStore('cartes')); } catch (error) { reject(error); return; }
      tx.oncomplete = () => resolve(result?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('Opération annulée'));
    }));
  }
  function showMessage(title, text) {
    stopCamera();
    modalTitle.textContent = title;
    modalContent.replaceChildren();
    const p = document.createElement('p'); p.textContent = text; modalContent.append(p);
    if (!modal.open) modal.showModal();
  }
  function stopCamera() {
    if (scanFrame) cancelAnimationFrame(scanFrame);
    scanFrame = 0;
    if (stream) { stream.getTracks().forEach(track => track.stop()); stream = null; }
  }
  modal.addEventListener('close', stopCamera);
  $('#close-modal').addEventListener('click', () => modal.close());
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  document.querySelectorAll('[data-panel]').forEach(button => button.addEventListener('click', () => {
    const content = {
      documents: ['Documents', 'Les cartes ajoutées sur cet appareil apparaissent sur la page d’accueil.'],
      notifications: ['Notifications', 'Aucune notification pour le moment.'],
      profil: ['Profil', 'Cette maquette fonctionne localement. Aucun compte n’est connecté.']
    };
    showMessage(...content[button.dataset.panel]);
  }));
  async function renderCards() {
    objectUrls.forEach(URL.revokeObjectURL); objectUrls = [];
    savedCards.replaceChildren();
    try {
      const cards = await transact('readonly', store => store.getAll());
      cards.sort((a,b) => b.created - a.created);
      for (const card of cards) {
        const article = document.createElement('article'); article.className = 'stored-card';
        const image = document.createElement('img');
        image.alt = card.name ? `Carte ajoutée : ${card.name}` : 'Carte ajoutée';
        image.src = URL.createObjectURL(card.image); objectUrls.push(image.src);
        const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-card'; remove.textContent = 'Supprimer';
        remove.setAttribute('aria-label', `Supprimer ${card.name || 'la carte'}`);
        remove.addEventListener('click', async () => {
          if (!window.confirm('Supprimer cette carte enregistrée sur cet appareil ?')) return;
          try { await transact('readwrite', store => store.delete(card.id)); await renderCards(); status.textContent = 'Carte supprimée.'; }
          catch { showMessage('Suppression impossible', 'La carte n’a pas pu être supprimée.'); }
        });
        article.append(image, remove); savedCards.append(article);
      }
    } catch { status.textContent = 'Le stockage local est indisponible sur cet appareil.'; }
  }
  $('#add-card').addEventListener('click', () => cardFile.click());
  cardFile.addEventListener('change', async () => {
    const file = cardFile.files[0]; cardFile.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 12 * 1024 * 1024) {
      showMessage('Image non acceptée', 'Choisissez une image de 12 Mo maximum.'); return;
    }
    try {
      await transact('readwrite', store => store.add({id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`, image:file, name:file.name, created:Date.now()}));
      await renderCards(); status.textContent = 'Carte ajoutée sur cet appareil.';
    } catch { showMessage('Enregistrement impossible', 'Vérifiez que le stockage local est disponible, puis réessayez.'); }
  });
  $('#scan-button').addEventListener('click', async () => {
    stopCamera(); modalTitle.textContent = 'Scanner un code QR'; modalContent.replaceChildren();
    const p = document.createElement('p'); p.textContent = 'Placez le code dans le cadre. Le résultat reste sur cet appareil.'; modalContent.append(p);
    if (!modal.open) modal.showModal();
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) { p.textContent = 'La caméra nécessite une connexion HTTPS et un navigateur compatible.'; return; }
    if (!('BarcodeDetector' in window)) { p.textContent = 'La lecture de codes QR n’est pas disponible dans ce navigateur.'; return; }
    try {
      const formats = await BarcodeDetector.getSupportedFormats();
      if (!modal.open) return;
      if (!formats.includes('qr_code')) { p.textContent = 'La lecture de codes QR n’est pas disponible dans ce navigateur.'; return; }
      const detector = new BarcodeDetector({formats:['qr_code']});
      const newStream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if (!modal.open) { newStream.getTracks().forEach(track => track.stop()); return; }
      stream = newStream;
      const video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; modalContent.append(video); await video.play();
      const scan = async () => {
        if (!stream || !modal.open) return;
        try {
          const found = await detector.detect(video);
          if (found.length) { const value = found[0].rawValue; stopCamera(); video.remove(); p.textContent = 'Code détecté :'; const result = document.createElement('p'); result.className='scan-result'; result.textContent=value; modalContent.append(result); return; }
        } catch { /* The next frame may be readable. */ }
        if (stream && modal.open) scanFrame = requestAnimationFrame(scan);
      };
      scan();
    } catch { stopCamera(); p.textContent = 'Impossible d’accéder à la caméra. Vérifiez son autorisation dans les réglages du navigateur.'; }
  });
  const refreshReveal = $('#refresh-reveal');
  const refreshStatus = $('#refresh-status');
  const refreshScale = () => Math.min(window.innerWidth, 402) / 402;
  let pullStart = null;
  let pullDistance = 0;
  let pullActive = false;
  let refreshing = false;
  function setPullHeight(height) {
    refreshReveal.style.setProperty('--refresh-height', `${height}px`);
    refreshReveal.style.setProperty('--refresh-opacity', String(Math.min(1, height / 45)));
  }
  function refreshPage() {
    if (refreshing) return;
    refreshing = true;
    refreshReveal.classList.remove('is-dragging');
    refreshReveal.classList.add('is-loading');
    setPullHeight(144 * refreshScale());
    refreshStatus.textContent = 'Actualisation en cours.';
    window.setTimeout(() => window.location.reload(), 850);
  }
  $('#refresh-keyboard').addEventListener('click', refreshPage);
  document.addEventListener('touchstart', event => {
    if (refreshing || modal.open || event.touches.length !== 1 || window.scrollY > 0) { pullStart = null; return; }
    if (event.target.closest('.topbar, .scan-button, dialog')) { pullStart = null; return; }
    pullStart = {x:event.touches[0].clientX, y:event.touches[0].clientY};
    pullDistance = 0; pullActive = false;
  }, {passive:true});
  document.addEventListener('touchmove', event => {
    if (!pullStart || refreshing || event.touches.length !== 1) return;
    const dx = event.touches[0].clientX - pullStart.x;
    const dy = event.touches[0].clientY - pullStart.y;
    if (!pullActive && (dy <= 6 || Math.abs(dx) > Math.abs(dy) || window.scrollY > 0)) return;
    pullActive = true;
    if (event.cancelable) event.preventDefault();
    pullDistance = Math.max(0, Math.min(150 * refreshScale(), dy * .58));
    refreshReveal.classList.add('is-dragging');
    setPullHeight(pullDistance);
  }, {passive:false});
  function endPull() {
    pullStart = null;
    if (!pullActive) return;
    pullActive = false;
    refreshReveal.classList.remove('is-dragging');
    if (pullDistance >= 72 * refreshScale()) refreshPage();
    else setPullHeight(0);
    pullDistance = 0;
  }
  document.addEventListener('touchend', endPull, {passive:true});
  document.addEventListener('touchcancel', () => { pullStart = null; pullActive = false; pullDistance = 0; refreshReveal.classList.remove('is-dragging'); setPullHeight(0); }, {passive:true});
  renderCards();
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { status.textContent = 'Le mode hors ligne n’a pas pu être activé.'; }));
  }
})();

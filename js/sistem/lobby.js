'use strict';

// === Lobby: Jurnal Cerita & Pengaturan ===
(function setupLobby() {
  const $ = (id) => document.getElementById(id);

  if (!hasSave()) {
    $('btn-continue').classList.add('disabled');
    $('btn-continue').setAttribute('aria-disabled', 'true');
    $('btn-continue').onclick = () => SFX.unlock();
  }

  $('btn-lobby-journal').onclick = () => {
    SFX.unlock();
    toggleModal('journal-modal', true);
    // Sebelum game dimuat, tampilkan catatan dari save
    let clues = Story.clues;
    try { clues = JSON.parse(localStorage.getItem(SAVE_KEY)).clues || clues; } catch (_) {}
    const wrap = $('journal-content');
    wrap.innerHTML = '';
    clues.forEach(text => {
      const div = document.createElement('div');
      div.className = 'journal-entry done';
      div.textContent = `• ${text}`;
      wrap.appendChild(div);
    });
  };

  $('btn-settings').onclick = () => { SFX.unlock(); toggleModal('settings-modal', true); };
  $('btn-close-settings').onclick = () => toggleModal('settings-modal', false);

  // Pakai tombol SFX di HUD supaya labelnya selalu sama
  $('btn-set-sfx').onclick = () => {
    $('btn-mute').click();
    $('btn-set-sfx').textContent = $('btn-mute').textContent.replace('SFX', 'SUARA');
  };
  $('btn-set-full').onclick = () => $('btn-fullscreen').click();

  // Ketuk dua kali supaya save tidak terhapus tanpa sengaja
  let armed = false;
  $('btn-set-reset').onclick = () => {
    if (!armed) { armed = true; $('btn-set-reset').textContent = 'KETUK LAGI UNTUK MENGHAPUS'; return; }
    try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
    location.reload();
  };

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') toggleModal('settings-modal', false);
  });
})();

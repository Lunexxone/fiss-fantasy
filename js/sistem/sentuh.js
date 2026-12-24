'use strict';

// Kontrol HP: joystick kiri + tombol aksi kanan. Hanya tampil di layar sentuh.
const touchUI = document.getElementById('touch-ui');
const joyBase = document.getElementById('joy-base');
const joyKnob = document.getElementById('joy-knob');
let joyId = null;
const JOY_R = 52;

function joyUpdate(e) {
  const r = joyBase.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const d = Math.hypot(dx, dy);
  if (d > JOY_R) { dx = dx / d * JOY_R; dy = dy / d * JOY_R; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  touchMove.x = dx / JOY_R;
  touchMove.z = dy / JOY_R; // layar atas = W (z negatif), sama seperti keyboard
}

function joyReset() {
  joyId = null;
  touchMove.x = 0; touchMove.z = 0;
  joyKnob.style.transform = 'translate(0, 0)';
}

joyBase.addEventListener('pointerdown', (e) => {
  SFX.unlock();
  joyId = e.pointerId;
  joyBase.setPointerCapture(e.pointerId);
  joyUpdate(e);
  e.preventDefault();
});
joyBase.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyUpdate(e); });
['pointerup', 'pointercancel'].forEach(t => joyBase.addEventListener(t, (e) => { if (e.pointerId === joyId) joyReset(); }));
window.addEventListener('blur', joyReset);

// Tebas: bidik musuh terdekat (jarak <= 6), kalau tidak ada tebas ke arah hadap
function aimForTouch() {
  let best = null, bd = 6;
  for (const e of enemies) {
    const d = Math.hypot(e.x - player.x, e.z - player.z);
    if (d < bd) { bd = d; best = e; }
  }
  if (best) mouseWorld.set(best.x, 0, best.z);
  else mouseWorld.set(player.x + Math.sin(player.rotY) * 3, 0, player.z + Math.cos(player.rotY) * 3);
}

function bindBtn(id, fn, repeat = false) {
  const el = document.getElementById(id);
  let timer = null;
  const run = () => { if (gameState === 'playing' && !LF_Transisi_aktif() && !LF_Karakter_terkunci()) fn(); };
  el.addEventListener('pointerdown', (e) => {
    SFX.unlock();
    e.preventDefault();
    run();
    if (repeat) timer = setInterval(run, 120); // tahan untuk kombo
  });
  const stop = () => { clearInterval(timer); timer = null; };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => el.addEventListener(t, stop));
}

bindBtn('tb-attack', () => { aimForTouch(); performPlayerAttack(); }, true);
bindBtn('tb-dodge', performDodge);
bindBtn('tb-interact', tryInteract);
bindBtn('tb-potion', usePotion);

// Sembunyikan kontrol saat dialog, menu, atau layar judul; ubah label tombol E
(function syncTouchUI() {
  const hidden = gameState !== 'playing' || Dialogue.active || modalOpen() || LF_Transisi_aktif();
  touchUI.classList.toggle('off', hidden);
  if (!hidden) {
    const t = getNearestInteractable();
    document.querySelector('#tb-interact small').textContent = !t ? 'Aksi' : (t.type === 'npc' ? 'Bicara' : t.type === 'altar' ? 'Altar' : 'Istirahat');
    document.getElementById('tb-interact').classList.toggle('ready', !!t);
  }
  requestAnimationFrame(syncTouchUI);
})();

// Tombol layar penuh
(function setupFullscreen() {
  const btn = document.getElementById('btn-fullscreen');
  const root = document.documentElement;
  const enter = root.requestFullscreen || root.webkitRequestFullscreen;
  const leave = document.exitFullscreen || document.webkitExitFullscreen;
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

  btn.addEventListener('click', async () => {
    if (!enter) { toast('Browser ini tidak mendukung layar penuh. Coba "Tambahkan ke Layar Utama".'); return; }
    try {
      if (isFull()) await leave.call(document);
      else await enter.call(root);
    } catch (_) {
      toast('Layar penuh ditolak browser.');
    }
  });

  const sync = () => {
    btn.textContent = isFull() ? '✕' : '⛶';
    btn.setAttribute('aria-label', isFull() ? 'Keluar layar penuh' : 'Layar penuh');
  };
  document.addEventListener('fullscreenchange', sync);
  document.addEventListener('webkitfullscreenchange', sync);
})();

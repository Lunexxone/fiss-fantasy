'use strict';

// === 8. UI, HUD & Partikel Screen-Space ===
const toastWrap = document.getElementById('toast-wrap');
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  toastWrap.appendChild(el);
  setTimeout(() => el.remove(), 2900);
}

function updateHUD() {
  const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
  const stPct = Math.max(0, (player.st / player.maxSt) * 100);
  document.getElementById('hp-fill').style.width = `${hpPct}%`;
  const hpTrail = document.getElementById('hp-trail');
  if (hpTrail) hpTrail.style.width = `${hpPct}%`;
  document.getElementById('hp-text').textContent = `${Math.round(player.hp)}/${player.maxHp}`;
  document.getElementById('st-fill').style.width = `${stPct}%`;
  document.getElementById('st-text').textContent = `${Math.round(player.st)}/${player.maxSt}`;
  document.getElementById('hud-stats').classList.toggle('low-hp', hpPct <= 30);

  const qpCount = document.getElementById('quick-potion-count');
  if (qpCount) qpCount.textContent = player.inv.potion;
  const qpBtn = document.getElementById('btn-quick-potion');
  if (qpBtn) qpBtn.classList.toggle('empty', player.inv.potion <= 0);

  const invStrip = document.getElementById('inv-strip');
  const invHtml = `
    <span class="inv-chip" title="Kayu"><span class="swatch" style="background:#9c6a3c"></span>${player.inv.wood}</span>
    <span class="inv-chip" title="Balok Besi"><span class="swatch" style="background:#c2cbd9"></span>${player.inv.iron}</span>
    <span class="inv-chip" title="Inti Bara"><span class="swatch" style="background:#ff7b29"></span>${player.inv.ember}</span>
    <span class="inv-chip" title="Balok Inti"><span class="swatch" style="background:#58e6ff"></span>${player.inv.core}</span>
    <span class="inv-chip" title="Ransum (Api Unggun)"><span class="swatch" style="background:#eb9d3d"></span>Ransum ${player.inv.ration}</span>
  `;
  // Hanya tulis ulang DOM kalau isinya berubah
  if (invStrip.dataset.isi !== invHtml) {
    invStrip.dataset.isi = invHtml;
    invStrip.innerHTML = invHtml;
  }
}

// Live Minimap Renderer
const minimapCanvas = document.getElementById('minimap-canvas');
const mmCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

function drawMinimap() {
  if (!mmCtx || typeof WORLD_HALF === 'undefined') return;
  const w = minimapCanvas.width;
  const h = minimapCanvas.height;
  const jangkau = LF_Dunia_jangkauanPeta();
  const toX = (wx) => ((wx + jangkau) / (jangkau * 2)) * w;
  const toY = (wz) => ((wz + jangkau) / (jangkau * 2)) * h;

  // Latar rumput Lembah Balok
  mmCtx.fillStyle = jangkau > WORLD_HALF ? '#1d2b3a' : '#2d4d2a';
  mmCtx.fillRect(0, 0, w, h);
  mmCtx.fillStyle = '#2d4d2a';
  mmCtx.fillRect(toX(-WORLD_HALF), toY(-WORLD_HALF), toX(WORLD_HALF) - toX(-WORLD_HALF), toY(WORLD_HALF) - toY(-WORLD_HALF));
  LF_Dunia_gambarPeta(mmCtx, toX, toY);

  // Bingkai tebing luar
  mmCtx.strokeStyle = '#5f687a';
  mmCtx.lineWidth = 4;
  mmCtx.strokeRect(2, 2, w - 4, h - 4);

  // Jalan batu utama
  mmCtx.strokeStyle = '#8b92a1';
  mmCtx.lineWidth = 3;
  mmCtx.beginPath();
  mmCtx.moveTo(toX(0), toY(-22));
  mmCtx.lineTo(toX(0), toY(24));
  mmCtx.moveTo(toX(-25), toY(4));
  mmCtx.lineTo(toX(25), toY(4));
  mmCtx.moveTo(toX(-19), toY(-3));
  mmCtx.lineTo(toX(0), toY(-3));
  mmCtx.moveTo(toX(2), toY(12.5));
  mmCtx.lineTo(toX(14), toY(12.5));
  mmCtx.moveTo(toX(18.5), toY(-16));
  mmCtx.lineTo(toX(18.5), toY(4));
  mmCtx.stroke();

  // Danau Tenggara
  mmCtx.fillStyle = '#3b8ec2';
  mmCtx.fillRect(toX(11.5), toY(13.8), toX(25.5) - toX(11.5), toY(23.2) - toY(13.8));

  // Altar Utara
  mmCtx.fillStyle = '#4e5870';
  mmCtx.fillRect(toX(-9.7), toY(-20.7), toX(9.7) - toX(-9.7), toY(-6.2) - toY(-20.7));
  mmCtx.strokeStyle = '#58e6ff';
  mmCtx.lineWidth = 1.5;
  mmCtx.strokeRect(toX(-3.2), toY(-16.5), toX(3.2) - toX(-3.2), toY(-10.5) - toY(-16.5));

  // Menara pengawas selatan-barat
  mmCtx.fillStyle = '#a84336';
  mmCtx.fillRect(toX(-15.5), toY(18.5), 6, 6);

  // Api Unggun
  mmCtx.fillStyle = '#ff9436';
  campfires.forEach(cf => {
    mmCtx.beginPath();
    mmCtx.arc(toX(cf.x), toY(cf.z), 3, 0, Math.PI * 2);
    mmCtx.fill();
  });

  // Rune aktif (berkedip)
  const pulse = 3 + Math.sin(performance.now() * 0.008) * 1.4;
  if (typeof runeObjs !== 'undefined') {
    runeObjs.forEach(r => {
      if (r.taken) return;
      mmCtx.fillStyle = '#' + r.color.toString(16).padStart(6, '0');
      mmCtx.beginPath();
      mmCtx.arc(toX(r.x), toY(r.z), pulse, 0, Math.PI * 2);
      mmCtx.fill();
    });
  }

  // NPC (titik emas)
  mmCtx.fillStyle = '#ffe066';
  npcs.forEach(n => {
    mmCtx.fillRect(toX(n.x) - 2.5, toY(n.z) - 2.5, 5, 5);
  });

  // Musuh & Bos (titik merah)
  enemies.forEach(e => {
    mmCtx.fillStyle = e.type === 'boss' ? '#ff2e55' : '#ff5e5e';
    const r = e.type === 'boss' ? 4.5 : 2.6;
    mmCtx.beginPath();
    mmCtx.arc(toX(e.x), toY(e.z), r, 0, Math.PI * 2);
    mmCtx.fill();
  });

  // Posisi & arah pemain (panah putih-sian)
  const px = toX(player.x);
  const py = toY(player.z);
  mmCtx.save();
  mmCtx.translate(px, py);
  mmCtx.rotate(-player.rotY + Math.PI);
  mmCtx.fillStyle = '#ffffff';
  mmCtx.strokeStyle = '#0a0c12';
  mmCtx.lineWidth = 1.5;
  mmCtx.beginPath();
  mmCtx.moveTo(0, -5);
  mmCtx.lineTo(4, 4);
  mmCtx.lineTo(0, 2);
  mmCtx.lineTo(-4, 4);
  mmCtx.closePath();
  mmCtx.fill();
  mmCtx.stroke();
  mmCtx.restore();
}

// NPC World Name Tags
const npcTags = npcs.map(n => {
  const el = document.createElement('div');
  el.className = 'npc-tag';
  el.textContent = n.name;
  document.getElementById('world-fx').appendChild(el);
  return { npc: n, el };
});

function projectToScreen(x, y, z) {
  const v = new THREE.Vector3(x, y, z).project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * window.innerWidth,
    y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    visible: v.z >= -1 && v.z <= 1
  };
}

function modalOpen() {
  return document.getElementById('craft-modal').classList.contains('show')
    || document.getElementById('journal-modal').classList.contains('show')
    || document.getElementById('end-modal').classList.contains('show');
}

function toggleModal(id, open) {
  const el = document.getElementById(id);
  const show = open !== undefined ? open : !el.classList.contains('show');
  if (show) {
    if (id === 'craft-modal') renderCraftModal();
    if (id === 'journal-modal') renderJournalModal();
    el.classList.add('show');
  } else {
    el.classList.remove('show');
  }
}

function showEndModal(victory) {
  const m = document.getElementById('end-modal');
  const t = document.getElementById('end-title');
  const d = document.getElementById('end-desc');
  const resp = document.getElementById('btn-respawn');
  if (victory) {
    t.textContent = 'SUAR ANOMALI PULIH!';
    t.style.color = '#58e6ff';
    d.textContent = 'Golem Anomali hancur menjadi ribuan serpihan kubus. Langit Lembah Balok kembali cerah dan sinyal penyelamat mulai mengudara!';
    resp.textContent = 'JELAJAH BEBAS';
  } else {
    t.textContent = 'RAKA GUGUR';
    t.style.color = '#ff6b6b';
    d.textContent = 'Kegelapan menyelimuti lembah... Bangkit kembali di api unggun terakhir untuk melanjutkan perjuangan.';
    resp.textContent = 'BANGKIT DI API UNGGUN';
  }
  m.classList.add('show');
}

// Input Handling
const keys = new Set();
let gameState = 'title'; // 'title' | 'playing' | 'gameover'

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  SFX.unlock();
  if (LF_Transisi_aktif()) return;

  if (k === 'escape') {
    toggleModal('craft-modal', false);
    toggleModal('journal-modal', false);
    return;
  }

  if (Dialogue.active) {
    if (k === ' ' || k === 'enter') Dialogue.advance();
    if (['1', '2', '3'].includes(k)) {
      const btns = dlgChoices.querySelectorAll('button');
      const idx = parseInt(k, 10) - 1;
      if (btns[idx]) btns[idx].click();
    }
    return;
  }

  if (gameState !== 'playing') return;
  if (LF_Karakter_terkunci() && k !== 'j') { keys.add(k); return; }

  if (k === ' ') performDodge();
  if (k === 'f' || k === 'z') performPlayerAttack();
  if (k === 'e') tryInteract();
  if (k === 'r') usePotion();
  if (k === 'c') toggleModal('craft-modal');
  if (k === 'j') toggleModal('journal-modal');
  keys.add(k);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

// Geser mouse (tahan) atau jari di layar untuk memutar kamera
let lookId = null, lookX = 0, lookY = 0;
let jenisPointer = 'mouse';
const mouseTerkunci = () => document.pointerLockElement === canvas;
const kameraBolehDiputar = () => gameState === 'playing' && (!Dialogue.active || LF_Dunia_kameraBebas()) && !modalOpen();

function putarKamera(dx, dy) {
  if (!kameraBolehDiputar()) return;
  camYaw -= dx * 0.004;
  camPitch = Math.max(-1.6, Math.min(3.2, camPitch + dy * 0.012)); // mouse turun = lihat dari atas
  LF_Dunia_state.yawTujuan = null;
}

// Mode mouse: kursor dikunci, kamera ikut gerakan mouse tanpa perlu ditahan
document.addEventListener('mousemove', (e) => {
  if (mouseTerkunci()) putarKamera(e.movementX, e.movementY);
});

// Kursor dilepas saat dialog / menu muncul supaya tombolnya bisa diklik
function LF_Mouse_frame() {
  if (mouseTerkunci() && (gameState !== 'playing' || Dialogue.active || modalOpen())) document.exitPointerLock();
}

canvas.addEventListener('pointerdown', (e) => {
  jenisPointer = e.pointerType;
  if (lookId !== null || mouseTerkunci()) return;
  lookId = e.pointerId;
  lookX = e.clientX;
  lookY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookId || mouseTerkunci()) return;
  putarKamera((e.clientX - lookX) * 1.5, e.clientY - lookY);
  lookX = e.clientX;
  lookY = e.clientY;
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t =>
  canvas.addEventListener(t, (e) => { if (e.pointerId === lookId) lookId = null; }));

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || LF_Transisi_aktif()) return;
  SFX.unlock();
  if (gameState !== 'playing' || Dialogue.active || modalOpen()) return;
  // Klik pertama hanya mengunci mouse; klik berikutnya menebas
  if (jenisPointer === 'mouse' && !mouseTerkunci() && canvas.requestPointerLock) {
    const janji = canvas.requestPointerLock();
    if (janji) janji.catch(() => {}); // ditolak browser: geser sambil ditahan tetap bisa
    return;
  }
  if (!LF_Karakter_terkunci()) performPlayerAttack();
});

// Buttons
document.getElementById('btn-start').onclick = () => {
  SFX.unlock();
  document.getElementById('title-screen').style.display = 'none';
  // gameState tetap 'title' selama video, jadi dunia belum berjalan
  LF_VideoIntro_putar(() => {
    SFX.chime();
    gameState = 'playing';
    showChapterBanner('BABAK 1', 'ASAP DI LEMBAH');
    LF_Cerita_Intro.mulai();
  });
};

const btnCont = document.getElementById('btn-continue');
if (hasSave()) {
  btnCont.style.display = 'inline-block';
  btnCont.onclick = () => {
    SFX.unlock();
    SFX.chime();
    loadSave();
    document.getElementById('title-screen').style.display = 'none';
    gameState = 'playing';
    LF_Cerita_Intro.lanjutkan();
    toast('Save game berhasil dimuat!');
  };
}

document.getElementById('btn-craft').onclick = () => toggleModal('craft-modal');
document.getElementById('btn-close-craft').onclick = () => toggleModal('craft-modal', false);
document.getElementById('btn-journal').onclick = () => toggleModal('journal-modal');
document.getElementById('btn-close-journal').onclick = () => toggleModal('journal-modal', false);
const btnQuickPotion = document.getElementById('btn-quick-potion');
if (btnQuickPotion) btnQuickPotion.onclick = () => { SFX.unlock(); if (!LF_Karakter_terkunci()) usePotion(); };
document.getElementById('btn-mute').onclick = (e) => {
  const m = SFX.toggleMute();
  e.target.textContent = m ? 'SFX: OFF' : 'SFX: ON';
};
document.getElementById('btn-respawn').onclick = () => {
  document.getElementById('end-modal').classList.remove('show');
  if (Story.bossDefeated && player.hp > 0) {
    gameState = 'playing';
    return;
  }
  player.hp = player.maxHp;
  player.st = player.maxSt;
  const wilayah = LF_Dunia_bangkit();
  player.invuln = 1.5;
  gameState = 'playing';
  updateHUD();
  toast(wilayah.area ? `Bangkit di gerbang ${wilayah.nama}.` : 'Bangkit di Api Unggun Kamp!');
};
document.getElementById('btn-restart-all').onclick = () => {
  try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
  location.reload();
};

function usePotion() {
  if (player.inv.potion <= 0) {
    toast('Ramuan habis! Rakit di Meja Rakit [C].');
    return;
  }
  if (player.hp >= player.maxHp) {
    toast('HP sudah penuh.');
    return;
  }
  player.inv.potion--;
  player.hp = Math.min(player.maxHp, player.hp + 50);
  SFX.pickup();
  spawnDamageText(player.x, 2.0, player.z, '+50 HP', '#47c28e', true);
  spawnVoxelBurst(player.x, 0.9, player.z, 0x47c28e, 10, 4.0, 0.2);
  updateHUD();
}

function getNearestInteractable() {
  if (nearAltar()) return { type: 'altar', obj: null, label: '[E] Nyalakan Altar Bos' };
  const dunia = LF_Dunia_interaksi();
  if (dunia) return dunia;
  for (const n of npcs) {
    if (Math.hypot(n.x - player.x, n.z - player.z) < 2.8) {
      return { type: 'npc', obj: n, label: `[E] Bicara dengan ${n.name}` };
    }
  }
  for (const cf of campfires) {
    if (Math.hypot(cf.x - player.x, cf.z - player.z) < 2.6) {
      return { type: 'campfire', obj: cf, label: `[E] Istirahat & Simpan (${cf.name})` };
    }
  }
  return null;
}

function tryInteract() {
  const target = getNearestInteractable();
  if (!target) return;
  if (target.type === 'npc') interactNPC(target.obj);
  else if (target.type === 'altar') activateAltar();
  else if (target.type === 'lf_dunia') target.aksi();
  else restAtCampfire(target.obj);
}

// Diisi joystick layar sentuh (js/sistem/sentuh.js)
const touchMove = { x: 0, z: 0 };

function getMoveInputVector() {
  let ix = 0, iz = 0;
  if (keys.has('w') || keys.has('arrowup')) iz -= 1;
  if (keys.has('s') || keys.has('arrowdown')) iz += 1;
  if (keys.has('a')) ix -= 1;
  if (keys.has('d')) ix += 1;
  ix += touchMove.x; iz += touchMove.z;
  if (Math.hypot(ix, iz) < 0.2) return { x: 0, z: 0, len: 0, mag: 0 };
  // Gerak relatif terhadap arah kamera
  const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
  const worldX = -fz * ix - fx * iz;
  const worldZ = fx * ix - fz * iz;
  const len = Math.hypot(worldX, worldZ) || 1;
  return { x: worldX / len, z: worldZ / len, len: 1, mag: Math.min(1, Math.hypot(ix, iz)) };
}

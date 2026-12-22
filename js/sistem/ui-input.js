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
  document.getElementById('hp-fill').style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  document.getElementById('hp-text').textContent = `${Math.round(player.hp)}/${player.maxHp}`;
  document.getElementById('st-fill').style.width = `${Math.max(0, (player.st / player.maxSt) * 100)}%`;
  document.getElementById('st-text').textContent = `${Math.round(player.st)}/${player.maxSt}`;

  const invStrip = document.getElementById('inv-strip');
  invStrip.innerHTML = `
    <span class="inv-chip"><span class="swatch" style="background:#9c6a3c"></span>${player.inv.wood}</span>
    <span class="inv-chip"><span class="swatch" style="background:#c2cbd9"></span>${player.inv.iron}</span>
    <span class="inv-chip"><span class="swatch" style="background:#ff7b29"></span>${player.inv.ember}</span>
    <span class="inv-chip"><span class="swatch" style="background:#58e6ff"></span>${player.inv.core}</span>
    <span class="inv-chip" title="Ransum"><span class="swatch" style="background:#eb9d3d"></span>Ransum:${player.inv.ration}</span>
    <span class="inv-chip" title="Ramuan [R]"><span class="swatch" style="background:#e04f6b"></span>Ramuan:${player.inv.potion}</span>
  `;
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

canvas.addEventListener('mousemove', (e) => {
  mouseNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouseNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouseNDC, camera);
  raycaster.ray.intersectPlane(groundPlane, mouseWorld);
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  SFX.unlock();
  if (gameState === 'playing' && !Dialogue.active && !modalOpen()) {
    performPlayerAttack();
  }
});

// Buttons
document.getElementById('btn-start').onclick = () => {
  SFX.unlock();
  SFX.chime();
  document.getElementById('title-screen').style.display = 'none';
  gameState = 'playing';
  showChapterBanner('BABAK 1', 'ASAP DI LEMBAH');
  Dialogue.start([
    { speaker: 'RAKA', text: 'Ugh... kepalaku. Badai balok itu menjatuhkan seluruh menara pemancar lembah...' },
    { speaker: 'RAKA', text: 'Api unggun masih menyala di depan. Aku harus bicara dengan Tetua Bima di dekat kamp.' }
  ], () => {
    saveGame(true);
  }, { x: 1.5, z: 7.5, zoom: 11.2 });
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
    toast('Save game berhasil dimuat!');
  };
}

document.getElementById('btn-craft').onclick = () => toggleModal('craft-modal');
document.getElementById('btn-close-craft').onclick = () => toggleModal('craft-modal', false);
document.getElementById('btn-journal').onclick = () => toggleModal('journal-modal');
document.getElementById('btn-close-journal').onclick = () => toggleModal('journal-modal', false);
document.getElementById('btn-mute').onclick = (e) => {
  const m = SFX.toggleMute();
  e.target.textContent = m ? 'SFX: OFF' : 'SFX: ON';
};
document.getElementById('btn-respawn').onclick = () => {
  document.getElementById('end-modal').classList.remove('show');
  if (Story.bossDefeated) {
    gameState = 'playing';
    return;
  }
  player.hp = player.maxHp;
  player.st = player.maxSt;
  player.x = 0;
  player.z = 10.2;
  player.invuln = 1.5;
  gameState = 'playing';
  updateHUD();
  toast('Bangkit di Api Unggun Kamp!');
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
  else restAtCampfire(target.obj);
}

// Diisi joystick layar sentuh (js/sistem/sentuh.js)
const touchMove = { x: 0, z: 0 };

function getMoveInputVector() {
  let ix = 0, iz = 0;
  if (keys.has('w') || keys.has('arrowup')) iz -= 1;
  if (keys.has('s') || keys.has('arrowdown')) iz += 1;
  if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
  if (keys.has('d') || keys.has('arrowright')) ix += 1;
  ix += touchMove.x; iz += touchMove.z;
  if (Math.hypot(ix, iz) < 0.2) return { x: 0, z: 0, len: 0 };
  // Align movement to isometric camera diagonal (+X,+Z is bottom-right)
  const worldX = ix + iz;
  const worldZ = iz - ix;
  const len = Math.hypot(worldX, worldZ) || 1;
  return { x: worldX / len, z: worldZ / len, len: 1 };
}

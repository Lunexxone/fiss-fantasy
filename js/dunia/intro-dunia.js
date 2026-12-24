'use strict';

// Hook dunia untuk prolog: api unggun, indikator Raka, kamera bahu, tombol lewati, zona
const LF_Dunia_state = { fase: null, bara: -1, dekat: false, zona: null, yawTujuan: null, bicara: false };
const LF_Dunia_panah = new Set();
const LF_Dunia_DURASI_BARA = 2.8;

const LF_Dunia_indikator = document.createElement('div');
LF_Dunia_indikator.className = 'lf-dunia-indikator';
LF_Dunia_indikator.textContent = 'E / Bicara';
document.getElementById('world-fx').appendChild(LF_Dunia_indikator);

const LF_Dunia_tombolLewati = document.createElement('button');
LF_Dunia_tombolLewati.type = 'button';
LF_Dunia_tombolLewati.id = 'lf-dunia-lewati';
LF_Dunia_tombolLewati.className = 'voxel-btn secondary interactive';
LF_Dunia_tombolLewati.textContent = 'Lewati prolog [Esc]';
LF_Dunia_tombolLewati.onclick = () => {
  SFX.unlock();
  window.dispatchEvent(new CustomEvent('lf:intro_skip'));
};
document.getElementById('ui-layer').appendChild(LF_Dunia_tombolLewati);

function LF_Dunia_dalamProlog() {
  return !!LF_Dunia_state.fase && LF_Dunia_state.fase !== 'free_roam';
}

function LF_Dunia_bicaraRaka() {
  return Dialogue.active && !!Dialogue.current && Dialogue.current.speaker === RAKA_NPC;
}

// Kamera boleh diputar walau dialog prolog / Raka terbuka
function LF_Dunia_kameraBebas() {
  return LF_Dunia_dalamProlog() || LF_Dunia_bicaraRaka();
}

window.addEventListener('lf:intro_phase_changed', (e) => {
  LF_Dunia_state.fase = e.detail.phase;
  LF_Dunia_state.bara = e.detail.phase === 'intro_wake' ? 0 : -1;
  LF_Dunia_tombolLewati.classList.toggle('show', LF_Dunia_dalamProlog());
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') LF_Dunia_panah.add(e.key);
  if (e.key === 'Escape' && LF_Dunia_dalamProlog() && !modalOpen()) LF_Dunia_tombolLewati.click();
});
window.addEventListener('keyup', (e) => LF_Dunia_panah.delete(e.key));
window.addEventListener('blur', () => LF_Dunia_panah.clear());
canvas.addEventListener('pointerdown', () => { LF_Dunia_state.yawTujuan = null; });

function LF_Dunia_zonaDari(x, z) {
  if (z < -6 && Math.abs(x) < 10) return 'altar';
  if (x < -10) return 'barat';
  if (x > 10) return 'timur';
  if (z > 14) return 'selatan';
  return 'kamp';
}

function LF_Dunia_update(dt) {
  const s = LF_Dunia_state;
  if (gameState !== 'playing') {
    LF_Dunia_indikator.style.display = 'none';
    return;
  }

  // Api unggun kamp membesar lalu tenang (dipanggil setelah animasi api di main.js)
  if (s.bara >= 0) {
    s.bara += dt;
    const t = s.bara;
    const kuat = t < 1.2 ? t / 1.2 : Math.max(0, Math.min(1, (LF_Dunia_DURASI_BARA - t) / 1.2));
    const cf = campfires.find(c => c.id === 'camp_base');
    cf.mesh.userData.flame1.scale.multiplyScalar(1 + kuat * 1.1);
    cf.mesh.userData.flame2.scale.multiplyScalar(1 + kuat * 1.1);
    cf.mesh.userData.light.intensity += kuat * 2.5;
    if (Math.random() < kuat * 0.5) spawnVoxelBurst(cf.x, 0.9, cf.z, 0xffcf40, 1, 2.2, 0.14);
    if (t >= LF_Dunia_DURASI_BARA) {
      s.bara = -1;
      window.dispatchEvent(new CustomEvent('lf:checkpoint_ready'));
    }
  }

  // Indikator di atas Raka
  const raka = npcs.find(o => o.id === 'raka');
  const dekat = !LF_Dunia_dalamProlog() && Math.hypot(raka.x - player.x, raka.z - player.z) < 2.8;
  if (dekat !== s.dekat) {
    s.dekat = dekat;
    window.dispatchEvent(new CustomEvent('lf:raka_prompt_state', { detail: { near: dekat } }));
  }
  const p = projectToScreen(raka.x, 2.75, raka.z);
  LF_Dunia_indikator.style.display = dekat && p.visible && !Dialogue.active && !modalOpen() ? 'block' : 'none';
  LF_Dunia_indikator.style.left = `${p.x}px`;
  LF_Dunia_indikator.style.top = `${p.y}px`;

  // Transisi kamera bahu saat mulai berbicara dengan Raka
  const bicara = LF_Dunia_bicaraRaka();
  if (bicara && !s.bicara) {
    const hadap = Math.atan2(raka.x - player.x, raka.z - player.z);
    s.yawTujuan = hadap + 0.45; // dimiringkan supaya Raka tidak tertutup badan pemain
    player.rotY = player.targetRotY = hadap;
    player.moveX = player.moveZ = player.animBlend = 0;
    player.mesh.rotation.set(0, hadap, 0);
    player.mesh.visible = true;
  }
  s.bicara = bicara;

  // Saat dialog, main.js tidak membaca panah, jadi dibaca di sini
  if (Dialogue.active && LF_Dunia_kameraBebas() && !modalOpen()) {
    const arah = (LF_Dunia_panah.has('ArrowLeft') ? 1 : 0) - (LF_Dunia_panah.has('ArrowRight') ? 1 : 0);
    if (arah) {
      camYaw += arah * 2.4 * dt;
      s.yawTujuan = null;
    }
  }
  if (s.yawTujuan !== null) {
    camYaw = lerpAngle(camYaw, s.yawTujuan, 1 - Math.exp(-5 * dt));
    const sisa = Math.atan2(Math.sin(s.yawTujuan - camYaw), Math.cos(s.yawTujuan - camYaw));
    if (Math.abs(sisa) < 0.01 || !bicara) s.yawTujuan = null;
  }

  // Stub lanjutan: belum ada pendengar
  const zona = LF_Dunia_zonaDari(player.x, player.z);
  if (zona !== s.zona) {
    s.zona = zona;
    window.dispatchEvent(new CustomEvent('lf:zone_enter', { detail: { zone: zona } }));
  }
}

'use strict';

// Kunci kontrol, pose bangun dengan pedang blok, dan Raka menoleh
const LF_Karakter_state = { locked: false, waktu: 0, rakaDekat: false };

function LF_Karakter_terkunci() {
  return LF_Karakter_state.locked;
}

window.addEventListener('lf:intro_control_lock', (e) => {
  const locked = e.detail.locked === true;
  const u = player.mesh.userData;
  LF_Karakter_state.locked = locked;
  LF_Karakter_state.waktu = 0;
  // main.js tidak mengatur ulang sumbu-sumbu ini, jadi dikembalikan di sini
  u.body.rotation.x = 0;
  u.armR.rotation.z = 0;
  if (locked) {
    player.moveX = player.moveZ = player.vx = player.vz = player.animBlend = 0;
  }
});

window.addEventListener('lf:raka_prompt_state', (e) => { LF_Karakter_state.rakaDekat = !!e.detail.near; });

function LF_Karakter_update(dt) {
  if (gameState !== 'playing') return;

  const raka = npcs.find(o => o.id === 'raka');
  const tuju = LF_Karakter_state.rakaDekat ? Math.atan2(player.x - raka.x, player.z - raka.z) : 1.1;
  raka.mesh.rotation.y = lerpAngle(raka.mesh.rotation.y, tuju, Math.min(1, dt * 5));

  if (!LF_Karakter_state.locked) return;
  LF_Karakter_state.waktu += dt;
  const t = Math.min(1, LF_Karakter_state.waktu / 1.8);
  const bangun = t * t * (3 - 2 * t);
  const u = player.mesh.userData;
  // Saat dialog terbuka main.js tidak memindahkan mesh, jadi ditempatkan di sini
  player.mesh.position.set(player.x, 0, player.z);
  player.mesh.rotation.set(0, player.rotY, 0);
  u.legL.rotation.x = u.legR.rotation.x = 0;
  u.body.position.y = 0.52 + 0.2 * bangun;
  u.body.rotation.x = 0.45 * (1 - bangun);
  u.body.rotation.y = 0;
  u.armR.rotation.set(-0.75 * bangun, 0, -0.1 * bangun);
  u.armL.rotation.x = -0.1;
}

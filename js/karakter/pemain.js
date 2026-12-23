'use strict';

// === 6. Entity & Combat AI ===
const player = {
  x: 0, z: 10.2, vx: 0, vz: 0, moveX: 0, moveZ: 0,
  rotY: Math.PI,
  targetRotY: Math.PI,
  hp: 100, maxHp: 100,
  st: 100, maxSt: 100,
  weaponLv: 1,
  armorLv: 0,
  inv: { wood: 2, iron: 1, ember: 0, core: 0, potion: 2, ration: 2 },
  attackCd: 0,
  attackTimer: 0,
  combo: 0,
  comboReset: 0,
  dodgeTimer: 0,
  dodgeCd: 0,
  dodgeDirX: 0, dodgeDirZ: -1,
  invuln: 0,
  hurtFlash: 0,
  animTime: 0,
  animBlend: 0,
  mesh: buildHeroVoxel()
};
scene.add(player.mesh);

const WEAPONS = {
  1: { name: 'Pedang Kayu Lv.1', dmg: 18, range: 2.55, arc: 1.5, col: 0xb88b58, em: 0x000000 },
  2: { name: 'Pedang Besi Lv.2', dmg: 28, range: 2.85, arc: 1.75, col: 0xd0d8e6, em: 0x223344 },
  3: { name: 'Pedang Kristal Lv.3', dmg: 42, range: 3.15, arc: 2.0, col: 0x58e6ff, em: 0x00b4d8 }
};

function syncWeaponVisual() {
  const w = WEAPONS[player.weaponLv];
  player.mesh.userData.bladeMat.color.setHex(w.col);
  player.mesh.userData.bladeMat.emissive.setHex(w.em);
  player.mesh.userData.bladeMat.emissiveIntensity = player.weaponLv === 3 ? 0.75 : 0.1;
  document.getElementById('weapon-label').textContent = w.name;
}

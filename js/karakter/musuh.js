'use strict';

function spawnEnemy(type, x, z) {
  const mesh = buildEnemyVoxel(type);
  mesh.position.set(x, 0, z);
  LF_Optimasi_karakter(mesh);
  scene.add(mesh);

  const hpEl = document.createElement('div');
  hpEl.className = 'enemy-hp';
  hpEl.innerHTML = '<div></div>';
  hpEl.style.display = 'none';
  document.getElementById('world-fx').appendChild(hpEl);

  const stats = type === 'rusher'
    ? { hp: 52, speed: 4.5, dmg: 12, radius: 0.65, range: 2.3 }
    : type === 'shooter'
    ? { hp: 72, speed: 2.4, dmg: 14, radius: 0.7, range: 9.5 }
    : { hp: 620, speed: 2.6, dmg: 22, radius: 1.45, range: 4.5 };

  const e = {
    type, x, z, vx: 0, vz: 0, rotY: 0,
    hp: stats.hp, maxHp: stats.hp, speed: stats.speed, dmg: stats.dmg, radius: stats.radius, range: stats.range,
    mesh, hpEl, hpFill: hpEl.firstElementChild,
    state: 'chase', stateTimer: 0.5 + Math.random() * 0.6,
    cd: 1.0, hurtFlash: 0, patternIdx: 0,
    chargeDirX: 0, chargeDirZ: 1,
    baseColor: mesh.userData.bodyMat.color.getHex()
  };
  enemies.push(e);
  return e;
}

// Posisi acak yang tidak menabrak objek, air, kamp, atau NPC
function randomSpot({ minX = -29, maxX = 29, minZ = -29, maxZ = 29, taken = [], gap = 3, campGap = 11 } = {}) {
  let x = 0, z = 0;
  for (let i = 0; i < 200; i++) {
    x = minX + Math.random() * (maxX - minX);
    z = minZ + Math.random() * (maxZ - minZ);
    const blocked = colliders.some(c => x > c.minX - 1 && x < c.maxX + 1 && z > c.minZ - 1 && z < c.maxZ + 1)
      || LF_Dunia_terkunci(x, z)
      || (x > 10.5 && x < 26.5 && z > 12.5 && z < 24.5) // danau
      || Math.hypot(x, z - 8) < campGap
      || Math.hypot(x - player.x, z - player.z) < 10
      || npcs.some(n => Math.hypot(x - n.x, z - n.z) < 5)
      || taken.some(p => Math.hypot(x - p.x, z - p.z) < gap);
    if (!blocked) break;
  }
  return { x, z };
}

function spawnGroup(type, count, area) {
  for (let i = 0; i < count; i++) {
    const p = randomSpot({ ...area, taken: enemies });
    spawnEnemy(type, p.x, p.z);
  }
}

const RUSHER_GOAL = 6;

function spawnChapter1Enemies() {
  if (enemies.some(e => e.type === 'rusher')) return;
  spawnGroup('rusher', 8, { minX: 7, maxX: 28, minZ: -14, maxZ: 11 });
}

function spawnChapter2Enemies() {
  if (enemies.some(e => e.type === 'shooter')) return;
  spawnGroup('shooter', 7);
  spawnGroup('rusher', 5);
}

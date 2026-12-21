'use strict';

function spawnEnemy(type, x, z) {
  const mesh = buildEnemyVoxel(type);
  mesh.position.set(x, 0, z);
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
    : { hp: 420, speed: 2.6, dmg: 22, radius: 1.45, range: 4.5 };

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

function spawnChapter1Enemies() {
  if (enemies.some(e => e.type === 'rusher')) return;
  spawnEnemy('rusher', 8.5, 4.0);
  spawnEnemy('rusher', 12.2, 6.2);
  spawnEnemy('rusher', 11.0, -0.5);
}

function spawnChapter2Enemies() {
  if (enemies.some(e => e.type === 'shooter')) return;
  spawnEnemy('shooter', -13.5, 4.5);
  spawnEnemy('shooter', -6.8, -6.5);
  spawnEnemy('shooter', 9.2, -6.2);
  spawnEnemy('rusher', -5.5, -1.5);
}

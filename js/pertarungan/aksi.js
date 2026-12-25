'use strict';

function resolveCollisions(ent, radius = 0.52) {
  LF_Dunia_jagaBatas(ent, radius);

  for (const c of colliders) {
    const cx = Math.max(c.minX, Math.min(ent.x, c.maxX));
    const cz = Math.max(c.minZ, Math.min(ent.z, c.maxZ));
    const dx = ent.x - cx;
    const dz = ent.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq === 0) {
        // Titik tengah sudah di dalam balok: keluarkan lewat sisi terdekat
        const sisi = [ent.x - c.minX, c.maxX - ent.x, ent.z - c.minZ, c.maxZ - ent.z];
        const i = sisi.indexOf(Math.min(...sisi));
        if (i === 0) ent.x = c.minX - radius;
        else if (i === 1) ent.x = c.maxX + radius;
        else if (i === 2) ent.z = c.minZ - radius;
        else ent.z = c.maxZ + radius;
        continue;
      }
      const dist = Math.sqrt(distSq);
      const push = radius - dist;
      ent.x += (dx / dist) * push;
      ent.z += (dz / dist) * push;
    }
  }
  for (const b of breakables) {
    if (!b.alive) continue;
    const dx = ent.x - b.x;
    const dz = ent.z - b.z;
    const minD = radius + 0.45;
    const distSq = dx * dx + dz * dz;
    if (distSq < minD * minD) {
      const dist = Math.sqrt(distSq) || 0.001;
      const push = minD - dist;
      ent.x += (dx / dist) * push;
      ent.z += (dz / dist) * push;
    }
  }
}

function performPlayerAttack() {
  if (Dialogue.active || modalOpen() || gameState !== 'playing') return;
  if (player.attackCd > 0 || player.dodgeTimer > 0) return;
  if (player.st < 8) return;

  player.st = Math.max(0, player.st - 8);
  player.attackCd = 0.28;
  player.attackTimer = 0.22;
  player.combo = (player.combo + 1) % 3;
  player.comboReset = 0.8;

  // Face mouse direction on attack
  const dxm = mouseWorld.x - player.x;
  const dzm = mouseWorld.z - player.z;
  if (dxm * dxm + dzm * dzm > 0.05) {
    player.rotY = Math.atan2(dxm, dzm);
  }

  const w = WEAPONS[player.weaponLv];
  const heavy = player.combo === 2;
  const dmg = Math.round(w.dmg * (heavy ? 1.35 : 1));
  SFX.swing(player.combo);

  // Slash trail cubes
  const dirX = Math.sin(player.rotY);
  const dirZ = Math.cos(player.rotY);
  for (let i = -2; i <= 2; i++) {
    const ang = player.rotY + i * 0.28;
    const px = player.x + Math.sin(ang) * (w.range * 0.72);
    const pz = player.z + Math.cos(ang) * (w.range * 0.72);
    spawnVoxelBurst(px, 0.9, pz, heavy ? 0xffe066 : (player.weaponLv === 3 ? 0x58e6ff : 0xffffff), 1, 1.4, 0.2);
  }

  // Check breakables
  for (const b of breakables) {
    if (!b.alive) continue;
    const bx = b.x - player.x;
    const bz = b.z - player.z;
    const dist = Math.hypot(bx, bz);
    if (dist < w.range + 0.5) {
      b.hp--;
      b.flash = 0.12;
      SFX.hit(false);
      spawnVoxelBurst(b.x, 0.5, b.z, 0x9c6a3c, 5, 4.5, 0.18);
      if (b.hp <= 0) {
        b.alive = false;
        scene.remove(b.mesh);
        SFX.shatter();
        spawnVoxelBurst(b.x, 0.5, b.z, 0x85562b, 14, 6.5, 0.24);
        spawnDrop(b.x, b.z, Math.random() < 0.5 ? 'wood' : 'iron', 2);
        if (Math.random() < 0.45) spawnDrop(b.x + 0.4, b.z, 'ration', 1);
      }
    }
  }

  // Check enemies
  let hitAny = false;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    const ex = e.x - player.x;
    const ez = e.z - player.z;
    const dist = Math.hypot(ex, ez);
    if (dist <= w.range + e.radius) {
      const dot = (ex * dirX + ez * dirZ) / (dist || 1);
      if (dot > Math.cos(w.arc * 0.55) || dist < 1.2) {
        hitAny = true;
        damageEnemy(e, dmg, dirX, dirZ, heavy);
      }
    }
  }
  if (hitAny) {
    hitStop = heavy ? 0.052 : 0.032;
    shakePower = Math.max(shakePower, heavy ? 0.42 : 0.22);
  }
}

function damageEnemy(e, dmg, kx, kz, heavy = false) {
  e.hp -= dmg;
  e.hurtFlash = 0.14;
  const knock = e.type === 'boss' ? 1.1 : (heavy ? 5.2 : 3.2);
  e.vx += kx * knock;
  e.vz += kz * knock;
  SFX.hit(heavy);
  spawnDamageText(e.x, e.type === 'boss' ? 3.8 : 1.9, e.z, heavy ? `${dmg}!` : `${dmg}`, heavy ? '#ffd166' : '#fff7e0', heavy);
  spawnVoxelBurst(e.x, 1.0, e.z, e.type === 'boss' ? 0x58e6ff : 0xff6b6b, heavy ? 9 : 5, 5.2, 0.2);

  if (e.hp <= 0) {
    killEnemy(e);
  }
}

function killEnemy(e) {
  const idx = enemies.indexOf(e);
  if (idx !== -1) enemies.splice(idx, 1);
  scene.remove(e.mesh);
  e.hpEl.remove();
  SFX.shatter();
  shakePower = Math.max(shakePower, e.type === 'boss' ? 0.9 : 0.45);
  spawnVoxelBurst(e.x, 1.0, e.z, e.baseColor, e.type === 'boss' ? 42 : 18, e.type === 'boss' ? 10 : 7, e.type === 'boss' ? 0.34 : 0.24);

  if (e.type === 'rusher') {
    spawnDrop(e.x, e.z, 'iron', 1);
    if (Math.random() < 0.7) spawnDrop(e.x + 0.35, e.z, 'ember', 1);
    if (Story.questId === 'kill_rushers') {
      Story.rushersKilled++;
      Story.updateHUD();
      if (Story.rushersKilled >= RUSHER_GOAL) {
        triggerChapter2();
      }
    }
  } else if (e.type === 'shooter') {
    spawnDrop(e.x, e.z, 'core', 1);
    spawnDrop(e.x - 0.35, e.z, 'ember', 1);
  } else if (e.miniboss) {
    document.getElementById('boss-bar-wrap').classList.remove('show');
    enemies.filter(m => m.minion).forEach(killEnemy);
    spawnDrop(e.x, e.z, 'iron', 2);
    spawnDrop(e.x + 0.4, e.z, 'ember', 2);
    LF_Dunia_kalahkan(e);
    toast(`${e.miniboss.nama} dikalahkan!`);
  } else if (e.type === 'boss') {
    LF_Dunia_kalahkan(e);
    document.getElementById('boss-bar-wrap').classList.remove('show');
    Story.bossDefeated = true;
    enemies.filter(m => m.minion).forEach(killEnemy);
    Story.questId = 'victory';
    Story.updateHUD();
    setChapterLighting(1);
    SFX.chime();
    spawnDrop(e.x, e.z, 'core', 3);
    saveGame(true);
    setTimeout(() => {
      showEndModal(true);
    }, 1200);
  }
}

function damagePlayer(amount, fromX, fromZ) {
  if (player.invuln > 0 || gameState !== 'playing') return;
  player.hp = Math.max(0, player.hp - amount);
  player.invuln = 0.75;
  player.hurtFlash = 0.25;
  const dx = player.x - fromX;
  const dz = player.z - fromZ;
  const d = Math.hypot(dx, dz) || 1;
  player.vx += (dx / d) * 4.5;
  player.vz += (dz / d) * 4.5;
  shakePower = Math.max(shakePower, 0.45);
  SFX.hurt();
  spawnDamageText(player.x, 2.0, player.z, `-${amount}`, '#ff5e6c', true);
  spawnVoxelBurst(player.x, 0.9, player.z, 0xe04f4f, 6, 4.5, 0.18);

  if (player.hp <= 0) {
    gameState = 'gameover';
    showEndModal(false);
  }
}

function performDodge() {
  if (Dialogue.active || modalOpen() || gameState !== 'playing') return;
  if (player.dodgeCd > 0 || player.dodgeTimer > 0 || player.st < 22) return;
  player.st -= 22;
  player.dodgeTimer = 0.22;
  player.dodgeCd = 0.42;
  player.invuln = Math.max(player.invuln, 0.3);
  SFX.dodge();

  const mv = getMoveInputVector();
  if (mv.len > 0.1) {
    player.dodgeDirX = mv.x;
    player.dodgeDirZ = mv.z;
  } else {
    player.dodgeDirX = Math.sin(player.rotY);
    player.dodgeDirZ = Math.cos(player.rotY);
  }
  player.rotY = Math.atan2(player.dodgeDirX, player.dodgeDirZ);
  spawnVoxelBurst(player.x, 0.25, player.z, 0xd8d2c5, 8, 3.6, 0.2);
}

function spawnProjectile(x, z, vx, vz, dmg, color = 0xff6b21, radius = 0.42) {
  const m = makeVoxel(radius, radius, radius, color, x, 0.85, z, { emissive: color, emissiveIntensity: 1.0, castShadow: false });
  scene.add(m);
  projectiles.push({ x, z, vx, vz, dmg, radius: radius * 0.7, mesh: m, life: 3.2, color });
}

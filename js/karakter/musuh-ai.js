'use strict';

function updateEnemies(dt) {
  for (const e of enemies) {
    const dx = player.x - e.x;
    const dz = player.z - e.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const nx = dx / dist;
    const nz = dz / dist;

    // Musuh biasa diam sampai Raka mendekat atau ia diserang
    if ((e.type !== 'boss' || e.miniboss) && !e.aggro) {
      if (dist > 12 && e.hp >= e.maxHp) continue;
      e.aggro = true;
    }

    // Apply friction to knockback
    e.vx *= Math.pow(0.08, dt);
    e.vz *= Math.pow(0.08, dt);
    e.cd = Math.max(0, e.cd - dt);

    if (e.hurtFlash > 0) {
      e.hurtFlash -= dt;
      e.mesh.userData.bodyMat.emissive.setHex(0xffffff);
      e.mesh.userData.bodyMat.emissiveIntensity = 0.9;
    } else if (e.state === 'telegraph') {
      e.mesh.userData.bodyMat.emissive.setHex(0xff1e2d);
      e.mesh.userData.bodyMat.emissiveIntensity = 0.55 + Math.sin(performance.now() * 0.04) * 0.4;
    } else {
      e.mesh.userData.bodyMat.emissive.setHex(0x000000);
      e.mesh.userData.bodyMat.emissiveIntensity = 0;
    }

    if (e.type === 'rusher') {
      if (e.state === 'chase') {
        e.rotY = lerpAngle(e.rotY, Math.atan2(nx, nz), Math.min(1, dt * 10));
        e.x += nx * e.speed * dt;
        e.z += nz * e.speed * dt;
        const t = performance.now() * 0.016;
        if (e.mesh.userData.legs) {
          e.mesh.userData.legs.forEach((l, idx) => l.position.y = 0.13 + Math.sin(t + idx * 1.55) * 0.075);
        }
        e.mesh.userData.core.position.y = 0.42 + Math.abs(Math.sin(t)) * 0.05;
        e.mesh.rotation.x += (0.08 - e.mesh.rotation.x) * Math.min(1, dt * 10);
        if (dist < 4.2 && e.cd <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.52;
          e.chargeDirX = nx;
          e.chargeDirZ = nz;
          SFX.telegraph();
          spawnTelegraph(e.x + nx * 2.1, e.z + nz * 2.1, 1.1, 4.0, 0.52);
          const tl = telegraphs[telegraphs.length - 1];
          tl.mesh.rotation.y = Math.atan2(nx, nz);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        e.rotY = lerpAngle(e.rotY, Math.atan2(e.chargeDirX, e.chargeDirZ), Math.min(1, dt * 14));
        e.mesh.rotation.x += (-0.18 - e.mesh.rotation.x) * Math.min(1, dt * 12);
        e.mesh.position.x = e.x + (Math.random() - 0.5) * 0.12;
        e.mesh.position.z = e.z + (Math.random() - 0.5) * 0.12;
        if (e.stateTimer <= 0) {
          e.state = 'lunge';
          e.stateTimer = 0.28;
        }
      } else if (e.state === 'lunge') {
        e.stateTimer -= dt;
        e.mesh.rotation.x += (0.28 - e.mesh.rotation.x) * Math.min(1, dt * 16);
        e.x += e.chargeDirX * 13.5 * dt;
        e.z += e.chargeDirZ * 13.5 * dt;
        if (dist < e.radius + 0.65) damagePlayer(e.dmg, e.x, e.z);
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.cd = 1.45;
        }
      }
    } else if (e.type === 'shooter') {
      e.rotY = lerpAngle(e.rotY, Math.atan2(nx, nz), Math.min(1, dt * 7));
      const t = performance.now() * 0.004;
      if (e.mesh.userData.orb) {
        e.mesh.userData.orb.rotation.y += dt * 3.0;
        e.mesh.userData.orb.position.y = 1.72 + Math.sin(t * 1.4 + e.x) * 0.1;
      }
      e.mesh.userData.core.position.y = 0.95 + Math.sin(t + e.z) * 0.05;
      if (e.state === 'chase') {
        if (dist > 8.5) {
          e.x += nx * e.speed * dt;
          e.z += nz * e.speed * dt;
        } else if (dist < 4.5) {
          e.x -= nx * e.speed * 0.7 * dt;
          e.z -= nz * e.speed * 0.7 * dt;
        }
        if (dist < 13 && e.cd <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.68;
          e.chargeDirX = nx;
          e.chargeDirZ = nz;
          SFX.telegraph();
          spawnTelegraph(e.x + nx * 4.5, e.z + nz * 4.5, 0.55, 8.8, 0.68, 0xff7b29);
          telegraphs[telegraphs.length - 1].mesh.rotation.y = Math.atan2(nx, nz);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        if (e.mesh.userData.orb) e.mesh.userData.orb.scale.setScalar(1 + Math.sin(performance.now() * 0.03) * 0.18);
        if (e.stateTimer <= 0) {
          if (e.mesh.userData.orb) e.mesh.userData.orb.scale.setScalar(1);
          spawnProjectile(e.x + e.chargeDirX * 0.9, e.z + e.chargeDirZ * 0.9, e.chargeDirX * 10.5, e.chargeDirZ * 10.5, e.dmg, 0xff6b21, 0.45);
          SFX.swing(1);
          e.state = 'chase';
          e.cd = 2.0;
        }
      }
    } else if (e.type === 'boss') {
      const bFill = document.getElementById('boss-fill');
      const bTxt = document.getElementById('boss-hp-text');
      const bWrap = document.getElementById('boss-bar-wrap');
      const pct = Math.max(0, (e.hp / e.maxHp) * 100);
      bFill.style.width = `${pct}%`;
      if (bWrap) bWrap.classList.toggle('enraged', pct < 50);
      bTxt.textContent = `${Math.max(0, Math.round(e.hp))} / ${e.maxHp}`;

      const t = performance.now() * 0.004;
      e.mesh.userData.shoulderL.position.y = 3.35 + Math.sin(t) * 0.22;
      e.mesh.userData.shoulderL.rotation.y += dt * 1.4;
      e.mesh.userData.shoulderR.position.y = 3.35 + Math.cos(t) * 0.22;
      e.mesh.userData.shoulderR.rotation.y -= dt * 1.4;
      if (e.mesh.userData.chestCore) {
        e.mesh.userData.chestCore.scale.setScalar(1 + Math.sin(t * 2.5) * 0.08);
      }

      if (e.state === 'chase') {
        e.rotY = lerpAngle(e.rotY, Math.atan2(nx, nz), Math.min(1, dt * 5));
        e.x += nx * e.speed * dt;
        e.z += nz * e.speed * dt;
        e.mesh.userData.legL.position.y = 0.55 + Math.abs(Math.sin(t * 1.8)) * 0.16;
        e.mesh.userData.legR.position.y = 0.55 + Math.abs(Math.cos(t * 1.8)) * 0.16;
        e.mesh.userData.armL.rotation.x += (Math.sin(t * 1.8) * 0.28 - e.mesh.userData.armL.rotation.x) * Math.min(1, dt * 8);
        e.mesh.userData.armR.rotation.x += (-Math.sin(t * 1.8) * 0.28 - e.mesh.userData.armR.rotation.x) * Math.min(1, dt * 8);
        if (e.cd <= 0) {
          e.state = 'telegraph';
          e.patternIdx = (e.patternIdx + 1) % 5;
          e.chargeDirX = nx;
          e.chargeDirZ = nz;
          SFX.telegraph();
          if (e.patternIdx === 0) {
            e.stateTimer = 0.85;
            spawnTelegraph(e.x, e.z, 7.2, 7.2, 0.85, 0xff2e3b);
          } else if (e.patternIdx === 1) {
            e.stateTimer = 0.72;
            spawnTelegraph(e.x + nx * 3.5, e.z + nz * 3.5, 4.2, 5.2, 0.72, 0xff7b29);
            telegraphs[telegraphs.length - 1].mesh.rotation.y = Math.atan2(nx, nz);
          } else if (e.patternIdx === 3) {
            // Jurus Hujan Batu: satu di posisi Raka, empat di sekitarnya
            e.stateTimer = 1.0;
            e.meteors = [{ x: player.x, z: player.z }];
            for (let i = 0; i < 4; i++) e.meteors.push({ x: player.x + (Math.random() - 0.5) * 10, z: player.z + (Math.random() - 0.5) * 10 });
            e.meteors.forEach(m => spawnTelegraph(m.x, m.z, 2.6, 2.6, 1.0, 0xb14bff));
            toast('Golem memanggil Hujan Batu!');
          } else if (e.patternIdx === 4) {
            e.stateTimer = 0.9;
            spawnTelegraph(e.x, e.z, 4, 4, 0.9, 0x58e6ff);
            toast('Golem memanggil Perayap!');
          } else {
            e.stateTimer = 0.78;
            spawnTelegraph(e.x + nx * 5.0, e.z + nz * 5.0, 2.8, 10.5, 0.78, 0xff2e3b);
            telegraphs[telegraphs.length - 1].mesh.rotation.y = Math.atan2(nx, nz);
          }
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        const armTarget = -1.75;
        e.mesh.userData.armL.rotation.x += (armTarget - e.mesh.userData.armL.rotation.x) * Math.min(1, dt * 9);
        e.mesh.userData.armR.rotation.x += (armTarget - e.mesh.userData.armR.rotation.x) * Math.min(1, dt * 9);
        if (e.stateTimer <= 0) {
          if (e.patternIdx === 0) {
            e.mesh.userData.armL.rotation.x = 0.6;
            e.mesh.userData.armR.rotation.x = 0.6;
            SFX.slam();
            shakePower = Math.max(shakePower, 0.75);
            spawnVoxelBurst(e.x, 0.4, e.z, 0x58e6ff, 24, 9.0, 0.28);
            if (dist < 4.1) damagePlayer(e.dmg + 4, e.x, e.z);
            e.state = 'chase';
            e.cd = 1.65;
          } else if (e.patternIdx === 1) {
            e.mesh.userData.armL.rotation.x = 0.2;
            e.mesh.userData.armR.rotation.x = 0.2;
            const baseAng = Math.atan2(e.chargeDirX, e.chargeDirZ);
            for (let k = -2; k <= 2; k++) {
              const a = baseAng + k * 0.28;
              spawnProjectile(e.x + Math.sin(a) * 1.4, e.z + Math.cos(a) * 1.4, Math.sin(a) * 9.5, Math.cos(a) * 9.5, 16, 0x58e6ff, 0.52);
            }
            SFX.swing(2);
            e.state = 'chase';
            e.cd = 1.85;
          } else if (e.patternIdx === 3) {
            e.meteors.forEach(m => {
              spawnVoxelBurst(m.x, 2.5, m.z, 0x8e95ad, 14, 5, 0.4);
              if (Math.hypot(player.x - m.x, player.z - m.z) < 1.6) damagePlayer(18, m.x, m.z);
            });
            SFX.slam();
            shakePower = Math.max(shakePower, 0.7);
            e.state = 'chase';
            e.cd = 1.8;
          } else if (e.patternIdx === 4) {
            // Maksimal 3 perayap panggilan sekaligus
            const alive = enemies.filter(m => m.minion).length;
            for (let i = 0; i < Math.min(2, 3 - alive); i++) {
              const m = spawnEnemy('rusher', e.x + (i ? 2.8 : -2.8), e.z + 1.5);
              m.minion = true;
              m.aggro = true;
            }
            e.state = 'chase';
            e.cd = 1.6;
          } else {
            e.state = 'lunge';
            e.stateTimer = 0.48;
            SFX.slam();
          }
        }
      } else if (e.state === 'lunge') {
        e.stateTimer -= dt;
        e.x += e.chargeDirX * 15.5 * dt;
        e.z += e.chargeDirZ * 15.5 * dt;
        spawnVoxelBurst(e.x, 0.25, e.z, 0xff4757, 1, 2.5, 0.22);
        if (dist < e.radius + 0.85) damagePlayer(e.dmg, e.x, e.z);
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.cd = 1.7;
        }
      }
    }

    e.x += e.vx * dt;
    e.z += e.vz * dt;
    resolveCollisions(e, e.radius);
    if (e.y === undefined) e.y = LF_Dunia_tinggiTanah(e.x, e.z, 1.5) || 0;
    LF_Dunia_langkah(e, e.mesh.position.x, e.mesh.position.z);

    if (e.state !== 'telegraph') {
      e.mesh.position.x += (e.x - e.mesh.position.x) * Math.min(1, dt * 18);
      e.mesh.position.z += (e.z - e.mesh.position.z) * Math.min(1, dt * 18);
      e.mesh.position.y = e.y;
    }
    e.mesh.rotation.y = e.rotY;
  }
}

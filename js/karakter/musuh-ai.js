'use strict';

function updateEnemies(dt) {
  for (const e of enemies) {
    const dx = player.x - e.x;
    const dz = player.z - e.z;
    const dist = Math.hypot(dx, dz) || 0.001;
    const nx = dx / dist;
    const nz = dz / dist;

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
        e.rotY = Math.atan2(nx, nz);
        e.x += nx * e.speed * dt;
        e.z += nz * e.speed * dt;
        // Leg scuttle
        if (e.mesh.userData.legs) {
          const t = performance.now() * 0.015;
          e.mesh.userData.legs.forEach((l, idx) => l.position.y = 0.13 + Math.sin(t + idx * 1.5) * 0.06);
        }
        if (dist < 4.2 && e.cd <= 0) {
          e.state = 'telegraph';
          e.stateTimer = 0.52;
          e.chargeDirX = nx;
          e.chargeDirZ = nz;
          SFX.telegraph();
          spawnTelegraph(e.x + nx * 2.1, e.z + nz * 2.1, 1.1, 4.0, 0.52);
          // Rotate telegraph nicely
          const tl = telegraphs[telegraphs.length - 1];
          tl.mesh.rotation.y = Math.atan2(nx, nz);
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        e.mesh.position.x = e.x + (Math.random() - 0.5) * 0.14;
        e.mesh.position.z = e.z + (Math.random() - 0.5) * 0.14;
        if (e.stateTimer <= 0) {
          e.state = 'lunge';
          e.stateTimer = 0.28;
        }
      } else if (e.state === 'lunge') {
        e.stateTimer -= dt;
        e.x += e.chargeDirX * 13.5 * dt;
        e.z += e.chargeDirZ * 13.5 * dt;
        if (dist < e.radius + 0.65) damagePlayer(e.dmg, e.x, e.z);
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.cd = 1.45;
        }
      }
    } else if (e.type === 'shooter') {
      e.rotY = Math.atan2(nx, nz);
      if (e.mesh.userData.orb) e.mesh.userData.orb.rotation.y += dt * 2.5;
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
        if (e.stateTimer <= 0) {
          spawnProjectile(e.x + e.chargeDirX * 0.9, e.z + e.chargeDirZ * 0.9, e.chargeDirX * 10.5, e.chargeDirZ * 10.5, e.dmg, 0xff6b21, 0.45);
          SFX.swing(1);
          e.state = 'chase';
          e.cd = 2.0;
        }
      }
    } else if (e.type === 'boss') {
      const bFill = document.getElementById('boss-fill');
      const bTxt = document.getElementById('boss-hp-text');
      bFill.style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
      bTxt.textContent = `${Math.max(0, Math.round(e.hp))} / ${e.maxHp}`;

      // Floating shoulder cubes
      const t = performance.now() * 0.004;
      e.mesh.userData.shoulderL.position.y = 3.35 + Math.sin(t) * 0.18;
      e.mesh.userData.shoulderR.position.y = 3.35 + Math.cos(t) * 0.18;

      if (e.state === 'chase') {
        e.rotY = Math.atan2(nx, nz);
        e.x += nx * e.speed * dt;
        e.z += nz * e.speed * dt;
        e.mesh.userData.legL.position.y = 0.55 + Math.abs(Math.sin(t * 2)) * 0.15;
        e.mesh.userData.legR.position.y = 0.55 + Math.abs(Math.cos(t * 2)) * 0.15;
        if (e.cd <= 0) {
          e.state = 'telegraph';
          e.patternIdx = (e.patternIdx + 1) % 3;
          e.chargeDirX = nx;
          e.chargeDirZ = nz;
          SFX.telegraph();
          if (e.patternIdx === 0) {
            // Slam ring
            e.stateTimer = 0.85;
            spawnTelegraph(e.x, e.z, 7.2, 7.2, 0.85, 0xff2e3b);
          } else if (e.patternIdx === 1) {
            // Spread barrage
            e.stateTimer = 0.72;
            spawnTelegraph(e.x + nx * 3.5, e.z + nz * 3.5, 4.2, 5.2, 0.72, 0xff7b29);
            telegraphs[telegraphs.length - 1].mesh.rotation.y = Math.atan2(nx, nz);
          } else {
            // Charge corridor
            e.stateTimer = 0.78;
            spawnTelegraph(e.x + nx * 5.0, e.z + nz * 5.0, 2.8, 10.5, 0.78, 0xff2e3b);
            telegraphs[telegraphs.length - 1].mesh.rotation.y = Math.atan2(nx, nz);
          }
        }
      } else if (e.state === 'telegraph') {
        e.stateTimer -= dt;
        e.mesh.userData.armL.rotation.x = -1.6;
        e.mesh.userData.armR.rotation.x = -1.6;
        if (e.stateTimer <= 0) {
          e.mesh.userData.armL.rotation.x = 0;
          e.mesh.userData.armR.rotation.x = 0;
          if (e.patternIdx === 0) {
            SFX.slam();
            shakePower = Math.max(shakePower, 0.75);
            spawnVoxelBurst(e.x, 0.4, e.z, 0x58e6ff, 22, 8.5, 0.28);
            if (dist < 4.1) damagePlayer(e.dmg + 4, e.x, e.z);
            e.state = 'chase';
            e.cd = 1.65;
          } else if (e.patternIdx === 1) {
            const baseAng = Math.atan2(e.chargeDirX, e.chargeDirZ);
            for (let k = -2; k <= 2; k++) {
              const a = baseAng + k * 0.28;
              spawnProjectile(e.x + Math.sin(a) * 1.4, e.z + Math.cos(a) * 1.4, Math.sin(a) * 9.5, Math.cos(a) * 9.5, 16, 0x58e6ff, 0.52);
            }
            SFX.swing(2);
            e.state = 'chase';
            e.cd = 1.85;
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

    if (e.state !== 'telegraph') {
      e.mesh.position.set(e.x, 0, e.z);
    }
    e.mesh.rotation.y = e.rotY;
  }
}

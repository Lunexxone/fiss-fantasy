'use strict';

// === 9. Game Loop ===
buildWorld();
syncWeaponVisual();
Story.updateHUD();
updateHUD();

let lastTime = performance.now();
let emberTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  updateLighting(rawDt);

  // Animate clouds & crystals always
  clouds.forEach(c => {
    c.mesh.position.x += c.speed * rawDt;
    if (c.mesh.position.x > 34) c.mesh.position.x = -34;
  });
  crystals.forEach((cr, i) => {
    cr.children[0].position.y = 0.72 + Math.sin(now * 0.002 + i) * 0.05;
  });

  // Animate campfires & embers
  emberTimer += rawDt;
  campfires.forEach(cf => {
    const f = Math.sin(now * 0.015 + cf.x) * 0.14;
    cf.mesh.userData.flame1.scale.set(1 + f * 0.5, 1 + f, 1 + f * 0.5);
    cf.mesh.userData.flame2.scale.set(1 - f * 0.4, 1 - f * 0.8, 1 - f * 0.4);
    cf.mesh.userData.light.intensity = 2.4 + Math.sin(now * 0.018 + cf.z) * 0.45;
    if (emberTimer > 0.18) {
      spawnVoxelBurst(cf.x, 0.7, cf.z, Math.random() < 0.5 ? 0xff9f1c : 0xff5400, 1, 0.8, 0.13);
    }
  });
  if (emberTimer > 0.18) emberTimer = 0;

  // Hit-stop freeze frames
  if (hitStop > 0) {
    hitStop -= rawDt;
    renderer.render(scene, camera);
    return;
  }

  const dt = rawDt;
  Dialogue.update(dt);

  // Title screen gentle camera orbit
  if (gameState === 'title') {
    const ang = now * 0.00022;
    camera.position.set(Math.sin(ang) * 30, 24, 6 + Math.cos(ang) * 30);
    camera.lookAt(0, 0.5, 6);
    renderer.render(scene, camera);
    return;
  }

  // Player movement & actions
  if (gameState === 'playing' && !Dialogue.active && !modalOpen()) {
    player.attackCd = Math.max(0, player.attackCd - dt);
    player.dodgeCd = Math.max(0, player.dodgeCd - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    player.comboReset = Math.max(0, player.comboReset - dt);
    if (player.comboReset <= 0) player.combo = 0;

    // Regen stamina
    if (player.dodgeTimer <= 0 && player.attackTimer <= 0) {
      player.st = Math.min(player.maxSt, player.st + 32 * dt);
    }

    const mv = getMoveInputVector();
    if (player.dodgeTimer > 0) {
      player.dodgeTimer -= dt;
      player.x += player.dodgeDirX * 13.8 * dt;
      player.z += player.dodgeDirZ * 13.8 * dt;
      spawnVoxelBurst(player.x, 0.2, player.z, 0xe8e2d5, 1, 1.2, 0.14);
    } else if (mv.len > 0) {
      const spd = player.attackTimer > 0 ? 3.2 : 6.2;
      player.x += mv.x * spd * dt;
      player.z += mv.z * spd * dt;
      player.rotY = Math.atan2(mv.x, mv.z);
      player.animTime += dt * 11;
    } else {
      player.animTime = 0;
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;
    player.vx *= Math.pow(0.05, dt);
    player.vz *= Math.pow(0.05, dt);
    resolveCollisions(player, 0.52);

    // Animate hero limbs & sword swing
    const u = player.mesh.userData;
    const swing = Math.sin(player.animTime);
    u.legL.rotation.x = swing * 0.55;
    u.legR.rotation.x = -swing * 0.55;
    u.scarfTail.rotation.x = 0.2 + Math.abs(swing) * 0.45;
    u.body.position.y = 0.72 + Math.abs(swing) * 0.06;

    if (player.attackTimer > 0) {
      player.attackTimer -= dt;
      const p = 1 - player.attackTimer / 0.22;
      const dir = player.combo % 2 === 0 ? 1 : -1;
      u.armR.rotation.y = dir * (-1.3 + p * 2.6);
      u.armR.rotation.x = -0.35;
    } else {
      u.armR.rotation.y = 0;
      u.armR.rotation.x = -swing * 0.35;
    }
    u.armL.rotation.x = swing * 0.35;

    // Dodge flash / tilt & hurt i-frame blink
    player.mesh.position.set(player.x, player.dodgeTimer > 0 ? 0.22 : 0, player.z);
    player.mesh.rotation.y = player.rotY;
    player.mesh.rotation.x = player.dodgeTimer > 0 ? 0.45 : 0;
    if (player.invuln > 0 && player.dodgeTimer <= 0) {
      player.mesh.visible = (Math.floor(performance.now() / 65) % 2 === 0);
    } else {
      player.mesh.visible = true;
    }

    // Update Enemies
    updateEnemies(dt);

    // Update Interact Prompt
    const inter = getNearestInteractable();
    const promptEl = document.getElementById('interact-prompt');
    if (inter) {
      promptEl.textContent = inter.label;
      promptEl.classList.add('show');
    } else {
      promptEl.classList.remove('show');
    }

    // Update HUD smoothly
    updateHUD();
  } else {
    document.getElementById('interact-prompt').classList.remove('show');
  }

  updateRunes(dt);

  // Projectiles update
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.mesh.position.set(p.x, 0.85, p.z);
    p.mesh.rotation.y += dt * 7;

    const dPlayer = Math.hypot(p.x - player.x, p.z - player.z);
    if (dPlayer < p.radius + 0.55) {
      damagePlayer(p.dmg, p.x, p.z);
      spawnVoxelBurst(p.x, 0.85, p.z, p.color, 9, 5.5, 0.2);
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || Math.abs(p.x) > WORLD_HALF || Math.abs(p.z) > WORLD_HALF) {
      spawnVoxelBurst(p.x, 0.85, p.z, p.color, 5, 3.5, 0.16);
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }

  // Drops update (magnet & pickup)
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.age += dt;
    d.mesh.position.y = 0.45 + Math.sin(d.age * 4) * 0.12;
    d.mesh.rotation.y += dt * 2.2;
    const dist = Math.hypot(d.x - player.x, d.z - player.z);
    if (dist < 2.6 && gameState === 'playing') {
      d.x += ((player.x - d.x) / (dist || 1)) * 7.5 * dt;
      d.z += ((player.z - d.z) / (dist || 1)) * 7.5 * dt;
      d.mesh.position.x = d.x;
      d.mesh.position.z = d.z;
    }
    if (dist < 0.85 && gameState === 'playing') {
      player.inv[d.type] = (player.inv[d.type] || 0) + d.amount;
      SFX.pickup();
      const nameMap = { wood: 'Kayu', iron: 'Besi', ember: 'Inti Bara', core: 'Balok Inti', ration: 'Ransum', potion: 'Ramuan' };
      toast(`+${d.amount} ${nameMap[d.type] || d.type}`);
      if (d.type === 'core' && Story.questId === 'collect_cores') {
        Story.coresCollected += d.amount;
        Story.updateHUD();
        if (Story.coresCollected >= 3) {
          setTimeout(() => startRuneQuest(), 500);
        }
      }
      scene.remove(d.mesh);
      drops.splice(i, 1);
    }
  }

  // Telegraph tile fade
  for (let i = telegraphs.length - 1; i >= 0; i--) {
    const t = telegraphs[i];
    t.life -= dt;
    t.mesh.material.opacity = Math.max(0, (t.life / t.maxLife) * 0.65);
    if (t.life <= 0) {
      scene.remove(t.mesh);
      t.mesh.material.dispose();
      telegraphs.splice(i, 1);
    }
  }

  // Particles update
  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    pt.vy -= pt.gravity * dt;
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    if (pt.mesh.position.y < 0.1) {
      pt.mesh.position.y = 0.1;
      pt.vy *= -0.4;
      pt.vx *= 0.65;
      pt.vz *= 0.65;
    }
    pt.mesh.rotation.x += pt.vrx * dt;
    pt.mesh.rotation.y += pt.vry * dt;
    const s = Math.max(0.01, pt.life / pt.maxLife);
    pt.mesh.scale.setScalar(s);
    if (pt.life <= 0) {
      scene.remove(pt.mesh);
      pt.mesh.material.dispose();
      particles.splice(i, 1);
    }
  }

  // Breakable flash reset
  breakables.forEach(b => {
    if (!b.alive) return;
    if (b.flash > 0) {
      b.flash -= dt;
      b.mesh.scale.setScalar(1.08);
    } else {
      b.mesh.scale.setScalar(1);
    }
  });

  // Camera smooth follow + cutscene override + shake
  const desiredTarget = camFocusOverride.active ? camFocusOverride.pos : new THREE.Vector3(player.x, 0, player.z);
  camTarget.lerp(desiredTarget, Math.min(1, dt * 6));
  targetFrustum = camFocusOverride.active ? camFocusOverride.zoom : baseFrustum;
  if (Math.abs(targetFrustum - currentFrustum) > 0.02) {
    currentFrustum += (targetFrustum - currentFrustum) * Math.min(1, dt * 5);
    updateCameraFrustum(currentFrustum);
  }

  let sx = 0, sy = 0;
  if (shakePower > 0.01) {
    sx = (Math.random() - 0.5) * shakePower;
    sy = (Math.random() - 0.5) * shakePower;
    shakePower *= Math.pow(0.008, dt);
  } else {
    shakePower = 0;
  }

  camera.position.set(camTarget.x + CAM_OFFSET.x + sx, camTarget.y + CAM_OFFSET.y + sy, camTarget.z + CAM_OFFSET.z);
  camera.lookAt(camTarget.x, camTarget.y + 0.4, camTarget.z);

  renderer.render(scene, camera);

  // Screen-space projected labels (NPC tags, enemy HP, floating damage)
  npcTags.forEach(({ npc, el }) => {
    const p = projectToScreen(npc.x, 2.25, npc.z);
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    el.style.display = p.visible && !Dialogue.active ? 'block' : 'none';
  });

  enemies.forEach(e => {
    if (e.type === 'boss') { e.hpEl.style.display = 'none'; return; }
    const p = projectToScreen(e.x, e.type === 'shooter' ? 2.25 : 1.45, e.z);
    if (e.hp < e.maxHp && p.visible) {
      e.hpEl.style.display = 'block';
      e.hpEl.style.left = `${p.x}px`;
      e.hpEl.style.top = `${p.y}px`;
      e.hpFill.style.width = `${Math.max(0, (e.hp / e.maxHp) * 100)}%`;
    } else {
      e.hpEl.style.display = 'none';
    }
  });

  for (let i = fxTexts.length - 1; i >= 0; i--) {
    const f = fxTexts[i];
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= Math.pow(0.2, dt);
    const p = projectToScreen(f.x, f.y, f.z);
    f.el.style.left = `${p.x}px`;
    f.el.style.top = `${p.y}px`;
    f.el.style.opacity = Math.max(0, f.life / f.maxLife);
    if (f.life <= 0) {
      f.el.remove();
      fxTexts.splice(i, 1);
    }
  }
}

requestAnimationFrame(animate);

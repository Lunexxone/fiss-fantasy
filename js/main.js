'use strict';

// === 9. Game Loop ===
try {
  LF_Dunia_muat(LF_Dunia_WILAYAH[0].id);
} catch (err) {
  console.error('[LF_Dunia] gagal memuat dunia awal', err);
  LF_Transisi_gagal('Dunia gagal dimuat.', false).then(() => location.reload());
}
syncWeaponVisual();
Story.updateHUD();
updateHUD();

let lastTime = performance.now();
let emberTimer = 0;

let camTinggi = 0; // kamera ikut naik-turun bersama pijakan
function easeOutCubic(x) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
}

function animate(now) {
  requestAnimationFrame(animate);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const tSec = now * 0.001;

  updateLighting(rawDt);
  if (typeof Tekstur !== 'undefined') Tekstur.update(rawDt);

  // Awan melayang relatif terhadap pusat wilayah aktif
  const [cloudCX] = LF_Dunia_pusatCahaya();
  clouds.forEach(c => {
    c.mesh.position.x += c.speed * rawDt;
    if (c.mesh.position.x > cloudCX + 52) c.mesh.position.x = cloudCX - 52;
  });

  // Kristal anomali mengambang halus
  crystals.forEach((cr, i) => {
    cr.children[0].position.y = 0.75 + Math.sin(tSec * 2.1 + i * 1.1) * 0.07;
  });

  // Properti diorama beranimasi: batu rune melayang, retakan dimensi, bongkahan pilar
  worldAnimProps.forEach(p => {
    const ud = p.userData;
    if (!ud) return;
    if (ud.isFloatRune) {
      p.position.y = ud.baseY + Math.sin(tSec * 2.2 + ud.phase) * 0.22;
      p.rotation.y += rawDt * 0.85;
    } else if (ud.isRift) {
      p.position.y = ud.baseY + Math.sin(tSec * 1.6 + ud.phase) * 0.14;
      const pulse = 1 + Math.sin(tSec * 3.8 + ud.phase) * 0.06;
      p.scale.setScalar((p.userData.baseScale || p.scale.x) * (p.userData.baseScale ? pulse : 1));
      if (!p.userData.baseScale) p.userData.baseScale = p.scale.x;
    } else if (ud.floatingChunk) {
      ud.floatingChunk.position.y = ud.baseY + Math.sin(tSec * 1.9 + ud.phase) * 0.18;
      ud.floatingChunk.rotation.y += rawDt * 0.55;
      ud.floatingChunk.rotation.x += rawDt * 0.25;
    }
  });

  // Pohon bergoyang tertiup angin sepoi-sepoi
  swayingTrees.forEach(tree => {
    const ud = tree.userData;
    if (ud && ud.canopy) {
      ud.canopy.rotation.z = Math.sin(tSec * 1.2 + ud.phase) * 0.032;
      ud.canopy.rotation.x = Math.cos(tSec * 0.9 + ud.phase) * 0.022;
    }
  });

  // Brazier api sanctuary
  braziers.forEach(br => {
    const f = Math.sin(tSec * 14 + br.userData.phase) * 0.14;
    br.userData.flame.scale.set(1 + f * 0.45, 1 + f, 1 + f * 0.45);
    br.userData.flame.rotation.y += rawDt * 1.8;
  });

  // Kunang-kunang / partikel ambien melayang
  fireflies.forEach(ff => {
    const p = tSec * ff.spd + ff.phase;
    ff.mesh.position.x = ff.baseX + Math.sin(p) * 1.2;
    ff.mesh.position.y = ff.baseY + Math.sin(p * 1.6) * 0.45;
    ff.mesh.position.z = ff.baseZ + Math.cos(p * 0.85) * 1.2;
    const pulse = 0.75 + Math.sin(p * 3.1) * 0.35;
    ff.mesh.scale.setScalar(pulse);
  });

  // Animasi napas lembut NPC
  npcs.forEach((n, idx) => {
    n.mesh.position.y = Math.sin(tSec * 2.2 + idx * 1.9) * 0.025;
  });

  // Api unggun & bara
  emberTimer += rawDt;
  campfires.forEach(cf => {
    const f = Math.sin(now * 0.015 + cf.x) * 0.14;
    cf.mesh.userData.flame1.scale.set(1 + f * 0.5, 1 + f, 1 + f * 0.5);
    cf.mesh.userData.flame2.scale.set(1 - f * 0.4, 1 - f * 0.8, 1 - f * 0.4);
    cf.mesh.userData.light.intensity = 2.5 + Math.sin(now * 0.018 + cf.z) * 0.45;
    if (emberTimer > 0.18) {
      spawnVoxelBurst(cf.x, 0.7, cf.z, Math.random() < 0.5 ? 0xff9f1c : 0xff5400, 1, 0.85, 0.13);
    }
  });
  if (emberTimer > 0.18) emberTimer = 0;

  LF_Optimasi_frame(now);
  LF_Mouse_frame();

  // Selama pindah wilayah simulasi dijeda
  if (LF_Transisi_aktif()) return;

  // Hit-stop freeze frames
  if (hitStop > 0) {
    hitStop -= rawDt;
    renderer.render(scene, camera);
    return;
  }

  const dt = rawDt;
  Dialogue.update(dt);

  // Orbit kamera judul melayang mengelilingi diorama 72x72
  if (gameState === 'title') {
    const ang = now * 0.00018;
    camera.position.set(Math.sin(ang) * 40, 29, 4 + Math.cos(ang) * 40);
    camera.lookAt(0, 0.5, 4);
    renderer.render(scene, camera);
    return;
  }

  // Gerakan & animasi halus pemain
  if (gameState === 'playing' && !Dialogue.active && !modalOpen()) {
    player.attackCd = Math.max(0, player.attackCd - dt);
    player.dodgeCd = Math.max(0, player.dodgeCd - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.hurtFlash = Math.max(0, player.hurtFlash - dt);
    player.comboReset = Math.max(0, player.comboReset - dt);
    if (player.comboReset <= 0) player.combo = 0;

    // Regen stamina
    if (player.dodgeTimer <= 0 && player.attackTimer <= 0) {
      player.st = Math.min(player.maxSt, player.st + 34 * dt);
    }

    LF_Dunia_jembatanMisi(); // sebelum gerak, agar save di pulau baru tidak tertarik balik

    // Putar kamera dengan panah kiri/kanan
    if (keys.has('arrowleft')) camYaw += 2.4 * dt;
    if (keys.has('arrowright')) camYaw -= 2.4 * dt;

    const awalX = player.x, awalZ = player.z;
    const mv = LF_Karakter_terkunci() ? { x: 0, z: 0, len: 0, mag: 0 } : getMoveInputVector();
    if (player.dodgeTimer > 0) {
      player.dodgeTimer -= dt;
      const dp = 1 - Math.max(0, player.dodgeTimer / 0.22);
      const speedMult = 1.15 - dp * 0.35;
      player.x += player.dodgeDirX * 14.2 * speedMult * dt;
      player.z += player.dodgeDirZ * 14.2 * speedMult * dt;
      player.targetRotY = Math.atan2(player.dodgeDirX, player.dodgeDirZ);
      spawnVoxelBurst(player.x, 0.2, player.z, 0xe8e2d5, 1, 1.2, 0.14);
    } else {
      // Akselerasi & pengereman halus
      const accel = Math.min(1, dt * (mv.len > 0 ? 12 : 16));
      player.moveX += (mv.x * mv.mag - player.moveX) * accel;
      player.moveZ += (mv.z * mv.mag - player.moveZ) * accel;
      const pace = Math.min(1, Math.hypot(player.moveX, player.moveZ));
      const spd = player.attackTimer > 0 ? 3.5 : 6.6;
      player.x += player.moveX * spd * dt;
      player.z += player.moveZ * spd * dt;
      if (mv.len > 0) {
        // Badan mengikuti arah jalan; saat mundur tetap membelakangi kamera
        const moveAng = Math.atan2(mv.x, mv.z);
        const diff = Math.atan2(Math.sin(moveAng - camYaw), Math.cos(moveAng - camYaw));
        const back = Math.abs(diff) > 1.75;
        player.targetRotY = back ? moveAng + Math.PI : moveAng;
        player.animTime += dt * 11.5 * pace * (back ? -1 : 1);
      }
      player.animBlend += (pace - player.animBlend) * Math.min(1, dt * 14);
    }

    // Rotasi halus tanpa patah-patah
    if (player.attackTimer > 0) {
      player.rotY = lerpAngle(player.rotY, player.targetRotY !== undefined ? player.targetRotY : player.rotY, Math.min(1, dt * 20));
    } else {
      player.rotY = lerpAngle(player.rotY, player.targetRotY !== undefined ? player.targetRotY : player.rotY, Math.min(1, dt * 14));
    }

    player.x += player.vx * dt;
    player.z += player.vz * dt;
    player.vx *= Math.pow(0.05, dt);
    player.vz *= Math.pow(0.05, dt);
    const tujuanX = player.x, tujuanZ = player.z;
    const langkah = Math.max(1, Math.ceil(Math.hypot(tujuanX - awalX, tujuanZ - awalZ) / 0.2));
    player.x = awalX; player.z = awalZ;
    for (let i = 0; i < langkah; i++) {
      const ax = player.x, az = player.z;
      player.x += (tujuanX - awalX) / langkah;
      player.z += (tujuanZ - awalZ) / langkah;
      resolveCollisions(player, 0.52);
      LF_Dunia_langkah(player, ax, az);
    }

    // Animasi anggota tubuh Raka dengan blend jalan <-> napas diam
    const u = player.mesh.userData;
    const b = player.animBlend;
    const swing = Math.sin(player.animTime) * b;
    const breath = Math.sin(tSec * 3.1) * (1 - b);

    u.legL.rotation.x = swing * 0.6;
    u.legR.rotation.x = -swing * 0.6;
    u.scarfTail.rotation.x = 0.18 + Math.abs(swing) * 0.52 + Math.sin(tSec * 4.5) * 0.08;
    u.body.position.y = 0.72 + Math.abs(swing) * 0.065 + breath * 0.022;

    if (player.attackTimer > 0) {
      player.attackTimer -= dt;
      const rawP = 1 - Math.max(0, player.attackTimer / 0.22);
      const p = easeOutCubic(rawP);
      // Tangan kanan: tebas dari kanan ke kiri; pukulan berat dari atas
      const heavy = player.combo === 2;
      u.armR.rotation.y = heavy ? 0 : -1.3 + p * 2.3;
      u.armR.rotation.x = heavy ? -2.2 + p * 2.1 : -0.4 + Math.sin(rawP * Math.PI) * 0.2;
      u.body.rotation.y = heavy ? 0 : -0.25 + p * 0.5;
    } else {
      u.armR.rotation.y *= Math.pow(0.001, dt);
      u.armR.rotation.x = -swing * 0.4 + breath * 0.04;
      u.body.rotation.y *= Math.pow(0.001, dt);
    }
    u.armL.rotation.x = swing * 0.4 - breath * 0.04;

    // Lompatan halus saat dodge roll & kedip i-frame
    const lompat = player.dodgeTimer > 0 ? Math.sin((player.dodgeTimer / 0.22) * Math.PI) * 0.36 : 0;
    const targetY = player.y + lompat;
    const targetTilt = player.dodgeTimer > 0 ? 0.52 : b * 0.08;
    player.mesh.position.x = player.x;
    player.mesh.position.z = player.z;
    player.mesh.position.y += (targetY - player.mesh.position.y) * Math.min(1, dt * 18);
    player.mesh.rotation.y = player.rotY;
    player.mesh.rotation.x += (targetTilt - player.mesh.rotation.x) * Math.min(1, dt * 16);

    if (player.invuln > 0 && player.dodgeTimer <= 0) {
      player.mesh.visible = (Math.floor(performance.now() / 65) % 2 === 0);
    } else {
      player.mesh.visible = true;
    }

    // Update Enemies
    updateEnemies(dt);

    // Update Interact Prompt
    const inter = LF_Karakter_terkunci() ? null : getNearestInteractable();
    const promptEl = document.getElementById('interact-prompt');
    if (inter) {
      promptEl.textContent = inter.label;
      promptEl.classList.add('show');
    } else {
      promptEl.classList.remove('show');
    }

    updateHUD();
  } else {
    document.getElementById('interact-prompt').classList.remove('show');
  }

  updateRunes(dt);
  LF_Dunia_update(dt);
  LF_Dunia_updateWilayah();
  LF_Karakter_update(dt);
  LF_Cerita_update(dt);

  // Projectiles update
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    p.mesh.position.set(p.x, (LF_Dunia_tinggiTanah(p.x, p.z) || 0) + 0.85, p.z);
    p.mesh.rotation.y += dt * 7;

    const dPlayer = Math.hypot(p.x - player.x, p.z - player.z);
    if (dPlayer < p.radius + 0.55) {
      damagePlayer(p.dmg, p.x, p.z);
      spawnVoxelBurst(p.x, 0.85, p.z, p.color, 9, 5.5, 0.2);
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || Math.abs(p.x) > 82 || Math.abs(p.z) > 82) {
      spawnVoxelBurst(p.x, 0.85, p.z, p.color, 5, 3.5, 0.16);
      scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }

  // Drops update (magnet & pickup)
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i];
    d.age += dt;
    d.mesh.position.y = (LF_Dunia_tinggiTanah(d.x, d.z) || 0) + 0.48 + Math.sin(d.age * 4) * 0.13;
    d.mesh.rotation.y += dt * 2.4;
    const dist = Math.hypot(d.x - player.x, d.z - player.z);
    if (dist < 3.0 && gameState === 'playing') {
      const pull = Math.min(1, dt * 8);
      d.x += ((player.x - d.x) / (dist || 1)) * 8.5 * pull;
      d.z += ((player.z - d.z) / (dist || 1)) * 8.5 * pull;
      d.mesh.position.x = d.x;
      d.mesh.position.z = d.z;
    }
    if (dist < 0.88 && gameState === 'playing') {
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
      particles.splice(i, 1);
    }
  }

  // Breakable squash-and-stretch flash reset
  breakables.forEach(b => {
    if (!b.alive) return;
    if (b.flash > 0) {
      b.flash -= dt;
      b.mesh.scale.set(1.12, 0.9, 1.12);
    } else {
      b.mesh.scale.x += (1 - b.mesh.scale.x) * Math.min(1, dt * 16);
      b.mesh.scale.y += (1 - b.mesh.scale.y) * Math.min(1, dt * 16);
      b.mesh.scale.z += (1 - b.mesh.scale.z) * Math.min(1, dt * 16);
    }
  });

  // Kamera over-the-shoulder + cutscene override + shake
  const cut = camFocusOverride.active;
  const desiredTarget = cut ? camFocusOverride.pos : new THREE.Vector3(player.x, 0, player.z);
  camTarget.lerp(desiredTarget, 1 - Math.exp(-(cut ? 5 : 14) * dt));
  camTinggi += ((cut ? 0 : player.y || 0) - camTinggi) * (1 - Math.exp(-6 * dt));
  const k = 1 - Math.exp(-5.2 * dt);
  camDist += ((cut ? camFocusOverride.zoom * 0.65 : CAM.dist) - camDist) * k;
  camShoulder += ((cut ? 0 : CAM.shoulder) - camShoulder) * k;

  let sx = 0, sy = 0;
  if (shakePower > 0.01) {
    sx = (Math.random() - 0.5) * shakePower * 0.4;
    sy = (Math.random() - 0.5) * shakePower * 0.4;
    shakePower *= Math.pow(0.008, dt);
  } else {
    shakePower = 0;
  }

  const fx = Math.sin(camYaw), fz = Math.cos(camYaw); // depan
  const rx = -fz, rz = fx;                            // kanan
  camera.position.set(
    camTarget.x - fx * camDist + rx * (camShoulder + sx),
    CAM.height + (camDist - CAM.dist) * 0.45 + (cut ? 0 : camPitch) + sy + camTinggi,
    camTarget.z - fz * camDist + rz * (camShoulder + sx)
  );
  // Kamera tidak boleh masuk ke dalam hutan pembatas
  // Batas dilonggarkan bertahap saat pemain mendekati tepi / berada di wilayah baru
  const limit = WORLD_HALF - 1.4 + Math.max(0, Math.max(Math.abs(camTarget.x), Math.abs(camTarget.z)) - 27) * 10;
  const cx = camera.position.x, cz = camera.position.z;
  camera.position.x = Math.max(-limit, Math.min(limit, cx));
  camera.position.z = Math.max(-limit, Math.min(limit, cz));
  camera.position.y += Math.hypot(cx - camera.position.x, cz - camera.position.z) * 0.45;
  const ahead = cut ? 0 : CAM.lookAhead;
  camera.lookAt(
    camTarget.x + fx * ahead + rx * camShoulder,
    CAM.lookHeight + camTinggi,
    camTarget.z + fz * ahead + rz * camShoulder
  );
  mouseWorld.set(player.x + fx * 3, 0, player.z + fz * 3); // serangan ke arah kamera

  renderer.render(scene, camera);

  // Mini-map live update
  if (typeof drawMinimap === 'function' && gameState === 'playing' && LF_fps.frame % 6 === 0) {
    drawMinimap();
  }

  // Screen-space projected labels (NPC tags, enemy HP, floating damage)
  npcTags.forEach(({ npc, el }) => {
    const p = projectToScreen(npc.x, 2.25, npc.z);
    el.style.left = `${p.x}px`;
    el.style.top = `${p.y}px`;
    el.style.display = p.visible && !Dialogue.active && npc.mesh.parent ? 'block' : 'none';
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

'use strict';

function buildHeroVoxel() {
  const g = new THREE.Group();
  // Legs
  const legL = makeVoxel(0.28, 0.42, 0.28, 0x2c3e5e, -0.18, 0.21, 0, { edges: true });
  const legR = makeVoxel(0.28, 0.42, 0.28, 0x2c3e5e, 0.18, 0.21, 0, { edges: true });
  // Boots
  legL.add(makeVoxel(0.3, 0.14, 0.34, 0x5c3c24, 0, -0.15, 0.02));
  legR.add(makeVoxel(0.3, 0.14, 0.34, 0x5c3c24, 0, -0.15, 0.02));
  g.add(legL, legR);

  // Torso (cloak & tunic)
  const body = new THREE.Group();
  body.position.y = 0.72;
  body.add(makeVoxel(0.66, 0.62, 0.38, 0x2b7a78, 0, 0, 0, { tex: 'fabric', edges: true }));
  body.add(makeVoxel(0.7, 0.14, 0.42, 0x7d4c24, 0, -0.22, 0)); // Belt
  body.add(makeVoxel(0.16, 0.16, 0.08, 0xf0b84b, 0, -0.22, 0.21)); // Buckle
  // Red scarf
  body.add(makeVoxel(0.7, 0.18, 0.44, 0xd64545, 0, 0.28, 0, { tex: 'fabric', edges: true }));
  const scarfTail = makeVoxel(0.22, 0.48, 0.1, 0xb83232, 0.12, 0.08, -0.26, { tex: 'fabric' });
  body.add(scarfTail);

  // Head
  const head = makeVoxel(0.62, 0.58, 0.58, 0xf0c49a, 0, 0.66, 0, { edges: true });
  // Hair
  head.add(makeVoxel(0.68, 0.22, 0.64, 0x2f2521, 0, 0.24, -0.02, { edges: true }));
  head.add(makeVoxel(0.66, 0.26, 0.16, 0x2f2521, 0, 0.08, -0.26));
  head.add(makeVoxel(0.24, 0.12, 0.16, 0x2f2521, -0.18, 0.18, 0.26));
  // Eyes
  head.add(makeVoxel(0.1, 0.12, 0.05, 0x161922, -0.15, -0.02, 0.29));
  head.add(makeVoxel(0.1, 0.12, 0.05, 0x161922, 0.15, -0.02, 0.29));
  body.add(head);

  // Arms
  const armL = new THREE.Group();
  armL.position.set(0.46, 0.16, 0);
  armL.add(makeVoxel(0.24, 0.48, 0.24, 0x2b7a78, 0, -0.12, 0, { tex: 'fabric', edges: true }));
  armL.add(makeVoxel(0.22, 0.18, 0.22, 0xf0c49a, 0, -0.36, 0));
  body.add(armL);

  const armR = new THREE.Group();
  armR.position.set(-0.46, 0.16, 0); // karakter menghadap +Z, jadi kanan = -X
  armR.add(makeVoxel(0.24, 0.48, 0.24, 0x2b7a78, 0, -0.12, 0, { tex: 'fabric', edges: true }));
  armR.add(makeVoxel(0.22, 0.18, 0.22, 0xf0c49a, 0, -0.36, 0));

  // Sword Pivot
  const sword = new THREE.Group();
  sword.position.set(0, -0.32, 0.14);
  sword.rotation.x = Math.PI / 2 - 0.3;
  const hilt = makeVoxel(0.1, 0.34, 0.1, 0x5c3c24, 0, 0, 0, { tex: 'bark' });
  const guard = makeVoxel(0.36, 0.09, 0.14, 0xc99c3c, 0, 0.18, 0, { tex: 'metal', edges: true });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xb88b58,
    map: typeof Tekstur !== 'undefined' ? Tekstur.get('metal', 1, 2) : null,
    roughness: 0.48,
    metalness: 0.22,
    flatShading: true
  });
  const blade = new THREE.Mesh(getBoxGeo(0.16, 1.05, 0.08), bladeMat);
  blade.position.set(0, 0.72, 0);
  blade.castShadow = true;
  blade.add(new THREE.LineSegments(new THREE.EdgesGeometry(blade.geometry), edgeLineMat));
  sword.add(hilt, guard, blade);
  armR.add(sword);
  body.add(armR);

  g.add(body);
  g.userData = { legL, legR, armL, armR, body, scarfTail, sword, blade, bladeMat };
  return g;
}

function buildNpcVoxel(type) {
  const g = new THREE.Group();
  if (type === 'bima') {
    // Tetua Bima (Elder with cloak, beard, staff)
    g.add(makeVoxel(0.68, 0.88, 0.44, 0x7d4c32, 0, 0.44, 0, { tex: 'fabric', edges: true }));
    g.add(makeVoxel(0.76, 0.28, 0.5, 0xa86c3b, 0, 0.84, 0, { tex: 'fabric', edges: true }));
    const head = makeVoxel(0.6, 0.56, 0.56, 0xe0b286, 0, 1.24, 0, { edges: true });
    head.add(makeVoxel(0.66, 0.2, 0.62, 0xd8dce3, 0, 0.24, -0.02));
    head.add(makeVoxel(0.46, 0.34, 0.2, 0xd8dce3, 0, -0.24, 0.26)); // Beard
    head.add(makeVoxel(0.1, 0.1, 0.05, 0x1a1d24, -0.14, 0.02, 0.29));
    head.add(makeVoxel(0.1, 0.1, 0.05, 0x1a1d24, 0.14, 0.02, 0.29));
    g.add(head);
    // Lantern staff
    g.add(makeVoxel(0.12, 1.75, 0.12, 0xd9cbb8, 0.56, 0.88, 0.18, { tex: 'bark' }));
    g.add(makeVoxel(0.28, 0.28, 0.28, 0xffc857, 0.56, 1.72, 0.18, { emissive: 0xff9f1c, emissiveIntensity: 0.9, castShadow: false }));
  } else if (type === 'raka') {
    // Raka Tua: penjaga bara, jubah lumut + lentera bara
    g.add(makeVoxel(0.7, 0.9, 0.46, 0x3f4a3a, 0, 0.45, 0, { tex: 'fabric', edges: true }));
    g.add(makeVoxel(0.78, 0.26, 0.52, 0x6b5a3a, 0, 0.86, 0, { tex: 'fabric', edges: true }));
    const head = makeVoxel(0.6, 0.56, 0.56, 0xd9a97f, 0, 1.26, 0, { edges: true });
    head.add(makeVoxel(0.7, 0.3, 0.66, 0x3f4a3a, 0, 0.2, -0.02));
    head.add(makeVoxel(0.4, 0.26, 0.16, 0xb9b2a6, 0, -0.24, 0.26));
    head.add(makeVoxel(0.1, 0.1, 0.05, 0x1a1d24, -0.14, 0.02, 0.29));
    head.add(makeVoxel(0.1, 0.1, 0.05, 0x1a1d24, 0.14, 0.02, 0.29));
    g.add(head);
    g.add(makeVoxel(0.1, 1.2, 0.1, 0xd9cbb8, -0.56, 0.6, 0.2, { tex: 'bark' }));
    g.add(makeVoxel(0.26, 0.3, 0.26, 0xff7b29, -0.56, 1.3, 0.2, { emissive: 0xff4500, emissiveIntensity: 1.1, castShadow: false }));
  } else {
    // Kira (Researcher with glasses, cyan coat, backpack)
    g.add(makeVoxel(0.26, 0.4, 0.26, 0x263147, -0.16, 0.2, 0, { edges: true }));
    g.add(makeVoxel(0.26, 0.4, 0.26, 0x263147, 0.16, 0.2, 0, { edges: true }));
    g.add(makeVoxel(0.62, 0.58, 0.38, 0x3b6e9c, 0, 0.69, 0, { tex: 'fabric', edges: true }));
    g.add(makeVoxel(0.48, 0.52, 0.28, 0x5c432c, 0, 0.72, -0.3, { tex: 'crate', edges: true })); // Backpack
    g.add(makeVoxel(0.18, 0.18, 0.18, 0x58d5e8, 0, 0.86, -0.44, { emissive: 0x36b5cc, emissiveIntensity: 0.8 }));
    const head = makeVoxel(0.58, 0.54, 0.54, 0xf2caa2, 0, 1.24, 0, { edges: true });
    head.add(makeVoxel(0.66, 0.26, 0.62, 0x6b3a2e, 0, 0.22, -0.02));
    head.add(makeVoxel(0.56, 0.14, 0.08, 0x58d5e8, 0, 0.02, 0.28, { emissive: 0x36b5cc, emissiveIntensity: 0.4 })); // Goggles
    g.add(head);
  }
  return g;
}

function buildEnemyVoxel(type) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: type === 'rusher' ? 0xb52b3b : type === 'shooter' ? 0x4b3f6b : 0x8e95ad,
    map: typeof Tekstur !== 'undefined' ? Tekstur.get(type === 'boss' ? 'anomaly' : 'stone', 1, 1) : null,
    roughness: type === 'boss' ? 0.58 : 0.72,
    metalness: type === 'boss' ? 0.24 : 0.12,
    flatShading: true
  });

  if (type === 'rusher') {
    const core = new THREE.Mesh(getBoxGeo(0.76, 0.56, 0.82), bodyMat);
    core.position.y = 0.42;
    core.castShadow = true;
    core.add(new THREE.LineSegments(new THREE.EdgesGeometry(core.geometry), edgeLineMat));
    g.add(core);
    // Spikes & glowing eyes
    g.add(makeVoxel(0.18, 0.28, 0.18, 0xe85a4f, 0, 0.8, -0.08));
    g.add(makeVoxel(0.14, 0.14, 0.08, 0xffe066, -0.2, 0.48, 0.42, { emissive: 0xffaa00, emissiveIntensity: 0.9 }));
    g.add(makeVoxel(0.14, 0.14, 0.08, 0xffe066, 0.2, 0.48, 0.42, { emissive: 0xffaa00, emissiveIntensity: 0.9 }));
    // Legs
    const legs = [];
    [[-0.36, 0.22], [0.36, 0.22], [-0.36, -0.22], [0.36, -0.22]].forEach(([lx, lz]) => {
      const l = makeVoxel(0.18, 0.26, 0.18, 0x3b1820, lx, 0.13, lz);
      legs.push(l);
      g.add(l);
    });
    g.userData = { bodyMat, core, legs };
  } else if (type === 'shooter') {
    const base = new THREE.Mesh(getBoxGeo(0.78, 0.45, 0.78), bodyMat);
    base.position.y = 0.23;
    base.castShadow = true;
    base.add(new THREE.LineSegments(new THREE.EdgesGeometry(base.geometry), edgeLineMat));
    const torso = new THREE.Mesh(getBoxGeo(0.66, 0.95, 0.66), bodyMat);
    torso.position.y = 0.95;
    torso.castShadow = true;
    torso.add(new THREE.LineSegments(new THREE.EdgesGeometry(torso.geometry), edgeLineMat));
    const orb = makeVoxel(0.36, 0.36, 0.36, 0xff9f1c, 0, 1.72, 0, { emissive: 0xff5400, emissiveIntensity: 1.0, castShadow: false });
    const eye = makeVoxel(0.36, 0.16, 0.08, 0xff5400, 0, 1.06, 0.34, { emissive: 0xff3b00, emissiveIntensity: 1.0 });
    g.add(base, torso, orb, eye);
    g.userData = { bodyMat, core: torso, orb };
  } else {
    // Mini-Boss: Golem Anomali
    const legL = makeVoxel(0.68, 1.1, 0.68, 0x262a36, -0.62, 0.55, 0, { edges: true });
    const legR = makeVoxel(0.68, 1.1, 0.68, 0x262a36, 0.62, 0.55, 0, { edges: true });
    const torso = new THREE.Mesh(getBoxGeo(2.1, 1.65, 1.4), bodyMat);
    torso.position.y = 1.9;
    torso.castShadow = true;
    torso.add(new THREE.LineSegments(new THREE.EdgesGeometry(torso.geometry), edgeLineMat));

    const chestCore = makeVoxel(0.66, 0.66, 0.25, 0x58e6ff, 0, 1.95, 0.66, { emissive: 0x00b4d8, emissiveIntensity: 1.3 });
    const head = makeVoxel(1.15, 0.88, 1.05, 0x363b4d, 0, 3.12, 0.08, { edges: true });
    head.add(makeVoxel(0.75, 0.18, 0.1, 0xff4757, 0, 0.02, 0.54, { emissive: 0xff2233, emissiveIntensity: 1.4 }));
    head.add(makeVoxel(0.24, 0.48, 0.24, 0x58e6ff, -0.58, 0.28, 0, { emissive: 0x00b4d8, emissiveIntensity: 1.0 }));
    head.add(makeVoxel(0.24, 0.48, 0.24, 0x58e6ff, 0.58, 0.28, 0, { emissive: 0x00b4d8, emissiveIntensity: 1.0 }));

    const armL = new THREE.Group();
    armL.position.set(-1.42, 2.35, 0);
    armL.add(makeVoxel(0.68, 1.55, 0.68, 0x3b4254, 0, -0.65, 0, { edges: true }));
    armL.add(makeVoxel(0.84, 0.52, 0.84, 0x58e6ff, 0, -1.42, 0, { emissive: 0x0096c7, emissiveIntensity: 0.7 }));

    const armR = new THREE.Group();
    armR.position.set(1.42, 2.35, 0);
    armR.add(makeVoxel(0.68, 1.55, 0.68, 0x3b4254, 0, -0.65, 0, { edges: true }));
    armR.add(makeVoxel(0.84, 0.52, 0.84, 0xff4757, 0, -1.42, 0, { emissive: 0xd90429, emissiveIntensity: 0.7 }));

    const shoulderL = makeVoxel(0.55, 0.55, 0.55, 0x58e6ff, -1.5, 3.35, -0.2, { emissive: 0x00b4d8, emissiveIntensity: 0.9 });
    const shoulderR = makeVoxel(0.55, 0.55, 0.55, 0x58e6ff, 1.5, 3.35, -0.2, { emissive: 0x00b4d8, emissiveIntensity: 0.9 });

    g.add(legL, legR, torso, chestCore, head, armL, armR, shoulderL, shoulderR);
    g.userData = { bodyMat, core: torso, chestCore, armL, armR, legL, legR, shoulderL, shoulderR };
  }
  return g;
}

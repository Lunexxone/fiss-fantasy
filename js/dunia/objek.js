'use strict';

function buildTreeVoxel(x, z, scale = 1, tint = 0x3a7d44) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.add(makeVoxel(0.55, 1.7, 0.55, 0x6b4423, 0, 0.85, 0, { edges: true }));
  g.add(makeVoxel(2.0, 0.9, 2.0, tint, 0, 2.0, 0, { edges: true }));
  g.add(makeVoxel(1.5, 0.85, 1.5, tint + 0x0d1508, 0, 2.75, 0, { edges: true }));
  g.add(makeVoxel(0.85, 0.75, 0.85, tint + 0x16220e, 0, 3.45, 0, { edges: true }));
  return g;
}

function buildCampfireVoxel(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // Stone ring
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    g.add(makeVoxel(0.32, 0.22, 0.32, i % 2 ? 0x707787 : 0x5c6270, Math.cos(ang) * 0.72, 0.11, Math.sin(ang) * 0.72));
  }
  // Logs
  const log1 = makeVoxel(0.95, 0.2, 0.22, 0x59361a, 0, 0.16, 0);
  log1.rotation.y = Math.PI / 4;
  const log2 = makeVoxel(0.95, 0.2, 0.22, 0x472912, 0, 0.16, 0);
  log2.rotation.y = -Math.PI / 4;
  g.add(log1, log2);
  // Animated flames
  const flame1 = makeVoxel(0.42, 0.65, 0.42, 0xff6b21, 0, 0.48, 0, { emissive: 0xff4500, emissiveIntensity: 1.3, castShadow: false });
  const flame2 = makeVoxel(0.28, 0.82, 0.28, 0xffcf40, 0.04, 0.56, -0.02, { emissive: 0xffaa00, emissiveIntensity: 1.4, castShadow: false });
  g.add(flame1, flame2);

  const light = new THREE.PointLight(0xff9436, 2.6, 13, 1.5);
  light.position.set(0, 1.6, 0);
  g.add(light);

  // Halo ring on ground
  const halo = new THREE.Mesh(
    getBoxGeo(2.4, 0.03, 2.4),
    new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0.14 })
  );
  halo.position.y = 0.03;
  g.add(halo);

  g.userData = { flame1, flame2, light, halo };
  return g;
}

function buildTentVoxel(x, z, rotY = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.add(makeVoxel(2.2, 0.14, 2.6, 0x4a3828, 0, 0.07, 0));
  g.add(makeVoxel(2.0, 0.8, 2.4, 0xc9b38c, 0, 0.54, 0, { edges: true }));
  g.add(makeVoxel(1.4, 0.65, 2.44, 0xa84336, 0, 1.24, 0, { edges: true }));
  g.add(makeVoxel(0.7, 0.48, 2.48, 0x8f3328, 0, 1.76, 0, { edges: true }));
  g.add(makeVoxel(0.9, 0.85, 0.14, 0x1b1e28, 0, 0.54, 1.18));
  return g;
}

function buildCrateVoxel(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0.42, z);
  g.add(makeVoxel(0.84, 0.84, 0.84, 0x9c6a3c, 0, 0, 0, { edges: true }));
  g.add(makeVoxel(0.88, 0.14, 0.88, 0x6b4524, 0, 0.28, 0));
  g.add(makeVoxel(0.88, 0.14, 0.88, 0x6b4524, 0, -0.28, 0));
  return g;
}

function buildCrystalCluster(x, z, color = 0x58e6ff) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const c1 = makeVoxel(0.42, 1.6, 0.42, color, 0, 0.72, 0, { emissive: color, emissiveIntensity: 0.75, edges: true });
  c1.rotation.z = 0.12;
  const c2 = makeVoxel(0.32, 1.05, 0.32, color, 0.38, 0.45, 0.18, { emissive: color, emissiveIntensity: 0.75, edges: true });
  c2.rotation.z = -0.28;
  const c3 = makeVoxel(0.28, 0.85, 0.28, color, -0.34, 0.36, -0.22, { emissive: color, emissiveIntensity: 0.75, edges: true });
  c3.rotation.x = -0.22;
  g.add(c1, c2, c3);
  return g;
}

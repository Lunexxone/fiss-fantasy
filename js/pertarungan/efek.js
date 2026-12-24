'use strict';

const enemies = [];
const projectiles = [];
const particles = [];
const drops = [];
const telegraphs = []; // red voxel tiles on ground
const fxTexts = []; // floating damage numbers
let hitStop = 0;

function spawnTelegraph(x, z, w, d, life = 0.65, color = 0xff2e3b) {
  const m = new THREE.Mesh(
    getBoxGeo(w, 0.08, d),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
  );
  m.position.set(x, 0.08, z);
  scene.add(m);
  telegraphs.push({ mesh: m, life, maxLife: life });
}

// Material partikel dipakai ulang per warna
const particleMats = new Map();
function getParticleMat(color) {
  if (!particleMats.has(color)) particleMats.set(color, new THREE.MeshLambertMaterial({ color }));
  return particleMats.get(color);
}

function spawnVoxelBurst(x, y, z, color, count = 10, speed = 5.5, size = 0.22) {
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      getBoxGeo(size, size, size),
      getParticleMat(color)
    );
    m.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.4);
    m.castShadow = false;
    scene.add(m);
    const ang = Math.random() * Math.PI * 2;
    const spd = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      mesh: m,
      vx: Math.cos(ang) * spd,
      vy: 2.2 + Math.random() * 4.5,
      vz: Math.sin(ang) * spd,
      vrx: (Math.random() - 0.5) * 10,
      vry: (Math.random() - 0.5) * 10,
      life: 0.45 + Math.random() * 0.4,
      maxLife: 0.85,
      gravity: 16
    });
  }
}

function spawnDamageText(x, y, z, text, color = '#fff2c2', big = false) {
  const el = document.createElement('div');
  el.className = 'dmg-num';
  el.textContent = text;
  el.style.color = color;
  if (big) el.style.fontSize = '19px';
  document.getElementById('world-fx').appendChild(el);
  fxTexts.push({ el, x, y, z, vy: 1.8, life: 0.78, maxLife: 0.78 });
}

function spawnDrop(x, z, type, amount = 1) {
  const colMap = {
    wood: 0x9c6a3c, iron: 0xc2cbd9, ember: 0xff7b29, core: 0x58e6ff, ration: 0xeb9d3d, potion: 0xe04f6b
  };
  const col = colMap[type] || 0xffffff;
  const m = makeVoxel(0.42, 0.42, 0.42, col, x, 0.5, z, { emissive: col, emissiveIntensity: 0.45, edges: true });
  scene.add(m);
  drops.push({ x, z, type, amount, mesh: m, age: Math.random() * 5 });
}

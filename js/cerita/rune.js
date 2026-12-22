'use strict';

// Tiga Rune Lembah + Altar Bos. Alur: 3 Balok Inti -> cari 3 rune -> nyalakan altar -> bos.
const RUNES = [
  { id: 'embun', name: 'Embun Tua', area: 'Hutan Dalam', x: 15.8, z: -5.8, color: 0x7be0ad, guard: ['rusher', 13.2, -7.8] },
  { id: 'gema', name: 'Gema Retak', area: 'Reruntuhan', x: -14.8, z: -4.2, color: 0x58e6ff, guard: ['shooter', -16, -8.6] },
  { id: 'bara', name: 'Bara Terakhir', area: 'Jurang terluar', x: 17.5, z: -15.5, color: 0xff7b29, guard: ['shooter', 15.2, -13.2] }
];
const ALTAR_POS = { x: 0, z: -12.5 };
const runeObjs = [];
let altarBusy = false;

function makeRuneMesh(color) {
  const g = new THREE.Group();
  const core = makeVoxel(0.55, 0.55, 0.55, color, 0, 0, 0, { emissive: color, emissiveIntensity: 1.1, edges: true, castShadow: false });
  core.rotation.set(Math.PI / 4, 0, Math.PI / 4);
  g.add(core);
  g.add(new THREE.PointLight(color, 1.6, 6, 1.5));
  return g;
}

function spawnRunes() {
  if (runeObjs.length) return;
  RUNES.forEach(r => {
    if (Story.runes.includes(r.id)) return;
    const mesh = makeRuneMesh(r.color);
    mesh.position.set(r.x, 1.1, r.z);
    scene.add(mesh);
    runeObjs.push({ ...r, mesh, taken: false });
    spawnEnemy(r.guard[0], r.guard[1], r.guard[2]); // penjaga rune
  });
}

function startRuneQuest() {
  Story.questId = 'collect_runes';
  Story.updateHUD();
  spawnRunes();
  SFX.chime();
  toast('Tiga Rune Lembah mulai bersinar di kejauhan!');
  Story.addClue('Tiga Rune Lembah: Embun Tua (Hutan Dalam), Gema Retak (Reruntuhan), Bara Terakhir (Jurang terluar).');
  saveGame(true);
}

function pickRune(r) {
  r.taken = true;
  scene.remove(r.mesh);
  Story.runes.push(r.id);
  SFX.chime();
  spawnVoxelBurst(r.x, 1.1, r.z, r.color, 14, 5, 0.22);
  toast(`Rune ${r.name} didapat (${Story.runes.length}/3)`);
  if (Story.runes.length >= 3) {
    Story.questId = 'activate_altar';
    toast('Semua rune terkumpul! Nyalakan Altar Bos di utara.');
  }
  Story.updateHUD();
  saveGame(true);
}

function updateRunes(dt) {
  const t = performance.now() * 0.003;
  for (const r of runeObjs) {
    if (r.taken) continue;
    r.mesh.position.y = 1.1 + Math.sin(t + r.x) * 0.18;
    r.mesh.rotation.y += dt * 1.8;
    if (gameState === 'playing' && Math.hypot(r.x - player.x, r.z - player.z) < 1.2) pickRune(r);
  }
}

function nearAltar() {
  return Story.questId === 'activate_altar' && !altarBusy &&
    Math.hypot(player.x - ALTAR_POS.x, player.z - ALTAR_POS.z) < 3.4;
}

function activateAltar() {
  if (altarBusy) return;
  altarBusy = true;
  Dialogue.start([
    { speaker: 'RAKA', text: 'Rune Embun Tua... Gema Retak... Bara Terakhir. Satu per satu kupasang di batu altar.' },
    { speaker: 'RAKA', text: 'Segelnya bergetar. Inilah saatnya.' }
  ], () => {
    RUNES.forEach((r, i) => {
      const a = (i / 3) * Math.PI * 2;
      const m = makeRuneMesh(r.color);
      m.position.set(ALTAR_POS.x + Math.cos(a) * 2.3, 1.7, ALTAR_POS.z + Math.sin(a) * 2.3);
      scene.add(m);
    });
    SFX.bell();
    shakePower = Math.max(shakePower, 0.8);
    toast('Lonceng balok berdentang di seluruh lembah...');
    setTimeout(() => { triggerChapter3Boss(); altarBusy = false; }, 1800);
  }, { x: ALTAR_POS.x, z: ALTAR_POS.z, zoom: 11 });
}

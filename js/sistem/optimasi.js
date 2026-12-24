'use strict';

// === Optimasi performa ===
// Balok dunia yang diam digabung jadi beberapa mesh besar supaya perintah gambar jauh berkurang.

// Objek yang bergerak / bisa hilang tidak boleh digabung
function LF_Optimasi_dinamis() {
  const s = new Set();
  clouds.forEach(c => s.add(c.mesh));
  crystals.forEach(c => s.add(c));
  breakables.forEach(b => s.add(b.mesh));
  fireflies.forEach(f => s.add(f.mesh));
  braziers.forEach(b => s.add(b.userData.flame));
  campfires.forEach(c => { s.add(c.mesh.userData.flame1); s.add(c.mesh.userData.flame2); });
  if (typeof worldAnimProps !== 'undefined') {
    worldAnimProps.forEach(p => {
      if (p.userData && p.userData.floatingChunk) s.add(p.userData.floatingChunk);
      else s.add(p);
    });
  }
  // Di PC pohon tetap bergoyang; di mode hemat goyangan dimatikan
  if (!LF_HEMAT) swayingTrees.forEach(t => s.add(t.userData.canopy));
  return s;
}

function LF_Optimasi_gabung(akar) {
  const dinamis = LF_Optimasi_dinamis();
  const kelompok = new Map();
  scene.updateMatrixWorld(true);

  const kumpulkan = (o) => {
    if (dinamis.has(o)) return;
    const bisa = (o.isMesh && !o.isInstancedMesh) || o.isLineSegments;
    if (bisa && (o.isLineSegments || !o.material.transparent)) {
      const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      // Dikelompokkan per petak 24x24 agar yang di luar layar tetap tidak digambar
      const key = [o.material.uuid, o.castShadow, o.receiveShadow, Math.floor(p.x / 24), Math.floor(p.z / 24)].join('|');
      if (!kelompok.has(key)) kelompok.set(key, []);
      kelompok.get(key).push(o);
    }
    o.children.forEach(kumpulkan);
  };
  akar.forEach(kumpulkan);

  const lama = [];
  kelompok.forEach(daftar => {
    const contoh = daftar[0];
    const atribut = contoh.isLineSegments ? ['position'] : ['position', 'normal', 'uv'];
    const data = atribut.map(() => []);
    daftar.forEach(o => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      atribut.forEach((a, i) => { for (const v of g.attributes[a].array) data[i].push(v); });
      g.dispose();
      lama.push(o);
    });
    const geo = new THREE.BufferGeometry();
    atribut.forEach((a, i) => geo.setAttribute(a, new THREE.Float32BufferAttribute(data[i], a === 'uv' ? 2 : 3)));
    const hasil = contoh.isLineSegments ? new THREE.LineSegments(geo, contoh.material) : new THREE.Mesh(geo, contoh.material);
    hasil.castShadow = contoh.castShadow;
    hasil.receiveShadow = contoh.receiveShadow;
    hasil.matrixAutoUpdate = false;
    scene.add(hasil);
  });

  // Lepas balok lama; anak yang dinamis dipindah ke scene dengan posisi yang sama
  dinamis.forEach(o => { if (lama.includes(o.parent)) scene.attach(o); });
  lama.forEach(o => o.parent && o.parent.remove(o));
}

// Mode hemat: karakter lain tanpa garis tepi, dan bagian kecil tidak membuat bayangan
function LF_Optimasi_karakter(mesh) {
  if (!LF_HEMAT) return;
  mesh.traverse(o => {
    if (o.isLineSegments) o.visible = false;
    else if (o.isMesh) {
      const p = o.geometry.parameters;
      if (Math.max(p.width, p.height, p.depth) < 0.4) o.castShadow = false;
    }
  });
}

// Satu lampu api unggun dipakai bergantian (yang terdekat), bukan tiga lampu sekaligus
const LF_lampuApi = new THREE.PointLight(0xff9436, 2.7, 15, 1.45);

function LF_Optimasi_dunia(akar) {
  LF_Optimasi_gabung(akar);
  npcs.forEach(n => LF_Optimasi_karakter(n.mesh));

  campfires.forEach(cf => cf.mesh.remove(cf.mesh.userData.light)); // intensitasnya tetap dipakai sebagai data
  scene.add(LF_lampuApi);

  if (LF_HEMAT) {
    matCache.forEach(m => { m.bumpMap = null; m.needsUpdate = true; });
    fireflies.forEach((f, i) => { if (i % 2) f.mesh.visible = false; });
  }
}

// Resolusi adaptif: turun kalau frame lambat, naik lagi kalau sudah lancar
const LF_fps = { rasio: renderer.getPixelRatio(), maks: renderer.getPixelRatio(), jumlah: 0, total: 0, akhir: 0, frame: 0 };

function LF_Optimasi_frame(now) {
  const f = LF_fps;
  f.frame++;
  const jeda = now - f.akhir;
  f.akhir = now;
  if (jeda > 0 && jeda < 250) { f.total += jeda; f.jumlah++; }
  if (f.jumlah >= 90) {
    const rata = f.total / f.jumlah;
    let baru = f.rasio;
    if (rata > 28) baru = Math.max(0.75, f.rasio - 0.15);
    else if (rata < 18) baru = Math.min(f.maks, f.rasio + 0.1);
    if (baru !== f.rasio) { f.rasio = baru; renderer.setPixelRatio(baru); }
    f.total = f.jumlah = 0;
  }

  // Mode hemat: bayangan diperbarui setiap 2 frame
  if (!LF_HEMAT || f.frame % 2 === 0) renderer.shadowMap.needsUpdate = true;

  let dekat = null, jarak = Infinity;
  campfires.forEach(cf => {
    const d = gameState === 'title' ? Math.hypot(cf.x, cf.z - 8) : Math.hypot(cf.x - camTarget.x, cf.z - camTarget.z);
    if (d < jarak) { jarak = d; dekat = cf; }
  });
  if (!dekat) { LF_lampuApi.intensity = 0; return; } // wilayah tanpa api unggun
  LF_lampuApi.position.set(dekat.x, 1.6, dekat.z);
  LF_lampuApi.intensity = dekat.mesh.userData.light.intensity;
}

'use strict';

// === Pijakan dari bentuk balok yang benar-benar tampil di wilayah aktif ===
// Balok setinggi <= LF_Dunia_NAIK bisa dinaiki; yang lebih tinggi menjadi dinding.
const LF_Dunia_NAIK = 1.05;
const LF_Dunia_BADAN = 1.5;  // benda di atas kepala (ambang, daun) boleh dilewati di bawahnya
const LF_Dunia_TURUN = 2.6;  // beda turun lebih dari ini dianggap jurang
const LF_Dunia_petak = new Map();
const LF_Dunia_kunci = (x, z) => `${Math.floor(x / 2)},${Math.floor(z / 2)}`;

function LF_Dunia_catatPijakan(akar) {
  LF_Dunia_petak.clear();
  LF_Dunia_tambahPijakan(akar);
}

function LF_Dunia_tambahPijakan(akar) {
  const lewati = LF_Optimasi_dinamis();
  swayingTrees.forEach(t => lewati.add(t.userData.canopy));
  const inst = new THREE.Matrix4();
  const simpan = (geo, m) => {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const b = geo.boundingBox.clone().applyMatrix4(m);
    for (let i = Math.floor(b.min.x / 2); i <= Math.floor(b.max.x / 2); i++) {
      for (let j = Math.floor(b.min.z / 2); j <= Math.floor(b.max.z / 2); j++) {
        const k = `${i},${j}`;
        if (!LF_Dunia_petak.has(k)) LF_Dunia_petak.set(k, []);
        LF_Dunia_petak.get(k).push(b);
      }
    }
  };
  const telusuri = (o) => {
    if (lewati.has(o) || o.userData.lfBukanPijakan) return;
    if (o.isMesh && o.geometry.type === 'BoxGeometry' && !o.material.transparent) {
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          o.getMatrixAt(i, inst);
          simpan(o.geometry, inst.premultiply(o.matrixWorld));
        }
      } else simpan(o.geometry, o.matrixWorld);
    }
    o.children.forEach(telusuri);
  };
  scene.updateMatrixWorld(true);
  akar.forEach(telusuri);
}

const LF_Dunia_balokDi = (x, z) => (LF_Dunia_petak.get(LF_Dunia_kunci(x, z)) || [])
  .filter(b => x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z);

// Permukaan tertinggi yang terjangkau dari ketinggian "dari"; null bila tidak ada lantai
function LF_Dunia_tinggiTanah(x, z, dari = player.y || 0) {
  let h = null;
  for (const b of LF_Dunia_balokDi(x, z)) {
    if (b.max.y <= dari + LF_Dunia_NAIK && (h === null || b.max.y > h)) h = b.max.y;
  }
  return h;
}

// Pijakan tertinggi di bawah telapak, supaya karakter tidak tersangkut saat turun dari tepi balok
function LF_Dunia_pijak(x, z, y, r) {
  const h = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]
    .map(([dx, dz]) => LF_Dunia_tinggiTanah(x + dx, z + dz, y)).filter(v => v !== null);
  return h.length ? Math.max(...h) : null;
}

function LF_Dunia_terhalang(x, z, y, r) {
  return [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) =>
    LF_Dunia_balokDi(x + dx, z + dz).some(b => b.max.y > y + LF_Dunia_NAIK && b.min.y < y + LF_Dunia_BADAN));
}

// Dipanggil setelah posisi ent digeser dari (ax, az): menolak dinding/jurang, lalu menyetel ent.y
function LF_Dunia_langkah(ent, ax, az, r = 0.3) {
  const y = ent.y || 0;
  const sudahTerjepit = LF_Dunia_terhalang(ax, az, y, r);
  const boleh = (x, z) => {
    const h = LF_Dunia_pijak(x, z, y, r);
    return h !== null && h >= y - LF_Dunia_TURUN && (sudahTerjepit || !LF_Dunia_terhalang(x, z, h, r));
  };
  // Coba gerak penuh, lalu meluncur di salah satu sumbu
  const [x, z] = [[ent.x, ent.z], [ent.x, az], [ax, ent.z]].find(p => boleh(p[0], p[1])) || [ax, az];
  ent.x = x;
  ent.z = z;
  const h = LF_Dunia_pijak(x, z, y, r);
  if (h !== null) ent.y = h;
}

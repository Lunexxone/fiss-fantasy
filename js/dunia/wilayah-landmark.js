'use strict';

// Landmark per wilayah. Dipanggil loader saat wilayah dibangun, jadi ikut dibongkar otomatis.
function LF_Dunia_balok(x, y, z, sx, sy, sz, warna, opsi) {
  scene.add(makeVoxel(sx, sy, sz, warna, x, y, z, Object.assign({ castShadow: false, edges: true }, opsi)));
}
const LF_Dunia_nyala = (warna) => ({ emissive: warna, emissiveIntensity: 0.9 });

function LF_Dunia_bangunLandmark(w) {
  const [x, z] = w.pusat;
  if (w.id === 'region_1_bara') {
    // Penanda retakan (api unggun, Raka, dan G1 sudah ada di lembah)
    [[0, 0, 1.6], [0.9, 0.5, 1], [-0.8, -0.6, 0.9]].forEach(([dx, dz, p]) =>
      LF_Dunia_balok(5 + dx, 0.06, -5 + dz, p, 0.06, 0.28, 0xff4f8b, LF_Dunia_nyala(0xff2d6a)));
  } else if (w.id === 'region_2_sunyi') {
    const lantai = (dx, dz) => LF_Dunia_tinggiTerasKabut(dx, dz);
    // 2 Lentera Ingatan
    [[7, 7.8], [-9, 4.8]].forEach(([dx, dz]) => { // di belakang titik cerita
      const y = lantai(dx, dz);
      LF_Dunia_balok(x + dx, y + 0.8, z + dz, 0.3, 1.6, 0.3, 0x54616a);
      LF_Dunia_balok(x + dx, y + 1.9, z + dz, 0.7, 0.7, 0.7, 0x9fe8ff, LF_Dunia_nyala(0x58c8ff));
      addBoxCollider(x + dx, z + dz, 0.5, 0.5);
    });
    // Batas arena Penjaga Lembah
    const a = LF_Dunia_altarDi(w.id);
    for (let i = 0; i < 12; i++) {
      const s = i * Math.PI / 6, px = a.x + Math.cos(s) * 4.2, pz = a.z + Math.sin(s) * 4.2;
      LF_Dunia_balok(px, lantai(px - x, pz - z) + 0.15, pz, 0.7, 0.3, 0.7, 0x7a858c);
    }
  } else if (w.id === 'region_3_gema') {
    // Pilar batu terbelah
    [-8.5, 8.5].forEach(dx => {
      [-0.65, 0.65].forEach((s, i) => LF_Dunia_balok(x + dx + s, 2.3 - i * 0.4, z - 8.5, 0.9, 4.6 - i * 0.8, 1.6, 0x878b84));
      addBoxCollider(x + dx, z - 8.5, 2.4, 1.8);
    });
    // 2 prasasti arsip
    [-9, 9].forEach(dx => {
      LF_Dunia_balok(x + dx, 1.2, z + 6.5, 1.8, 2.4, 0.5, 0x5d6658);
      LF_Dunia_balok(x + dx, 1.4, z + 6.79, 1.2, 1.2, 0.08, 0x58e6ff, LF_Dunia_nyala(0x2aa8d8));
      addBoxCollider(x + dx, z + 6.5, 1.8, 0.6);
    });
  } else if (w.id === 'region_4_altar') {
    // 3 segel I-III mengelilingi Inti Retakan
    [270, 150, 30].forEach((deg, i) => {
      const s = deg * Math.PI / 180, px = x + Math.cos(s) * 7, pz = z + Math.sin(s) * 7;
      LF_Dunia_balok(px, 1.14, pz, 1.8, 1, 1.2, 0x17151a);
      for (let n = 0; n <= i; n++) {
        LF_Dunia_balok(px + (n - i / 2) * 0.4, 1.9, pz, 0.2, 0.5, 0.2, 0xffd36a, LF_Dunia_nyala(0xffb52e));
      }
      addBoxCollider(px, pz, 1.8, 1.2);
    });
    // Inti Retakan melayang di atas titik ritual
    LF_Dunia_balok(x, 4.2, z, 1, 2.2, 1, 0xffd36a, LF_Dunia_nyala(0xff8a1f));
  }
}

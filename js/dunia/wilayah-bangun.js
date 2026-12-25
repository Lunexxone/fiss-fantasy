'use strict';

// === Builder 7 diorama wilayah voxel isometrik ===
// Setiap wilayah memakai LF_Dunia_buatBatcher() (InstancedMesh) untuk blok
// tanah/rumput/batu/pohon yang berulang, dengan 2-3 variasi warna permukaan.

// Helper kunang-kunang/partikel ambien di atas wilayah
function LF_Dunia_sebarPartikel(cx, cz, jumlah, warnaList, lebar = 30, tinggiMin = 0.8, tinggiRentang = 3.2) {
  for (let i = 0; i < jumlah; i++) {
    const col = warnaList[i % warnaList.length];
    const f = makeVoxel(0.14, 0.14, 0.14, col, 0, 0, 0, {
      emissive: col, emissiveIntensity: 1.5, castShadow: false, receiveShadow: false
    });
    const baseX = cx + (Math.random() - 0.5) * lebar;
    const baseZ = cz + (Math.random() - 0.5) * lebar;
    const baseY = tinggiMin + Math.random() * tinggiRentang;
    f.position.set(baseX, baseY, baseZ);
    scene.add(f);
    fireflies.push({ mesh: f, baseX, baseY, baseZ, phase: Math.random() * Math.PI * 2, spd: 0.55 + Math.random() * 0.85 });
  }
}

// ---------------------------------------------------------------------------
// 1. HUTAN BARA (region_1_hutan)
// Pelengkap diorama di atas buildWorld() agar tetap kompatibel dengan cerita,
// NPC, rune, dan api unggun awal. Tanpa titik summon mini-boss.
// ---------------------------------------------------------------------------
function LF_Dunia_hiasHutanBara() {
  const bat = LF_Dunia_buatBatcher();
  // Variasi balok rumput lumut & tanah hangat di sekitar api unggun
  for (let gx = -12; gx <= 12; gx += 2) {
    for (let gz = 2; gz <= 16; gz += 2) {
      if (Math.hypot(gx, gz - 8) < 2.2) continue;
      if (LF_Dunia_hash(gx, 1, gz) > 0.42) {
        bat.tambahPalet(gx, 0.025, gz, 1.85, 0.05, 1.85, LF_Dunia_PALET.rumputHutan);
      }
    }
  }
  // Gugus pohon pinus & pohon rimbun voxel bingkai diorama di tepi clearing
  const pinggir = [
    [-11.5, 5.5, 1.05, 'pinus'], [-13.2, 10.8, 1.15, 'pinus'],
    [10.2, 6.2, 1.05, 'pinus'], [12.5, 11.4, 1.12, 'bulat'],
    [-8.8, 15.8, 1.0, 'bulat'], [8.6, 15.2, 1.08, 'pinus']
  ];
  pinggir.forEach(([px, pz, s, jenis]) => {
    if (jenis === 'pinus') LF_Dunia_tambahPinusBatch(bat, px, 0, pz, s, 0x245443);
    else LF_Dunia_tambahPohonBulatBatch(bat, px, 0, pz, s, [0x91732e, 0xa88235, 0x6e692c], 0x5c3f28);
  });
  // Batu abu hangat kecil di pinggir clearing
  [[-6.8, 9.2], [5.8, 8.6], [-4.2, 13.8], [4.5, 12.6]].forEach(([rx, rz]) => {
    bat.tambahPalet(rx, 0.22, rz, 0.85, 0.44, 0.78, LF_Dunia_PALET.batuHangat);
    bat.tambahPalet(rx + 0.35, 0.14, rz - 0.2, 0.5, 0.28, 0.5, LF_Dunia_PALET.batuLumut);
  });
  bat.commit({ castShadow: false, receiveShadow: true });

  // Jamur bara hangat di sekitar clearing api unggun
  [[2.4, 9.2], [-2.8, 8.4], [1.4, 6.2], [-3.2, 11.8]].forEach(([mx, mz]) => {
    scene.add(LF_Dunia_bangunJamurWarna(mx, 0, mz, 0xffa640));
  });
  // Tidak ada summon mini-boss di Hutan Bara.
}

// ---------------------------------------------------------------------------
// 2. LEMBAH KABUT (region_2_lembah_kabut)
// Medan bertingkat (terraced voxel), sungai kecil/air terjun mini di tengah,
// 2 jembatan kayu pendek, tiang lentera hangat, gazebo di puncak, kabut biru-ungu.
// ---------------------------------------------------------------------------
function LF_Dunia_bangunLembahKabut(w) {
  const [x, z] = w.pusat;
  const bat = LF_Dunia_buatBatcher();

  // Lapisan tanah/batu dasar diorama
  bat.tambahPalet(x, -4.6, z, 34, 4.0, 34, LF_Dunia_PALET.batuKabut);
  bat.tambahPalet(x, -1.8, z, 36.4, 2.2, 36.4, LF_Dunia_PALET.tanahKabut);

  // Medan bertingkat (terraced voxel) 2x2 grid — memakai LF_Dunia_tinggiTerasKabut
  // agar rumput, tanah, tangga batu, properti, dan ketinggian pijakan selalu sama.
  for (let gx = -16; gx <= 16; gx += 2) {
    for (let gz = -16; gz <= 16; gz += 2) {
      const isRiver = LF_Dunia_sungaiKabut(gx, gz);
      if (isRiver) {
        bat.tambah(x + gx, -0.45, z + gz, 2.02, 0.4, 2.02, 0x3b6e8c);
      } else {
        const h = LF_Dunia_tinggiTerasKabut(gx, gz);
        // Tanah dari y=-0.8 sampai y=h-0.2; rumput tepat dari h-0.2 sampai h (tanpa z-fighting!)
        const hTanah = h + 0.6;
        bat.tambahPalet(x + gx, (h - 1.0) / 2, z + gz, 2.02, hTanah, 2.02, LF_Dunia_PALET.tanahKabut);
        bat.tambahPalet(x + gx, h - 0.1, z + gz, 2.02, 0.2, 2.02, LF_Dunia_PALET.rumputKabut);
      }
    }
  }

  // Pohon voxel biru-toska & emas pucat di tepi teras
  const pohon = [
    [-13.5, 11.5, 1.0, 'bulat', [0x518c85, 0x67a39b, 0x3f706b]],
    [-11.5, -2.5, 1.05, 'pinus', 0x2f5952],
    [-13.8, -11.5, 1.0, 'bulat', [0xb59c6b, 0xc9b17f, 0x998256]],
    [12.5, 10.5, 1.05, 'pinus', 0x2f5952],
    [13.5, 2.5, 0.95, 'bulat', [0x518c85, 0x67a39b, 0x3f706b]],
    [12.2, -9.5, 1.0, 'bulat', [0xb59c6b, 0xc9b17f, 0x998256]],
    [-5.8, -14.8, 0.92, 'pinus', 0x2b524c],
    [6.5, -13.5, 0.98, 'bulat', [0x518c85, 0x67a39b, 0x3f706b]]
  ];
  pohon.forEach(([dx, dz, s, jenis, data]) => {
    const py = Math.max(0, LF_Dunia_tinggiTerasKabut(dx, dz));
    if (jenis === 'pinus') LF_Dunia_tambahPinusBatch(bat, x + dx, py, z + dz, s, data);
    else LF_Dunia_tambahPohonBulatBatch(bat, x + dx, py, z + dz, s, data, 0x543c2b);
    addBoxCollider(x + dx, z + dz, 0.9 * s, 0.9 * s);
  });

  // Jalan batu bertingkat menuju gerbang timur (gate_1_2) & gerbang utara (gate_2_3)
  for (let i = -14; i <= 16; i += 2) {
    if (LF_Dunia_sungaiKabut(i, 4)) continue;
    const py = Math.max(0, LF_Dunia_tinggiTerasKabut(i, 4));
    bat.tambahPalet(x + i, py + 0.07, z + 4, 1.9, 0.14, 2.2, LF_Dunia_PALET.batuKabut);
  }
  for (let gz = 2; gz >= -16; gz -= 1.8) {
    if (LF_Dunia_sungaiKabut(0, gz)) continue;
    const py = Math.max(0, LF_Dunia_tinggiTerasKabut(0, gz));
    bat.tambahPalet(x, py + 0.07, z + gz, 2.6, 0.14, 1.85, LF_Dunia_PALET.batuKabut);
  }
  // Undakan batu cabang barat menuju Gazebo di teras barat laut
  for (let gx = -2; gx >= -6; gx -= 1.8) {
    const py = Math.max(0, LF_Dunia_tinggiTerasKabut(gx, -10.5));
    bat.tambahPalet(x + gx, py + 0.07, z - 10.5, 1.85, 0.14, 2.2, LF_Dunia_PALET.batuKabut);
  }
  bat.commit({ castShadow: false, receiveShadow: true });

  // Air sungai semi-transparan + air terjun mini sejajar tepi teras
  scene.add(makeVoxel(4.6, 0.16, 22, 0x6bc4de, x + 0.4, -0.08, z + 5, {
    tex: 'water', texRepeat: [2, 6], opacity: 0.78, roughness: 0.2, castShadow: false
  }));
  scene.add(makeVoxel(2.6, 1.45, 0.4, 0xa8e8ff, x - 2.3, 0.52, z - 7.8, {
    emissive: 0x4ca8cc, emissiveIntensity: 0.45, opacity: 0.82, castShadow: false
  }));

  // 2 jembatan kayu pendek melintasi sungai (top dek y = 0.34)
  scene.add(LF_Dunia_bangunJembatanKayu(x + 1.5, 0.12, z + 4.0, Math.PI / 2, 5.4, 2.8));
  scene.add(LF_Dunia_bangunJembatanKayu(x - 1.2, 0.12, z - 2.6, Math.PI / 2, 5.0, 2.5));

  // Collider air sungai di luar dua jembatan agar pemain lewat di atas jembatan
  for (let gz = -7; gz <= 16; gz += 2) {
    const onB1 = Math.abs(gz - 4.0) < 1.6;
    const onB2 = Math.abs(gz + 2.6) < 1.45;
    if (onB1 || onB2) continue;
    const cx = Math.sin(gz * 0.16) * 2.5;
    addBoxCollider(x + cx, z + gz, 3.8, 1.9);
  }

  // Tiang lentera hangat sepanjang jalur batu (duduk tepat di atas permukaan teras)
  [[6.5, 5.8], [-5.2, 5.8], [3.5, -1.2], [-3.8, -5.8], [2.4, -13.5]].forEach(([dx, dz]) => {
    const py = Math.max(0, LF_Dunia_tinggiTerasKabut(dx, dz));
    scene.add(LF_Dunia_bangunTiangLentera(x + dx, py, z + dz, 0xffbe5c));
    addBoxCollider(x + dx, z + dz, 0.45, 0.45);
  });

  // Gazebo batu berlumut di teras barat laut (tidak menghalangi gerbang utara gate_2_3!)
  const gazY = LF_Dunia_tinggiTerasKabut(-8.5, -11.0);
  scene.add(LF_Dunia_bangunGazebo(x - 8.5, gazY, z - 11.0));
  addBoxCollider(x - 8.5, z - 11.0, 4.6, 4.6);

  // Kabut tipis biru-ungu melayang di atas sungai
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    c.add(makeVoxel(6.5, 0.8, 3.0, 0xb8c9e8, 0, 0, 0, { castShadow: false, opacity: 0.28 }));
    c.position.set(x - 14 + i * 6, 1.4 + (i % 2) * 1.4, z - 4 + (i % 3) * 6);
    scene.add(c);
    clouds.push({ mesh: c, speed: 0.2 + (i % 3) * 0.08 });
  }
  LF_Dunia_sebarPartikel(x, z, 20, [0x9be8ff, 0xffe484], 28, 0.8, 3.0);
}

// ---------------------------------------------------------------------------
// 3. RERUNTUHAN RUNE (region_3_reruntuhan)
// Pelataran batu berlumut, lengkungan gapura runtuh, cekungan tangga rune
// biru-ungu & fragmen rune melayang, gerbang besar + retakan anomali ungu-merah.
// Titik summon Mini-Boss I.
// ---------------------------------------------------------------------------
function LF_Dunia_bangunReruntuhanRune(w) {
  const [x, z] = w.pusat;
  const bat = LF_Dunia_buatBatcher();

  // Dasar pulau reruntuhan
  bat.tambahPalet(x, -4.8, z, 32, 4.4, 32, LF_Dunia_PALET.batuHangat);
  bat.tambahPalet(x, -1.8, z, 36.4, 2.2, 36.4, LF_Dunia_PALET.tanahHutan);
  bat.tambahPalet(x, -0.35, z, 36, 0.7, 36, LF_Dunia_PALET.rumputHutan);

  // Pelataran batu berlumut berpola
  for (let gx = -12; gx <= 12; gx += 2) {
    for (let gz = -12; gz <= 12; gz += 2) {
      if (Math.abs(gx) < 5 && Math.abs(gz) < 5) continue;
      if (LF_Dunia_hash(gx, 3, gz) > 0.22) {
        bat.tambahPalet(x + gx, 0.04, z + gz, 1.92, 0.14, 1.92,
          (gx + gz) % 4 === 0 ? LF_Dunia_PALET.batuLumut : LF_Dunia_PALET.batuReruntuhan);
      }
    }
  }
  // Undakan cekungan tangga batu menuju lantai rune tengah
  [[0, 6.2, 10, 1.2], [0, -6.2, 10, 1.2], [6.2, 0, 1.2, 10], [-6.2, 0, 1.2, 10]].forEach(([dx, dz, sw, sd]) => {
    bat.tambahPalet(x + dx, 0.16, z + dz, sw, 0.32, sd, LF_Dunia_PALET.batuReruntuhan);
  });
  // Dinding runtuh rendah di sudut
  [[-13.5, 10.5, 1.4, 2.8, 5.2], [13.5, 10.5, 1.4, 2.5, 4.8], [-11.5, -13.5, 5.2, 2.2, 1.4]].forEach(([dx, dz, bw, bh, bd]) => {
    bat.tambahPalet(x + dx, bh / 2, z + dz, bw, bh, bd, LF_Dunia_PALET.batuLumut);
    addBoxCollider(x + dx, z + dz, bw, bd);
  });
  bat.commit({ castShadow: false, receiveShadow: true });

  // Lantai pola rune berpendar biru-ungu 3x3 di pusat
  for (let gx = -1; gx <= 1; gx++) {
    for (let gz = -1; gz <= 1; gz++) {
      const ungu = (gx + gz) % 2 !== 0;
      const col = ungu ? 0xb44cff : 0x58e6ff;
      scene.add(makeVoxel(2.3, 0.12, 2.3, 0xffffff, x + gx * 2.45, 0.08, z + gz * 2.45, {
        tex: ungu ? 'rune_tile_purple' : 'rune_tile', emissive: col, emissiveIntensity: 0.55, castShadow: false, edges: true
      }));
    }
  }
  // Fragmen batu rune melayang di tengah
  [[0, 0, 2.1, 0x58e6ff], [-1.7, 0.9, 1.55, 0x6ef2ff], [1.7, -0.8, 1.7, 0xc77dff]].forEach(([dx, dz, ry, col]) => {
    const rs = buildFloatingRuneStone(x + dx, z + dz, ry, col);
    scene.add(rs);
    if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(rs);
  });

  // Lengkungan gapura batu runtuh mengelilingi pelataran (gerbang barat lurus melewati lengkungan!)
  scene.add(LF_Dunia_bangunLengkunganRuntuh(x - 10.8, 0, z, Math.PI / 2, 5.6, 4.6));
  scene.add(LF_Dunia_bangunLengkunganRuntuh(x - 9.5, 0, z - 9.8, Math.PI / 4, 4.6, 4.0));
  scene.add(LF_Dunia_bangunLengkunganRuntuh(x + 10.8, 0, z - 2.2, Math.PI / 2, 5.0, 4.4));
  addBoxCollider(x - 10.8, z + 2.8, 1.4, 1.4);
  addBoxCollider(x - 10.8, z - 2.8, 1.4, 1.4);
  addBoxCollider(x + 10.8, z + 0.3, 1.4, 1.4);
  addBoxCollider(x + 10.8, z - 4.7, 1.4, 1.4);

  // Latar belakang: gerbang batu besar & retakan anomali ungu-merah
  scene.add(LF_Dunia_bangunGerbangSumpahModel(x, 0, z - 14.2, 0));
  addBoxCollider(x - 3.1, z - 14.2, 2.2, 2.2);
  addBoxCollider(x + 3.1, z - 14.2, 2.2, 2.2);
  const rift = buildDimensionalRiftVoxel(x + 6.4, z - 14.8, 4.6, 1.1, 0xff4fa3);
  scene.add(rift);
  if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(rift);

  // Pakis & jamur kecil
  [[-8.5, 8.2], [8.5, 8.2], [-10.5, -10.5], [10.5, -10.5]].forEach(([dx, dz]) => {
    scene.add(buildFernCluster(x + dx, z + dz, 1.0));
    scene.add(buildMushroomCluster(x + dx + 0.8, z + dz - 0.5, false));
  });
  LF_Dunia_sebarPartikel(x, z, 22, [0x58e6ff, 0xc77dff, 0xff6bb5], 30, 0.8, 3.2);
}

// ---------------------------------------------------------------------------
// 4. JURANG ABU (region_4_jurang_abu)
// Dua tebing basal gelap terpisah jurang, jembatan lengkung batu di tengah,
// jembatan batu utara ke gate_4_5, retakan lava oranye, batu voxel melayang.
// ---------------------------------------------------------------------------
function LF_Dunia_bangunJurangAbu(w) {
  const [x, z] = w.pusat;
  const bat = LF_Dunia_buatBatcher();

  // Tebing Timur (sisi masuk) & Tebing Barat (sisi lanjut)
  bat.tambahPalet(x + 11.5, -3.5, z, 13.5, 7.0, 34, LF_Dunia_PALET.basaltGelap);
  bat.tambahPalet(x - 11.5, -3.5, z, 13.5, 7.0, 34, LF_Dunia_PALET.basaltGelap);
  // Permukaan abu hangat di atas kedua tebing
  for (let gz = -16; gz <= 16; gz += 2) {
    for (let gx = -16; gx <= -6; gx += 2) {
      bat.tambahPalet(x + gx, 0.04, z + gz, 2.0, 0.25, 2.0, LF_Dunia_PALET.abuHangat);
    }
    for (let gx = 6; gx <= 16; gx += 2) {
      bat.tambahPalet(x + gx, 0.04, z + gz, 2.0, 0.25, 2.0, LF_Dunia_PALET.abuHangat);
    }
  }
  // Puncak tebing basal berundak di sudut belakang
  [[-13.5, -12.5, 5.5, 6.2], [13.5, -12.5, 5.2, 5.8], [-14.2, 11.5, 4.6, 4.0], [14.2, 11.5, 4.2, 3.6]].forEach(([dx, dz, w1, h1]) => {
    bat.tambahPalet(x + dx, h1 / 2, z + dz, w1, h1, w1, LF_Dunia_PALET.basaltGelap);
    bat.tambahPalet(x + dx, h1 + 0.9, z + dz, w1 * 0.65, 1.8, w1 * 0.65, LF_Dunia_PALET.basaltGelap);
    addBoxCollider(x + dx, z + dz, w1, w1);
  });
  // Dek jembatan lengkung batu di tengah jurang (timur-barat)
  for (let bx = -5.2; bx <= 5.2; bx += 1.3) {
    const lengkung = Math.cos((bx / 6.2) * (Math.PI / 2)) * 0.7;
    bat.tambahPalet(x + bx, lengkung - 0.15, z, 1.38, 0.7, 4.6, LF_Dunia_PALET.batuHangat);
    // Sisakan celah di tengah sisi utara untuk jalan menuju gate_4_5
    if (Math.abs(bx) > 2.4) {
      bat.tambahPalet(x + bx, lengkung + 0.55, z - 2.1, 1.25, 0.75, 0.4, LF_Dunia_PALET.batuHangat);
    }
    bat.tambahPalet(x + bx, lengkung + 0.55, z + 2.1, 1.25, 0.75, 0.4, LF_Dunia_PALET.batuHangat);
  }
  // Jembatan batu kokoh lurus ke utara menuju gate_4_5 (tidak lagi berjalan di atas lava!)
  bat.tambahPalet(x, -0.32, z - 9.8, 5.6, 1.0, 15.8, LF_Dunia_PALET.batuHangat);
  bat.tambahPalet(x, -2.5, z - 10.5, 4.8, 3.6, 14.0, LF_Dunia_PALET.basaltGelap);
  [-2.65, 2.65].forEach(ox => {
    bat.tambahPalet(x + ox, 0.55, z - 9.8, 0.42, 0.85, 15.8, LF_Dunia_PALET.batuHangat);
  });
  // Jalur batu penghubung dari gerbang timur (gate_3_4) menuju jembatan tengah
  for (let gx = 6; gx <= 16; gx += 2) {
    bat.tambahPalet(x + gx, 0.11, z, 1.9, 0.14, 3.0, LF_Dunia_PALET.batuHangat);
  }
  bat.commit({ castShadow: false, receiveShadow: true });

  // Pembatas padat agar pemain tidak jatuh/menembus jurang lava kosong
  addBoxCollider(x, z + 10.2, 9.6, 15.6);       // jurang selatan jembatan utama
  addBoxCollider(x - 3.9, z - 10.2, 2.0, 15.6); // celah lava kiri jembatan utara
  addBoxCollider(x + 3.9, z - 10.2, 2.0, 15.6); // celah lava kanan jembatan utara
  addBoxCollider(x - 2.65, z - 9.8, 0.55, 15.6); // pagar kiri jembatan utara
  addBoxCollider(x + 2.65, z - 9.8, 0.55, 15.6); // pagar kanan jembatan utara
  addBoxCollider(x, z + 2.2, 10.6, 0.55);        // pagar selatan jembatan lengkung

  // Retakan bara / lava oranye berpendar di dinding jurang & dasar celah
  scene.add(makeVoxel(9.8, 0.5, 34, 0xff5a1f, x, -4.6, z, { emissive: 0xff4500, emissiveIntensity: 1.5, castShadow: false }));
  [[-4.9, -6.5, 3.2], [-4.9, 5.2, 2.8], [4.9, -8.5, 3.0], [4.9, 7.5, 2.6]].forEach(([dx, dz, h]) => {
    scene.add(makeVoxel(0.32, h, 0.85, 0xff7b24, x + dx, -1.8, z + dz, {
      emissive: 0xff4d00, emissiveIntensity: 1.65, castShadow: false
    }));
  });

  // Batu/pulau voxel kecil melayang di pinggir jurang (tidak menghalangi kamera atau gerbang!)
  [[-9.5, 5.2, -13.5, 2.0], [9.8, 4.6, -12.0, 1.8], [-3.8, 4.8, 12.2, 1.7], [3.6, 4.2, 13.5, 1.4]].forEach(([dx, ry, dz, s]) => {
    const batu = makeVoxel(s, s * 0.85, s, 0x4f4947, x + dx, ry, z + dz, { edges: true });
    batu.userData = { floatingChunk: batu, baseY: ry, phase: dx + dz };
    scene.add(batu);
    if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(batu);
  });

  // Anglo api (brazier) di tepi jembatan & tebing utara (di atas batu basal kokoh)
  [[-6.2, -2.8], [-6.2, 2.8], [6.2, -2.8], [6.2, 2.8], [-6.2, -14.8], [6.2, -14.8]].forEach(([dx, dz]) => {
    const br = buildBrazierVoxel(x + dx, z + dz, 0xff7b24);
    br.position.y = 0.16;
    scene.add(br);
    braziers.push(br);
    addBoxCollider(x + dx, z + dz, 0.8, 0.8);
  });

  // Kristal bara kecil & pohon kering
  [[-11.5, -5.5], [11.5, -6.5], [-10.8, 8.5], [11.2, 9.2]].forEach(([dx, dz]) => {
    const cr = buildCrystalCluster(x + dx, z + dz, 0xff6b21);
    scene.add(cr);
    crystals.push(cr);
  });
  scene.add(LF_Dunia_bangunPohonKering(x - 10.5, 0, z + 3.8, 1.1));
  scene.add(LF_Dunia_bangunPohonKering(x + 10.2, 0, z - 3.2, 1.0));
  scene.add(LF_Dunia_bangunLengkunganRuntuh(x - 11.2, 0, z - 9.2, 0.25, 4.4, 3.8));
  LF_Dunia_sebarPartikel(x, z, 28, [0xff8c2b, 0xff5400, 0xffd166], 34, 0.6, 4.2);
}

// ---------------------------------------------------------------------------
// 5. HUTAN KRISTAL (region_5_hutan_kristal)
// Pohon voxel berdaun ungu/biru-toska bercahaya, sungai kecil & jembatan kayu,
// gugus kristal raksasa ungu-merah muda-biru di altar batu rendah + jamur.
// Titik summon Mini-Boss II.
// ---------------------------------------------------------------------------
function LF_Dunia_bangunHutanKristal(w) {
  const [x, z] = w.pusat;
  const bat = LF_Dunia_buatBatcher();

  bat.tambahPalet(x, -4.6, z, 32, 4.2, 32, LF_Dunia_PALET.tanahKristal);
  bat.tambahPalet(x, -1.6, z, 36.2, 2.0, 36.2, LF_Dunia_PALET.tanahKristal);

  // Permukaan rumput kristal dengan alur sungai
  for (let gx = -16; gx <= 16; gx += 2) {
    for (let gz = -16; gz <= 16; gz += 2) {
      const sungai = Math.abs(gz - 5) < 2.2 && Math.abs(gx) > 3;
      if (sungai) {
        bat.tambah(x + gx, -0.4, z + gz, 2.0, 0.35, 2.0, 0x3b6e8c);
      } else {
        bat.tambahPalet(x + gx, -0.05, z + gz, 2.02, 0.25, 2.02, LF_Dunia_PALET.rumputKristal);
      }
    }
  }
  // Jalan batu menuju gugus kristal raksasa & gerbang timur (gate_5_6)
  for (let gz = 14; gz >= -6; gz -= 2) {
    bat.tambahPalet(x, 0.08, z + gz, 3.0, 0.14, 1.9, LF_Dunia_PALET.batuKabut);
  }
  for (let gx = -14; gx <= 14; gx += 2) {
    bat.tambahPalet(x + gx, 0.08, z + 5, 1.9, 0.14, 2.8, LF_Dunia_PALET.batuKabut);
  }
  for (let gx = 2; gx <= 16; gx += 2) {
    bat.tambahPalet(x + gx, 0.08, z, 1.9, 0.14, 3.0, LF_Dunia_PALET.batuKabut);
  }

  // Pohon voxel berdaun ungu & biru-toska
  const pohon = [
    [-12.5, -9.5, 1.15, LF_Dunia_PALET.daunUngu],
    [-8.5, -13.2, 1.05, LF_Dunia_PALET.daunToska],
    [8.8, -12.8, 1.1, LF_Dunia_PALET.daunUngu],
    [13.2, -7.2, 1.08, LF_Dunia_PALET.daunToska],
    [-13.5, 1.5, 1.05, LF_Dunia_PALET.daunToska],
    [13.2, 2.6, 1.1, LF_Dunia_PALET.daunUngu],
    [-11.8, 11.5, 1.0, LF_Dunia_PALET.daunUngu],
    [11.5, 11.2, 1.02, LF_Dunia_PALET.daunToska]
  ];
  pohon.forEach(([dx, dz, s, palet]) => {
    LF_Dunia_tambahPohonBulatBatch(bat, x + dx, 0, z + dz, s, palet, 0x3b2c4a);
    addBoxCollider(x + dx, z + dz, 0.9 * s, 0.9 * s);
  });
  bat.commit({ castShadow: false, receiveShadow: true });

  // Aliran sungai bercahaya & 2 jembatan kayu pendek (top dek y = 0.36)
  scene.add(makeVoxel(14, 0.16, 4.2, 0x62d9f5, x - 10, -0.05, z + 5, {
    tex: 'water', texRepeat: [5, 1], opacity: 0.78, roughness: 0.18, castShadow: false
  }));
  scene.add(makeVoxel(14, 0.16, 4.2, 0x62d9f5, x + 10, -0.05, z + 5, {
    tex: 'water', texRepeat: [5, 1], opacity: 0.78, roughness: 0.18, castShadow: false
  }));
  scene.add(LF_Dunia_bangunJembatanKayu(x - 7.5, 0.14, z + 5, 0, 4.8, 2.6));
  scene.add(LF_Dunia_bangunJembatanKayu(x + 7.5, 0.14, z + 5, 0, 4.8, 2.6));

  // Collider air sungai di luar jalur tengah & dua jembatan kayu
  addBoxCollider(x - 13.0, z + 5, 7.6, 3.6);
  addBoxCollider(x - 4.5, z + 5, 2.4, 3.6);
  addBoxCollider(x + 4.5, z + 5, 2.4, 3.6);
  addBoxCollider(x + 13.0, z + 5, 7.6, 3.6);

  // Landmark utama: gugus kristal raksasa di altar batu rendah
  scene.add(LF_Dunia_bangunKristalRaksasa(x, 0, z - 6.8));
  addBoxCollider(x, z - 6.8, 4.6, 4.6);

  // Kristal sedang & jamur kecil bercahaya
  [[-9.5, -2.8, 0xc77dff], [9.5, -3.2, 0x58e6ff], [-7.5, 10.2, 0xff7ae5], [8.2, 10.8, 0x58e6ff]].forEach(([dx, dz, col]) => {
    const cr = buildCrystalCluster(x + dx, z + dz, col);
    scene.add(cr);
    crystals.push(cr);
  });
  [[-4.2, -2.5, 0x5ef0ff], [4.5, -2.2, 0xd470ff], [-5.2, 8.8, 0xd470ff], [5.8, 9.2, 0x5ef0ff]].forEach(([dx, dz, col]) => {
    scene.add(LF_Dunia_bangunJamurWarna(x + dx, 0, z + dz, col));
  });
  scene.add(LF_Dunia_bangunTiangLentera(x - 3.6, 0, z + 1.8, 0x7df5ff, 0x3b354d));
  scene.add(LF_Dunia_bangunTiangLentera(x + 3.6, 0, z + 1.8, 0xd470ff, 0x3b354d));
  LF_Dunia_sebarPartikel(x, z, 26, [0x7df5ff, 0xd470ff, 0xff7ae5], 30, 0.8, 3.6);
}

// ---------------------------------------------------------------------------
// 6. GERBANG SUMPAH (region_6_gerbang_sumpah)
// Tangga batu monumental menuju pelataran gerbang batu kuno raksasa tertutup.
// 3 pilar soket rune: biru (kiri), emas (tengah-kiri), ungu (kanan) + anglo api.
// ---------------------------------------------------------------------------
function LF_Dunia_bangunGerbangSumpah(w) {
  const [x, z] = w.pusat;
  const bat = LF_Dunia_buatBatcher();

  bat.tambahPalet(x, -4.6, z, 32, 4.2, 32, LF_Dunia_PALET.batuHangat);
  bat.tambahPalet(x, -1.5, z, 36, 2.0, 36, LF_Dunia_PALET.tanahHutan);
  bat.tambahPalet(x, -0.25, z, 35.6, 0.5, 35.6, LF_Dunia_PALET.rumputHutan);

  // Pelataran atas monumental
  bat.tambahPalet(x, 1.4, z - 6.0, 26, 2.8, 16, LF_Dunia_PALET.batuSumpah);
  // Tangga batu lebar monumental (7 undakan dari dz=8.5 sampai dz=1.9)
  for (let i = 0; i < 7; i++) {
    bat.tambahPalet(x, 0.2 + i * 0.4, z + 8.5 - i * 1.1, 12.2, 0.42, 1.2, LF_Dunia_PALET.batuSumpah);
  }
  // Jalan batu pelataran depan menghubungkan gate_5_6 (-17.5, +11) <-> tangga <-> gate_6_7 (+17.5, +11)
  for (let gx = -16; gx <= 16; gx += 2) {
    bat.tambahPalet(x + gx, 0.06, z + 11.0, 1.92, 0.12, 3.2, LF_Dunia_PALET.batuSumpah);
  }
  bat.tambahPalet(x, 0.06, z + 9.4, 6.2, 0.12, 1.4, LF_Dunia_PALET.batuSumpah);
  // Pagar langkan batu di sisi kiri & kanan pelataran atas
  [-12.5, 12.5].forEach(dx => {
    for (let pz = -13; pz <= 1; pz += 2.2) {
      bat.tambahPalet(x + dx, 3.25, z + pz, 0.7, 1.0, 0.7, LF_Dunia_PALET.batuLumut);
    }
    bat.tambahPalet(x + dx, 3.85, z - 6, 0.85, 0.28, 15.2, LF_Dunia_PALET.batuSumpah);
  });
  bat.commit({ castShadow: false, receiveShadow: true });

  // Pembatas dinding samping/belakang pelataran atas (celah tangga tengah |dx|<6.1 tetap terbuka!)
  addBoxCollider(x - 13.0, z - 6.0, 1.0, 16.2); // dinding barat pelataran
  addBoxCollider(x + 13.0, z - 6.0, 1.0, 16.2); // dinding timur pelataran
  addBoxCollider(x, z - 14.0, 26.2, 1.0);       // dinding belakang pelataran
  addBoxCollider(x - 9.6, z + 2.0, 6.8, 0.9);   // dinding depan kiri tangga
  addBoxCollider(x + 9.6, z + 2.0, 6.8, 0.9);   // dinding depan kanan tangga

  // Gerbang kuno raksasa tertutup di puncak pelataran
  scene.add(LF_Dunia_bangunGerbangSumpahModel(x, 2.8, z - 10.5, 0));
  addBoxCollider(x - 3.1, z - 10.5, 2.4, 2.4);
  addBoxCollider(x + 3.1, z - 10.5, 2.4, 2.4);
  addBoxCollider(x, z - 10.7, 4.0, 1.6); // daun pintu tertutup
  addBoxCollider(x - 6.35, z + 5.2, 0.3, 6.6); // sisi kiri tangga
  addBoxCollider(x + 6.35, z + 5.2, 0.3, 6.6); // sisi kanan tangga

  // 3 pilar soket rune tersusun rapi & terlihat jelas dari tangga
  const rCount = typeof Story !== 'undefined' && Story.runes ? Story.runes.length : 3;
  scene.add(LF_Dunia_bangunPilarSoket(x - 8.8, 2.8, z - 5.2, 0x3ec6ff, rCount >= 1));
  scene.add(LF_Dunia_bangunPilarSoket(x - 5.2, 2.8, z - 8.4, 0xffbe3b, rCount >= 2));
  scene.add(LF_Dunia_bangunPilarSoket(x + 8.8, 2.8, z - 5.2, 0xb44cff, rCount >= 3));
  addBoxCollider(x - 8.8, z - 5.2, 1.6, 1.6);
  addBoxCollider(x - 5.2, z - 8.4, 1.6, 1.6);
  addBoxCollider(x + 8.8, z - 5.2, 1.6, 1.6);

  // Anglo api mengapit tangga & pelataran
  [[-6.8, 8.8, 0xff9436], [6.8, 8.8, 0xff9436], [-6.8, 1.6, 0xff9436], [6.8, 1.6, 0xff9436]].forEach(([dx, dz, col]) => {
    const py = dz < 5 ? 2.8 : 0;
    const br = buildBrazierVoxel(x + dx, z + dz, col);
    br.position.y = py;
    scene.add(br);
    braziers.push(br);
    addBoxCollider(x + dx, z + dz, 0.9, 0.9);
  });

  // Lantai batu berukir & hiasan sudut pelataran depan yang rapi
  scene.add(makeVoxel(6.5, 0.08, 6.5, 0xd4d6d0, x, 2.83, z - 4.2, { tex: 'carved_stone', texRepeat: [2, 2], castShadow: false }));
  [[-12.2, 3.6], [12.2, 3.6], [-10.2, 3.4], [10.2, 3.4]].forEach(([dx, dz], i) => {
    if (i < 2) scene.add(buildBushVoxel(x + dx, z + dz, 1.0, 0x3b6637));
    else scene.add(buildFernCluster(x + dx, z + dz, 1.05));
  });
  LF_Dunia_sebarPartikel(x, z, 20, [0x58e6ff, 0xffd166, 0xc77dff], 28, 1.2, 4.2);
}

// ---------------------------------------------------------------------------
// 7. ALTAR BOS (region_7_altar_bos)
// Pulau/arena melingkar bertingkat dengan ukiran rune konsentris di tengah,
// 6 pilar batu retak berpendar ungu-merah + anglo api ungu,
// langit gelap dengan awan voxel & retakan kilat merah-ungu dramatis.
// Titik summon Bos Utama.
// ---------------------------------------------------------------------------
function LF_Dunia_bangunAltarBos7(w) {
  const [x, z] = w.pusat;
  const bat = LF_Dunia_buatBatcher();

  // Dasar pulau batu gelap melayang
  bat.tambahPalet(x, -6.2, z, 24, 5.2, 24, LF_Dunia_PALET.basaltGelap);
  bat.tambahPalet(x, -2.0, z, 35, 3.0, 35, LF_Dunia_PALET.batuAltar);
  bat.tambahPalet(x, -0.25, z, 36, 0.5, 36, LF_Dunia_PALET.batuAltar);

  // Arena melingkar bertingkat (pendekatan blok voxel oktagonal/melingkar)
  for (let gx = -12; gx <= 12; gx += 1.5) {
    for (let gz = -12; gz <= 12; gz += 1.5) {
      const r = Math.hypot(gx, gz);
      if (r <= 11.5 && r > 8.5) bat.tambahPalet(x + gx, 0.14, z + gz, 1.52, 0.28, 1.52, LF_Dunia_PALET.batuAltar);
      else if (r <= 8.5 && r > 5.2) bat.tambahPalet(x + gx, 0.32, z + gz, 1.52, 0.64, 1.52, LF_Dunia_PALET.basaltGelap);
      else if (r <= 5.2) bat.tambahPalet(x + gx, 0.48, z + gz, 1.52, 0.96, 1.52, LF_Dunia_PALET.batuAltar);
    }
  }
  // Jalur batu penghubung dari gerbang barat (gate_6_7) ke cincin arena
  for (let gx = -16; gx <= -12; gx += 2) {
    bat.tambahPalet(x + gx, 0.08, z, 1.92, 0.16, 4.0, LF_Dunia_PALET.batuAltar);
  }
  bat.commit({ castShadow: false, receiveShadow: true });

  // Ukiran rune konsentris rata di tengah arena (top y = 1.02)
  scene.add(makeVoxel(4.4, 0.06, 4.4, 0xd470ff, x, 0.99, z, {
    tex: 'rune_tile_purple', emissive: 0x9b30ff, emissiveIntensity: 1.05, castShadow: false, edges: true
  }));

  // 6 pilar batu retak membingkai retakan utara & meninggalkan pintu barat/selatan terbuka lebar
  const sudutDeg = [32, 148, 212, 248, 292, 328];
  sudutDeg.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const px = x + Math.cos(a) * 12.2;
    const pz = z + Math.sin(a) * 12.2;
    const warnaPilar = i % 2 === 0 ? 0xc74dff : 0xff427a;
    const tinggi = 5.0 + (i % 3) * 0.8;
    const pil = buildFracturedPillarVoxel(px, pz, tinggi, warnaPilar);
    scene.add(pil);
    if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(pil);
    addBoxCollider(px, pz, 1.6, 1.6);
  });

  // 4 anglo api ungu mengapit jalur masuk barat & selatan secara simetris
  [[-11.8, -3.2], [-11.8, 3.2], [-4.2, 11.4], [4.2, 11.4]].forEach(([dx, dz]) => {
    const br = buildBrazierVoxel(x + dx, z + dz, 0xc74dff);
    br.position.y = Math.hypot(dx, dz) <= 11.55 ? 0.28 : 0;
    scene.add(br);
    braziers.push(br);
    addBoxCollider(x + dx, z + dz, 0.8, 0.8);
  });

  // Lentera lantai hangat di tangga masuk selatan
  scene.add(buildFloorLanternVoxel(x - 2.6, z + 13.8));
  scene.add(buildFloorLanternVoxel(x + 2.6, z + 13.8));

  // Gugusan kristal ungu di tepi arena
  [[12.5, 4.5, 0xe08aff], [12.5, -4.5, 0xc77dff], [0, -13.5, 0xc77dff]].forEach(([dx, dz, col]) => {
    const cr = buildCrystalCluster(x + dx, z + dz, col);
    scene.add(cr);
    crystals.push(cr);
  });

  // Retakan kilat merah-ungu dramatis di langit + awan voxel badai
  const skyRift = buildDimensionalRiftVoxel(x + 1.5, z - 22.0, 10.2, 2.6, 0xff3d77);
  scene.add(skyRift);
  if (typeof worldAnimProps !== 'undefined') worldAnimProps.push(skyRift);

  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    c.add(makeVoxel(7.6, 1.4, 3.2, 0x2a1c3b, 0, 0, 0, { castShadow: false, opacity: 0.82 }));
    c.add(makeVoxel(4.4, 1.2, 2.6, 0x3b244d, -0.8, 0.95, 0, { castShadow: false, opacity: 0.82 }));
    c.position.set(x - 26 + i * 10.5, 11.2 + (i % 2) * 2.8, z - 22 + (i % 3) * 3.5);
    scene.add(c);
    clouds.push({ mesh: c, speed: 0.24 + (i % 3) * 0.1 });
  }
  LF_Dunia_sebarPartikel(x, z, 28, [0xc77dff, 0xff4fa3], 32, 0.9, 4.5);
}

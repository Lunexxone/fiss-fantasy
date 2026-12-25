'use strict';

// === Data konfigurasi terstruktur 7 wilayah Lembah Fantasy ===
// Sesuai dokumen Desain 7 Wilayah & 7 gambar referensi diorama voxel isometrik.
// Urutan progresi:
// [1. Hutan Bara] -> [2. Lembah Kabut] -> [3. Reruntuhan Rune] -> [4. Jurang Abu]
//                 -> [5. Hutan Kristal] -> [6. Gerbang Sumpah] -> [7. Altar Bos]

const LF_Dunia_PALET = {
  rumputHutan: [0x3d5e37, 0x4b7040, 0x324d2d],
  tanahHutan: [0x593d2b, 0x684833, 0x493122],
  batuHangat: [0x78746f, 0x87827b, 0x66625d],
  batuLumut: [0x6e7868, 0x7c8774, 0x5d6658],
  rumputKabut: [0x5e8f80, 0x6ca18f, 0x4f7d6e],
  tanahKabut: [0x664935, 0x75553e, 0x543c2b],
  batuKabut: [0x7a858c, 0x8a959c, 0x677278],
  batuReruntuhan: [0x878b84, 0x969a92, 0x737770],
  basaltGelap: [0x3a3738, 0x474345, 0x2d2a2c],
  abuHangat: [0x575250, 0x66605e, 0x474341],
  baraLava: [0xff5518, 0xff7b24, 0xffa630],
  rumputKristal: [0x4c5f6b, 0x586d7a, 0x40505c],
  tanahKristal: [0x3b354a, 0x49415c, 0x2e293b],
  daunUngu: [0x9146c9, 0xad61e0, 0x7433a8],
  daunToska: [0x2ea8a0, 0x43c4bc, 0x238780],
  batuSumpah: [0x8c8e8a, 0x9c9e99, 0x757874],
  batuAltar: [0x504c59, 0x5e5969, 0x3f3b47],
  hitamEmas: [0x17151a, 0x211d1c, 0x17151a, 0x8a6a1f]
};

// area: kotak pijak (null pada region_1_bara karena memakai WORLD_HALF dari peta.js).
// suasana: palet cahaya, kabut, dan langit agar mirip referensi diorama.
const LF_Dunia_WILAYAH = [
  {
    id: 'region_1_bara',
    urutan: 1,
    nama: 'Wilayah Bara',
    terbukaAwal: true,
    pusat: [0, 0],
    spawn: { x: 0, z: 10.2 },
    syaratAkses: 'Terbuka sejak awal.',
    peran: 'Pembuka & checkpoint; tanpa summon mini-boss.',
    // Malam/senja hangat seperti region_1_bara.jpeg (dipakai saat tidak ada override babak)
    suasana: null,
    suasanaDiorama: {
      bg: 0x3b3f57, fog: 0x444963,
      hemiSky: 0x8f94c4, hemiGnd: 0x3b3528, hemiInt: 0.62,
      sunCol: 0xffc891, sunInt: 0.72, sunPos: [20, 32, 22],
      rimCol: 0x9fa8ff, rimInt: 0.42, altarInt: 0.4
    },
    musuh: []
  },
  {
    id: 'region_2_sunyi',
    urutan: 2,
    nama: 'Lembah Sunyi',
    pusat: [-68, 4],
    spawn: { x: -53, z: 4 },
    syaratAkses: 'Dialog & misi bara awal Raka tuntas.',
    peran: 'Pengenalan eksplorasi & petunjuk Rune Embun Tua.',
    suasana: {
      bg: 0x4c5873, fog: 0x586685,
      hemiSky: 0xb7c9e8, hemiGnd: 0x3b4d48, hemiInt: 0.78,
      sunCol: 0xdceaff, sunInt: 0.85, sunPos: [-22, 34, 24],
      rimCol: 0x88b4e8, rimInt: 0.5, altarInt: 0
    },
    musuh: [['rusher', 3]]
  },
  {
    id: 'region_3_gema',
    urutan: 3,
    nama: 'Pelataran Gema',
    pusat: [-68, -64],
    spawn: { x: -68, z: -49 },
    syaratAkses: 'Segel G2 terbuka usai misi kabut.',
    peran: 'Titik Rune Gema Retak & Mini-Boss Penjaga I.',
    suasana: {
      bg: 0x222938, fog: 0x293245,
      hemiSky: 0x8aa8c7, hemiGnd: 0x364234, hemiInt: 0.68,
      sunCol: 0xe6efff, sunInt: 0.92, sunPos: [-24, 32, 20],
      rimCol: 0xff4f8b, rimInt: 0.55, altarInt: 0
    },
    musuh: [['rusher', 3], ['shooter', 2]]
  },
  {
    id: 'region_4_altar',
    urutan: 4,
    nama: 'Altar Retakan',
    pusat: [-136, -64],
    spawn: { x: -122, z: -64 },
    syaratAkses: 'Aktivasi altar di Gerbang Sumpah.',
    peran: 'Ritual penentuan akhir; tanpa boss tempur.',
    suasana: {
      bg: 0x14100a, fog: 0x1d160c,
      hemiSky: 0x7652a8, hemiGnd: 0x1c1424, hemiInt: 0.62,
      sunCol: 0xc299ff, sunInt: 0.78, sunPos: [20, 34, -18],
      rimCol: 0xffc44d, rimInt: 0.72, altarInt: 0
    },
    musuh: []
  }
];

LF_Dunia_WILAYAH.slice(1).forEach(w => {
  const [x, z] = w.pusat;
  w.area = { minX: x - 18, maxX: x + 18, minZ: z - 18, maxZ: z + 18 };
});

// 6 gerbang berurutan menghubungkan 7 wilayah
const LF_Dunia_GERBANG = [
  {
    id: 'gate_1_2', dari: 'region_1_bara', ke: 'region_2_sunyi',
    x: -34, z: 4, jalur: { minX: -52, maxX: -29, minZ: 1, maxZ: 7 },
    ujung: {
      region_1_bara: { x: -34, z: 4, luar: [-1, 0] },
      region_2_sunyi: { x: -50.5, z: 4, luar: [1, 0] }
    }
  },
  {
    id: 'gate_2_3', dari: 'region_2_sunyi', ke: 'region_3_gema',
    x: -68, z: -30, jalur: { minX: -71, maxX: -65, minZ: -48, maxZ: -12 },
    ujung: {
      region_2_sunyi: { x: -68, z: -13.5, luar: [0, -1] },
      region_3_gema: { x: -68, z: -46.5, luar: [0, 1] }
    }
  },
  {
    id: 'gate_3_4', dari: 'region_3_gema', ke: 'region_4_altar',
    x: -102, z: -64, jalur: { minX: -120, maxX: -84, minZ: -67, maxZ: -61 },
    ujung: {
      region_3_gema: { x: -85.5, z: -64, luar: [-1, 0] },
      region_4_altar: { x: -118.5, z: -64, luar: [1, 0] }
    }
  },

];

// Daftar titik summon (Penjaga Lembah, Gema Retak).
// Wilayah Bara (region_1_bara) sengaja tidak memiliki titik summon mini-boss.
const LF_Dunia_ALTAR_LIST = [
  { id: 'altar_miniboss_1', spawnPointId: 'spawn_r2_penjaga', regionId: 'region_2_sunyi', x: -78, z: 2, warna: 0x58e6ff,
    boss: { id: 'penjaga_lembah', nama: 'PENJAGA LEMBAH', hp: 320, dmg: 16, skala: 0.78 } },
  { id: 'altar_miniboss_2', spawnPointId: 'spawn_r3_gema', regionId: 'region_3_gema', x: -68, z: -64, warna: 0xc77dff,
    boss: { id: 'gema_retak', nama: 'GEMA RETAK', hp: 420, dmg: 19, skala: 0.85 } }
];

// Baris lore transisi & sapaan jurnal (persis sesuai tabel dokumen Bagian 3)
const LF_Dunia_LORE_7 = {
  region_1_bara: {
    judul: 'Wilayah Bara',
    lore: 'Kabut senja menahan sisa hangat dari api yang belum sempat padam.',
    sapaan: 'Bara pertama menyala. Raka menanti di tepi cahaya.',
    kembali: 'Hangatnya bara senja menyambutmu pulang.',
    respawn: 'Kamu terbangun di sisi api unggun. Perjalananmu belum selesai.'
  },
  region_2_sunyi: {
    judul: 'Lembah Sunyi',
    lore: 'Lentera redup membelah kabut tipis di antara jembatan dan suara air.',
    sapaan: 'Jejak rune pertama berembun di antara batu bertingkat.',
    kembali: 'Lentera tetap menyala di tengah kabut biru-ungu.',
    respawn: 'Kabut menahanmu agar tidak terjatuh. Melangkahlah lagi.',
    gate_locked: 'Segelnya belum bergerak. Selesaikan dialog dan misi bara awal Raka lebih dulu.'
  },
  region_3_gema: {
    judul: 'Pelataran Gema',
    lore: 'Batu-batu tua masih mengingat nyanyian sebelum langit terbelah.',
    sapaan: 'Segel mereda. Ikuti bisikan fragmen yang berpindah tiap kali kau kembali.',
    kembali: 'Gema rune tua masih bergetar di pelataran.',
    respawn: 'Reruntuhan melepasmu dari gelap. Tarik napas, lalu melangkah lagi.',
    gate_locked: 'Segel G2 masih tertutup. Tuntaskan misi di Lembah Kabut terlebih dahulu.'
  },
  region_4_altar: {
    judul: 'Altar Retakan',
    lore: 'Di balik retakan ungu-merah, sumpah lama menunggu untuk dibangunkan.',
    sapaan: 'Langkahmu sudah sampai di ambang. Pastikan bekal dan nyalimu genap.',
    kembali: 'Retakan ungu-merah berdenyut di atas arena.',
    respawn: 'Bara di dadamu belum padam. Bangkit dan hadapi altar lagi.',
    gate_locked: 'Segel G3 menunggu misi Pelataran Gema tuntas.',
    rune_incomplete: 'Altar belum menjawab. Masih ada rune yang hilang.'
  }
};

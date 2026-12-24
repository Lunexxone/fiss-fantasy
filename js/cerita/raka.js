'use strict';

// NPC pertama: Penjaga Bara Tua. Nama tampilan dibuat berbeda dari pemain ('RAKA')
// supaya potret & suara ketikan tidak bentrok. Ganti di sini bila ingin nama lain
// (jangan lupa ubah juga name di js/karakter/npc.js dan potret di cerita/dialog.js).
const RAKA_NPC = 'RAKA TUA';
const rk = (text, extra) => Object.assign({ speaker: RAKA_NPC, text }, extra);

// Cabang C: pertanyaan lanjutan soal rune; tiap pertanyaan bisa ditanya sekali
const RAKA_RUNE_TANYA = [
  { k: 'where', label: 'Di mana aku bisa menemukan rune pertama?',
    line: 'Ikuti jejak lentera redup ke arah reruntuhan berlumut. Penjaganya tangguh—pastikan kamu punya cukup pemulih sebelum memancingnya.' },
  { k: 'after', label: 'Apa yang terjadi setelah altar aktif?',
    line: 'Langit akan berubah warna, tanah bergetar, dan perang sesungguhnya dimulai. Di titik itu, tidak ada lagi kata mundur sampai salah satu tumbang.' }
];

function rakaRuneFollow(done) {
  const left = RAKA_RUNE_TANYA.filter(o => !done.includes(o.k));
  if (!left.length) return [];
  const choices = left.map(o => ({
    label: o.label,
    reply: [rk(o.line)].concat(rakaRuneFollow(done.concat(o.k)))
  }));
  if (done.length) choices.push({ label: 'Aku mengerti.' });
  return [rk(done.length ? 'Masih ada yang mengganjal soal rune?' : 'Kumpulkan seluruh rune itu, lalu bawa ke Altar Bos. Tanpa menyalakan altarnya satu per satu, segelnya takkan pernah pecah.', { choices })];
}

const RAKA_OPSI = {
  lore: {
    label: 'Siapa kamu, dan apa yang terjadi di lembah ini?',
    nodes: () => [
      rk('Aku Raka. Dulu lembah ini dijaga oleh tiga nyanyian batu. Saat retakan muncul, tanahnya merekah dan menelan waktu—membuat setiap bentrokan terasa lebih panjang dan berat.'),
      rk('Jangan terburu-buru masuk ke jantung hutan. Siapkan bekalmu, pelajari jeda napas musuh, dan baca tiap ukiran yang tersisa.', {
        onEnd: () => Story.addClue('Gema yang Terbelah: dulu tiga nyanyian batu menjaga lembah. Retakan menelan waktu, jadi setiap bentrokan terasa lebih panjang.')
      })
    ]
  },
  berani: {
    label: 'Aku siap langsung menghadapi penguasa lembah.',
    nodes: () => [
      rk('Hati-hati, Pengelana. Keberanian tanpa arah hanya jadi bahan bakar bagi bayangan.'),
      rk('Altar di ujung lembah tidak akan menyambut pedang yang datang dengan tangan kosong. Ia menuntut bukti bahwa kamu sungguh menelusuri luka dunia ini.', {
        onEnd: () => Story.addClue('Petunjuk Raka Tua: rune pertama ada di reruntuhan barat.')
      })
    ]
  },
  rune: {
    label: 'Bagaimana caraku membuka jalan ke Altar Bos?',
    nodes: () => [
      rk('Dengar baik-baik: pintu menuju Bos terkunci oleh Rune Lembah—pecahan ingatan yang tersebar di penjuru wilayah yang kini lebih luas.')
    ].concat(rakaRuneFollow([])),
    clue: 'Aturan Altar: kumpulkan 3 Rune Lembah (Embun Tua, Gema Retak, Bara Terakhir), lalu nyalakan altar satu per satu.'
  }
};

function rakaMenu(used, intro) {
  const left = Object.keys(RAKA_OPSI).filter(k => !used.includes(k));
  if (!left.length) return [];
  const choices = left.map(k => ({
    label: RAKA_OPSI[k].label,
    action: RAKA_OPSI[k].clue ? () => Story.addClue(RAKA_OPSI[k].clue) : undefined,
    reply: RAKA_OPSI[k].nodes().concat(rakaMenu(used.concat(k)))
  }));
  if (used.length) choices.push({ label: 'Cukup. Terima kasih, Tetua.', reply: [] });
  return [rk(used.length ? 'Ada lagi yang ingin kau tanyakan, Pengelana?' : intro, { choices })];
}

function interactRaka(npc) {
  const focus = null; // kamera bahu diatur js/dunia/intro-dunia.js
  if (!Story.rakaMet) {
    Story.rakaMet = true;
    Dialogue.start([
      rk('Oh... baranya menyala lagi. Kiranya hanya angin malam yang menipu telingaku.')
    ].concat(rakaMenu([], 'Lembah Fantasy tidak lagi sempit seperti dulu—jalur hutannya memanjang, reruntuhannya makin dalam, dan bayangan di sana kini jauh lebih lama bertahan.')), null, focus);
  } else if (Story.questId === 'activate_altar') {
    Dialogue.start([rk('Batu-batu itu bergetar mengenali langkahmu. Pergilah ke Altar Bos, pasang seluruh rune, dan nyalakan sumpahnya. Aku akan menjaga api di sini.')], null, focus);
  } else if (Story.questId === 'collect_runes') {
    Dialogue.start([rk('Matamu masih kurang cahaya. Periksa kembali sudut-sudut lembah yang belum sempat kau singgahi—masih ada rune yang menunggu.')], null, focus);
  } else {
    Dialogue.start(rakaMenu([], 'Ada yang bisa kubantu, Pengelana?'), null, focus);
  }
}

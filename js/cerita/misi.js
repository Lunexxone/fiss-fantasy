'use strict';

// Quest / Story State
const Story = {
  chapter: 1,
  questId: 'talk_bima',
  rushersKilled: 0,
  coresCollected: 0,
  runes: [],
  rakaMet: false,
  bossDefeated: false,
  bimaBonusGiven: false,
  kiraBonusGiven: false,
  clues: ['Terbangun di Lembah Balok setelah badai kubus merobohkan menara pemancar.'],
  updateHUD() {
    const tag = document.getElementById('chapter-tag');
    const title = document.getElementById('quest-title');
    const desc = document.getElementById('quest-desc');
    if (this.chapter === 1) tag.textContent = 'BABAK 1 — PAGI';
    else if (this.chapter === 2) tag.textContent = 'BABAK 2 — SENJA';
    else tag.textContent = 'BABAK 3 — MALAM ANOMALI';

    if (this.questId === 'talk_bima') {
      title.textContent = 'Asap di Lembah';
      desc.textContent = 'Temui Tetua Bima di dekat api unggun kamp [E].';
    } else if (this.questId === 'kill_rushers') {
      title.textContent = 'Bersihkan Hutan Timur';
      desc.textContent = `Kalahkan Perayap Cepat di Timur (${this.rushersKilled}/${RUSHER_GOAL}).`;
    } else if (this.questId === 'talk_kira') {
      title.textContent = 'Jejak Peneliti';
      desc.textContent = 'Temui Kira di Reruntuhan Barat untuk petunjuk anomali [E].';
    } else if (this.questId === 'collect_cores') {
      title.textContent = 'Kumpulkan Balok Inti';
      desc.textContent = `Kalahkan Pelontar Bara / ambil Balok Inti (${this.coresCollected}/3).`;
    } else if (this.questId === 'collect_runes') {
      title.textContent = 'Tiga Rune Lembah';
      desc.textContent = `Temukan rune (${this.runes.length}/3). Posisinya acak, lihat peta.`;
    } else if (this.questId === 'activate_altar') {
      title.textContent = 'Nyalakan Altar Bos';
      desc.textContent = 'Bawa semua rune ke Altar Utara dan nyalakan segelnya [E].';
    } else if (this.questId === 'defeat_boss') {
      title.textContent = 'Jantung Anomali';
      desc.textContent = 'Kalahkan Golem Anomali di Altar Utara!';
    } else if (this.questId === 'victory') {
      title.textContent = 'Suar Kembali Menyala';
      desc.textContent = 'Lembah Balok aman! Jelajahi bebas atau mulai ulang.';
    }
  },
  addClue(text) {
    if (!this.clues.includes(text)) {
      this.clues.push(text);
      toast('Petunjuk baru dicatat di Jurnal!');
    }
  }
};

function showChapterBanner(sub, main) {
  const el = document.getElementById('chapter-banner');
  document.getElementById('banner-sub').textContent = sub;
  document.getElementById('banner-main').textContent = main;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2800);
}

function interactNPC(npc) {
  if (npc.id === 'raka') return interactRaka(npc);
  if (npc.id === 'bima') {
    if (Story.questId === 'talk_bima') {
      Dialogue.start([
        { speaker: 'TETUA BIMA', text: 'Syukurlah kau sadar, Raka! Sejak kristal utara retak, balok-balok tanah ini bergetar dan makhluk merah bermunculan.' },
        {
          speaker: 'TETUA BIMA',
          text: 'Hutan Timur dikuasai kawanan Perayap Cepat. Apa rencanamu sekarang?',
          choices: [
            {
              label: 'Aku akan langsung membukanya!',
              action: () => {
                if (!Story.bimaBonusGiven) {
                  Story.bimaBonusGiven = true;
                  player.inv.potion += 1;
                  toast('+1 Ramuan Penyembuh dari Bima');
                }
              },
              reply: [{ speaker: 'TETUA BIMA', text: 'Semangat yang bagus! Bawa Ramuan ini. Ingat: tekan SPACE untuk dodge roll saat tanah menyala merah.' }]
            },
            {
              label: 'Ada petunjuk soal sumber anomali?',
              action: () => {
                if (!Story.bimaBonusGiven) {
                  Story.bimaBonusGiven = true;
                  player.inv.iron += 2;
                  toast('+2 Balok Besi dari Bima');
                }
                Story.addClue('Bima menyebut peneliti bernama Kira masih bertahan di Reruntuhan Barat.');
              },
              reply: [{ speaker: 'TETUA BIMA', text: 'Kira si peneliti masih ada di Reruntuhan Barat. Ambil 2 Balok Besi ini untuk menaikkan pedangmu di Meja Rakit [C].' }]
            }
          ]
        }
      ], () => {
        Story.questId = 'kill_rushers';
        Story.updateHUD();
        spawnChapter1Enemies();
        saveGame(true);
      }, { x: npc.x, z: npc.z, zoom: 10.5 });
    } else {
      Dialogue.start([
        { speaker: 'TETUA BIMA', text: 'Jaga api unggun tetap hangat, Raka. Jika HP menipis, istirahatlah di api unggun [E] atau minum Ramuan [R].' }
      ], null, { x: npc.x, z: npc.z, zoom: 11.2 });
    }
  } else if (npc.id === 'kira') {
    if (Story.questId === 'talk_kira' || Story.chapter === 2 && !Story.kiraBonusGiven) {
      Dialogue.start([
        { speaker: 'KIRA', text: 'Akhirnya ada yang menembus kabut senja! Menara pemancar mati karena Golem Anomali menyedot energinya dari Altar Utara.' },
        {
          speaker: 'KIRA',
          text: 'Kita butuh 3 Balok Inti dari para Pelontar Bara di sekitar sini. Kamu butuh bantuan taktis yang mana?',
          choices: [
            {
              label: 'Ceritakan kelemahan Golem Anomali',
              action: () => {
                if (!Story.kiraBonusGiven) {
                  Story.kiraBonusGiven = true;
                  player.inv.ration += 1;
                  toast('+1 Ransum dari Kira');
                }
                Story.addClue('Golem Anomali memiliki 5 jurus: Hantaman Lingkaran, Rentetan Kubus, Serbuan Lurus, Hujan Batu, dan Panggil Perayap.');
              },
              reply: [{ speaker: 'KIRA', text: 'Perhatikan tile merah di tanah! Ia akan menyala merah sebelum menghantam, menembak menyebar, atau menyerbu lurus.' }]
            },
            {
              label: 'Beri aku material untuk pedang',
              action: () => {
                if (!Story.kiraBonusGiven) {
                  Story.kiraBonusGiven = true;
                  player.inv.iron += 3;
                  player.inv.wood += 2;
                  toast('+3 Balok Besi & +2 Kayu dari Kira');
                }
              },
              reply: [{ speaker: 'KIRA', text: 'Ini persediaan lab terakhirku. Gunakan [C] untuk menempa Pedang Besi atau Kristal sebelum melawan Golem!' }]
            }
          ]
        }
      ], () => {
        if (Story.questId === 'talk_kira') {
          Story.questId = 'collect_cores';
          Story.updateHUD();
          spawnChapter2Enemies();
          saveGame(true);
        }
      }, { x: npc.x, z: npc.z, zoom: 10.5 });
    } else {
      Dialogue.start([
        { speaker: 'KIRA', text: Story.bossDefeated ? 'Sinyal pemancar kembali aktif! Luar biasa, Raka!' : 'Tiga Balok Inti ada di sekitar Pelontar Bara barat dan timur. Semangat, Raka!' }
      ], null, { x: npc.x, z: npc.z, zoom: 11.2 });
    }
  }
}

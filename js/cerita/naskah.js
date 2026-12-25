'use strict';

// Semua teks reboot "Fragmentasi Ingatan & Penyusun Ulang" (draf). Ganti teks di sini saja; key jangan diubah.
const LF_Cerita_NASKAH = {
  intro_wake: [
    ['RAKA', '...Panas. Ada bara yang mendesis di dekatku.'],
    ['RAKA', 'Aku ingat sebuah nama, lalu... pecah. Seperti cermin yang jatuh.'],
    ['RAKA', 'Pedang blok ini masih di genggamanku. Mungkin tanganku ingat lebih banyak daripada kepalaku.']
  ],
  raka_auto_bubble: 'Kau sudah bangun, Penyusun Ulang. Ingatanmu tercecer, tapi baranya belum padam.',
  quest_bara_opsi_pertama: 'Apa yang harus kulakukan pertama kali?',
  quest_bara_opsi_sekitar: 'Aku akan memeriksa sekitar dulu.',
  quest_bara_jawab: [['RAKA TUA', 'Ada jejak di tepi barat cahaya bara. Itu langkahmu sendiri. Periksa, dan segel pertama akan mengenalimu.']],
  quest_bara_ingat: [['RAKA TUA', 'Jejakmu ada di tepi barat, Penyusun Ulang. Mulailah dari sana.']],
  quest_bara_usai: [['RAKA TUA', 'Segel pertama sudah lepas. Lembah Sunyi menunggu di balik gerbang barat.']],
  quest_bara_jejak: [
    ['JEJAK', 'Bekas tapak di abu, seukuran kakimu. Arahnya datang dari barat, bukan pergi.'],
    ['RAKA', 'Aku pernah lewat sini... untuk menyegel sesuatu. Segel I kembali.']
  ],
  inscription_sunyi: [['INSKRIPSI', 'Di lembah ini suara dititipkan pada lentera. Nyalakan dua, baru penjaganya mau mendengar.']],
  lantern_1_cliff: [['LENTERA', 'Cahaya pertama: kau berdiri di tebing, memanggil orang-orang agar mundur dari retakan.']],
  lantern_2_water: [['LENTERA', 'Cahaya kedua: seseorang menggenggam lenganmu di tepi air dan memintamu jangan menyegel semuanya.']],
  guardian_wait: [['PENJAGA LEMBAH', 'Kau belum ingat cukup banyak. Nyalakan kedua Lentera Ingatan.']],
  guardian_pre_fight: 'Kau yang mengunci lembah ini dalam sunyi. Untuk apa kau kembali?',
  guardian_a: { label: 'Untuk mengembalikan suaranya.', jawab: 'Maka bawalah gemanya. Dengarkan sampai habis, sekalipun menyakitkan.' },
  guardian_b: { label: 'Aku belum tahu. Aku ingin mengingat.', jawab: 'Jujur. Ingatan lebih mau pulang kepada orang yang tidak memaksanya.' },
  inscription_gema: [['INSKRIPSI', 'Arsip Gema: yang retak tidak hilang. Ia mengulang sampai ada yang menyusunnya.']],
  archive_stone_1: [['PRASASTI', 'Arsip I: Retakan lahir ketika lembah menolak satu kenangan duka bersama-sama.']],
  archive_stone_2: [['PRASASTI', 'Arsip II: Penyusun Ulang menyegelnya dengan ingatannya sendiri sebagai kunci.']],
  archive_wait: [['GEMA RETAK', '...baca... arsipnya... dua batu... baru aku bisa bicara utuh...']],
  echo_pre_fight: 'Aku sisa suara yang dulu kau kunci. Pulihkan aku, atau biarkan aku diam?',
  echo_a: { label: 'Pulihkan ingatanmu, sepahit apa pun.', jawab: 'Maka lembah akan ingat lagi. Termasuk yang ingin ia lupakan.' },
  echo_b: { label: 'Beristirahatlah. Cukup sudah.', jawab: 'Diam yang dipilih berbeda dengan diam yang dipaksakan... terima kasih.' },
  inscription_altar: [['INSKRIPSI', 'Altar Sunyi hanya menjawab tiga segel: Bara, Sunyi, Gema.']],
  altar_wait: [['INTI RETAKAN', 'Segelmu belum lengkap.']],
  ending_pre_a: [['INTI RETAKAN', 'Tiga segel. Gema itu kini bisa bicara, dan kau membiarkannya.']],
  ending_pre_b: [['INTI RETAKAN', 'Tiga segel. Kau memberi gema itu istirahat. Lalu bagaimana denganku?']],
  ending_choice: 'Aku adalah semua yang tidak sanggup diingat lembah ini. Susun aku, atau kunci aku.',
  ending_choice_harmony: { label: 'Harmoni Baru: susun dan terima.', jawab: 'Retakan tidak hilang. Ia menjadi garis pada lembah yang utuh, dan lembah belajar bernyanyi bersamanya.' },
  ending_choice_seal: { label: 'Segel Keras: kunci selamanya.', jawab: 'Retakan tertutup rapat. Lembah tenang, dan tak seorang pun ingat mengapa lentera masih dinyalakan.' },
  gate_locked_default: 'Segel belum bergerak. Masih ada ingatan yang harus disusun di sini.',
  region_trans_bara: { judul: 'Tepi Bara', lore: 'Sisa hangat menahan malam di tepi ingatan.', first: 'Sebuah bara menunggu kau bangun.', kembali: 'Bara masih mengenalimu.' },
  region_trans_sunyi: { judul: 'Lembah Sunyi', lore: 'Kabut menelan suara sebelum sempat jadi kata.', first: 'Dua lentera menyimpan yang kau lupakan.', kembali: 'Sunyinya kini terasa lebih ramah.' },
  region_trans_gema: { judul: 'Reruntuhan Gema', lore: 'Batu tua mengulang kalimat yang belum selesai.', first: 'Arsip lama menunggu pembacanya.', kembali: 'Gema menyebut namamu pelan.' },
  region_trans_altar: { judul: 'Altar Sunyi', lore: 'Di sini retakan berhenti berbisik dan mulai menatap.', first: 'Tiga segel, satu keputusan.', kembali: 'Altar mengingat pilihanmu.' }
};

// Potret 48x48 pembicara baru: [latar, badan, kepala, mata]
const LF_Cerita_POTRET = {
  'JEJAK': ['#2a211c', '#4a3b30', '#7a6552', '#ffb35c'],
  'INSKRIPSI': ['#1e2428', '#59636a', '#8a959c', '#7be0ad'],
  'PRASASTI': ['#1f261f', '#5d6658', '#969a92', '#ffe08a'],
  'LENTERA': ['#2b2414', '#593d2b', '#ffc14d', '#fff3c4'],
  'PENJAGA LEMBAH': ['#16262a', '#2f4f57', '#8fc2b5', '#eafff6'],
  'GEMA RETAK': ['#161c30', '#2b3560', '#6f7fc4', '#58e6ff'],
  'INTI RETAKAN': ['#1a0f22', '#3b2250', '#6b3a8c', '#ff4fa3']
};

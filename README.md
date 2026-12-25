# Lembah Balok

Buka `index.html`. Tidak perlu build.

## Pembagian tugas
| Tim | File |
|---|---|
| Karakter | `js/karakter/` (model, pemain, npc, musuh, musuh-ai) |
| Dunia | `js/dunia/` (objek, peta & cahaya) |
| Cerita | `js/cerita/` (dialog, misi, babak) |
| Pertarungan | `js/pertarungan/` (efek, aksi) |
| Tampilan & sistem | `css/`, `js/sistem/`, `index.html` |
| Inti (ubah bersama) | `js/inti/`, `js/main.js` |

## Aturan
- Semua file berbagi satu ruang global: jangan memakai nama yang sama dua kali.
- Urutan `<script>` di `index.html` penting.
- Satu tugas, satu branch, lalu Pull Request ke `main`.

## Riwayat Update

### 26 Desember 2026: Dunia 4 wilayah
- Peta memakai ID cerita `region_1_bara` sampai `region_4_altar`, dengan gerbang G1-G3 yang dibuka oleh `js/cerita/reboot.js`.
- Titik mini-boss: Penjaga Lembah (wilayah 2) dan Gema Retak (wilayah 3). Wilayah 4 tanpa boss tempur.
- Landmark baru di `js/dunia/wilayah-landmark.js`. Jurang Abu, Hutan Kristal, dan Gerbang Sumpah dihapus.
- `wilayah-jembatan.js` kini hanya berisi fungsi kosong. Jangan dihapus: `main.js` memanggilnya dan `reboot.js` menimpanya.

### 26 Desember 2026: Reboot cerita Fragmentasi Ingatan
- 4 wilayah cerita (`js/cerita/naskah.js`, `js/cerita/reboot.js`), 3 segel, 2 akhir. Teks masih draf.
- `wilayah-jembatan.js` dinonaktifkan dari `reboot.js`; aman dihapus oleh Tim Dunia.
Setiap perubahan dicatat di sini, yang terbaru di paling atas.

### 25 Desember 2026: Naik balok dan gapura wilayah
- Pijakan dihitung dari bentuk balok (`js/dunia/pijakan.js`): beda tinggi sampai 1.05 bisa dinaiki, yang lebih tinggi menjadi dinding.
- Semua gerbang memakai gapura batu searah jalan, dengan warna mengikuti wilayah.
- Jalan menuju gerbang utara Lembah Kabut diratakan.

### 25 Desember 2026: Perbaikan tembus blok dan pijakan
- Raka, musuh, drop, proyektil, dan kamera sekarang mengikuti tinggi pijakan (tangga, jembatan, arena).
- Lantai dan jalan wilayah jauh tidak lagi menghilang saat kamera diputar.
- Dodge tidak lagi menembus balok; pintu Gerbang Sumpah dan sisi tangga sekarang padat.

### 24 Desember 2026: Gerbang wilayah dan Altar Mini-Boss
- Wilayah berantai: Lembah Balok → Reruntuhan Jauh → Altar Bos Kuno (lewat Reruntuhan). Pulau Selatan tetap terbuka setelah Golem kalah.
- Gerbang tersegel punya palang merah; setelah misi utama selesai jembatan dan portal hijau aktif.
- Mini-boss hanya bisa dipanggil di altar Altar Bos Kuno (tombol E). Summon di Lembah dan pulau lain dihapus, pulau Altar Timur diganti.
- Tiap pulau punya musuh, suasana cahaya, dan titik bangkit sendiri.
- Perbaikan: bangkit setelah Golem kalah tidak lagi dengan HP 0.

### 24 Desember 2026: Wilayah baru di luar lembah
- Sekat di dalam lembah dihapus; lembah bisa dijelajahi bebas.
- Tiga pulau baru dengan mini-boss. Jembatannya muncul setelah misi utama selesai: Reruntuhan Jauh (barat), Altar Timur (timur), Pulau Selatan (selatan).
- Minimap melebar setelah wilayah baru terbuka.

### 24 Desember 2026: Wilayah terkunci dan mini-boss
- Tiga wilayah: Hutan Timur, Reruntuhan Barat, Altar Utara, dengan gerbang yang terbuka sesuai misi (`js/dunia/wilayah.js`).
- Mini-boss baru di Hutan Timur dan Reruntuhan Barat; Golem Anomali tetap di Altar Utara.
- `js/dunia/wilayah-jembatan.js` sementara, sampai `js/cerita/` mengirim event sendiri.

### 24 Desember 2026: Kamera dengan mouse
- Klik layar game untuk mengunci mouse, lalu gerakkan mouse untuk memutar kamera (kiri/kanan dan naik/turun). Klik berikutnya menebas, Esc melepas mouse.
- Mouse otomatis dilepas saat dialog atau menu terbuka.
- Geser sambil ditahan (mouse/jari) tetap bisa, sekarang juga naik/turun.

### 24 Desember 2026: Optimasi agar lebih ringan
- Balok dunia yang diam digabung (`js/sistem/optimasi.js`) sehingga perintah gambar berkurang sekitar separuh.
- Tiga lampu api unggun diganti satu lampu yang mengikuti api terdekat.
- Mode hemat otomatis (HP / perangkat lemah): resolusi dan bayangan lebih ringan, tanpa antialias dan bump map, pohon tidak bergoyang, garis tepi NPC/musuh disembunyikan, kunang-kunang separuh.
- Resolusi turun otomatis kalau frame lambat.
- Partikel memakai ulang material; HUD dan minimap tidak ditulis ulang tiap frame.
- Video intro dikompres (8,4 MB → 6,2 MB).
- Balok dunia baru yang bergerak harus didaftarkan di `LF_Optimasi_dinamis()`.

### 24 Desember 2026: Video intro
- "Mulai Petualangan" memutar `assets/video/intro.mp4` sebelum prolog. Lewati (tombol, Esc, Space) sekaligus melewati prolog.
- Kalau autoplay bersuara diblokir, video diputar tanpa suara dengan tombol "Mulai & Nyalakan Suara". Kalau video gagal dimuat, langsung ke prolog.
- Teks opsional: isi `LF_VideoIntro_CAPTION` di `js/sistem/video-intro.js`.
- File baru: `css/video-intro.css`, `js/sistem/video-intro.js`, `assets/video/intro.mp4`.

### 24 Desember 2026: Prolog
- Permainan baru: bangun di api unggun, sapaan Raka Tua, misi jurnal "Bara yang Belum Padam", lalu jelajah bebas. Bisa dilewati (Esc).
- Indikator E / Bicara di atas Raka Tua dan kamera menghadapnya saat bicara.
- File baru: `css/cerita.css`, `js/cerita/intro.js`, `js/dunia/intro-dunia.js`, `js/karakter/intro-karakter.js`.

### 23 Desember 2026: Perbaikan tampilan lobby
- `style.css` diberi nomor versi (`?v=`) supaya browser tidak memakai file lama dari cache. Ganti nomornya setiap CSS diubah.

### 23 Desember 2026: Lobby tanpa gambar
- Gambar lobby dihapus; latar kembali ke pemandangan 3D yang berputar.
- Judul dan menu lobby (Mulai, Lanjutkan, Jurnal Cerita, Pengaturan) tetap dipakai.

### 23 Desember 2026: Lobby
- Layar awal baru dengan gambar lobby Lembah Fantasy (`assets/lobby.jpg`).
- Menu: Mulai Petualangan, Lanjutkan (aktif kalau ada save), Jurnal Cerita, Pengaturan.
- Pengaturan: suara, layar penuh, hapus save.
- Di HP posisi tegak, tombol tampil di bawah gambar.

### 23 Desember 2026: Hutan, gerakan, musuh, dan mini boss
- Blok pembatas di tepi peta diganti hutan.
- Gapura, tembok reruntuhan, dan menara pengawas dirapikan.
- Gerakan karakter diperhalus, joystick bisa jalan pelan, ada langkah mundur.
- Pedang dipindah ke tangan kanan; arah tebasan konsisten, ada pukulan berat dari atas.
- Posisi musuh dan rune diacak. Rune diacak ulang setiap save dimuat.
- Musuh diperbanyak. Babak 1: kalahkan 6 dari 8 Perayap. Musuh biasa mengejar kalau didekati atau diserang.
- Mini boss: HP 420 → 620, skill baru Hujan Batu dan Panggil Perayap.

### 23 Desember 2026: Tombol layar penuh
- Tombol ⛶ untuk layar penuh di perangkat layar sentuh. Safari iPhone umumnya tidak mendukung; pakai "Tambahkan ke Layar Utama".

### 23 Desember 2026: Kamera over-the-shoulder
- Kamera berada di belakang bahu kanan Raka.
- Putar kamera dengan geser mouse/jari atau tombol ← →.
- W/A/S/D mengikuti arah kamera; serangan ke arah kamera.

'use strict';

// SEMENTARA: mengirim event wilayah dari status misi (hanya membaca Story).
// Hapus file ini dan tag <script>-nya setelah js/cerita/ mengirim event-nya sendiri.
function LF_Dunia_jembatanMisi() {
  if (gameState !== 'playing') return;
  if (Story.questId === 'talk_bima' && LF_Dunia_kalah.size) { // permainan baru
    LF_Dunia_kalah.clear();
    try { localStorage.removeItem(LF_Dunia_KUNCI_KALAH); } catch (_) {}
  }
  const kirim = (nama, detail) => window.dispatchEvent(new CustomEvent(nama, { detail }));
  // Syarat tiap wilayah = satu misi utama
  const syarat = {
    region_1_hutan: Story.chapter >= 2,                                        // hanya mini-boss-nya
    region_2_reruntuhan: Story.chapter >= 2,                                   // Bersihkan Hutan Timur
    region_3_altar: Story.chapter >= 3 || Story.questId === 'activate_altar',  // tiga rune terkumpul
    region_4_selatan: Story.bossDefeated                                       // Golem dikalahkan
  };
  LF_Dunia_WILAYAH.forEach(w => {
    if (!syarat[w.id]) return;
    if (!LF_Dunia_terbuka.has(w.id)) kirim('lf:region_unlocked', { regionId: w.id });
    if (!LF_Dunia_siapSummon.has(w.id)) kirim('lf:miniboss_summon_ready', { regionId: w.id, spawnPointId: w.summon.id });
  });
}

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
  const altar = Story.chapter >= 3 || Story.bossDefeated || Story.questId === 'activate_altar';
  const inti = altar || Story.questId === 'collect_runes';

  if (Story.chapter >= 2) {
    if (!LF_Dunia_terbuka.has('region_2_reruntuhan')) kirim('lf:region_unlocked', { regionId: 'region_2_reruntuhan' });
    if (!LF_Dunia_siapSummon.has('region_1_hutan')) kirim('lf:miniboss_summon_ready', { regionId: 'region_1_hutan', spawnPointId: 'summon_hutan' });
  }
  if (inti && !LF_Dunia_siapSummon.has('region_2_reruntuhan')) kirim('lf:miniboss_summon_ready', { regionId: 'region_2_reruntuhan', spawnPointId: 'summon_reruntuhan' });
  if (altar && !LF_Dunia_terbuka.has('region_3_altar')) kirim('lf:region_unlocked', { regionId: 'region_3_altar' });
  if (Story.chapter >= 3 && !LF_Dunia_siapSummon.has('region_3_altar')) kirim('lf:miniboss_summon_ready', { regionId: 'region_3_altar', spawnPointId: 'summon_altar' });
}

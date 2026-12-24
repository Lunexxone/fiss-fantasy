'use strict';

// SEMENTARA: mengirim event wilayah dari status misi (hanya membaca Story).
// Hapus file ini dan tag <script>-nya setelah js/cerita/ mengirim event-nya sendiri.
function LF_Dunia_jembatanMisi() {
  if (gameState !== 'playing') return;
  if (Story.questId === 'talk_bima' && LF_Dunia_kalah.size) { // permainan baru
    LF_Dunia_kalah.clear();
    try { localStorage.removeItem(LF_Dunia_KUNCI_KALAH); } catch (_) {}
  }
  // Tiap baris = satu main quest yang membuka satu wilayah
  [
    [Story.chapter >= 2, 'kill_rushers', 'region_1_hutan', 'region_2_reruntuhan', 'gate_hutan_reruntuhan'],
    [Story.chapter >= 3 || Story.questId === 'activate_altar', 'collect_runes', 'region_2_reruntuhan', 'region_3_altar_bos', 'gate_reruntuhan_altar'],
    [Story.bossDefeated, 'defeat_boss', 'region_1_hutan', 'region_4_selatan', 'gate_hutan_selatan']
  ].forEach(([selesai, questId, completedRegionId, unlockedRegionId, gateId]) => {
    if (!selesai || LF_Dunia_terbuka.has(unlockedRegionId)) return;
    LF_Dunia_kirim('lf:main_quest_completed', { questId, completedRegionId, unlockedRegionId });
    LF_Dunia_kirim('lf:region_unlocked', { regionId: unlockedRegionId, gateId, altarRegionId: LF_Dunia_ALTAR.regionId });
  });
  if (LF_Dunia_terbuka.has(LF_Dunia_ALTAR.regionId) && !LF_Dunia_siapSummon.has(LF_Dunia_ALTAR.id)) {
    LF_Dunia_kirim('lf:altar_summon_ready', { regionId: LF_Dunia_ALTAR.regionId, altarId: LF_Dunia_ALTAR.id });
  }
}

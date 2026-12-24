'use strict';

// SEMENTARA: mengirim event wilayah dari status misi (hanya membaca Story).
// Memetakan alur main quest ke 7 wilayah berurutan via event lf:*.
function LF_Dunia_jembatanMisi() {
  if (gameState !== 'playing') return;
  if (Story.questId === 'talk_bima' && LF_Dunia_kalah.size) {
    LF_Dunia_kalah.clear();
    try { localStorage.removeItem(LF_Dunia_KUNCI_KALAH); } catch (_) {}
  }
  const jmlRune = Story.runes ? Story.runes.length : 0;
  // Tiap baris = satu tahap misi utama yang membuka gerbang berikutnya
  [
    [Story.questId !== 'talk_bima', 'intro_bara', 'region_1_hutan', 'region_2_lembah_kabut', 'gate_1_2'],
    [Story.chapter >= 2, 'kill_rushers', 'region_2_lembah_kabut', 'region_3_reruntuhan', 'gate_2_3'],
    [Story.chapter >= 2 && jmlRune >= 1, 'rune_1_embun', 'region_3_reruntuhan', 'region_4_jurang_abu', 'gate_3_4'],
    [Story.chapter >= 2 && jmlRune >= 2, 'rune_2_gema', 'region_4_jurang_abu', 'region_5_hutan_kristal', 'gate_4_5'],
    [Story.chapter >= 3 || jmlRune >= 3 || Story.questId === 'activate_altar', 'collect_runes', 'region_5_hutan_kristal', 'region_6_gerbang_sumpah', 'gate_5_6'],
    [Story.chapter >= 3 || Story.bossDefeated, 'aktivasi_sumpah', 'region_6_gerbang_sumpah', 'region_7_altar_bos', 'gate_6_7']
  ].forEach(([selesai, questId, completedRegionId, unlockedRegionId, gateId]) => {
    if (!selesai || LF_Dunia_terbuka.has(unlockedRegionId)) return;
    LF_Dunia_kirim('lf:main_quest_completed', { questId, completedRegionId, unlockedRegionId });
    LF_Dunia_kirim('lf:region_unlocked', { regionId: unlockedRegionId, gateId, altarRegionId: LF_Dunia_ALTAR.regionId });
  });

  // Aktifkan altar mini-boss I, II, dan bos utama ketika wilayahnya sudah terbuka
  LF_Dunia_ALTAR_LIST.forEach(a => {
    if (LF_Dunia_terbuka.has(a.regionId) && !LF_Dunia_siapSummon.has(a.id)) {
      LF_Dunia_kirim('lf:altar_summon_ready', { regionId: a.regionId, altarId: a.id });
    }
  });
}

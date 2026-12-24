'use strict';

// === 7. Checkpoint, Crafting & Save ===
const SAVE_KEY = 'lembah_balok_save_v1';

function saveGame(silent = false) {
  const data = {
    chapter: Story.chapter,
    questId: Story.questId,
    rushersKilled: Story.rushersKilled,
    coresCollected: Story.coresCollected,
    runes: Story.runes,
    rakaMet: Story.rakaMet,
    bossDefeated: Story.bossDefeated,
    bimaBonusGiven: Story.bimaBonusGiven,
    kiraBonusGiven: Story.kiraBonusGiven,
    clues: Story.clues,
    player: {
      x: player.x, z: player.z,
      hp: player.hp, maxHp: player.maxHp,
      weaponLv: player.weaponLv, armorLv: player.armorLv,
      inv: player.inv
    }
  };
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (!silent) toast('Progres tersimpan di Api Unggun!');
  } catch (_) {}
}

function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch (_) { return false; }
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    Story.chapter = d.chapter || 1;
    Story.questId = d.questId || 'talk_bima';
    Story.rushersKilled = d.rushersKilled || 0;
    Story.coresCollected = d.coresCollected || 0;
    Story.runes = Array.isArray(d.runes) ? d.runes : [];
    Story.rakaMet = !!d.rakaMet;
    Story.bossDefeated = !!d.bossDefeated;
    Story.bimaBonusGiven = !!d.bimaBonusGiven;
    Story.kiraBonusGiven = !!d.kiraBonusGiven;
    Story.clues = Array.isArray(d.clues) ? d.clues : Story.clues;
    if (d.player) {
      player.x = d.player.x ?? 0;
      player.z = d.player.z ?? 10.2;
      player.maxHp = d.player.maxHp ?? 100;
      player.hp = Math.max(25, d.player.hp ?? player.maxHp);
      player.weaponLv = d.player.weaponLv ?? 1;
      player.armorLv = d.player.armorLv ?? 0;
      player.inv = Object.assign(player.inv, d.player.inv || {});
    }
    setChapterLighting(Story.chapter);
    syncWeaponVisual();
    Story.updateHUD();
    updateHUD();
    if (Story.questId === 'kill_rushers') spawnChapter1Enemies();
    if (Story.questId === 'collect_cores') spawnChapter2Enemies();
    if (Story.questId === 'collect_runes') spawnRunes();
    if (Story.questId === 'defeat_boss' && !Story.bossDefeated) {
      spawnEnemy('boss', 0, -13.5);
      document.getElementById('boss-bar-wrap').classList.add('show');
    }
    return true;
  } catch (_) {
    return false;
  }
}

function restAtCampfire(cf) {
  let msg = 'Raka duduk sejenak di dekat api unggun. Hangatnya membuat pikiran kembali tenang.';
  if (player.inv.ration > 0 && player.hp < player.maxHp) {
    player.inv.ration--;
    player.hp = player.maxHp;
    player.st = player.maxSt;
    msg = 'Raka memakan 1 Ransum dan beristirahat. HP & Stamina pulih penuh! Progres tersimpan.';
    spawnVoxelBurst(player.x, 1.0, player.z, 0x47c28e, 10, 4.0, 0.2);
  } else {
    player.st = player.maxSt;
    if (player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 25);
      msg = 'Tanpa Ransum, istirahat singkat tetap memulihkan +25 HP. Progres tersimpan.';
    } else {
      msg = 'Api unggun berderak pelan. Progres petualanganmu telah disimpan.';
    }
  }
  SFX.chime();
  saveGame(false);
  updateHUD();
  Dialogue.start([{ speaker: 'RAKA', text: msg }], null, { x: cf.x, z: cf.z, zoom: 11.0 });
}

const RECIPES = [
  {
    id: 'potion',
    name: 'Ramuan Penyembuh',
    desc: 'Memulihkan +50 HP kapan saja dengan tombol [R].',
    cost: { wood: 2, ember: 1 },
    canCraft: () => true,
    apply: () => { player.inv.potion++; toast('+1 Ramuan Penyembuh dirakit!'); }
  },
  {
    id: 'ration',
    name: 'Ransum Panggang',
    desc: 'Bekal istirahat api unggun untuk memulihkan HP penuh.',
    cost: { wood: 2 },
    canCraft: () => true,
    apply: () => { player.inv.ration++; toast('+1 Ransum dirakit!'); }
  },
  {
    id: 'sword2',
    name: 'Upgrade: Pedang Besi Lv.2',
    desc: 'DMG 18 → 28, jangkauan ayunan lebih lebar.',
    cost: { iron: 3, ember: 1 },
    canCraft: () => player.weaponLv === 1,
    apply: () => { player.weaponLv = 2; syncWeaponVisual(); toast('Pedang Besi Lv.2 ditempa!'); }
  },
  {
    id: 'sword3',
    name: 'Upgrade: Pedang Kristal Lv.3',
    desc: 'DMG 28 → 42, bilah kristal bercahaya biru.',
    cost: { iron: 3, core: 1 },
    canCraft: () => player.weaponLv === 2,
    apply: () => { player.weaponLv = 3; syncWeaponVisual(); toast('Pedang Kristal Lv.3 ditempa!'); }
  },
  {
    id: 'armor',
    name: 'Perisai Balok (+30 Max HP)',
    desc: 'Menambah daya tahan maksimal Raka.',
    cost: { iron: 3 },
    canCraft: () => player.armorLv < 2,
    apply: () => {
      player.armorLv++;
      player.maxHp += 30;
      player.hp = Math.min(player.maxHp, player.hp + 30);
      toast(`Max HP naik menjadi ${player.maxHp}!`);
    }
  }
];

const LABEL_RES = { wood: 'Kayu', iron: 'Besi', ember: 'Bara', core: 'Inti' };

function renderCraftModal() {
  const list = document.getElementById('craft-list');
  list.innerHTML = '';
  RECIPES.forEach(r => {
    if (!r.canCraft()) return;
    const affordable = Object.entries(r.cost).every(([k, v]) => (player.inv[k] || 0) >= v);
    const costText = Object.entries(r.cost).map(([k, v]) => `${v} ${LABEL_RES[k]}`).join(' · ');
    const row = document.createElement('div');
    row.className = 'craft-item';
    row.innerHTML = `<div class="craft-info"><h4>${r.name}</h4><p>${r.desc}<br><span style="color:var(--accent)">Biaya: ${costText}</span></p></div>`;
    const btn = document.createElement('button');
    btn.className = 'voxel-btn ' + (affordable ? 'accent' : 'secondary');
    btn.textContent = 'RAKIT';
    btn.disabled = !affordable;
    btn.onclick = () => {
      Object.entries(r.cost).forEach(([k, v]) => { player.inv[k] -= v; });
      r.apply();
      SFX.chime();
      updateHUD();
      renderCraftModal();
      saveGame(true);
    };
    row.appendChild(btn);
    list.appendChild(row);
  });
}

function renderJournalModal() {
  const wrap = document.getElementById('journal-content');
  wrap.innerHTML = `<div class="journal-entry"><strong>Misi Aktif:</strong> ${document.getElementById('quest-title').textContent}<br>${document.getElementById('quest-desc').textContent}</div>`;
  Story.clues.forEach(cl => {
    const div = document.createElement('div');
    div.className = 'journal-entry done';
    div.textContent = `• ${cl}`;
    wrap.appendChild(div);
  });
  LF_Cerita_renderJurnal(wrap);
}

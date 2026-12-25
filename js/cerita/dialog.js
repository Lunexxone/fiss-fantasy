'use strict';

// === 5. Sistem Dialog, Potret Voxel & Quest ===
const portraitCanvas = document.getElementById('portrait-canvas');
const pCtx = portraitCanvas.getContext('2d');

function drawVoxelPortrait(speaker) {
  pCtx.clearRect(0, 0, 48, 48);
  // Background
  const bg = speaker === 'RAKA' ? '#1c2d36'
    : speaker === 'TETUA BIMA' ? '#33241a'
    : speaker === 'KIRA' ? '#1b2c40'
    : speaker === 'RAKA TUA' ? '#1f2a1c'
    : '#2e1622';
  pCtx.fillStyle = bg;
  pCtx.fillRect(0, 0, 48, 48);

  const px = (x, y, w, h, col) => {
    pCtx.fillStyle = col;
    pCtx.fillRect(x, y, w, h);
  };

  if (speaker === 'RAKA') {
    px(10, 34, 28, 14, '#2b7a78'); // tunic
    px(10, 30, 28, 7, '#d64545'); // red scarf
    px(14, 14, 20, 18, '#f0c49a'); // face
    px(12, 8, 24, 10, '#2f2521'); // hair top
    px(12, 14, 5, 8, '#2f2521'); // side hair
    px(17, 21, 4, 4, '#161922'); // eye L
    px(27, 21, 4, 4, '#161922'); // eye R
    px(21, 27, 6, 2, '#b06d53'); // mouth
  } else if (speaker === 'TETUA BIMA') {
    px(8, 34, 32, 14, '#7d4c32');
    px(12, 30, 24, 7, '#a86c3b');
    px(14, 13, 20, 19, '#e0b286');
    px(12, 7, 24, 9, '#d8dce3'); // white hair
    px(13, 25, 22, 12, '#d8dce3'); // beard
    px(18, 19, 4, 4, '#1a1d24');
    px(26, 19, 4, 4, '#1a1d24');
    px(17, 17, 6, 2, '#d8dce3'); // brows
    px(25, 17, 6, 2, '#d8dce3');
  } else if (speaker === 'RAKA TUA') {
    px(8, 34, 32, 14, '#3f4a3a');
    px(14, 13, 20, 19, '#d9a97f');
    px(11, 7, 26, 12, '#3f4a3a');
    px(13, 25, 22, 10, '#b9b2a6');
    px(18, 19, 4, 4, '#1a1d24');
    px(26, 19, 4, 4, '#1a1d24');
    px(37, 34, 5, 8, '#ff7b29');
  } else if (speaker === 'KIRA') {
    px(10, 34, 28, 14, '#3b6e9c');
    px(14, 14, 20, 18, '#f2caa2');
    px(11, 7, 26, 11, '#6b3a2e'); // hair
    px(11, 16, 4, 12, '#6b3a2e');
    px(33, 16, 4, 12, '#6b3a2e');
    px(14, 19, 20, 6, '#1f2836'); // goggle frame
    px(16, 20, 7, 4, '#58d5e8'); // glass L
    px(25, 20, 7, 4, '#58d5e8'); // glass R
    px(21, 28, 6, 2, '#c97b63');
  } else if (LF_Cerita_POTRET[speaker]) {
    const [latar, badan, kepala, mata] = LF_Cerita_POTRET[speaker];
    px(0, 0, 48, 48, latar);
    px(9, 33, 30, 15, badan);
    px(13, 11, 22, 21, kepala);
    px(17, 19, 4, 4, mata);
    px(27, 19, 4, 4, mata);
  } else {
    // Golem Anomali
    px(6, 30, 36, 18, '#2c303d');
    px(18, 36, 12, 10, '#58e6ff');
    px(11, 11, 26, 22, '#363b4d');
    px(7, 8, 6, 10, '#58e6ff');
    px(35, 8, 6, 10, '#58e6ff');
    px(14, 20, 20, 5, '#ff4757'); // visor
    px(17, 21, 14, 2, '#ffd1d6');
  }
}

const dlgBox = document.getElementById('dialogue-box');
const dlgSpeaker = document.getElementById('dlg-speaker');
const dlgText = document.getElementById('dlg-text');
const dlgChoices = document.getElementById('dlg-choices');
const dlgHint = document.getElementById('dlg-hint');

const Dialogue = {
  active: false,
  queue: [],
  current: null,
  shownChars: 0,
  charTimer: 0,
  onComplete: null,

  start(nodes, onComplete = null, cutsceneFocus = null) {
    this.active = true;
    this.queue = nodes.slice();
    this.onComplete = onComplete;
    if (cutsceneFocus) {
      document.body.classList.add('cutscene');
      camFocusOverride.active = true;
      camFocusOverride.pos.set(cutsceneFocus.x, 0, cutsceneFocus.z);
      camFocusOverride.zoom = cutsceneFocus.zoom || 11;
    }
    dlgBox.classList.add('show');
    this.nextNode();
  },

  nextNode() {
    if (this.queue.length === 0) {
      this.close();
      return;
    }
    this.current = this.queue.shift();
    this.shownChars = 0;
    this.charTimer = 0;
    dlgSpeaker.textContent = this.current.speaker;
    dlgText.textContent = '';
    dlgChoices.innerHTML = '';
    dlgHint.style.display = 'none';
    drawVoxelPortrait(this.current.speaker);
  },

  advance() {
    if (!this.active || !this.current) return;
    const fullLen = this.current.text.length;
    if (this.shownChars < fullLen) {
      this.shownChars = fullLen;
      dlgText.textContent = this.current.text;
      this.showChoicesOrHint();
      return;
    }
    if (this.current.choices && this.current.choices.length > 0) return;
    if (this.current.onEnd) this.current.onEnd();
    this.nextNode();
  },

  showChoicesOrHint() {
    if (this.current.choices && this.current.choices.length > 0) {
      dlgHint.style.display = 'none';
      dlgChoices.innerHTML = '';
      this.current.choices.forEach((ch, idx) => {
        const btn = document.createElement('button');
        btn.className = 'voxel-btn ' + (idx === 0 ? 'accent' : 'secondary');
        btn.textContent = `${idx + 1}. ${ch.label}`;
        btn.onclick = () => {
          SFX.pickup();
          if (ch.action) ch.action();
          if (ch.reply) {
            this.queue.unshift(...ch.reply);
          }
          this.nextNode();
        };
        dlgChoices.appendChild(btn);
      });
    } else {
      dlgHint.style.display = 'block';
    }
  },

  update(dt) {
    if (!this.active || !this.current) return;
    if (this.shownChars < this.current.text.length) {
      this.charTimer += dt;
      const speed = 0.022;
      while (this.charTimer >= speed && this.shownChars < this.current.text.length) {
        this.charTimer -= speed;
        this.shownChars++;
        if (this.shownChars % 2 === 0) SFX.type(this.current.speaker);
      }
      dlgText.textContent = this.current.text.slice(0, this.shownChars);
      if (this.shownChars >= this.current.text.length) {
        this.showChoicesOrHint();
      }
    }
  },

  close() {
    this.active = false;
    this.current = null;
    dlgBox.classList.remove('show');
    document.body.classList.remove('cutscene');
    camFocusOverride.active = false;
    const cb = this.onComplete;
    this.onComplete = null;
    if (cb) cb();
  }
};

dlgBox.addEventListener('click', (e) => {
  if (e.target.closest('button')) return;
  Dialogue.advance();
});

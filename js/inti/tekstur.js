'use strict';

// === 2b. Sistem Tekstur Voxel Khusus (Prosedural Pixel-Art + Tiling + Animasi) ===
// Bekerja 100% offline/file:// maupun HTTP tanpa error CORS, tetap tajam dengan NearestFilter.
const Tekstur = (() => {
  const cache = new Map();
  const bumpCache = new Map();
  const animList = [];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeCanvas(size = 16) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  }

  function toTexture(canvas, repeatX = 1, repeatY = 1, isAnimated = false) {
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestMipmapNearestFilter;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    if (isAnimated) animList.push(tex);
    return tex;
  }

  function clampByte(n) {
    return Math.max(0, Math.min(255, n | 0));
  }

  function shadeHex(hex, delta) {
    const r = clampByte(((hex >> 16) & 255) + delta);
    const g = clampByte(((hex >> 8) & 255) + delta);
    const b = clampByte((hex & 255) + delta);
    return `rgb(${r},${g},${b})`;
  }

  function drawNoiseGrid(ctx, size, baseHex, rng, range = 18, accentHex = null, accentChance = 0) {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (accentHex !== null && rng() < accentChance) {
          ctx.fillStyle = shadeHex(accentHex, Math.floor((rng() - 0.5) * 14));
        } else {
          ctx.fillStyle = shadeHex(baseHex, Math.floor((rng() - 0.5) * range * 2));
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function buildCanvas(name) {
    const size = 16;
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const rng = mulberry32(
      name.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 1337)
    );

    switch (name) {
      case 'grass': {
        drawNoiseGrid(ctx, size, 0x5c9c4a, rng, 14, 0x73b859, 0.22);
        // Bilah rumput kecil
        for (let i = 0; i < 16; i++) {
          const x = Math.floor(rng() * size);
          const y = Math.floor(rng() * (size - 1));
          ctx.fillStyle = rng() < 0.5 ? '#488239' : '#7ac25e';
          ctx.fillRect(x, y, 1, 2);
        }
        break;
      }
      case 'grass_alt': {
        drawNoiseGrid(ctx, size, 0x67a852, rng, 14, 0x80c462, 0.2);
        // Bunga kecil jarang
        for (let i = 0; i < 3; i++) {
          const x = Math.floor(rng() * size);
          const y = Math.floor(rng() * size);
          ctx.fillStyle = i === 0 ? '#ffe680' : '#f7f3e3';
          ctx.fillRect(x, y, 1, 1);
        }
        break;
      }
      case 'dirt': {
        drawNoiseGrid(ctx, size, 0x735138, rng, 16, 0x593c28, 0.18);
        // Kerikil halus
        for (let i = 0; i < 12; i++) {
          const x = Math.floor(rng() * size);
          const y = Math.floor(rng() * size);
          ctx.fillStyle = rng() < 0.5 ? '#8f7256' : '#4a3222';
          ctx.fillRect(x, y, 1 + (rng() < 0.3 ? 1 : 0), 1);
        }
        break;
      }
      case 'sand': {
        drawNoiseGrid(ctx, size, 0xc7b185, rng, 12, 0xdac8a0, 0.22);
        for (let i = 0; i < 10; i++) {
          ctx.fillStyle = '#a89268';
          ctx.fillRect(Math.floor(rng() * size), Math.floor(rng() * size), 1, 1);
        }
        break;
      }
      case 'stone': {
        drawNoiseGrid(ctx, size, 0x687082, rng, 16, 0x4f5666, 0.15);
        // Retakan batu halus
        ctx.fillStyle = '#3f4654';
        for (let x = 0; x < size; x += 8) {
          ctx.fillRect(x, 0, 1, size);
        }
        ctx.fillRect(0, 7, size, 1);
        ctx.fillRect(0, 15, size, 1);
        // Highlight tepi atas blok
        ctx.fillStyle = '#8a93a6';
        ctx.fillRect(1, 0, 6, 1);
        ctx.fillRect(9, 8, 6, 1);
        break;
      }
      case 'mossy_stone': {
        drawNoiseGrid(ctx, size, 0x6e7482, rng, 14, 0x4f6e49, 0.24);
        ctx.fillStyle = '#3f4552';
        ctx.fillRect(0, 7, size, 1);
        ctx.fillRect(7, 0, 1, 8);
        ctx.fillRect(15, 8, 1, 8);
        // Gumpalan lumut
        ctx.fillStyle = '#589448';
        for (let i = 0; i < 14; i++) {
          const x = Math.floor(rng() * size);
          const y = Math.floor(rng() * size);
          ctx.fillRect(x, y, 2, 1);
        }
        break;
      }
      case 'path': {
        drawNoiseGrid(ctx, size, 0x8f96a6, rng, 12, 0xa8afbf, 0.2);
        // Susunan batu jalan (flagstone)
        ctx.fillStyle = '#5e6473';
        ctx.fillRect(0, 0, size, 1);
        ctx.fillRect(0, 8, size, 1);
        ctx.fillRect(0, 0, 1, 8);
        ctx.fillRect(8, 0, 1, 8);
        ctx.fillRect(4, 8, 1, 8);
        ctx.fillRect(12, 8, 1, 8);
        // Highlight
        ctx.fillStyle = '#bcc2d0';
        ctx.fillRect(2, 2, 3, 1);
        ctx.fillRect(10, 10, 2, 1);
        break;
      }
      case 'water': {
        drawNoiseGrid(ctx, size, 0x3b8ec2, rng, 10, 0x4ba5db, 0.22);
        // Riak kilau air
        ctx.fillStyle = 'rgba(210, 244, 255, 0.55)';
        ctx.fillRect(1, 3, 4, 1);
        ctx.fillRect(9, 7, 5, 1);
        ctx.fillRect(3, 12, 4, 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fillRect(2, 3, 2, 1);
        ctx.fillRect(11, 7, 2, 1);
        break;
      }
      case 'bark': {
        drawNoiseGrid(ctx, size, 0x6b4423, rng, 14, 0x4f3016, 0.2);
        for (let x = 0; x < size; x += 3) {
          ctx.fillStyle = x % 6 === 0 ? '#4a2c14' : '#7f532c';
          for (let y = 0; y < size; y++) {
            if (rng() < 0.78) ctx.fillRect(x, y, 1, 1);
          }
        }
        break;
      }
      case 'leaves': {
        drawNoiseGrid(ctx, size, 0x3e8747, rng, 18, 0x52a858, 0.24);
        for (let i = 0; i < 18; i++) {
          ctx.fillStyle = rng() < 0.55 ? '#265c2e' : '#65c465';
          ctx.fillRect(Math.floor(rng() * (size - 1)), Math.floor(rng() * (size - 1)), 2, 2);
        }
        break;
      }
      case 'crate': {
        drawNoiseGrid(ctx, size, 0x9c6a3c, rng, 12);
        // Papan horizontal
        ctx.fillStyle = '#6b4524';
        ctx.fillRect(0, 0, size, 1);
        ctx.fillRect(0, 5, size, 1);
        ctx.fillRect(0, 10, size, 1);
        ctx.fillRect(0, 15, size, 1);
        // Bingkai tepi & diagonal
        ctx.fillStyle = '#5c391c';
        ctx.fillRect(0, 0, 1, size);
        ctx.fillRect(15, 0, 1, size);
        for (let i = 1; i < 15; i++) {
          ctx.fillRect(i, i, 1, 1);
          ctx.fillRect(i, Math.max(1, i - 1), 1, 1);
        }
        // Paku besi
        ctx.fillStyle = '#d0d7e3';
        ctx.fillRect(2, 2, 1, 1);
        ctx.fillRect(13, 2, 1, 1);
        ctx.fillRect(2, 13, 1, 1);
        ctx.fillRect(13, 13, 1, 1);
        break;
      }
      case 'tent': {
        drawNoiseGrid(ctx, size, 0xc9b38c, rng, 8);
        ctx.fillStyle = '#a84336';
        for (let x = 0; x < size; x += 4) {
          ctx.fillRect(x, 0, 2, size);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let y = 0; y < size; y += 2) ctx.fillRect(0, y, size, 1);
        break;
      }
      case 'altar': {
        drawNoiseGrid(ctx, size, 0x454c5e, rng, 12, 0x343a49, 0.25);
        ctx.fillStyle = '#2b303d';
        ctx.fillRect(0, 0, size, 1);
        ctx.fillRect(0, 15, size, 1);
        ctx.fillRect(0, 0, 1, size);
        ctx.fillRect(15, 0, 1, size);
        // Pola ukiran rune halus
        ctx.fillStyle = '#4ecde6';
        ctx.fillRect(4, 4, 8, 1);
        ctx.fillRect(4, 11, 8, 1);
        ctx.fillRect(4, 4, 1, 8);
        ctx.fillRect(11, 4, 1, 8);
        ctx.fillRect(7, 7, 2, 2);
        break;
      }
      case 'anomaly': {
        drawNoiseGrid(ctx, size, 0x2c283d, rng, 14, 0x3e3554, 0.22);
        // Retakan energi ungu-sian
        ctx.fillStyle = '#58e6ff';
        ctx.fillRect(2, 3, 4, 1);
        ctx.fillRect(5, 3, 1, 5);
        ctx.fillRect(6, 7, 5, 1);
        ctx.fillStyle = '#a864ff';
        ctx.fillRect(10, 8, 1, 5);
        ctx.fillRect(8, 12, 4, 1);
        break;
      }
      case 'ruin': {
        drawNoiseGrid(ctx, size, 0x999282, rng, 14, 0x7f796b, 0.18);
        ctx.fillStyle = '#696458';
        ctx.fillRect(0, 5, size, 1);
        ctx.fillRect(0, 11, size, 1);
        ctx.fillRect(6, 0, 1, 5);
        ctx.fillRect(11, 6, 1, 5);
        ctx.fillRect(3, 12, 1, 4);
        ctx.fillStyle = '#b5ae9e';
        ctx.fillRect(1, 1, 4, 1);
        ctx.fillRect(1, 7, 4, 1);
        break;
      }
      case 'fabric': {
        drawNoiseGrid(ctx, size, 0xffffff, rng, 10);
        // Serat tenun halus (putih agar bisa di-tint warna material)
        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            if ((x + y) % 2 === 0) {
              ctx.fillStyle = 'rgba(0,0,0,0.06)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
        break;
      }
      case 'metal': {
        drawNoiseGrid(ctx, size, 0xf2f5fa, rng, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillRect(0, 2, size, 2);
        ctx.fillRect(0, 9, size, 1);
        ctx.fillStyle = 'rgba(60,70,95,0.12)';
        ctx.fillRect(0, 13, size, 2);
        break;
      }
      case 'rune_tile': {
        drawNoiseGrid(ctx, size, 0x4b5568, rng, 10, 0x3b4354, 0.2);
        ctx.fillStyle = '#2d3442';
        ctx.fillRect(0, 0, size, 1);
        ctx.fillRect(0, 15, size, 1);
        ctx.fillRect(0, 0, 1, size);
        ctx.fillRect(15, 0, 1, size);
        ctx.fillStyle = '#68f2ff';
        ctx.fillRect(5, 3, 6, 1);
        ctx.fillRect(4, 4, 1, 4);
        ctx.fillRect(11, 4, 1, 4);
        ctx.fillRect(7, 5, 2, 5);
        ctx.fillRect(5, 11, 6, 1);
        ctx.fillStyle = '#b8fbff';
        ctx.fillRect(7, 7, 2, 2);
        break;
      }
      case 'rune_tile_purple': {
        drawNoiseGrid(ctx, size, 0x423a54, rng, 10, 0x322a42, 0.2);
        ctx.fillStyle = '#241e30';
        ctx.fillRect(0, 0, size, 1);
        ctx.fillRect(0, 15, size, 1);
        ctx.fillRect(0, 0, 1, size);
        ctx.fillRect(15, 0, 1, size);
        ctx.fillStyle = '#d470ff';
        ctx.fillRect(4, 4, 8, 1);
        ctx.fillRect(4, 11, 8, 1);
        ctx.fillRect(7, 3, 2, 10);
        ctx.fillRect(5, 7, 6, 2);
        ctx.fillStyle = '#ffb8f6';
        ctx.fillRect(7, 7, 2, 2);
        break;
      }
      case 'carved_stone': {
        drawNoiseGrid(ctx, size, 0x7c7f88, rng, 10, 0x676a73, 0.2);
        // Spiral/maze relief carving like ancient stone gate & boss altar
        ctx.fillStyle = '#484b54';
        ctx.fillRect(0, 0, size, 1);
        ctx.fillRect(0, 15, size, 1);
        ctx.fillRect(0, 0, 1, size);
        ctx.fillRect(15, 0, 1, size);
        ctx.fillRect(2, 2, 12, 1);
        ctx.fillRect(2, 2, 1, 12);
        ctx.fillRect(2, 13, 12, 1);
        ctx.fillRect(13, 2, 1, 9);
        ctx.fillRect(5, 5, 6, 1);
        ctx.fillRect(5, 5, 1, 6);
        ctx.fillRect(5, 10, 6, 1);
        ctx.fillRect(10, 5, 1, 4);
        ctx.fillRect(7, 7, 2, 2);
        ctx.fillStyle = '#9aa0ab';
        ctx.fillRect(3, 3, 10, 1);
        ctx.fillRect(6, 6, 4, 1);
        break;
      }
      case 'dark_stone': {
        drawNoiseGrid(ctx, size, 0x453d52, rng, 14, 0x322b3d, 0.25);
        ctx.fillStyle = '#231e2c';
        ctx.fillRect(0, 7, size, 1);
        ctx.fillRect(7, 0, 1, 8);
        ctx.fillRect(15, 8, 1, 8);
        ctx.fillStyle = '#5e536e';
        ctx.fillRect(1, 0, 5, 1);
        ctx.fillRect(9, 8, 5, 1);
        break;
      }
      case 'corrupted_stone': {
        drawNoiseGrid(ctx, size, 0x392b47, rng, 12, 0x291e36, 0.25);
        ctx.fillStyle = '#20162b';
        ctx.fillRect(0, 7, size, 1);
        ctx.fillRect(8, 0, 1, 16);
        // Glowing magenta energy fissure cracks
        ctx.fillStyle = '#b44cff';
        ctx.fillRect(3, 2, 1, 5);
        ctx.fillRect(4, 5, 3, 1);
        ctx.fillRect(6, 6, 1, 4);
        ctx.fillRect(7, 9, 5, 1);
        ctx.fillRect(11, 10, 1, 4);
        ctx.fillStyle = '#ff9ef0';
        ctx.fillRect(6, 6, 1, 2);
        ctx.fillRect(8, 9, 2, 1);
        break;
      }
      default: {
        drawNoiseGrid(ctx, size, 0xd8dce3, rng, 14);
      }
    }
    return c;
  }

  function buildBumpCanvas(name) {
    const size = 16;
    const c = makeCanvas(size);
    const ctx = c.getContext('2d');
    const rng = mulberry32(
      ('bump_' + name).split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 919)
    );
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = Math.floor(110 + (rng() - 0.5) * 65);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    if (name === 'stone' || name === 'mossy_stone' || name === 'path' || name === 'ruin' || name === 'dark_stone' || name === 'carved_stone' || name === 'corrupted_stone' || name === 'rune_tile' || name === 'rune_tile_purple') {
      ctx.fillStyle = '#2e2e2e';
      ctx.fillRect(0, 7, size, 1);
      ctx.fillRect(7, 0, 1, 8);
      ctx.fillRect(15, 8, 1, 8);
    } else if (name === 'crate') {
      ctx.fillStyle = '#383838';
      ctx.fillRect(0, 5, size, 1);
      ctx.fillRect(0, 10, size, 1);
      for (let i = 0; i < size; i++) ctx.fillRect(i, i, 1, 1);
    } else if (name === 'bark') {
      for (let x = 0; x < size; x += 3) {
        ctx.fillStyle = '#3d3d3d';
        ctx.fillRect(x, 0, 1, size);
      }
    }
    return c;
  }

  function get(name, rx = 1, ry = 1) {
    const key = `${name}_${rx}_${ry}`;
    if (cache.has(key)) return cache.get(key);
    const c = buildCanvas(name);
    const tex = toTexture(c, rx, ry, name === 'water');
    cache.set(key, tex);
    return tex;
  }

  function getBump(name, rx = 1, ry = 1) {
    const key = `b_${name}_${rx}_${ry}`;
    if (bumpCache.has(key)) return bumpCache.get(key);
    const c = buildBumpCanvas(name);
    const tex = toTexture(c, rx, ry, false);
    bumpCache.set(key, tex);
    return tex;
  }

  function update(dt) {
    for (const tex of animList) {
      tex.offset.x = (tex.offset.x + dt * 0.08) % 1;
      tex.offset.y = (tex.offset.y + dt * 0.035) % 1;
    }
  }

  // Warna tint opsional: bila memakai tekstur penuh berwarna, set color = 0xffffff.
  const PRESET_TINT = {
    grass: 0xffffff,
    grass_alt: 0xffffff,
    dirt: 0xffffff,
    sand: 0xffffff,
    stone: 0xffffff,
    mossy_stone: 0xffffff,
    path: 0xffffff,
    water: 0xffffff,
    bark: 0xffffff,
    leaves: 0xffffff,
    crate: 0xffffff,
    tent: 0xffffff,
    altar: 0xffffff,
    anomaly: 0xffffff,
    ruin: 0xffffff,
    rune_tile: 0xffffff,
    rune_tile_purple: 0xffffff,
    carved_stone: 0xffffff,
    dark_stone: 0xffffff,
    corrupted_stone: 0xffffff
  };

  return { get, getBump, update, PRESET_TINT };
})();

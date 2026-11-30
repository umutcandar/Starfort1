// Edge-seeded studio background cutout processor for dark-backdrop hero JPGs.
// Preserves dark interior armor while removing outer studio void and keeping luminous glow edges.

import { alphaBounds } from "./sprite-bounds.mjs";

function trimBattleCanvas(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const {width:w,height:h} = canvas;
  const box = alphaBounds(ctx.getImageData(0,0,w,h).data,w,h);
  if (!box || (box.w === w && box.h === h)) return canvas;
  const trimmed = document.createElement("canvas");
  trimmed.width = box.w;
  trimmed.height = box.h;
  trimmed.getContext("2d").drawImage(canvas,box.x,box.y,box.w,box.h,0,0,box.w,box.h);
  return trimmed;
}
const urlCache = new Map();
const canvasCache = new Map();
const texCache = new Map();

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

async function processCutout(src) {
  const img = await loadImage(src);
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Sample average outer border background color from 4 corners
  const cornerOffsets = [0, (w - 1) * 4, ((h - 1) * w) * 4, ((h - 1) * w + (w - 1)) * 4];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const off of cornerOffsets) {
    bgR += d[off];
    bgG += d[off + 1];
    bgB += d[off + 2];
  }
  bgR /= 4;
  bgG /= 4;
  bgB /= 4;

  const total = w * h;
  const visited = new Uint8Array(total);
  const bgMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  function isStudioBg(idx) {
    const o = idx * 4;
    const r = d[o], g = d[o + 1], b = d[o + 2];
    const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
    const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const chroma = maxC - minC;
    const dr = Math.abs(r - bgR), dg = Math.abs(g - bgG), db = Math.abs(b - bgB);
    const dist = dr > dg ? (dr > db ? dr : db) : (dg > db ? dg : db);
    // Studio void is low-brightness, low-chroma, and close to corner samples
    return dist < 34 && chroma < 28 && maxC < 72;
  }

  function enqueue(idx) {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isStudioBg(idx)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  }

  for (let x = 0; x < w; x += 1) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y += 1) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  // BFS flood-fill from image borders
  while (head < tail) {
    const cur = queue[head++];
    const x = cur % w;
    const y = (cur - x) / w;
    if (x > 0) enqueue(cur - 1);
    if (x < w - 1) enqueue(cur + 1);
    if (y > 0) enqueue(cur - w);
    if (y < h - 1) enqueue(cur + w);
  }

  // Apply transparent alpha to studio background + smooth 2px fringe feathering
  for (let i = 0; i < total; i += 1) {
    const o = i * 4;
    if (bgMask[i]) {
      d[o + 3] = 0;
      continue;
    }
    const x = i % w;
    const y = (i - x) / w;
    let bgNeighbors = 0;
    if (x > 0 && bgMask[i - 1]) bgNeighbors++;
    if (x < w - 1 && bgMask[i + 1]) bgNeighbors++;
    if (y > 0 && bgMask[i - w]) bgNeighbors++;
    if (y < h - 1 && bgMask[i + w]) bgNeighbors++;

    if (bgNeighbors > 0) {
      const r = d[o], g = d[o + 1], b = d[o + 2];
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      const chroma = maxC - minC;
      const dist = Math.max(Math.abs(r - bgR), Math.abs(g - bgG), Math.abs(b - bgB));
      if (chroma < 24 && dist < 58) {
        const edgeAlpha = Math.max(0.18, Math.min(1, (dist - 24) / 34));
        d[o + 3] = Math.round(255 * edgeAlpha);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export function getCutoutCanvas(src) {
  if (!canvasCache.has(src)) {
    canvasCache.set(
      src,
      processCutout(src).catch(() => null),
    );
  }
  return canvasCache.get(src);
}

export function getCutoutUrl(src) {
  if (!urlCache.has(src)) {
    urlCache.set(
      src,
      getCutoutCanvas(src).then((canvas) => {
        if (!canvas) return src;
        return new Promise((resolve) => {
          canvas.toBlob((blob) => {
            if (!blob) resolve(src);
            else resolve(URL.createObjectURL(blob));
          }, "image/webp", 0.92);
        });
      }),
    );
  }
  return urlCache.get(src);
}

export async function getCutoutTexture(PIXI, src) {
  if (texCache.has(src)) return texCache.get(src);
  const canvas = await getCutoutCanvas(src);
  if (canvas) {
    const tex = PIXI.Texture.from(trimBattleCanvas(canvas));
    texCache.set(src, tex);
    return tex;
  }
  const fallback = await PIXI.Assets.load(src);
  texCache.set(src, fallback);
  return fallback;
}

const spriteTexCache = new Map();

export async function getCleanSpriteTexture(PIXI, src) {
  if (spriteTexCache.has(src)) return spriteTexCache.get(src);
  try {
    const img = await loadImage(src);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    // Clear trapped pure-white background pockets inside already-transparent sprites (e.g. between spear & armor)
    for (let i = 0; i < w * h; i += 1) {
      const o = i * 4;
      if (d[o + 3] === 0) continue;
      const r = d[o], g = d[o + 1], b = d[o + 2];
      const maxC = r > g ? (r > b ? r : b) : (g > b ? g : b);
      const minC = r < g ? (r < b ? r : b) : (g < b ? g : b);
      if (minC > 232 && maxC - minC < 14) {
        d[o + 3] = 0;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = PIXI.Texture.from(trimBattleCanvas(canvas));
    spriteTexCache.set(src, tex);
    return tex;
  } catch {
    const fallback = await PIXI.Assets.load(src);
    spriteTexCache.set(src, fallback);
    return fallback;
  }
}

export function preloadHeroCutouts(PIXI = null) {
  const paths = [
    "./assets/hero-knight.jpg",
    "./assets/hero-mage.jpg",
    "./assets/hero-archer.jpg",
  ];
  for (const p of paths) {
    getCutoutUrl(p);
    if (PIXI) getCutoutTexture(PIXI, p).catch(() => {});
  }
}

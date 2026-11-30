import * as PIXI from "./vendor/pixi.min.mjs";
import { gsap } from "./vendor/gsap.mjs";

function makeRadialTexture(size, stops) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) grad.addColorStop(offset, color);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return PIXI.Texture.from(c);
}

function makeCityArtTexture(resource, width, height) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, "transparent");
  grad.addColorStop(0.055, "transparent");
  grad.addColorStop(0.18, "white");
  grad.addColorStop(0.77, "white");
  grad.addColorStop(0.85, "transparent");
  grad.addColorStop(1, "transparent");
  ctx.drawImage(resource, 0, 0, width, height);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
  return PIXI.Texture.from(c);
}

export function createCityStage(host, { onProjectPins } = {}) {
  const app = new PIXI.Application();
  let destroyed = false;
  let modalOpen = false;
  let texW = 1672;
  let texH = 941;
  let layoutState = { drawX: 0, drawY: 0, drawW: 1280, drawH: 720, viewW: 1280, viewH: 720, dockTop: 615 };
  let panX = 0;
  let panY = 0;
  let hoveredBox = null;
  let referenceTexture = null;
  let cityArtTexture = null;
  let backdropTexture = null;
  let compactBackdrop = null;

  const world = new PIXI.Container();
  const bgBackdrop = new PIXI.Sprite();
  const bgSprite = new PIXI.Sprite();
  const fxContainer = new PIXI.Container();

  let quickPanX = null;
  let quickPanY = null;
  let hoverGlow = null;

  function computeLayout() {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    if (!w || !h) return;

    const fullLayout = w >= 960 && h >= 500;
    const portrait = h > w;
    if (fullLayout) {
      quickPanX?.tween.pause();
      quickPanY?.tween.pause();
      panX = panY = 0;
      world.position.set(0, 0);
    }
    host.parentElement.style.setProperty("--compact-wallet", String(Math.min(.75, (w - 8) / 815)));
    host.parentElement.style.setProperty("--city-scale-x", String(w / 1672));
    host.parentElement.style.setProperty("--city-scale-y", String(h / 941));
    const dockTop = fullLayout ? h * 796 / 941 : h - 65;
    const coverScale = Math.max(w / texW, h / texH) * 1.05;
    const useSurround = !fullLayout && portrait && compactBackdrop;
    if (referenceTexture) bgBackdrop.texture = useSurround ? compactBackdrop : (backdropTexture || referenceTexture);
    const covW = useSurround ? w : texW * coverScale;
    const covH = useSurround ? h : texH * coverScale;
    bgBackdrop.position.set((w - covW) * 0.5, (h - covH) * 0.5);
    bgBackdrop.width = covW;
    bgBackdrop.height = covH;
    const drawW = fullLayout ? w : portrait ? w * 1.49 : w;
    const drawH = fullLayout ? h : portrait ? Math.min(h - 135, w * 1.50) : h - 20;
    const drawY = fullLayout ? 0 : portrait ? 110 + (dockTop - 110 - drawH) * 0.45 : -15;
    const drawX = (w - drawW) * 0.5;

    if (cityArtTexture) bgSprite.texture = fullLayout ? referenceTexture : cityArtTexture;
    bgSprite.position.set(drawX, drawY);
    bgSprite.width = drawW;
    bgSprite.height = drawH;

    host.style.setProperty("--city-art-size", `${drawW}px ${drawH}px`);
    host.style.setProperty("--city-art-position", `${drawX}px ${drawY}px`);
    layoutState = { drawX, drawY, drawW, drawH, viewW: w, viewH: h, dockTop };
    notifyPins();
  }

  function projectNorm(nx, ny, nw = 0.16, nh = 0.18, buildingId) {
    const { drawX, drawY, drawW, drawH, viewW, viewH, dockTop } = layoutState;
    if (!viewW || !viewH) {
      return { x: nx * 100, y: ny * 100, w: nw * 100, h: nh * 100, px: 0, py: 0, pw: 120, ph: 110 };
    }

    const compact = viewW < 960 || viewH < 500;
    const pw = nw * drawW;
    const ph = nh * drawH;
    let px = drawX + nx * drawW + panX;
    let py = drawY + ny * drawH + panY;
    if (compact) {
      const sideClearance = buildingId === "treasury" ? 80 : 58;
      px = Math.max(sideClearance, Math.min(viewW - sideClearance, px));
      if (buildingId === "gate") py = Math.min(py, dockTop - ph / 2 - 19);
    }
    return {
      px,
      py,
      pw,
      ph,
      x: (px / viewW) * 100,
      y: (py / viewH) * 100,
      w: (pw / viewW) * 100,
      h: (ph / viewH) * 100,
    };
  }

  function notifyPins() {
    if (onProjectPins) onProjectPins(projectNorm);
  }

  function onPointerMove(e) {
    if (modalOpen || layoutState.viewW <= 760 || (layoutState.viewW >= 960 && layoutState.viewH >= 500)) return;
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const nx = e.clientX / Math.max(1, w) - 0.5;
    const ny = e.clientY / Math.max(1, h) - 0.5;
    if (quickPanX && quickPanY) {
      quickPanX(-nx * 14);
      quickPanY(-ny * 6);
    }
  }

  async function boot() {
    await app.init({
      resizeTo: host,
      backgroundColor: 0x070a12,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
    });
    if (destroyed) {
      app.destroy(true);
      return;
    }

    app.canvas.className = "pixi-stage-canvas";
    host.appendChild(app.canvas);

    PIXI.Assets.load("./assets/city-ref/map-surround.webp").then((texture) => {
      if (destroyed) return;
      compactBackdrop = texture;
      computeLayout();
    }).catch(() => {});
    let bgTex;
    try {
      bgTex = await PIXI.Assets.load("./assets/city-ref/map-city.webp");
    } catch {
      bgTex = await PIXI.Assets.load("./assets/delta.webp");
    }
    if (destroyed) return;

    texW = bgTex.width || 1376;
    texH = bgTex.height || 768;
    referenceTexture = bgTex;
    bgSprite.texture = bgTex;

    try {
      const res = bgTex?.source?.resource;
      if (res) {
        cityArtTexture = makeCityArtTexture(res, texW, texH);
        bgSprite.texture = window.innerWidth >= 960 && window.innerHeight >= 500 ? bgTex : cityArtTexture;
        const bc = document.createElement("canvas");
        bc.width = 344;
        bc.height = 192;
        const bctx = bc.getContext("2d");
        bctx.filter = "blur(6px) saturate(0.83) brightness(0.62)";
        bctx.drawImage(res, -14, -14, bc.width + 28, bc.height + 28);
        backdropTexture = PIXI.Texture.from(bc);
      }
    } catch {}
    bgBackdrop.texture = backdropTexture || bgTex;

    world.addChild(bgBackdrop, bgSprite, fxContainer);
    app.stage.addChild(world);

    const proxy = { x: 0, y: 0 };
    quickPanX = gsap.quickTo(proxy, "x", {
      duration: 0.7,
      ease: "power2.out",
      onUpdate: () => {
        panX = proxy.x;
        world.x = panX;
        notifyPins();
      },
    });
    quickPanY = gsap.quickTo(proxy, "y", {
      duration: 0.7,
      ease: "power2.out",
      onUpdate: () => {
        panY = proxy.y;
        world.y = panY;
        notifyPins();
      },
    });

    // Procedural additive glow textures
    const warmTex = makeRadialTexture(64, [
      [0, "rgba(255, 240, 175, 1)"],
      [0.35, "rgba(249, 115, 22, 0.7)"],
      [1, "rgba(249, 115, 22, 0)"],
    ]);
    const manaTex = makeRadialTexture(64, [
      [0, "rgba(224, 242, 254, 1)"],
      [0.4, "rgba(56, 189, 248, 0.68)"],
      [1, "rgba(139, 92, 246, 0)"],
    ]);
    const portalTex = makeRadialTexture(128, [
      [0, "rgba(196, 181, 253, 0.9)"],
      [0.45, "rgba(56, 189, 248, 0.45)"],
      [1, "rgba(56, 189, 248, 0)"],
    ]);
    const mistTex = makeRadialTexture(96, [
      [0, "rgba(224, 242, 254, 0.36)"],
      [1, "rgba(224, 242, 254, 0)"],
    ]);
    const fireflyTex = makeRadialTexture(48, [
      [0, "rgba(255, 232, 150, 0.95)"],
      [0.45, "rgba(250, 204, 21, 0.35)"],
      [1, "rgba(250, 204, 21, 0)"],
    ]);

    // 0. Hover Highlight Aura for Interactive Buildings
    const hoverTex = makeRadialTexture(128, [
      [0, "rgba(186, 230, 253, 0.55)"],
      [0.45, "rgba(96, 165, 250, 0.24)"],
      [1, "rgba(56, 189, 248, 0)"],
    ]);
    hoverGlow = new PIXI.Sprite(hoverTex);
    hoverGlow.anchor.set(0.5);
    hoverGlow.blendMode = "add";
    hoverGlow.alpha = 0;
    fxContainer.addChild(hoverGlow);

    // 1. War Gate Portal Vortex (0.50, 0.88)
    const portalGlow = new PIXI.Sprite(portalTex);
    portalGlow.anchor.set(0.5);
    portalGlow.blendMode = "add";
    const portalRings = new PIXI.Graphics();
    fxContainer.addChild(portalGlow, portalRings);

    // 2. Forge Hearth Glow + Embers (0.71, 0.25)
    const forgeGlow = new PIXI.Sprite(warmTex);
    forgeGlow.anchor.set(0.5);
    forgeGlow.blendMode = "add";
    fxContainer.addChild(forgeGlow);

    const embers = Array.from({ length: 24 }, () => {
      const sp = new PIXI.Sprite(warmTex);
      sp.anchor.set(0.5);
      sp.blendMode = "add";
      const s = 10 + Math.random() * 16;
      sp.width = s;
      sp.height = s;
      fxContainer.addChild(sp);
      return {
        sp,
        nx: 0.65 + Math.random() * 0.03,
        ny: 0.22 + Math.random() * 0.08,
        vy: 0.025 + Math.random() * 0.032,
        vx: (Math.random() - 0.35) * 0.012,
        life: Math.random(),
      };
    });

    // 3. Academy Arcane Rune Ring & Orbiting Mana Wisps (0.41, 0.44)
    const acadRing = new PIXI.Graphics();
    acadRing.blendMode = "add";
    fxContainer.addChild(acadRing);

    const manaOrbs = Array.from({ length: 10 }, (_, i) => {
      const sp = new PIXI.Sprite(manaTex);
      sp.anchor.set(0.5);
      sp.blendMode = "add";
      const s = 14 + (i % 3) * 7;
      sp.width = s;
      sp.height = s;
      fxContainer.addChild(sp);
      return {
        sp,
        angle: (i / 10) * Math.PI * 2,
        rx: 0.022 + (i % 3) * 0.011,
        ry: 0.028 + (i % 2) * 0.013,
        speed: 0.65 + (i % 3) * 0.26,
      };
    });

    // 4. Waterfall Shimmer Mist (left & right falls)
    const mists = Array.from({ length: 14 }, (_, i) => {
      const sp = new PIXI.Sprite(mistTex);
      sp.anchor.set(0.5);
      const s = 54 + Math.random() * 48;
      sp.width = s;
      sp.height = s;
      fxContainer.addChild(sp);
      return {
        sp,
        bx: i % 2 === 0 ? 0.14 : 0.86,
        by: i % 2 === 0 ? 0.29 : 0.26,
        ox: (Math.random() - 0.5) * 0.035,
        oy: Math.random() * 0.04,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // 5. Ambient Sunlit Fireflies
    const fireflies = Array.from({ length: 32 }, () => {
      const sp = new PIXI.Sprite(fireflyTex);
      sp.anchor.set(0.5);
      const s = 10 + Math.random() * 14;
      sp.width = s;
      sp.height = s;
      sp.blendMode = "add";
      fxContainer.addChild(sp);
      return {
        sp,
        nx: Math.random(),
        ny: Math.random(),
        vx: (Math.random() - 0.5) * 0.014,
        vy: -0.008 - Math.random() * 0.014,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // 6. Gliding Birds
    const birdGfx = new PIXI.Graphics();
    fxContainer.addChild(birdGfx);
    const birds = Array.from({ length: 4 }, (_, i) => ({
      nx: Math.random(),
      ny: 0.08 + i * 0.045,
      vx: 0.016 + Math.random() * 0.012,
      flap: Math.random() * Math.PI * 2,
      scale: 5 + Math.random() * 2.5,
    }));

    computeLayout();
    window.addEventListener("mousemove", onPointerMove);

    let t = 0;
    app.ticker.add((ticker) => {
      if (destroyed) return;
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      t += dt;

      const { drawX, drawY, drawW, drawH } = layoutState;
      const toX = (nx) => drawX + nx * drawW;
      const toY = (ny) => drawY + ny * drawH;
      const fxScale = Math.min(1.15, drawH / 660);

      // Hover spotlight on active hovered building artwork
      if (hoverGlow) {
        if (hoveredBox) {
          hoverGlow.position.set(toX(hoveredBox.nx), toY(hoveredBox.ny));
          hoverGlow.width = Math.max(96 * fxScale, hoveredBox.nw * drawW * 1.12);
          hoverGlow.height = Math.max(76 * fxScale, hoveredBox.nh * drawH * 1.08);
          hoverGlow.alpha += (0.72 - hoverGlow.alpha) * Math.min(1, dt * 12);
        } else {
          hoverGlow.alpha += (0 - hoverGlow.alpha) * Math.min(1, dt * 10);
        }
      }

      // Portal vortex
      const px = toX(0.506), py = toY(0.742);
      const pulse = 0.85 + 0.15 * Math.sin(t * 2.8);
      portalGlow.position.set(px, py);
      portalGlow.width = 140 * pulse * fxScale;
      portalGlow.height = 140 * pulse * fxScale;
      portalGlow.alpha = 0.18;

      portalRings.clear();
      portalRings.position.set(px, py);
      portalRings.scale.set(fxScale);
      portalRings.rotation = t * 0.9;
      portalRings.ellipse(0, 0, 26 * pulse, 16 * pulse).stroke({ width: 2, color: 0x38bdf8, alpha: 0.55 });
      portalRings.ellipse(0, 0, 17 * pulse, 28 * pulse).stroke({ width: 1.5, color: 0xc084fc, alpha: 0.48 });

      // Forge glow & embers
      forgeGlow.position.set(toX(0.666), toY(0.264));
      const fPulse = 0.85 + 0.15 * Math.sin(t * 7.2);
      forgeGlow.width = 96 * fPulse * fxScale;
      forgeGlow.height = 96 * fPulse * fxScale;
      forgeGlow.alpha = 0.18;

      for (const e of embers) {
        e.life += dt * 0.72;
        e.ny -= e.vy * dt;
        e.nx += (e.vx + Math.sin(t * 3 + e.life * 6) * 0.004) * dt;
        if (e.life >= 1 || e.ny < 0.05) {
          e.nx = 0.65 + Math.random() * 0.03;
          e.ny = 0.21 + Math.random() * 0.05;
          e.life = 0;
        }
        e.sp.position.set(toX(e.nx), toY(e.ny));
        e.sp.alpha = Math.sin(e.life * Math.PI) * 0.88;
      }

      // Academy runes & wisps
      const ax = toX(0.409), ay = toY(0.474);
      acadRing.clear();
      acadRing.position.set(ax, ay);
      acadRing.scale.set(fxScale);
      acadRing.rotation = -t * 0.45;
      acadRing.circle(0, 0, 26).stroke({ width: 1.4, color: 0x7dd3fc, alpha: 0.35 });
      for (const orb of manaOrbs) {
        const a = orb.angle + t * orb.speed;
        orb.sp.position.set(toX(0.409 + Math.cos(a) * orb.rx), toY(0.474 + Math.sin(a) * orb.ry));
        orb.sp.alpha = 0.72 + 0.24 * Math.sin(t * 3 + orb.angle);
      }

      // Waterfall mist
      for (const m of mists) {
        m.sp.position.set(
          toX(m.bx + m.ox + Math.sin(t + m.phase) * 0.004),
          toY(m.by + m.oy + Math.cos(t * 1.3 + m.phase) * 0.006),
        );
        m.sp.alpha = 0.16 + 0.12 * (0.5 + 0.5 * Math.sin(t * 1.8 + m.phase));
      }

      // Fireflies
      for (const f of fireflies) {
        f.nx += (f.vx + Math.sin(t + f.phase) * 0.005) * dt;
        f.ny += f.vy * dt;
        if (f.ny < -0.05) { f.ny = 1.05; f.nx = Math.random(); }
        if (f.nx < -0.05) f.nx = 1.05;
        if (f.nx > 1.05) f.nx = -0.05;
        f.sp.position.set(toX(f.nx), toY(f.ny));
        f.sp.alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2.2 + f.phase));
      }

      // Birds
      birdGfx.clear();
      for (const b of birds) {
        b.nx += b.vx * dt;
        if (b.nx > 1.08) { b.nx = -0.08; b.ny = 0.06 + Math.random() * 0.16; }
        const bx = toX(b.nx);
        const by = toY(b.ny) + Math.sin(t * 2 + b.flap) * 4;
        const wing = Math.sin(t * 6.5 + b.flap) * b.scale * 0.65;
        birdGfx
          .moveTo(bx - b.scale, by - wing)
          .quadraticCurveTo(bx - b.scale * 0.4, by - b.scale * 0.5, bx, by)
          .quadraticCurveTo(bx + b.scale * 0.4, by - b.scale * 0.5, bx + b.scale, by - wing)
          .stroke({ width: 1.5, color: 0x161b26, alpha: 0.62 });
      }
    });
  }

  computeLayout();
  window.addEventListener("resize", computeLayout);
  boot().catch(() => app.renderer?.canvas?.remove());

  return {
    setModalOpen(open) { modalOpen = open; },
    setHoveredBuilding(box) { hoveredBox = box || null; },
    projectNorm,
    refreshLayout: computeLayout,
    destroy() {
      destroyed = true;
      window.removeEventListener("resize", computeLayout);
      window.removeEventListener("mousemove", onPointerMove);
      quickPanX?.tween.kill();
      quickPanY?.tween.kill();
      if (app.renderer) app.destroy(true, { children: true });
      cityArtTexture?.destroy(true);
      backdropTexture?.destroy(true);
    },
  };
}

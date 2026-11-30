import * as PIXI from "./vendor/pixi.min.mjs";
import { gsap } from "./vendor/gsap.mjs";
import { getCleanSpriteTexture, getCutoutTexture } from "./cutout.mjs";
import { createHeroBattle } from "./hero-battle.mjs";
import { CLASSES, SYLPHS, TROOPS } from "./data.mjs";
import { battleMetrics, fighterHeight } from "./battle-layout.mjs";

function makeGlowTex(size, stops) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const h = size / 2;
  const g = ctx.createRadialGradient(h, h, 0, h, h, h);
  for (const [stop, color] of stops) g.addColorStop(stop, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return PIXI.Texture.from(c);
}

function parseTintColor(tintStr) {
  if (!tintStr) return { color: 0x0b101b, alpha: 0.25 };
  const m = tintStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!m) return { color: 0x0b101b, alpha: 0.25 };
  const r = Number(m[1]), g = Number(m[2]), b = Number(m[3]);
  const a = m[4] !== undefined ? Number(m[4]) : 0.32;
  return { color: (r << 16) + (g << 8) + b, alpha: a };
}

export function createBattleStage(host, { onSelectTarget, onLayouts, onFloat } = {}) {
  const app = new PIXI.Application();
  let destroyed = false;
  let ready = false;
  let useFallback = false;
  let finishCombat = null;
  const effectTweens = new Set();
  let readyResolve;
  const readyPromise = new Promise((r) => { readyResolve = r; });

  const world = new PIXI.Container();
  const bgLayer = new PIXI.Container();
  const ambientLayer = new PIXI.Container();
  const groundLayer = new PIXI.Container();
  const unitLayer = new PIXI.Container();
  const fxLayer = new PIXI.Container();
  const ultiDim = new PIXI.Graphics();

  const bgSprite = new PIXI.Sprite();
  const bgTint = new PIXI.Graphics();
  const targetRing = new PIXI.Graphics();
  const activeTurnRing = new PIXI.Graphics();

  let currentState = null;
  let currentTargetUid = null;
  let bgUrlLoaded = "";
  let bgTexW = 1376, bgTexH = 768;

  const unitNodes = new Map(); // uid -> { container, sprite, shadow, shieldGfx, auraGfx, wingLayer, squadSprites, baseX, baseY, scaleBase, isEnemy, isBoss }
  let sylphNode = null;
  const particles = [];
  const ambientMotes = [];
  let glowTextures = {};
  let resizeHandler = null;
  let heroRig = null;
  let heroRigDefeated = false;

  function createGlowAssets() {
    glowTextures = {
      fire: makeGlowTex(64, [[0, "rgba(255,235,160,1)"], [0.4, "rgba(249,115,22,0.7)"], [1, "rgba(249,115,22,0)"]]),
      lightning: makeGlowTex(64, [[0, "rgba(235,248,255,1)"], [0.4, "rgba(56,189,248,0.72)"], [1, "rgba(56,189,248,0)"]]),
      emerald: makeGlowTex(64, [[0, "rgba(220,255,230,1)"], [0.4, "rgba(52,211,153,0.7)"], [1, "rgba(52,211,153,0)"]]),
      violet: makeGlowTex(64, [[0, "rgba(245,220,255,1)"], [0.4, "rgba(168,85,247,0.72)"], [1, "rgba(168,85,247,0)"]]),
      gold: makeGlowTex(96, [[0, "rgba(255,244,190,0.95)"], [0.45, "rgba(245,158,11,0.42)"], [1, "rgba(245,158,11,0)"]]),
    };
  }

  function viewMetrics() {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    return battleMetrics(w, h);
  }

  function layoutBackground() {
    const { w, h } = viewMetrics();
    if (!w || !h) return;
    const scale = Math.max(w / bgTexW, h / bgTexH) * 1.04;
    bgSprite.anchor.set(0.5);
    bgSprite.position.set(w * 0.5, h * 0.5);
    bgSprite.width = bgTexW * scale;
    bgSprite.height = bgTexH * scale;

    const tint = parseTintColor(currentState?.battle?.arenaTint);
    bgTint.clear().rect(-40, -40, w + 80, h + 80).fill({ color: tint.color, alpha: tint.alpha });
    ultiDim.clear().rect(-40, -40, w + 80, h + 80).fill({ color: 0x05030f, alpha: 1 });
  }

  function applyCostumeFilter(node, costumeId) {
    const key = costumeId || "cos_default";
    if (node.costumeKey === key) return;
    node.costumeKey = key;
    const sprite = node.sprite;
    if (key === "cos_default") {
      sprite.filters = null;
      sprite.tint = 0xffffff;
      return;
    }
    const f = new PIXI.ColorMatrixFilter();
    if (key === "cos_crimson") {
      f.hue(-20, false);
      f.saturate(0.35, true);
      sprite.tint = 0xffcfc2;
    } else if (key === "cos_astral") {
      f.hue(175, false);
      f.brightness(1.06, true);
      sprite.tint = 0xdbeafe;
    } else if (key === "cos_gold") {
      f.sepia(false);
      f.saturate(0.55, true);
      f.brightness(1.12, true);
      sprite.tint = 0xffe8a3;
    }
    sprite.filters = [f];
  }

  let wingTexture = null;

  // Painted once into a canvas, then reused as a mirrored sprite. The
  // feathers are broad, overlapping leaves whose roots follow the
  // shoulder line and whose tips follow an outer arc — that reads as a
  // wing rather than a radial sunburst.
  function getWingTexture() {
    if (wingTexture) return wingTexture;
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    if (!ctx) return PIXI.Texture.WHITE;

    // Warm halo behind the wing.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glow = ctx.createRadialGradient(560, 470, 40, 560, 470, 500);
    glow.addColorStop(0, "rgba(255, 222, 130, .14)");
    glow.addColorStop(1, "rgba(255, 222, 130, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.restore();

    // One sweeping wing with a deeply scalloped trailing edge. The
    // feather tips and internal separations keep it from reading as a
    // smooth butterfly membrane.
    const wingPath = () => {
      ctx.beginPath();
      ctx.moveTo(120, 900);
      ctx.bezierCurveTo(180, 680, 360, 420, 560, 260);
      ctx.bezierCurveTo(720, 150, 860, 120, 980, 150);
      ctx.bezierCurveTo(960, 260, 940, 340, 900, 420);
      ctx.quadraticCurveTo(870, 350, 850, 360);
      ctx.bezierCurveTo(830, 430, 820, 470, 800, 520);
      ctx.quadraticCurveTo(770, 440, 750, 450);
      ctx.bezierCurveTo(720, 520, 710, 560, 680, 600);
      ctx.quadraticCurveTo(650, 520, 630, 530);
      ctx.bezierCurveTo(600, 610, 580, 650, 540, 680);
      ctx.quadraticCurveTo(510, 600, 490, 610);
      ctx.bezierCurveTo(420, 720, 300, 830, 120, 900);
      ctx.closePath();
    };

    const grad = ctx.createLinearGradient(120, 900, 980, 150);
    grad.addColorStop(0, "rgba(92, 66, 22, .06)");
    grad.addColorStop(0.22, "rgba(150, 112, 38, .48)");
    grad.addColorStop(0.55, "rgba(216, 178, 86, .70)");
    grad.addColorStop(0.82, "rgba(255, 232, 160, .84)");
    grad.addColorStop(1, "rgba(255, 250, 226, .92)");
    wingPath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Soft sheen across the wing's body.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const sheen = ctx.createRadialGradient(520, 380, 30, 520, 380, 330);
    sheen.addColorStop(0, "rgba(255, 240, 180, .16)");
    sheen.addColorStop(1, "rgba(255, 240, 180, 0)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 1024);
    ctx.restore();

    // Long feather separations from the leading edge to each tip.
    const separations = [
      [250, 650, 390, 690, 540, 680],
      [420, 470, 560, 560, 680, 600],
      [590, 320, 700, 430, 800, 520],
      [750, 205, 830, 320, 900, 420],
    ];
    for (const [sx, sy, cx, cy, ex, ey] of separations) {
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.strokeStyle = "rgba(78, 52, 12, .26)";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx + 5, sy - 5);
      ctx.quadraticCurveTo(cx + 5, cy - 5, ex + 3, ey - 3);
      ctx.strokeStyle = "rgba(255, 248, 210, .14)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Moonlit leading edge.
    ctx.beginPath();
    ctx.moveTo(120, 900);
    ctx.bezierCurveTo(180, 680, 360, 420, 560, 260);
    ctx.bezierCurveTo(720, 150, 860, 120, 980, 150);
    ctx.strokeStyle = "rgba(255, 250, 225, .50)";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Warm sparkles on the feather tips.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r] of [[900, 420, 3.4], [800, 520, 2.8], [680, 600, 2.4]]) {
      const spark = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
      spark.addColorStop(0, "rgba(255, 252, 230, .72)");
      spark.addColorStop(1, "rgba(255, 252, 230, 0)");
      ctx.fillStyle = spark;
      ctx.beginPath();
      ctx.arc(x, y, r * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Tip sparkles along the outer arc.
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const [x, y, r] of [[360, 220, 4], [670, 150, 4], [950, 280, 3]]) {
      const spark = ctx.createRadialGradient(x, y, 0, x, y, r * 6);
      spark.addColorStop(0, "rgba(255, 252, 230, .80)");
      spark.addColorStop(1, "rgba(255, 252, 230, 0)");
      ctx.fillStyle = spark;
      ctx.beginPath();
      ctx.arc(x, y, r * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    wingTexture = PIXI.Texture.from(canvas);
    return wingTexture;
  }

  async function ensureBackground(bgUrl, fallbackUrl) {
    const target = bgUrl || "./assets/spillway.webp";
    if (bgUrlLoaded === target) return;
    bgUrlLoaded = target;
    let tex;
    try {
      tex = await PIXI.Assets.load(target);
    } catch {
      tex = await PIXI.Assets.load(fallbackUrl || "./assets/spillway.webp");
    }
    if (destroyed) return;
    bgTexW = tex.width || 1376;
    bgTexH = tex.height || 768;
    bgSprite.texture = tex;
    layoutBackground();
  }

  async function ensureHeroNode(state) {
    const cls = CLASSES[state.classId];
    let node = unitNodes.get("hero");
    if (!node) {
      const container = new PIXI.Container();
      const shadow = new PIXI.Graphics();
      const auraGfx = new PIXI.Graphics();
      const wingLayer = new PIXI.Container();
      const wingTex = getWingTexture();
      const wingR = new PIXI.Sprite(wingTex);
      wingR.anchor.set(0.1172, 0.8789);
      wingR.blendMode = "screen";
      const wingL = new PIXI.Sprite(wingTex);
      wingL.anchor.set(0.1172, 0.8789);
      wingL.scale.x = -1;
      wingL.blendMode = "screen";
      wingLayer.addChild(wingL, wingR);
      wingLayer.visible = false;
      const heroGlow = new PIXI.Sprite(glowTextures.gold);
      heroGlow.anchor.set(0.5);
      heroGlow.blendMode = "add";
      heroGlow.alpha = 0.2;
      const sprite = new PIXI.Sprite();
      sprite.anchor.set(0.5, 1);
      const shieldGfx = new PIXI.Graphics();
      shieldGfx.blendMode = "add";

      groundLayer.addChild(shadow);
      container.addChild(heroGlow, auraGfx, wingLayer, sprite, shieldGfx);
      unitLayer.addChild(container);
      node = { uid: "hero", container, sprite, shadow, heroGlow, auraGfx, wingLayer, wingL, wingR, shieldGfx, isEnemy: false, phase: 0 };
      unitNodes.set("hero", node);
    }

    const customPath = `./assets/hero-${cls.id}.jpg`;
    if (node.texKey !== customPath) {
      node.texKey = customPath;
      let texture;
      try {
        texture = await getCutoutTexture(PIXI, customPath);
      } catch {
        texture = await PIXI.Assets.load(cls.sprite);
      }
      if (destroyed) return null;
      node.sprite.texture = texture;
    }
    applyCostumeFilter(node, state.costumes?.active);
    // Only the knight has an authored GLB; the other classes keep their
    // detailed artwork rather than silently switching to a procedural model.
    if (node.rigClass !== cls.id) {
      heroRig?.destroy();
      heroRig = null;
      node.rigClass = cls.id;
      node.sprite.visible = true;
      if (cls.id === "knight") {
        try {
          const created = createHeroBattle({ host, classId: cls.id, onUnavailable: () => {
            if (destroyed || heroRig !== created) return;
            node.sprite.visible = true;
            heroRig = null;
            created.destroy();
          } });
          if (created) {
            heroRig = created;
            created.ready.then((rendered) => {
              if (destroyed || heroRig !== created) return;
              if (rendered) node.sprite.visible = false;
              else {
                node.sprite.visible = true;
                heroRig = null;
                created.destroy();
              }
            });
          }
        } catch (error) {
          console.warn("3D kahraman başlatılamadı; sprite kullanılıyor.", error);
        }
      }
    }
    if (!heroRig) node.sprite.visible = true;
    return node;
  }

  async function ensureFrontNode(state, battle) {
    if ((battle.frontMaxHp ?? 0) <= 0) return null;
    const troop = TROOPS[state.activeTroop] ?? TROOPS.guard;
    let node = unitNodes.get("front");
    if (!node) {
      const container = new PIXI.Container();
      const shadow = new PIXI.Graphics();
      const squadWrap = new PIXI.Container();
      groundLayer.addChild(shadow);
      container.addChild(squadWrap);
      unitLayer.addChild(container);
      node = { uid: "front", container, shadow, squadWrap, sprites: [], isEnemy: false, phase: 1.4 };
      unitNodes.set("front", node);
    }

    let tex;
    try {
      tex = await getCleanSpriteTexture(PIXI, troop.sprite);
    } catch {
      tex = PIXI.Texture.WHITE;
    }

    if (destroyed) return null;
    const visualCount = Math.min(4, Math.max(1, Math.ceil((state.troopCount ?? 1) / 2)));
    if (node.visualCount !== visualCount || node.troopId !== troop.id) {
      node.visualCount = visualCount;
      node.troopId = troop.id;
      node.squadWrap.removeChildren();
      node.sprites = [];
      const offsets = visualCount === 1 ? [[0, 0]]
        : visualCount === 2 ? [[-14, -10], [14, 4]]
        : visualCount === 3 ? [[-18, -14], [14, -8], [-2, 8]]
        : [[-22, -16], [12, -14], [-10, 6], [20, 8]];
      for (const [ox, oy] of offsets) {
        const sp = new PIXI.Sprite(tex);
        sp.anchor.set(0.5, 1);
        sp.position.set(ox, oy);
        node.squadWrap.addChild(sp);
        node.sprites.push({ sp, ox, oy });
      }
    }
    return node;
  }

  async function ensureEnemyNode(e) {
    let node = unitNodes.get(e.uid);
    if (!node) {
      const container = new PIXI.Container();
      const shadow = new PIXI.Graphics();
      const auraGfx = new PIXI.Graphics();
      const sprite = new PIXI.Sprite();
      sprite.anchor.set(0.5, 1);
      const shieldGfx = new PIXI.Graphics();
      shieldGfx.blendMode = "add";

      container.eventMode = "static";
      container.cursor = "pointer";
      container.on("pointertap", () => {
        if (onSelectTarget) onSelectTarget(e.uid);
      });

      groundLayer.addChild(shadow);
      container.addChild(auraGfx, sprite, shieldGfx);
      unitLayer.addChild(container);
      node = {
        uid: e.uid, container, sprite, shadow, auraGfx, shieldGfx,
        isEnemy: true, isBoss: Boolean(e.isBoss), phase: Math.random() * Math.PI * 2,
      };
      unitNodes.set(e.uid, node);
    }

    if (node.texKey !== e.sprite) {
      node.texKey = e.sprite;
      let texture;
      try {
        texture = await getCleanSpriteTexture(PIXI, e.sprite);
      } catch {
        texture = PIXI.Texture.WHITE;
      }
      if (destroyed || node.container.destroyed) return null;
      node.sprite.texture = texture;
    }
    return node;
  }

  function ensureSylph(state) {
    const activeId = state.sylphs?.active;
    if (!activeId || !SYLPHS[activeId]) {
      if (sylphNode) sylphNode.container.visible = false;
      return;
    }
    const syl = SYLPHS[activeId];
    if (!sylphNode) {
      const container = new PIXI.Container();
      const glow = new PIXI.Sprite(glowTextures.gold);
      glow.anchor.set(0.5);
      glow.blendMode = "add";
      const core = new PIXI.Graphics();
      const ring = new PIXI.Graphics();
      container.addChild(glow, ring, core);
      unitLayer.addChild(container);
      sylphNode = { container, glow, core, ring, color: 0xfde047 };
    }
    sylphNode.container.visible = true;
    sylphNode.color = Number(syl.color.replace("#", "0x")) || 0xfde047;
    sylphNode.glow.width = 58;
    sylphNode.glow.height = 58;
    sylphNode.glow.tint = sylphNode.color;
    sylphNode.core.clear().circle(0, 0, 10).fill({ color: 0xffffff, alpha: 0.95 }).stroke({ width: 3, color: sylphNode.color });
  }

  function drawContactShadow(g, x, y, radius) {
    const r = Math.max(8, radius);
    g.clear()
      .ellipse(x, y, r * 1.16, r * .22).fill({ color: 0x08090b, alpha: .15 })
      .ellipse(x, y, r * .83, r * .14).fill({ color: 0x030405, alpha: .30 });
  }

  function positionUnits() {
    if (!currentState?.battle) return;
    const b = currentState.battle;
    const { w, h, fieldH, isMobile, groundY, backY } = viewMetrics();
    const targetH = fighterHeight(w, h, fieldH);

    // Hero
    const heroNode = unitNodes.get("hero");
    if (heroNode) {
      const hx = w * (isMobile ? 0.18 : 0.21);
      const hy = groundY;
      heroNode.baseX = hx;
      heroNode.baseY = hy;
      const texH = Math.max(1, heroNode.sprite.texture.height || 1200);
      const scale = Math.min(targetH / texH, (w * 0.27) / Math.max(1, heroNode.sprite.texture.width));
      heroNode.visualHeight = heroRig ? targetH : texH * scale;
      heroNode.scaleBase = scale;
      heroNode.sprite.scale.set(scale);
      heroNode.container.position.set(hx, hy);
      heroNode.container.zIndex = hy;
      drawContactShadow(heroNode.shadow, hx, hy, targetH * .24);
      heroNode.container.alpha = b.heroHp <= 0 ? 0.28 : 1;
      if (heroRig) {
        const heroH = heroRig.height || 2.43;
        const unitPx = Math.max(1, targetH / heroH);
        heroRig.setPlacement({
          x: (heroNode.baseX - w * 0.5) / unitPx,
          y: (h * 0.5 - heroNode.baseY) / unitPx,
          z: 0,
          facing: Math.PI * 0.22,
          screenX: heroNode.baseX,
          screenY: heroNode.baseY,
          unitPx,
        });
      }
      if (sylphNode?.container.visible) {
        sylphNode.baseX = hx - (isMobile ? 36 : 56);
        sylphNode.baseY = hy - targetH * 0.85;
      }
    }

    // Front Squad
    const frontNode = unitNodes.get("front");
    if (frontNode) {
      const fx = w * (isMobile ? 0.38 : 0.38);
      const fy = backY;
      frontNode.baseX = fx;
      frontNode.baseY = fy;
      const unitH = targetH * 0.76;
      frontNode.visualHeight = unitH;
      for (const item of frontNode.sprites) {
        const th = Math.max(1, item.sp.texture.height || 256);
        const sc = Math.min(unitH / th, w * .16 / Math.max(1, item.sp.texture.width));
        item.baseScale = sc;
        item.sp.scale.set(sc);
      }
      frontNode.container.position.set(fx, fy);
      frontNode.container.zIndex = fy;
      drawContactShadow(frontNode.shadow, fx, fy, unitH * .32);
      frontNode.container.alpha = b.frontHp <= 0 ? 0.22 : 1;
    }

    // Enemies
    const enemies = b.enemies || [];
    const slots = enemies.length === 1
      ? [[0.77, groundY]]
      : enemies.length === 2
        ? [[0.64, groundY], [0.82, backY]]
        : [[0.60, groundY], [0.74, backY], [0.88, groundY]];

    enemies.forEach((e, idx) => {
      const node = unitNodes.get(e.uid);
      if (!node) return;
      const [nx, ny] = slots[idx] || [0.75, groundY];
      const ey = ny;
      const texH = Math.max(1, node.sprite.texture.height || 260);
      const texW = Math.max(1, node.sprite.texture.width || texH);
      const desiredH = targetH * (e.isBoss ? 1.12 : ny === backY ? 0.79 : 0.91);
      // Wide bosses used to run off the right edge on 816px and phones.
      // Fit both axes, then keep the whole silhouette inside the arena.
      const maxW = w * (e.isBoss ? (enemies.length > 1 ? .26 : .38) : (enemies.length > 2 ? .19 : .24));
      const sc = Math.min(desiredH / texH, maxW / texW);
      const halfW = (texW * sc) / 2;
      const ex = Math.max(halfW + 14, Math.min(w * nx, w - halfW - 14));
      node.baseX = ex;
      node.baseY = ey;
      node.scaleBase = sc;
      node.sprite.scale.set(-sc, sc); // Face left toward hero
      node.container.position.set(ex, ey);
      node.container.zIndex = ey;
      node.visualHeight = texH * sc;
      drawContactShadow(node.shadow, ex, ey, Math.min(halfW * .85, desiredH * .27));
      node.container.alpha = e.hp <= 0 ? 0.22 : 1;
      node.container.eventMode = e.hp > 0 ? "static" : "none";

      // Status tinting
      if (e.hp <= 0) node.sprite.tint = 0x64748b;
      else if (e.weakened) node.sprite.tint = 0xd8b4fe;
      else if ((e.poisonTurns ?? 0) > 0) node.sprite.tint = 0xbef264;
      else if ((e.burnTurns ?? 0) > 0) node.sprite.tint = 0xfdba74;
      else node.sprite.tint = 0xffffff;
    });

    emitLayouts();
  }

  function emitLayouts() {
    if (!onLayouts || !currentState?.battle) return;
    const b = currentState.battle;
    const { isMobile } = viewMetrics();
    const list = [];

    const addEntry = (uid, name, hp, maxHp, isEnemy, extra = {}) => {
      const node = unitNodes.get(uid);
      if (!node) return;
      const spriteH = uid === "front"
        ? Math.max(60, node.sprites?.[0]?.sp?.height || 110)
        : Math.max(60, node.visualHeight || node.sprite?.height || 150);
      // Nameplates are anchored below the feet: the silhouette stays clear
      // even on short landscape screens and during boss preparation.
      const hudY = node.baseY + 10;
      list.push({
        uid,
        name,
        hp,
        maxHp,
        isEnemy,
        x: node.baseX,
        y: hudY,
        headY: node.baseY - spriteH * (isMobile ? 0.7 : 0.78),
        ...extra,
      });
    };

    addEntry("hero", currentState.heroName, b.heroHp, b.heroMaxHp, false, {
      burnTurns: b.heroBurnTurns ?? 0,
      poisonTurns: b.heroPoisonTurns ?? 0,
      shieldTurns: b.shieldTurns ?? 0,
      isActive: b.activeUid === "hero",
    });
    if ((b.frontMaxHp ?? 0) > 0) {
      const troop = TROOPS[currentState.activeTroop] ?? TROOPS.guard;
      addEntry("front", `${troop.name} ×${currentState.troopCount}`, b.frontHp, b.frontMaxHp, false, {
        isActive: b.activeUid === "front",
      });
    }
    for (const e of b.enemies) {
      if (e.hp <= 0) continue;
      addEntry(e.uid, e.name, e.hp, e.maxHp, true, {
        isBoss: Boolean(e.isBoss),
        intent: e.intent,
        exposed: e.exposed,
        weakened: Boolean(e.weakened),
        burnTurns: e.burnTurns ?? 0,
        poisonTurns: e.poisonTurns ?? 0,
        shield: e.shield ?? 0,
        targeted: currentTargetUid === e.uid && e.hp > 0,
        isActive: b.activeUid === e.uid && e.hp > 0,
      });
    }
    onLayouts(list);
  }

  function spawnParticles(x, y, texKey, count, speedScale = 1) {
    const tex = glowTextures[texKey] || glowTextures.fire;
    for (let i = 0; i < count; i += 1) {
      const sp = new PIXI.Sprite(tex);
      sp.anchor.set(0.5);
      sp.blendMode = "add";
      sp.position.set(x, y);
      const size = (10 + Math.random() * 18) * speedScale;
      sp.width = size;
      sp.height = size;
      fxLayer.addChild(sp);
      const ang = Math.random() * Math.PI * 2;
      const spd = (90 + Math.random() * 210) * speedScale;
      particles.push({
        sp,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 55,
        life: 0,
        dur: 0.45 + Math.random() * 0.3,
      });
    }
  }

  function animateEffect(target, vars) {
    const tween = gsap.to(target, {
      ...vars,
      onComplete: () => {
        effectTweens.delete(tween);
        vars.onComplete?.();
      },
    });
    effectTweens.add(tween);
  }

  function spawnShockwave(x, y, color, maxRadius = 110, dur = 0.45) {
    const g = new PIXI.Graphics();
    g.blendMode = "add";
    g.position.set(x, y);
    fxLayer.addChild(g);
    const proxy = { p: 0 };
    animateEffect(proxy, {
      p: 1,
      duration: dur,
      ease: "power2.out",
      onUpdate: () => {
        const inv = 1 - proxy.p;
        g.clear().circle(0, 0, 14 + proxy.p * maxRadius).stroke({ width: 5 * inv, color, alpha: inv });
      },
      onComplete: () => g.destroy(),
    });
  }

  function spawnSlashVfx(x, y, isUlti = false) {
    const g = new PIXI.Graphics();
    g.blendMode = "add";
    g.position.set(x, y);
    fxLayer.addChild(g);
    const proxy = { p: 0 };
    animateEffect(proxy, {
      p: 1,
      duration: isUlti ? 0.48 : 0.34,
      ease: "power2.out",
      onUpdate: () => {
        const inv = 1 - proxy.p;
        const rad = (isUlti ? 115 : 68) + proxy.p * 26;
        g.clear()
          .arc(0, 0, rad, -Math.PI * 0.78 + proxy.p * 0.7, Math.PI * 0.2 + proxy.p * 0.7)
          .stroke({ width: (isUlti ? 14 : 9) * inv, color: 0xfde047, alpha: inv });
        if (isUlti) {
          g.arc(0, 0, rad * 0.85, Math.PI * 0.2 - proxy.p * 0.7, Math.PI * 1.1 - proxy.p * 0.7)
            .stroke({ width: 10 * inv, color: 0xf97316, alpha: inv });
        }
      },
      onComplete: () => g.destroy(),
    });
    spawnParticles(x, y, "fire", isUlti ? 32 : 16, isUlti ? 1.35 : 1);
  }

  function spawnArrowVfx(fromX, fromY, toX, toY, isUlti = false) {
    const count = isUlti ? 5 : 2;
    for (let i = 0; i < count; i += 1) {
      const g = new PIXI.Graphics();
      g.blendMode = "add";
      g.moveTo(-24, 0).lineTo(14, 0).stroke({ width: isUlti ? 4.5 : 3.5, color: 0x6ee7b7, alpha: 0.95 });
      g.poly([18, 0, 8, -5, 8, 5]).fill({ color: 0xfef08a });
      const sy = fromY + (i - (count - 1) / 2) * 18;
      const ty = toY + (i - (count - 1) / 2) * 16;
      g.position.set(fromX, sy);
      g.rotation = Math.atan2(ty - sy, toX - fromX);
      fxLayer.addChild(g);
      animateEffect(g, {
        x: toX,
        y: ty,
        duration: 0.2,
        delay: i * 0.03,
        ease: "power2.in",
        onComplete: () => {
          g.destroy();
          spawnParticles(toX, ty, "emerald", isUlti ? 14 : 9, 1);
        },
      });
    }
  }

  function spawnLightningVfx(x, y, isUlti = false) {
    const bolts = isUlti ? 3 : 1;
    const g = new PIXI.Graphics();
    g.blendMode = "add";
    fxLayer.addChild(g);

    const drawBolts = (alpha) => {
      g.clear();
      for (let b = 0; b < bolts; b += 1) {
        let lx = x + (b - (bolts - 1) / 2) * 34;
        g.moveTo(lx, 0);
        for (let s = 1; s <= 7; s += 1) {
          const ty = (y * s) / 7;
          lx = s === 7 ? x : x + (Math.random() - 0.5) * 58;
          g.lineTo(lx, ty);
        }
        g.stroke({ width: isUlti ? 6 : 4, color: b === 0 ? 0xe0f2fe : 0x38bdf8, alpha });
      }
    };
    const proxy = { alpha: 1 };
    animateEffect(proxy, {
      alpha: 0,
      duration: isUlti ? 0.45 : 0.3,
      onUpdate: () => drawBolts(proxy.alpha),
      onComplete: () => g.destroy(),
    });
    spawnParticles(x, y, "lightning", isUlti ? 30 : 16, isUlti ? 1.3 : 1);
    spawnShockwave(x, y, 0x38bdf8, isUlti ? 135 : 80);
  }

  function spawnHealVfx(x, y, kind = "heal") {
    const col = kind === "shield" ? 0xfacc15 : 0x4ade80;
    const g = new PIXI.Graphics();
    g.blendMode = "add";
    g.position.set(x, y);
    fxLayer.addChild(g);
    const proxy = { p: 0 };
    animateEffect(proxy, {
      p: 1,
      duration: 0.48,
      ease: "power2.out",
      onUpdate: () => {
        const inv = 1 - proxy.p;
        g.clear()
          .rect(-26, -120 * proxy.p - 20, 52, 120)
          .fill({ color: col, alpha: inv * 0.25 })
          .circle(0, 0, 26 + proxy.p * 55)
          .stroke({ width: 3.5 * inv, color: col, alpha: inv });
      },
      onComplete: () => g.destroy(),
    });
    spawnParticles(x, y - 20, kind === "shield" ? "fire" : "emerald", 14, 0.8);
  }

  function spawnEnemySlashVfx(x, y, isHeavy = false) {
    const g = new PIXI.Graphics();
    g.blendMode = "add";
    g.position.set(x, y);
    fxLayer.addChild(g);
    const proxy = { p: 0 };
    animateEffect(proxy, {
      p: 1,
      duration: isHeavy ? 0.42 : 0.3,
      ease: "power2.out",
      onUpdate: () => {
        const inv = 1 - proxy.p;
        const rad = (isHeavy ? 82 : 56) + proxy.p * 22;
        g.clear()
          .arc(0, 0, rad, Math.PI * 0.65 - proxy.p * 0.55, Math.PI * 1.45 - proxy.p * 0.55)
          .stroke({ width: (isHeavy ? 11 : 7) * inv, color: isHeavy ? 0xfbbf24 : 0xef4444, alpha: inv });
        if (isHeavy) {
          g.arc(0, 0, rad * 0.78, Math.PI * 0.85, Math.PI * 1.65)
            .stroke({ width: 7 * inv, color: 0xf87171, alpha: inv });
        }
      },
      onComplete: () => g.destroy(),
    });
    spawnParticles(x, y, "fire", isHeavy ? 22 : 12, isHeavy ? 1.2 : 0.9);
    if (isHeavy) spawnShockwave(x, y, 0xef4444, 96, 0.38);
  }

  function getUnitCenter(uid) {
    const node = unitNodes.get(uid);
    if (!node) return { x: 400, y: 260, headY: 180 };
    const offset = Math.max(30, (node.visualHeight || 150) * .48);
    return { x: node.baseX, y: node.baseY - offset, headY: node.baseY - offset * 1.4 };
  }

  function shakeCamera(intensity = 8) {
    gsap.fromTo(
      world,
      { x: -intensity, y: intensity * 0.5 },
      { x: 0, y: 0, duration: 0.34, ease: "elastic.out(1.4, 0.25)", clearProps: "none" },
    );
  }

  function renderFallback() {
    if (!currentState?.battle || destroyed) return;
    const b = currentState.battle;
    const { w, h } = viewMetrics();
    host.style.backgroundImage = `url("${b.arenaBg || "./assets/spillway.webp"}")`;
    onLayouts?.([
      { uid: "hero", name: currentState.heroName, hp: b.heroHp, maxHp: b.heroMaxHp, x: w * .22, y: h * .47 },
      { uid: "front", name: TROOPS[currentState.activeTroop]?.name, hp: b.frontHp, maxHp: b.frontMaxHp, x: w * .34, y: h * .65 },
      ...b.enemies.map((e, i) => ({
        ...e, x: w * (i % 2 ? .79 : .66), y: h * (i % 2 ? .65 : .43), isEnemy: true, targeted: e.uid === currentTargetUid,
      })),
    ].filter((u) => u.maxHp > 0).map((u) => ({ ...u, isActive: u.uid === b.activeUid })));
  }

  async function syncState(state, targetUid) {
    if (destroyed) return;
    currentState = state;
    currentTargetUid = targetUid;
    if (useFallback) return renderFallback();
    if (!ready) return;

    const b = state.battle;
    if (!b) return;

    await ensureBackground(b.arenaBg, b.arenaFallback);
    if (destroyed) return;

    // Remove dead/stale enemy nodes from previous wave
    const validIds = new Set(["hero", ...(b.frontMaxHp > 0 ? ["front"] : []), ...b.enemies.map((e) => e.uid)]);
    for (const [uid, node] of unitNodes.entries()) {
      if (!validIds.has(uid)) {
        gsap.killTweensOf(node.container);
        node.container.destroy({ children: true });
        node.shadow.destroy();
        unitNodes.delete(uid);
      }
    }

    await ensureHeroNode(state);
    if (destroyed) return;
    await ensureFrontNode(state, b);
    for (const e of b.enemies) {
      if (destroyed || currentState !== state) return;
      await ensureEnemyNode(e);
    }
    if (destroyed || currentState !== state) return;
    ensureSylph(state);
    positionUnits();
  }

  async function playCombatEvents(events, nextState, speed = 1, skip = false) {
    await readyPromise;
    if (destroyed || useFallback || skip) return;

    const heroNode = unitNodes.get("hero");
    const frontNode = unitNodes.get("front");
    const tl = gsap.timeline().timeScale(speed);

    const counterHits = events.filter((ev) => ev.counter);
    const heroHits = events.filter((ev) => ev.type === "hit" && !ev.counter && ev.source !== "sylph" && ev.source !== "dot");
    const heroActions = events.filter((ev) => !ev.counter && ev.source !== "sylph" && ev.source !== "dot" && ev.source !== "front" && ev.type !== "enemy_hit" && ev.type !== "troop_hit");
    const troopHits = events.filter((ev) => ev.type === "troop_hit" || ev.source === "front");
    const sylphActions = events.filter((ev) => ev.source === "sylph");
    const enemyStrikes = events.filter((ev) => ev.type === "enemy_hit" && ev.source !== "dot");
    const dotTicks = events.filter((ev) => ev.source === "dot");

    const hasUlti = heroHits.some((ev) => ev.isUlti);
    const hasCrit = heroHits.some((ev) => ev.isCrit);
    const hasHeavyEnemy = enemyStrikes.some((ev) => ev.isHeavy);

    if (hasUlti && heroNode) {
      tl.to(ultiDim, { alpha: 0.56, duration: 0.14 }, 0);
      tl.to(world.scale, { x: 1.045, y: 1.045, duration: 0.22, ease: "power2.out" }, 0);
    }

    // 1. Hero action
    if (heroNode && heroHits.length > 0) {
      if (heroRig) {
        // 3D hero handles its own attack motion; Pixi container lunge is skipped.
      } else {
        tl.to(heroNode.container, { x: heroNode.baseX + 52, duration: 0.15, ease: "power2.out" }, 0);
        tl.to(heroNode.container, { x: heroNode.baseX, duration: 0.24, ease: "power2.inOut" }, 0.25);
      }
    }
    if (heroRig) {
      if (heroActions.some((ev) => ev.type === "hit")) heroRig.playAction("attack");
      if (heroActions.some((ev) => ev.type === "buff" && ev.label === "🛡 BLOK!")) heroRig.playAction("guard");
    }
    if (heroActions.length > 0) {
      tl.call(() => {
        if (destroyed) return;
        const hCenter = getUnitCenter("hero");
        for (const ev of heroActions) {
          const pos = getUnitCenter(ev.target);
          if (ev.type === "hit") {
            if (ev.vfx?.includes("lightning")) spawnLightningVfx(pos.x, pos.y, ev.isUlti);
            else if (ev.vfx?.includes("arrow")) spawnArrowVfx(hCenter.x + 28, hCenter.y - 12, pos.x, pos.y, ev.isUlti);
            else spawnSlashVfx(pos.x, pos.y, ev.isUlti);

            if (ev.isCrit || ev.isUlti) spawnShockwave(pos.x, pos.y, ev.isUlti ? 0xfde047 : 0xfb923c, ev.isUlti ? 140 : 88);

            const targetNode = unitNodes.get(ev.target);
            if (targetNode) {
              targetNode.sprite.tint = 0xffb4b4;
              gsap.fromTo(targetNode.container, { x: targetNode.baseX + 22 }, { x: targetNode.baseX, duration: 0.28, ease: "power2.out" });
            }
            if (onFloat) onFloat(ev.target, pos.x, pos.headY, `${ev.isCrit ? "KRİTİK! " : ""}-${Math.round(ev.amount)}`, ev.isCrit ? "crit" : "");
          } else if (ev.type === "heal") {
            spawnHealVfx(pos.x, pos.y, ev.vfx || "heal");
            if (onFloat) onFloat(ev.target, pos.x, pos.headY, `+${Math.round(ev.amount)}`, "heal");
          } else if (ev.type === "buff") {
            spawnHealVfx(pos.x, pos.y, "shield");
            if (onFloat) onFloat(ev.target, pos.x, pos.headY, ev.label, "heal");
          }
        }
        if (hasCrit || hasUlti) shakeCamera(hasUlti ? 12 : 7);
      }, null, 0.14);
    }

    // 2. Front-line Troop action
    if (troopHits.length > 0) {
      if (frontNode && troopHits.some((ev) => ev.type === "troop_hit" && !enemyStrikes.length)) {
        tl.to(frontNode.container, { x: frontNode.baseX + 46, duration: 0.15, ease: "power2.out" }, 0);
        tl.to(frontNode.container, { x: frontNode.baseX, duration: 0.24, ease: "power2.inOut" }, 0.24);
      }
      tl.call(() => {
        if (destroyed) return;
        for (const ev of troopHits) {
          const pos = getUnitCenter(ev.target);
          if (ev.type === "troop_hit") {
            spawnSlashVfx(pos.x, pos.y, false);
            const targetNode = unitNodes.get(ev.target);
            if (targetNode) {
              targetNode.sprite.tint = 0xffb4b4;
              gsap.fromTo(targetNode.container, { x: targetNode.baseX + 16 }, { x: targetNode.baseX, duration: 0.24 });
            }
            if (onFloat) onFloat(ev.target, pos.x, pos.headY - 12, `${ev.isCrit ? "KRİTİK! " : ""}-${Math.round(ev.amount)}`, ev.isCrit ? "crit" : "");
          } else if (ev.type === "heal") {
            spawnHealVfx(pos.x, pos.y, "heal");
            if (onFloat) onFloat(ev.target, pos.x, pos.headY - 14, `+${Math.round(ev.amount)}`, "heal");
          } else if (ev.type === "buff") {
            spawnHealVfx(pos.x, pos.y, "shield");
            if (onFloat) onFloat(ev.target, pos.x, pos.headY - 14, ev.label, "heal");
          }
        }
      }, null, 0.14);
    }

    // 3. Sylph action
    if (sylphActions.length > 0) {
      if (sylphNode) {
        tl.to(sylphNode.container, { scale: 1.55, duration: 0.18, ease: "back.out" }, 0);
        tl.to(sylphNode.container, { scale: 1, duration: 0.26, ease: "power2.inOut" }, 0.24);
      }
      tl.call(() => {
        if (destroyed) return;
        for (const ev of sylphActions) {
          const pos = getUnitCenter(ev.target);
          if (ev.type === "hit") {
            spawnParticles(pos.x, pos.y, "violet", 18, 1.15);
            spawnShockwave(pos.x, pos.y, 0xc084fc, 92);
            const targetNode = unitNodes.get(ev.target);
            if (targetNode) {
              targetNode.sprite.tint = 0xe9d5ff;
              gsap.fromTo(targetNode.container, { x: targetNode.baseX + 18 }, { x: targetNode.baseX, duration: 0.25 });
            }
            if (onFloat) onFloat(ev.target, pos.x, pos.headY - 10, `${ev.isCrit ? "KRİTİK! " : ""}-${Math.round(ev.amount)}`, ev.isCrit ? "crit" : "");
          } else if (ev.type === "heal") {
            spawnHealVfx(pos.x, pos.y, "heal");
            if (onFloat) onFloat(ev.target, pos.x, pos.headY - 10, `+${Math.round(ev.amount)}`, "heal");
          } else if (ev.type === "buff") {
            spawnHealVfx(pos.x, pos.y, "shield");
            if (onFloat) onFloat(ev.target, pos.x, pos.headY - 10, ev.label, "heal");
          }
        }
      }, null, 0.16);
    }

    // 4. Enemy strike (prominent forward lunge + crimson slash + target recoil)
    if (enemyStrikes.length > 0) {
      const attackerUid = enemyStrikes[0]?.attackerUid;
      const att = attackerUid ? unitNodes.get(attackerUid) : null;
      const bossMove = enemyStrikes[0]?.bossMove;
      const waveColor = { bell: 0xa5b4fc, ember: 0xfb923c, throne: 0xfde68a, eclipse: 0xc084fc }[bossMove];
      if (att && !waveColor) {
        tl.to(att.container, { x: att.baseX - 68, duration: 0.16, ease: "power2.out" }, 0);
        tl.to(att.container, { x: att.baseX, duration: 0.26, ease: "power2.inOut" }, 0.24);
      }
      tl.call(() => {
        if (destroyed) return;
        if (waveColor && att) {
          spawnShockwave(att.baseX, att.baseY - 78, waveColor, 180, 0.50);
        }
        for (const ev of enemyStrikes) {
          const pos = getUnitCenter(ev.target);
          if (waveColor) spawnShockwave(pos.x, pos.y, waveColor, 74, 0.36);
          else spawnEnemySlashVfx(pos.x, pos.y, Boolean(ev.isHeavy));
          const tNode = unitNodes.get(ev.target);
          if (tNode) {
            gsap.fromTo(tNode.container, { x: tNode.baseX - 18 }, { x: tNode.baseX, duration: 0.26, ease: "power2.out" });
          }
          if (onFloat) onFloat(ev.target, pos.x, pos.headY, `${ev.isHeavy ? "🔥 " : ""}-${Math.round(ev.amount)}`, ev.isHeavy ? "crit" : "");
        }
        if (hasHeavyEnemy) shakeCamera(8);
      }, null, 0.15);
    }

    if (counterHits.length) {
      tl.call(() => {
        if (destroyed) return;
        heroRig?.playAction("attack");
        for (const ev of counterHits) {
          const pos = getUnitCenter(ev.target);
          spawnSlashVfx(pos.x, pos.y);
          onFloat?.(ev.target, pos.x, pos.headY, `KARŞILIK −${ev.amount}`, "crit");
        }
      }, null, 0.34);
    }

    // 5. DoT ticks (burn / poison)
    if (dotTicks.length > 0) {
      tl.call(() => {
        if (destroyed) return;
        for (const ev of dotTicks) {
          const pos = getUnitCenter(ev.target);
          spawnParticles(pos.x, pos.y, ev.vfx === "poison" ? "emerald" : "fire", 12, 0.85);
          if (onFloat) onFloat(ev.target, pos.x, pos.headY - 22, `${ev.label} -${Math.round(ev.amount)}`, ev.vfx === "poison" ? "poison" : "burn");
        }
      }, null, 0.08);
    }

    if (hasUlti) {
      tl.to(ultiDim, { alpha: 0, duration: 0.25 }, 0.45);
      tl.to(world.scale, { x: 1, y: 1, duration: 0.28, ease: "power2.out" }, 0.45);
    }

    // Guarantee full visibility of lunge/recoil/slash before state sync resets sprite coordinates
    tl.to({}, { duration: 0.52 }, 0);

    await new Promise((resolve) => {
      const timeout = setTimeout(() => finishCombat?.(), Math.round(920 / speed));
      finishCombat = () => {
        clearTimeout(timeout);
        tl.kill();
        finishCombat = null;
        resolve();
      };
      tl.eventCallback("onComplete", finishCombat);
    });

    if (!destroyed && nextState?.battle) {
      await syncState(nextState, currentTargetUid);
    }

    if (heroRig) {
      const defeatedNow = (nextState?.battle ?? currentState?.battle)?.heroHp <= 0;
      if (heroRigDefeated !== defeatedNow) {
        heroRigDefeated = defeatedNow;
        heroRig.setDefeated(defeatedNow);
        if (!defeatedNow) heroRig.playAction("idle");
      }
    }
  }

  async function boot() {
    await app.init({
      resizeTo: host,
      backgroundColor: 0x070a10,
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
    createGlowAssets();

    ultiDim.alpha = 0;
    bgLayer.addChild(bgSprite, bgTint, ultiDim);
    groundLayer.addChild(activeTurnRing, targetRing);
    unitLayer.sortableChildren = true;
    world.addChild(bgLayer, ambientLayer, groundLayer, unitLayer, fxLayer);
    app.stage.addChild(world);

    for (let i = 0; i < 20; i += 1) {
      const sp = new PIXI.Sprite(i % 2 === 0 ? glowTextures.fire : glowTextures.gold);
      sp.anchor.set(0.5);
      sp.blendMode = "add";
      const s = 8 + Math.random() * 12;
      sp.width = s;
      sp.height = s;
      ambientLayer.addChild(sp);
      ambientMotes.push({
        sp,
        nx: Math.random(),
        ny: Math.random(),
        vy: 0.015 + Math.random() * 0.025,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const onResize = () => {
      layoutBackground();
      positionUnits();
    };
    resizeHandler = onResize;
    window.addEventListener("resize", onResize);
    ready = true;
    readyResolve();

    if (currentState) await syncState(currentState, currentTargetUid);

    let t = 0;
    app.ticker.add((ticker) => {
      if (destroyed) return;
      const dt = Math.min(0.05, ticker.deltaMS / 1000);
      t += dt;
      const { w, h } = viewMetrics();

      // Ambient battlefield sparks
      for (const m of ambientMotes) {
        m.ny -= m.vy * dt;
        m.nx += Math.sin(t * 1.6 + m.phase) * 0.008 * dt;
        if (m.ny < -0.05) { m.ny = 1.05; m.nx = Math.random(); }
        m.sp.position.set(m.nx * w, m.ny * h);
        m.sp.alpha = 0.2 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
      }

      // Active FX particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.dur) {
          p.sp.destroy();
          particles.splice(i, 1);
          continue;
        }
        const k = p.life / p.dur;
        p.sp.x += p.vx * dt;
        p.sp.y += (p.vy + 220 * k) * dt;
        p.sp.alpha = 1 - k;
        p.sp.scale.set(1 - k * 0.4);
      }

      // Idle breathing, wings, shields, target reticle
      const b = currentState?.battle;
      const heroNode = unitNodes.get("hero");
      if (heroNode && heroNode.baseX) {
        const breath = 1 + 0.009 * Math.sin(t * 2.6);
        heroNode.sprite.scale.set(heroNode.scaleBase, heroNode.scaleBase * breath);
        // Painted 2D wings read as pasted-on petals beside the 3D knight, so
        // the arena keeps the model's own silhouette and gold ground aura.
        if (heroNode.wingLayer) heroNode.wingLayer.visible = false;
        if (heroNode.heroGlow) {
          const glowPulse = (b?.critBuffTurns ?? 0) > 0 ? 0.08 : 0;
          heroNode.heroGlow.alpha = glowPulse;
          heroNode.heroGlow.position.set(0, -heroNode.sprite.height * 0.46);
          heroNode.heroGlow.width = heroNode.sprite.height * 1.35;
          heroNode.heroGlow.height = heroNode.sprite.height * 1.1;
        }
        heroNode.shieldGfx.clear();
        if ((b?.shieldTurns ?? 0) > 0) {
          const pulse = 0.65 + 0.25 * Math.sin(t * 4);
          heroNode.shieldGfx
            .ellipse(0, -heroNode.sprite.height * 0.5, 62, 86)
            .stroke({ width: 3, color: 0x38bdf8, alpha: pulse })
            .fill({ color: 0x38bdf8, alpha: 0.08 });
        }
        heroNode.auraGfx.clear();
        if ((b?.critBuffTurns ?? 0) > 0) {
          heroNode.auraGfx.ellipse(0, -4, 58, 16).stroke({ width: 2.5, color: 0xfacc15, alpha: 0.75 });
        }
      }

      // Sylph orbit
      if (sylphNode?.container.visible && sylphNode.baseX) {
        sylphNode.container.position.set(
          sylphNode.baseX + Math.sin(t * 2) * 8,
          sylphNode.baseY + Math.cos(t * 2.8) * 10,
        );
        sylphNode.ring.clear();
        sylphNode.ring.rotation = t * 1.4;
        sylphNode.ring.ellipse(0, 0, 18, 8).stroke({ width: 1.5, color: sylphNode.color, alpha: 0.75 });
      }

      // Front troop gentle idle bob
      const frontNode = unitNodes.get("front");
      if (frontNode && frontNode.sprites?.length) {
        for (let i = 0; i < frontNode.sprites.length; i += 1) {
          const item = frontNode.sprites[i];
          const sBreath = 1 + 0.009 * Math.sin(t * 3 + i * 0.8);
          item.sp.scale.set(item.baseScale, item.baseScale * sBreath);
        }
      }

      // Active turn spotlight ring + target reticle + enemy shields + idle
      activeTurnRing.clear();
      if (b?.status === "active" && b.activeUid) {
        const actNode = unitNodes.get(b.activeUid);
        if (actNode && actNode.baseX) {
          const ap = 1 + 0.08 * Math.sin(t * 6);
          const col = actNode.isEnemy ? 0xef4444 : 0xf5d76e;
          activeTurnRing
            .ellipse(actNode.baseX, actNode.baseY - 1, Math.min(64, (actNode.visualHeight || 150) * .24) * ap, 12 * ap)
            .stroke({ width: 1.6, color: col, alpha: 0.72 })
            .fill({ color: col, alpha: 0.05 });
        }
      }

      targetRing.clear();
      if (b) {
        for (const e of b.enemies) {
          const node = unitNodes.get(e.uid);
          if (!node || !node.baseX) continue;
          const breath = 1 + 0.009 * Math.sin(t * 2.5 + node.phase);
          node.sprite.scale.set(-node.scaleBase, node.scaleBase * breath);

          node.shieldGfx.clear();
          if ((e.shield ?? 0) > 0 && e.hp > 0) {
            node.shieldGfx
              .ellipse(0, -node.sprite.height * 0.5, 58, 76)
              .stroke({ width: 3, color: 0xfacc15, alpha: 0.72 })
              .fill({ color: 0xfacc15, alpha: 0.09 });
          }

          node.auraGfx.clear();
          if (e.isBoss && e.hp > 0) {
            node.auraGfx.ellipse(0, -2, 64, 16).stroke({ width: 2.2, color: 0xef4444, alpha: 0.55 + 0.2 * Math.sin(t * 3) });
          }

          if (currentTargetUid === e.uid && e.hp > 0) {
            const p = 1 + 0.08 * Math.sin(t * 4.5);
            targetRing
              .ellipse(node.baseX, node.baseY - 2, Math.min(62, (node.visualHeight || 150) * .24) * p, 11 * p)
              .stroke({ width: 1.8, color: 0xfacc15, alpha: 0.85 });
          }
        }
      }
    });
  }

  boot().catch(() => {
    if (destroyed) return;
    useFallback = true;
    readyResolve();
    host.style.backgroundSize = "cover";
    host.style.backgroundPosition = "center";
    resizeHandler = renderFallback;
    window.addEventListener("resize", resizeHandler);
    renderFallback();
  });

  return {
    syncState,
    playCombatEvents,
    destroy() {
      destroyed = true;
      readyResolve();
      finishCombat?.();
      for (const tween of effectTweens) tween.kill();
      effectTweens.clear();
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      // Kill tweens on Pixi objects before they are destroyed, otherwise their
      // onUpdate/onComplete callbacks touch null.x after a forced battle exit.
      const killTweens = (node) => {
        gsap.killTweensOf(node);
        if (node?.children) for (const child of [...node.children]) killTweens(child);
      };
      if (app.stage) killTweens(app.stage);
      heroRig?.destroy();
      heroRig = null;
      if (app.renderer) app.destroy(true, { children: true });
    },
  };
}

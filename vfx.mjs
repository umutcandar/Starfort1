// Living 2.5D City Atmosphere (forge embers, arcane crystal orbs, portal vortex, waterfall mist, gliding birds) + Dramatic Battle VFX.

// Draw in CSS pixels, back the canvas with physical pixels, and cap the ratio
// so high-DPI screens stay crisp without a huge fill-rate cost.
function applyCanvasScale(canvas, ctx, cssW, cssH) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.round(cssW * ratio));
  canvas.height = Math.max(1, Math.round(cssH * ratio));
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return cssW;
}

export function createCityAtmosphere(canvas) {
  const ctx = canvas.getContext("2d");
  let raf = 0;
  let w = 0, h = 0;

  // Ambient sunlit fireflies
  const fireflies = Array.from({ length: 34 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 1.1 + Math.random() * 2.1,
    vx: (Math.random() - 0.5) * 0.00014,
    vy: -0.0001 - Math.random() * 0.00022,
    phase: Math.random() * Math.PI * 2,
  }));

  // Forge embers rising from (0.71, 0.25)
  const embers = Array.from({ length: 22 }, () => ({
    x: 0.68 + Math.random() * 0.07,
    y: 0.21 + Math.random() * 0.12,
    vy: -0.00035 - Math.random() * 0.00045,
    vx: (Math.random() - 0.4) * 0.00018,
    life: Math.random(),
    r: 1.3 + Math.random() * 2.2,
  }));

  // Arcane Academy orbiting mana wisps around (0.41, 0.45)
  const manaOrbs = Array.from({ length: 10 }, (_, i) => ({
    angle: (i / 10) * Math.PI * 2,
    rx: 0.022 + (i % 3) * 0.011,
    ry: 0.032 + (i % 2) * 0.014,
    speed: 0.55 + (i % 3) * 0.25,
    size: 2.2 + (i % 3) * 1.1,
  }));

  // Waterfall mist bursts at left (0.14, 0.28) and right (0.86, 0.25)
  const mists = Array.from({ length: 16 }, (_, i) => ({
    baseX: i % 2 === 0 ? 0.14 : 0.86,
    baseY: i % 2 === 0 ? 0.29 : 0.26,
    ox: (Math.random() - 0.5) * 0.03,
    oy: Math.random() * 0.04,
    phase: Math.random() * Math.PI * 2,
    r: 14 + Math.random() * 18,
  }));

  // High-altitude gliding birds
  const birds = Array.from({ length: 4 }, (_, i) => ({
    x: Math.random(),
    y: 0.08 + i * 0.045,
    vx: 0.00022 + Math.random() * 0.00014,
    flap: Math.random() * Math.PI * 2,
    scale: 4.5 + Math.random() * 2.5,
  }));

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    applyCanvasScale(canvas, ctx, w, h);
  }

  function frame(now) {
    ctx.clearRect(0, 0, w, h);
    const t = now * 0.001;

    // 1. Portal Vortex Glow at War Gate (0.51, 0.88)
    const px = 0.51 * w, py = 0.89 * h;
    const pPulse = 0.78 + 0.22 * Math.sin(t * 2.8);
    const pGrad = ctx.createRadialGradient(px, py, 2, px, py, 54 * pPulse);
    pGrad.addColorStop(0, "rgba(167, 139, 250, 0.55)");
    pGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.28)");
    pGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, 54 * pPulse, 0, Math.PI * 2);
    ctx.fill();

    // 2. Waterfall Shimmer Mist
    for (const m of mists) {
      const mx = (m.baseX + m.ox + Math.sin(t + m.phase) * 0.004) * w;
      const my = (m.baseY + m.oy + Math.cos(t * 1.4 + m.phase) * 0.006) * h;
      const alpha = 0.08 + 0.07 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
      const g = ctx.createRadialGradient(mx, my, 0, mx, my, m.r);
      g.addColorStop(0, `rgba(224, 242, 254, ${alpha})`);
      g.addColorStop(1, "rgba(224, 242, 254, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(mx, my, m.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Arcane Academy Orbiting Mana Orbs (0.41, 0.45)
    for (const orb of manaOrbs) {
      const a = orb.angle + t * orb.speed;
      const ox = (0.41 + Math.cos(a) * orb.rx) * w;
      const oy = (0.44 + Math.sin(a) * orb.ry) * h;
      const og = ctx.createRadialGradient(ox, oy, 0, ox, oy, orb.size * 3.5);
      og.addColorStop(0, "rgba(186, 230, 253, 0.92)");
      og.addColorStop(0.45, "rgba(56, 189, 248, 0.5)");
      og.addColorStop(1, "rgba(139, 92, 246, 0)");
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, orb.size * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Blacksmith Forge Rising Embers (0.71, 0.26)
    for (const e of embers) {
      e.y += e.vy;
      e.x += e.vx + Math.sin(t * 3 + e.life * 6) * 0.00008;
      e.life += 0.012;
      if (e.life >= 1 || e.y < 0.06) {
        e.x = 0.68 + Math.random() * 0.065;
        e.y = 0.25 + Math.random() * 0.06;
        e.life = 0;
      }
      const alpha = Math.sin(e.life * Math.PI) * 0.9;
      const ex = e.x * w, ey = e.y * h;
      const eg = ctx.createRadialGradient(ex, ey, 0, ex, ey, e.r * 3);
      eg.addColorStop(0, `rgba(255, 230, 120, ${alpha})`);
      eg.addColorStop(0.5, `rgba(249, 115, 22, ${alpha * 0.7})`);
      eg.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(ex, ey, e.r * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Ambient Sunlit Fireflies
    for (const p of fireflies) {
      p.x += p.vx + Math.sin(t + p.phase) * 0.00006;
      p.y += p.vy;
      if (p.y < -0.05) { p.y = 1.05; p.x = Math.random(); }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
      const alpha = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.2 + p.phase));
      const fx = p.x * w, fy = p.y * h;
      const grad = ctx.createRadialGradient(fx, fy, 0, fx, fy, p.r * 3.4);
      grad.addColorStop(0, `rgba(255, 228, 138, ${alpha})`);
      grad.addColorStop(1, "rgba(255, 228, 138, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fx, fy, p.r * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Distant Gliding Birds
    ctx.strokeStyle = "rgba(20, 24, 34, 0.55)";
    ctx.lineWidth = 1.4;
    for (const b of birds) {
      b.x += b.vx;
      if (b.x > 1.08) { b.x = -0.08; b.y = 0.06 + Math.random() * 0.16; }
      const bx = b.x * w, by = b.y * h + Math.sin(t * 2 + b.flap) * 4;
      const wing = Math.sin(t * 6.5 + b.flap) * b.scale * 0.6;
      ctx.beginPath();
      ctx.moveTo(bx - b.scale, by - wing);
      ctx.quadraticCurveTo(bx - b.scale * 0.4, by - b.scale * 0.5, bx, by);
      ctx.quadraticCurveTo(bx + b.scale * 0.4, by - b.scale * 0.5, bx + b.scale, by - wing);
      ctx.stroke();
    }

    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}

export function createBattleVfx(canvas) {
  const ctx = canvas.getContext("2d");
  let raf = 0;
  let w = 0, h = 0;
  const effects = [];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    applyCanvasScale(canvas, ctx, w, h);
  }

  function spawn(type, x, y, opts = {}) {
    const now = performance.now();
    const count = opts.isUlti ? 44 : opts.isCrit ? 28 : 18;
    const sparks = Array.from({ length: count }, () => {
      const ang = Math.random() * Math.PI * 2;
      const spd = (opts.isUlti ? 170 : 95) + Math.random() * (opts.isUlti ? 260 : 160);
      return { vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 45, size: 2.2 + Math.random() * 4.5 };
    });
    effects.push({ type, x, y, start: now, dur: opts.isUlti ? 860 : 540, sparks, isCrit: Boolean(opts.isCrit), isUlti: Boolean(opts.isUlti) });
  }

  function frame(now) {
    ctx.clearRect(0, 0, w, h);
    for (let i = effects.length - 1; i >= 0; i -= 1) {
      const e = effects[i];
      const p = (now - e.start) / e.dur;
      if (p >= 1) { effects.splice(i, 1); continue; }
      const inv = 1 - p;
      ctx.save();

      if (e.isUlti) {
        if (p < 0.25) {
          ctx.fillStyle = `rgba(6, 4, 16, ${(0.25 - p) * 2.2})`;
          ctx.fillRect(0, 0, w, h);
        } else if (p < 0.5) {
          ctx.fillStyle = `rgba(255, 200, 90, ${(0.5 - p) * 0.9})`;
          ctx.fillRect(0, 0, w, h);
        }
      }

      if (e.isCrit || e.isUlti) {
        ctx.strokeStyle = e.isUlti ? `rgba(253, 224, 71, ${inv})` : `rgba(251, 146, 60, ${inv * 0.9})`;
        ctx.lineWidth = e.isUlti ? 7 * inv : 4 * inv;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 18 + p * (e.isUlti ? 165 : 95), 0, Math.PI * 2);
        ctx.stroke();
      }

      if (e.type === "lightning" || e.type === "aoe_lightning" || e.type === "ulti_lightning") {
        const bolts = e.isUlti ? 3 : 1;
        for (let b = 0; b < bolts; b += 1) {
          ctx.strokeStyle = b === 0 ? `rgba(224, 242, 254, ${inv})` : `rgba(56, 189, 248, ${inv * 0.85})`;
          ctx.lineWidth = e.isUlti ? (b === 0 ? 8 : 4) : 5;
          ctx.shadowColor = "#38bdf8";
          ctx.shadowBlur = 26;
          ctx.beginPath();
          let lx = e.x + (b - 1) * 28 + (Math.random() - 0.5) * 24;
          ctx.moveTo(lx, 0);
          for (let s = 1; s <= 7; s += 1) {
            const ty = (e.y * s) / 7;
            lx = s === 7 ? e.x : e.x + (Math.random() - 0.5) * 60;
            ctx.lineTo(lx, ty);
          }
          ctx.stroke();
        }
      } else if (e.type === "slash" || e.type === "aoe_fire" || e.type === "ulti_fire") {
        const arcs = e.isUlti || e.isCrit ? 2 : 1;
        for (let a = 0; a < arcs; a += 1) {
          ctx.strokeStyle = a === 0 ? `rgba(255, 228, 130, ${inv})` : `rgba(249, 115, 22, ${inv})`;
          ctx.lineWidth = (e.isUlti ? 15 : 10) * inv;
          ctx.lineCap = "round";
          ctx.shadowColor = "#f59e0b";
          ctx.shadowBlur = 24;
          ctx.beginPath();
          const rad = (e.isUlti ? 115 : 70) + p * 32;
          const dir = a === 0 ? 1 : -1;
          ctx.arc(e.x, e.y, rad, (-Math.PI * 0.8 + p * 0.65) * dir, (Math.PI * 0.2 + p * 0.65) * dir);
          ctx.stroke();
        }
      } else if (e.type === "arrow" || e.type === "aoe_arrow" || e.type === "ulti_arrow") {
        ctx.strokeStyle = `rgba(74, 222, 128, ${inv})`;
        ctx.lineWidth = e.isUlti ? 6 : 4.5;
        ctx.shadowColor = "#34d399";
        ctx.shadowBlur = 20;
        const count = e.isUlti ? 6 : 3;
        for (let k = 0; k < count; k += 1) {
          const ox = (k - (count - 1) / 2) * 22;
          ctx.beginPath();
          ctx.moveTo(e.x - 160 + p * 160 + ox, e.y - 140 + p * 140);
          ctx.lineTo(e.x - 85 + p * 160 + ox, e.y - 68 + p * 140);
          ctx.stroke();
        }
      } else if (e.type === "heal" || e.type === "shield") {
        const col = e.type === "heal" ? "74, 222, 128" : "250, 204, 21";
        ctx.strokeStyle = `rgba(${col}, ${inv})`;
        ctx.lineWidth = 4.5;
        ctx.shadowColor = e.type === "heal" ? "#22c55e" : "#facc15";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(e.x, e.y, 26 + p * 60, 0, Math.PI * 2);
        ctx.stroke();
      }

      const sparkColor = e.type.includes("lightning") ? "125, 226, 255"
        : e.type.includes("arrow") || e.type === "heal" ? "74, 222, 128"
        : e.isCrit ? "255, 95, 70" : "255, 212, 105";
      const glow = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, (e.isUlti ? 95 : 55) * inv);
      glow.addColorStop(0, `rgba(${sparkColor}, ${inv * 0.75})`);
      glow.addColorStop(1, `rgba(${sparkColor}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(e.x, e.y, (e.isUlti ? 95 : 55) * inv, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${sparkColor}, ${inv})`;
      for (const sp of e.sparks) {
        const sx = e.x + sp.vx * p * 0.48;
        const sy = e.y + sp.vy * p * 0.48 + 120 * p * p;
        ctx.beginPath();
        ctx.arc(sx, sy, sp.size * inv, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener("resize", resize);
  raf = requestAnimationFrame(frame);

  return {
    spawn,
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    },
  };
}

import * as THREE from "./vendor/three.module.js";
import { loadSarvenikModel } from "./hero-models.mjs";
import { createHeroModel } from "./_legacy/hero-geometry.mjs";
import { addStageLighting, groundShadow } from "./scene-light.mjs";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
const smooth = (start, end, value) => THREE.MathUtils.smoothstep(value, start, end);

function makeEffects() {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0xd0fff1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.03, 7, 36, Math.PI * 1.3), material);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.63, 0.028, 6, 32), material);
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.105, 1), material);
  const particleGeo = new THREE.IcosahedronGeometry(0.032, 0);
  const sparks = Array.from({ length: 8 }, () => new THREE.Mesh(particleGeo, material));
  group.add(arc, ring, orb, ...sparks);
  group.visible = false;
  return { group, material, arc, ring, orb, sparks };
}

function poseEffects(effects, classId, { skill, time, progress, launch, defeated, angle }) {
  const { group, material, arc, ring, orb, sparks } = effects;
  group.visible = Boolean(skill && !defeated);
  if (!group.visible) return;
  const guard = skill === "guard";
  const flash = smooth(0.17, 0.35, progress) * (1 - smooth(0.52, 1, progress));
  const distance = smooth(0.28, 0.86, progress);
  material.opacity = flash * 0.85;
  group.rotation.y = angle;
  arc.visible = !guard && classId === "knight";
  arc.position.set(0.16, 1.23, 0.5 + distance * 0.38);
  arc.rotation.set(0.18, 0.12, -1.0 + launch * 1.45);
  ring.visible = guard || classId === "mage";
  ring.position.set(0, guard ? 0.12 : 1.25, guard ? 0 : 0.45 + distance * 0.67);
  ring.rotation.set(guard ? -Math.PI / 2 : time * 1.2, 0, time * 2.4);
  ring.scale.setScalar(0.77 + distance * 0.65);
  orb.visible = !guard && classId !== "knight";
  orb.position.set(0.22, 1.45 - distance * 0.21, 0.31 + distance * 1.35);
  orb.scale.setScalar(0.62 + launch * 0.55);
  sparks.forEach((spark, i) => {
    const spread = i * Math.PI / 4;
    spark.position.set(Math.cos(spread) * distance * 0.84, 1.09 + Math.sin(spread) * distance * 0.65, 0.55 + distance * 0.5);
    spark.scale.setScalar(1 - distance * 0.62);
  });
}

/**
 * Battle-mode 3D hero renderer. Owns WebGL renderer, camera, shadow, FX and hero
 * motion (authored GLB clip or procedural pose). Mounts its own canvas overlay
 * into the supplied host element.
 */
export function createHeroBattle({ host, classId, onUnavailable }) {
  const canvas = document.createElement("canvas");
  canvas.className = "hero-battle-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  let lighting = addStageLighting(renderer, scene);
  const shadow = groundShadow();
  scene.add(shadow);
  const effects = makeEffects();
  scene.add(effects.group);

  let rig = null;
  let animation = null;
  let isProcedural = false;
  let heroHeight = 2.43;
  const bounds = new THREE.Box3();
  let restMap = new Map();
  let placement = { x: 0, y: 0, z: 0, facing: 0, screenX: null, screenY: null, unitPx: null };
  let defeated = false;
  let defeatedAt = 0;
  let action = "idle";
  let actionStart = 0;
  let actionDuration = 0.8;
  let actionProgress = 0;
  let destroyed = false;
  let raf = 0;
  let disposed = false;
  let resizeObserver = null;

  let readyResolve;
  let firstFrame = false;
  let unavailable = false;
  const ready = new Promise((resolve) => { readyResolve = resolve; });
  canvas.style.visibility = "hidden";

  function fail(error) {
    if (destroyed || unavailable) return;
    unavailable = true;
    canvas.style.visibility = "hidden";
    readyResolve(false);
    console.warn("hero-battle: 3D görüntü devre dışı", error);
    onUnavailable?.();
  }
  function onContextLost(event) {
    event.preventDefault();
    fail(new Error("WebGL context lost"));
  }
  canvas.addEventListener("webglcontextlost", onContextLost);

  function ensureBounds() {
    bounds.setFromObject(rig.root, true);
    return bounds;
  }

  function applyDefeated() {
    const { root, torso, head, armL, armR, legL, legR, weapon, aura } = rig;
    if (isProcedural) {
      for (const [joint, rest] of restMap) {
        joint.position.copy(rest.position);
        joint.rotation.copy(rest.rotation);
      }
      root.rotation.z -= 0.62;
      root.position.x += -0.22;
      root.position.y -= 0.24;
      if (head) head.rotation.x += 0.3;
      if (legL) legL.rotation.x += 0.35;
      return;
    }
    rig.root.rotation.z = -0.62;
    rig.root.position.y = placement.y - 0.54;
  }

  function applyAction(now) {
    const time = reduced.matches ? 0 : now / 1000;
    if (animation) {
      const clip = action === "attack" ? (animation.has("attack") ? "attack" : "idle") : action === "guard" ? (animation.has("guard") ? "guard" : "idle") : "idle";
      if (clip === "idle") {
        animation.sample("idle", time);
        actionProgress = 0;
      } else {
        const dur = actionDuration;
        actionProgress = THREE.MathUtils.clamp((now - actionStart) / 1000 / dur, 0, 1);
        animation.sample(clip, actionProgress);
        if (actionProgress >= 1) action = "idle";
      }
      return;
    }
    const progress = THREE.MathUtils.clamp((now - actionStart) / 1000 / Math.max(0.25, actionDuration), 0, 1);
    actionProgress = progress;
    const breath = Math.sin(time * 2.25);
    const launch = smooth(0.16, 0.36, progress) * (1 - smooth(0.44, 0.96, progress));
    const windup = smooth(0, 0.16, progress) * (1 - smooth(0.16, 0.36, progress));
    const guard = action === "guard";
    const { root, torso, head, armL, armR, legL, legR, weapon, aura } = rig;
    if (isProcedural) {
      for (const [joint, rest] of restMap) {
        joint.position.copy(rest.position);
        joint.rotation.copy(rest.rotation);
      }
      root.position.set(placement.x, placement.y, placement.z);
    }
    if (aura) aura.rotation.y += time * 0.43;
    if (torso) torso.rotation.z += breath * 0.012;
    if (head) head.rotation.y += breath * 0.027;
    root.position.y += breath * 0.023;
    if (guard) {
      root.position.y -= launch * 0.13;
      if (torso) torso.rotation.x += launch * 0.14;
      if (armL) armL.rotation.x -= launch * 0.7;
      if (armR) armR.rotation.x -= launch * 0.69;
      return;
    }
    if (armL) armL.rotation.z += windup * 0.18 - launch * 0.15;
    if (armR) armR.rotation.z += windup * 0.18 + launch * 0.26;
    if (torso) torso.rotation.y += windup * 0.38 - launch * 0.4;
    if (armR) armR.rotation.x += windup * 0.63 - launch * 1.04;
    if (legL) legL.rotation.x -= launch * 0.16;
    if (legR) legR.rotation.x += launch * 0.19;
  }

  function frame(now) {
    if (destroyed || unavailable || !rig || !placement.unitPx || !host.clientWidth || !host.clientHeight) return;
    const time = reduced.matches ? 0 : now / 1000;
    rig.root.position.set(placement.x, placement.y, placement.z);
    rig.root.rotation.set(0, placement.facing, placement.tilt || 0);
    if (defeated) {
      const p = reduced.matches ? 1 : Math.min(1, (now - defeatedAt) / 330);
      if (animation?.has("defeat")) animation.sample("defeat", p);
      else {
        rig.root.rotation.z = -.95 * p;
        rig.root.position.y = placement.y - .15 * p;
      }
    } else applyAction(now);

    poseEffects(effects, classId, { skill: action, time, progress: actionProgress, launch: actionProgress, defeated, angle: placement.facing });

    shadow.position.x = placement.x;
    // Lock projection to the unit's ground anchor, not animated mesh bounds.
    const modelHeight = heroHeight;
    const w = host.clientWidth || 400;
    const h = host.clientHeight || 300;
    const aspect = Math.max(0.1, w / Math.max(1, h));
    // The Pixi layer positions the hero in CSS pixels. Match that footprint so
    // the WebGL hero is not always glued to the centre of the viewport.
    const unitPx = placement.unitPx || (h * 0.28) / modelHeight;
    const size = h / Math.max(1, unitPx);
    const screenX = Number.isFinite(placement.screenX) ? placement.screenX : w / 2;
    const screenY = Number.isFinite(placement.screenY) ? placement.screenY : h * 0.8;
    const camX = placement.x + (w / 2 - screenX) / unitPx;
    const camY = placement.y + (screenY - h / 2) / unitPx;
    camera.left = -size * aspect / 2;
    camera.right = size * aspect / 2;
    camera.top = size / 2;
    camera.bottom = -size / 2;
    camera.position.set(camX, camY, 7);
    camera.lookAt(camX, camY, 0);
    camera.updateProjectionMatrix();
    effects.group.position.set(placement.x, placement.y, placement.z);
    shadow.position.set(placement.x, placement.y - .012, placement.z);
    renderer.render(scene, camera);
    if (!firstFrame) {
      firstFrame = true;
      canvas.style.visibility = "visible";
      readyResolve(true);
    }
  }

  function safeFrame(now) {
    try { frame(now); } catch (error) { fail(error); }
  }

  function start() {
    if (raf || destroyed) return;
    const loop = (now) => {
      if (destroyed || unavailable) return;
      safeFrame(now);
      if (!destroyed && !unavailable) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  async function boot() {
    if (classId === "knight") {
      try {
        const asset = await loadSarvenikModel();
        rig = asset;
        animation = asset.animation;
        isProcedural = false;
        heroHeight = 2.43;
      } catch {
        // The battle stage already has a class-specific illustrated fallback.
        // Do not replace it with a generic procedural knight.
        throw new Error("Sarvenik GLB yüklenemedi");
      }
    } else {
      rig = createHeroModel(classId);
      animation = null;
      isProcedural = true;
      heroHeight = (() => { const b = new THREE.Box3().setFromObject(rig.root, true); return Math.max(0.1, b.max.y - b.min.y); })();
    }
    const joints = [rig.root, rig.torso, rig.head, rig.armL, rig.armR, rig.legL, rig.legR, rig.weapon, rig.aura]
      .filter(Boolean)
      .map((joint) => [joint, { position: joint.position.clone(), rotation: joint.rotation.clone() }]);
    restMap = new Map(joints);
    if (!destroyed && !unavailable) scene.add(rig.root);
  }

  function playAction(name, duration) {
    if (destroyed || defeated) return;
    action = name;
    actionStart = performance.now();
    actionDuration = duration || animation?.duration(name) || .8;
  }

  function setDefeated(next) {
    if (destroyed) return;
    if (next && !defeated) defeatedAt = performance.now();
    defeated = next;
    if (next) action = "idle";
  }

  function setPlacement(next) {
    placement = { ...placement, ...next };
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelAnimationFrame(raf);
    resizeObserver?.disconnect();
    canvas.removeEventListener("webglcontextlost", onContextLost);
    readyResolve(false);
    animation?.stop();
    lighting?.environment?.dispose();
    if (renderer) renderer.dispose();
    canvas?.remove?.();
  }

  host.appendChild(canvas);
  resizeObserver = new ResizeObserver(() => {
    const w = host.clientWidth || 400;
    const h = host.clientHeight || 300;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(w, h, false);
    safeFrame(performance.now());
  });
  resizeObserver.observe(host);
  boot().then(() => {
    if (destroyed || unavailable) return;
    start();
  }).catch(fail);

  return { ready, playAction, setDefeated, setPlacement, destroy, get height() { return heroHeight; } };
}

import * as THREE from "./vendor/three.module.js";
import { loadSarvenikModel } from "./hero-models.mjs";
import { addStageLighting, groundShadow } from "./scene-light.mjs";

const viewport = document.getElementById("viewport");
const status = document.getElementById("status");
const statusText = document.getElementById("status-text");
const retry = document.getElementById("retry");
const clipButtons = [...document.querySelectorAll("[data-clip]")];
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const canvas = document.createElement("canvas");
canvas.setAttribute("aria-hidden", "true");
const context = canvas.getContext("webgl2", { alpha: true, antialias: true });

try {
  if (context) startPreview();
  else showGraphicsError();
} catch {
  showGraphicsError();
}

function showGraphicsError() {
  statusText.textContent = "3B önizleme bu tarayıcıda açılamadı. Model dosyalarını indirebilirsin.";
}

function startPreview() {
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  viewport.append(canvas);

  const scene = new THREE.Scene();
  let lighting = addStudioLighting(renderer, scene);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  const podium = makePodium();
  scene.add(podium, groundShadow());

  let rig, bounds;
  let yaw = 0.31, pitch = 0.14, zoom = 1;
  let activeClip = "idle", startTime = 0;
  let visible = true, frame = 0, last = 0;
  let drag;

  function buildView() {
    if (!bounds || !viewport.clientWidth || !viewport.clientHeight) return;
    const aspect = viewport.clientWidth / viewport.clientHeight;
    const height = bounds.max.y - bounds.min.y;
    const width = Math.max(
      Math.abs(bounds.min.x), Math.abs(bounds.max.x),
      Math.abs(bounds.min.z), Math.abs(bounds.max.z),
    ) * 2;
    const span = Math.max(height + 0.48, (width + 0.42) / aspect) / zoom;
    camera.left = -span * aspect / 2;
    camera.right = span * aspect / 2;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    const center = (bounds.min.y + bounds.max.y) / 2 - 0.12;
    const reach = Math.cos(pitch) * 7;
    camera.position.set(Math.sin(yaw) * reach, center + Math.sin(pitch) * 7, Math.cos(yaw) * reach);
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
  }

  function resize() {
    if (context.isContextLost() || !viewport.clientWidth || !viewport.clientHeight) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.7);
    renderer.setPixelRatio(ratio);
    renderer.setSize(viewport.clientWidth, viewport.clientHeight, false);
    buildView();
    draw(performance.now());
  }

  function schedule() {
    if (frame || !rig || !visible || document.hidden || context.isContextLost() || reduce.matches) return;
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (now - last >= 32) draw(now);
    schedule();
  }

  function draw(now) {
    if (!rig || !visible || context.isContextLost()) return;
    last = now;
    const elapsed = Math.max(0, now - startTime) / 1000;
    if (activeClip === "idle") {
      rig.animation.sample("idle", reduce.matches ? 0 : elapsed);
    } else if (reduce.matches) {
      rig.animation.sample(activeClip, 0.5);
    } else {
      const progress = elapsed / rig.animation.duration(activeClip);
      if (progress >= 1) setClip("idle", now);
      else rig.animation.sample(activeClip, progress);
    }
    renderer.render(scene, camera);
  }

  function setClip(clip, time = performance.now()) {
    if (!rig?.animation.has(clip)) return;
    if (clip === "idle") rig.animation.sample("idle", 0);
    activeClip = clip;
    startTime = time;
    viewport.dataset.clip = clip;
    for (const button of clipButtons) button.setAttribute("aria-pressed", String(button.dataset.clip === clip));
  }

  async function load() {
    retry.hidden = true;
    status.hidden = false;
    statusText.textContent = "Model hazırlanıyor.";
    try {
      rig = await loadSarvenikModel();
      rig.root.traverse((node) => {
        if (node.isMesh) node.castShadow = node.receiveShadow = true;
      });
      bounds = new THREE.Box3().setFromObject(rig.root, true);
      scene.add(rig.root);
      for (const button of clipButtons) button.disabled = !rig.animation.has(button.dataset.clip);
      setClip("idle");
      viewport.dataset.modelSource = rig.source;
      resize();
      if (!context.isContextLost()) status.hidden = true;
      schedule();
    } catch {
      statusText.textContent = "Model henüz açılamadı.";
      retry.hidden = false;
    }
  }

  function move(deltaYaw = 0, deltaPitch = 0, scale = 1) {
    yaw += deltaYaw;
    pitch = THREE.MathUtils.clamp(pitch + deltaPitch, -0.14, 0.52);
    zoom = THREE.MathUtils.clamp(zoom * scale, 0.74, 1.60);
    buildView();
    draw(performance.now());
  }

  retry.addEventListener("click", load);
  for (const button of clipButtons) {
    button.addEventListener("click", () => {
      setClip(button.dataset.clip);
      draw(performance.now());
    });
  }

  const cameraActions = {
    left: () => move(-0.39), right: () => move(0.39),
    in: () => move(0, 0, 1.17), out: () => move(0, 0, 1 / 1.17),
  };
  document.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", cameraActions[button.dataset.view]);
  });
  viewport.addEventListener("keydown", (event) => {
    const actions = {
      ArrowLeft: cameraActions.left, ArrowRight: cameraActions.right,
      ArrowUp: () => move(0, 0.10), ArrowDown: () => move(0, -0.10),
      "+": cameraActions.in, "=": cameraActions.in, "-": cameraActions.out,
    };
    const action = actions[event.key];
    if (!action || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    action();
  });
  viewport.addEventListener("wheel", (event) => {
    if (!rig || event.ctrlKey) return;
    event.preventDefault();
    move(0, 0, Math.exp(-THREE.MathUtils.clamp(event.deltaY, -170, 170) * 0.002));
  }, { passive: false });
  viewport.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    viewport.setPointerCapture(event.pointerId);
  });
  viewport.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    move((drag.x - event.clientX) * 0.012, (event.clientY - drag.y) * 0.007);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
    viewport.addEventListener(eventName, (event) => {
      if (drag?.id === event.pointerId) drag = null;
    });
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    status.hidden = false;
    statusText.textContent = "3B görünüm geri yükleniyor.";
    cancelAnimationFrame(frame);
    frame = 0;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lighting.environment.dispose();
    lighting.key.shadow.dispose();
    scene.remove(...scene.children.filter((child) => child.isLight));
    lighting = addStudioLighting(renderer, scene);
    if (rig) status.hidden = true;
    resize();
    schedule();
  });
  reduce.addEventListener("change", () => { draw(performance.now()); schedule(); });
  document.addEventListener("visibilitychange", schedule);
  new ResizeObserver(resize).observe(viewport);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) draw(performance.now());
    schedule();
  }).observe(viewport);
  load();
}

function addStudioLighting(renderer, scene) {
  const lighting = addStageLighting(renderer, scene);
  const { key } = lighting;
  key.position.set(-1.45, 6.8, 2.55);
  key.castShadow = true;
  const resolution = window.matchMedia("(max-width: 52rem)").matches ? 512 : 1024;
  key.shadow.mapSize.set(resolution, resolution);
  Object.assign(key.shadow, { intensity: 0.66, bias: -0.00028, normalBias: 0.018 });
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, bottom: -1.6, top: 2.2, near: 1, far: 11 });
  key.shadow.camera.updateProjectionMatrix();
  return lighting;
}

function makePodium() {
  const podium = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x253149, roughness: 0.75 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb89763, metalness: 0.62, roughness: 0.40 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.03, 1.10, 0.13, 48), stone);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.99, 0.013, 6, 52), brass);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = -0.019;
  base.position.y = -0.08;
  base.receiveShadow = true;
  podium.add(base, rim);
  return podium;
}

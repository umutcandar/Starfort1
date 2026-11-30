import * as THREE from "./vendor/three.module.js";
import { createHeroModel } from "./hero-geometry.mjs";
import { loadSarvenikModel } from "./hero-models.mjs";
import { addStageLighting } from "./scene-light.mjs";

const colors = { knight: 0x9de8ba, mage: 0xa0efff, archer: 0xffcd84 };
const stopMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const smooth = (start, end, value) => THREE.MathUtils.smoothstep(value, start, end);

export function createHeroScene() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true, antialias: true, powerPreference: "default",
  });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "hero-webgl";

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 32);
  let lighting = addStageLighting(renderer, scene);

  const podium = makePodium();
  const shadow = makeShadow();
  const effects = makeEffects();
  scene.add(podium, shadow, effects.group);

  const models = new Map();
  const resizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver((entries) => {
    const entry = entries.find((item) => item.target === host);
    if (!entry) return;
    visible = entry.isIntersecting;
    schedule();
  });
  const pointerOptions = { passive: true };
  let host = null;
  let options = null;
  let classId = null;
  let model = null;
  let ready = false;
  let visible = true;
  let animation = null;
  let lastFrame = 0;
  let frame = 0;
  let angle = -0.2;
  let targetAngle = angle;
  let drag = null;
  let idleStart = 0;
  let sarvenikRequest;

  function attach(nextHost, nextOptions) {
    if (!nextHost) {
      detach();
      return;
    }
    const switchMode = options?.mode !== nextOptions.mode;
    const switchHero = classId !== nextOptions.classId;
    if (host !== nextHost) {
      if (host) releaseHost();
      host = nextHost;
      visible = true;
      host.append(canvas);
      resizeObserver.observe(host);
      visibilityObserver.observe(host);
      if (nextOptions.mode === "profile") {
        host.addEventListener("pointerdown", pointerDown, pointerOptions);
        host.addEventListener("pointermove", pointerMove, pointerOptions);
        host.addEventListener("pointerup", pointerUp, pointerOptions);
        host.addEventListener("pointercancel", pointerUp, pointerOptions);
        host.addEventListener("lostpointercapture", pointerUp, pointerOptions);
      }
    }
    options = nextOptions;
    if (switchHero) changeModel(nextOptions.classId);
    if (switchMode || switchHero) {
      angle = options.mode === "battle" ? 0.82 : -0.14;
      targetAngle = angle;
      animation = null;
    }
    podium.visible = options.mode === "profile";
    if (nextOptions.skill) play(nextOptions.skill);
    resize();
    schedule();
  }

  function changeModel(nextClass) {
    classId = nextClass;
    if (model) {
      model.animation?.stop();
      scene.remove(model.root);
    }
    if (!models.has(classId)) {
      models.set(classId, prepareModel(createHeroModel(classId)));
    }
    model = models.get(classId);
    scene.add(model.root);
    idleStart = performance.now();
    effects.material.color.setHex(colors[classId]);
    if (classId === "knight") requestSarvenik();
  }

  function prepareModel(rig) {
    rig.rest = new Map([rig.root, rig.head, rig.torso, rig.armL, rig.armR, rig.legL, rig.legR, rig.weapon, rig.aura]
      .filter(Boolean).map((joint) => [joint, { rotation: joint.rotation.clone(), position: joint.position.clone() }]));
    rig.bounds = new THREE.Box3().setFromObject(rig.root, true);
    return rig;
  }

  function requestSarvenik() {
    sarvenikRequest ??= loadSarvenikModel().then((asset) => {
      const rig = prepareModel(asset);
      models.set("knight", rig);
      if (!host || classId !== "knight") return;
      scene.remove(model.root);
      model = rig;
      scene.add(model.root);
      idleStart = performance.now();
      resize();
      schedule();
    }).catch(() => {
      // Keep the procedural knight visible if the authored model cannot be loaded.
    });
  }

  function releaseHost() {
    resizeObserver.unobserve(host);
    visibilityObserver.unobserve(host);
    host.removeEventListener("pointerdown", pointerDown, pointerOptions);
    host.removeEventListener("pointermove", pointerMove, pointerOptions);
    host.removeEventListener("pointerup", pointerUp, pointerOptions);
    host.removeEventListener("pointercancel", pointerUp, pointerOptions);
    host.removeEventListener("lostpointercapture", pointerUp, pointerOptions);
    delete host.dataset.modelReady;
    delete host.dataset.modelSource;
    delete host.dataset.modelMotion;
    const actions = host.parentElement?.querySelector(".figure-controls");
    if (actions) actions.hidden = true;
    ready = false;
    drag = null;
  }

  function detach() {
    if (!host) return;
    releaseHost();
    host = null;
    options = null;
    classId = null;
    canvas.remove();
    cancelAnimationFrame(frame);
    frame = 0;
    animation = null;
    if (model) {
      model.animation?.stop();
      scene.remove(model.root);
      model = null;
    }
  }

  function resize() {
    if (!host || !model) return;
    const width = Math.round(host.clientWidth);
    const height = Math.round(host.clientHeight);
    if (!width || !height) return;
    const aspect = width / height;
    const { min, max } = model.bounds;
    const battle = options.mode === "battle";
    const middleY = (min.y + max.y) / 2;
    const reach = Math.max(max.x - min.x, max.z - min.z);
    const view = Math.max(max.y - min.y + (battle ? 0.42 : 0.35), (reach + (battle ? 0.17 : 0.22)) / aspect);
    camera.left = -view * aspect / 2;
    camera.right = view * aspect / 2;
    camera.top = view / 2;
    camera.bottom = -view / 2;
    camera.position.set(battle ? 0 : 1.5, middleY + (battle ? 1.4 : .78), 7.6);
    camera.lookAt(0, middleY - (battle ? 0.08 : 0.06), 0);
    camera.updateProjectionMatrix();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (canvas.width !== Math.floor(width * pixelRatio) || canvas.height !== Math.floor(height * pixelRatio)) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
    }
    render(performance.now());
  }

  function pointerDown(event) {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX };
    host.setPointerCapture(event.pointerId);
  }

  function pointerMove(event) {
    if (drag?.id !== event.pointerId) return;
    rotate((event.clientX - drag.x) * 0.012);
    drag.x = event.clientX;
  }

  function pointerUp(event) {
    if (drag?.id === event.pointerId) drag = null;
  }

  function rotate(amount) {
    if (options?.mode !== "profile") return;
    targetAngle += amount;
    if (stopMotion.matches) {
      angle = targetAngle;
      render(performance.now());
    }
  }

  function play(skill) {
    if (!host || !model) return;
    const action = skill === "guard" ? "guard" : "attack";
    const clipDuration = model.animation?.duration(action) * 1000;
    const duration = clipDuration ? THREE.MathUtils.clamp(clipDuration, 320, 1400) : 640;
    animation = { skill, start: performance.now(), duration: stopMotion.matches ? 260 : duration };
    host.dataset.modelMotion = skill;
    schedule();
  }

  function schedule() {
    if (frame || !host || !visible || renderer.getContext().isContextLost()) return;
    if (animation || !stopMotion.matches || Math.abs(targetAngle - angle) > 0.001) {
      frame = requestAnimationFrame(draw);
    }
  }

  function draw(now) {
    frame = 0;
    if (!host || !visible) return;
    const moving = animation || !stopMotion.matches || Math.abs(targetAngle - angle) > 0.001;
    if (moving && now - lastFrame >= 31 && !document.hidden) render(now);
    schedule();
  }

  function render(now) {
    if (!host || renderer.getContext().isContextLost()) return;
    lastFrame = now;
    const time = stopMotion.matches ? 0 : now / 1000;
    angle += (targetAngle - angle) * 0.24;
    let progress = animation ? Math.max(0, (now - animation.start) / animation.duration) : 1;
    if (progress >= 1 && animation) {
      animation = null;
      delete host.dataset.modelMotion;
      progress = 1;
    }
    const skill = animation?.skill;
    const launch = smooth(0.16, 0.36, progress) * (1 - smooth(0.44, 0.96, progress));
    const windup = smooth(0, 0.16, progress) * (1 - smooth(0.16, 0.36, progress));
    const guard = skill === "guard";
    if (model.animation) {
      const action = skill && !stopMotion.matches && !options.defeated ? (guard ? "guard" : "attack") : "idle";
      const sample = action === "idle" ? Math.max(0, now - idleStart) / 1000 : progress;
      model.animation.sample(action, stopMotion.matches ? 0 : sample);
    }
    poseHero(model, { classId, angle, time, launch, windup, guard, defeated: options.defeated, reduced: stopMotion.matches });
    poseEffects(effects, classId, { skill, time, progress, launch, defeated: options.defeated, angle });
    shadow.position.x = model.root.position.x;
    shadow.scale.setScalar(options.mode === "battle" ? 0.83 : 1.05);
    renderer.render(scene, camera);
    const source = model.source ?? "procedural";
    if (host.dataset.modelSource !== source) host.dataset.modelSource = source;
    if (!ready) {
      ready = true;
      host.dataset.modelReady = "true";
      const actions = host.parentElement?.querySelector(".figure-controls");
      if (actions) actions.hidden = false;
    }
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (!host) return;
    delete host.dataset.modelReady;
    delete host.dataset.modelSource;
    const actions = host.parentElement?.querySelector(".figure-controls");
    if (actions) actions.hidden = true;
    ready = false;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lighting.environment.dispose();
    scene.remove(...scene.children.filter((object) => object.isLight));
    lighting = addStageLighting(renderer, scene);
    resize();
    schedule();
  });
  stopMotion.addEventListener("change", () => {
    render(performance.now());
    schedule();
  });

  return { attach, detach, rotate, play };
}

function makePodium() {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0x252f44, roughness: 0.72 });
  const patina = new THREE.MeshStandardMaterial({ color: 0xc3a66c, metalness: 0.72, roughness: 0.3 });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.97, 0.13, 32), stone);
  plinth.position.y = -0.075;
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.016, 6, 40), patina);
  lip.rotation.x = -Math.PI / 2;
  lip.position.y = -0.007;
  group.add(plinth, lip);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(.7, .006, 4, 48), patina);
  inner.rotation.x = -Math.PI / 2;
  inner.position.y = -.003;
  group.add(inner);
  const runeShape = new THREE.BoxGeometry(.026, .008, .10);
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8;
    const mark = new THREE.Mesh(runeShape, patina);
    mark.position.set(Math.sin(angle) * .79, -.002, Math.cos(angle) * .79);
    mark.rotation.y = angle;
    group.add(mark);
  }
  return group;
}

function makeShadow() {
  const size = 64;
  const source = document.createElement("canvas");
  source.width = source.height = size;
  const ctx = source.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 3, 32, 32, 31);
  gradient.addColorStop(0, "rgba(4,12,10,0.62)");
  gradient.addColorStop(1, "rgba(4,12,10,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.42), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(source), transparent: true, depthWrite: false,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  return mesh;
}

function makeEffects() {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0xd0fff1, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending,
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

function poseHero(model, { classId, angle, time, launch, windup, guard, defeated, reduced }) {
  for (const [joint, rest] of model.rest) {
    joint.position.copy(rest.position);
    joint.rotation.copy(rest.rotation);
  }
  const { root, torso, head, armL, armR, legL, legR, aura } = model;
  root.rotation.y += angle;
  if (defeated) {
    root.rotation.z -= 0.62;
    root.position.y -= 0.54;
    if (head) head.rotation.x += 0.27;
    return;
  }
  const breath = Math.sin(time * 2.25);
  if (aura) aura.rotation.y += time * 0.43;
  if (torso) torso.rotation.z += breath * 0.012;
  if (head) head.rotation.y += breath * 0.027;
  if (reduced) return;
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
  if (classId === "knight" && armL) armL.rotation.x -= launch * 0.85;
  if (classId === "mage" && armR) armR.rotation.z -= launch * 0.44;
  if (classId === "archer" && armL) armL.rotation.x -= windup * 0.56;
  if (legL) legL.rotation.x -= launch * 0.16;
  if (legR) legR.rotation.x += launch * 0.19;
  const step = classId === "knight" ? 0.36 : classId === "archer" ? 0.18 : 0.1;
  root.position.x += Math.sin(angle) * step * launch;
  root.position.z += Math.cos(angle) * step * launch;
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

import * as THREE from "./vendor/three.module.js";
import { createHeroModel } from "./hero-geometry.mjs";
import { loadSarvenikModel } from "./hero-models.mjs";
import { createCreatureModel } from "./creature-geometry.mjs";
import { addStageLighting, groundShadow } from "./scene-light.mjs";

export function createBattleScene() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  canvas.className = "battle-webgl";
  canvas.setAttribute("aria-hidden", "true");
  const scene = new THREE.Scene();
  let lighting = addStageLighting(renderer, scene);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 30);
  const shadow = groundShadow();
  scene.add(shadow);
  const selector = new THREE.Mesh(new THREE.TorusGeometry(.6, .018, 6, 48),
    new THREE.MeshBasicMaterial({ color: 0xf6cc75, transparent: true, opacity: .7 }));
  selector.rotation.x = -Math.PI / 2;
  selector.position.y = .005;
  scene.add(selector);
  const trailMat = new THREE.MeshBasicMaterial({ color: 0xb5d6ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const trail = new THREE.Mesh(new THREE.TorusGeometry(.66, .028, 8, 36, Math.PI * 1.2), trailMat);
  scene.add(trail);
  const models = new Map();
  const posedBounds = new THREE.Box3();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let host, options, fighters = [], frame = 0, visible = true, last = 0, started = 0;
  let renderWidth = 0, renderHeight = 0, renderRatio = 0;
  let idleStart = 0;
  let sarvenikRequest;
  const resizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver((entries) => {
    const entry = entries.find((item) => item.target === host);
    if (entry) { visible = entry.isIntersecting; schedule(); }
  });

  function modelFor(key) {
    if (models.has(key)) return models.get(key);
    const model = key.startsWith("hero:") ? createHeroModel(key.slice(5)) : createCreatureModel(key);
    prepareModel(key, model);
    if (key === "hero:knight") requestSarvenik();
    return model;
  }

  function prepareModel(key, model) {
    model.rest = new Map([model.root, model.torso, model.head, model.armL, model.armR, model.legL, model.legR, model.tail]
      .filter(Boolean).map((joint) => [joint, { position: joint.position.clone(), rotation: joint.rotation.clone() }]));
    const ally = key.startsWith("hero:") || key === "front";
    model.root.rotation.y += ally ? .88 : -.88;
    model.bounds = new THREE.Box3().setFromObject(model.root, true);
    model.root.rotation.copy(model.rest.get(model.root).rotation);
    model.root.visible = false;
    models.set(key, model); scene.add(model.root);
  }

  function requestSarvenik() {
    sarvenikRequest ??= loadSarvenikModel().then((asset) => {
      const prior = models.get("hero:knight");
      if (prior) scene.remove(prior.root);
      prepareModel("hero:knight", asset);
      const hero = fighters.find((fighter) => fighter.id === "hero" && fighter.model === prior);
      if (!host || !hero || options.classId !== "knight") return;
      hero.model = asset;
      idleStart = performance.now();
      render(idleStart);
      schedule();
    }).catch(() => {
      // A missing asset leaves the procedural animation and all battle controls working.
    });
  }

  function attach(nextHost, nextOptions) {
    if (!nextHost) return detach();
    if (!options || options.classId !== nextOptions.classId || options.battle.missionId !== nextOptions.battle.missionId) {
      idleStart = performance.now();
    }
    if (host !== nextHost) {
      if (host) detach();
      host = nextHost; visible = true;
      host.prepend(canvas);
      resizeObserver.observe(host); visibilityObserver.observe(host);
    }
    options = nextOptions;
    fighters = [...host.querySelectorAll("[data-fighter]")].map((element) => {
      const id = element.dataset.fighter;
      const enemy = options.battle.enemies.find((unit) => unit.id === id);
      const hp = id === "hero" ? options.battle.heroHp : id === "front" ? options.battle.frontHp : enemy?.hp ?? 0;
      return { element, id, hp, enemy: Boolean(enemy), model: modelFor(id === "hero" ? `hero:${options.classId}` : id) };
    });
    started = options.strike ? performance.now() : 0;
    resize(); schedule();
  }

  function detach() {
    if (host) {
      resizeObserver.unobserve(host); visibilityObserver.unobserve(host);
      fighters.forEach(({ element, model }) => {
        delete element.dataset.modelReady;
        delete element.dataset.modelSource;
        model.animation?.stop();
      });
      delete host.dataset.battleReady;
    }
    host = null; options = null; fighters = [];
    canvas.remove(); cancelAnimationFrame(frame); frame = 0;
  }

  function resize() {
    if (!host) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;
    if (renderRatio !== ratio) {
      renderer.setPixelRatio(ratio);
      renderRatio = ratio;
    }
    if (renderWidth !== width || renderHeight !== height) {
      renderer.setSize(width, height, false);
      renderWidth = width;
      renderHeight = height;
    }
    // These rectangles share the same DOM layout as the accessible hit targets.
    const bounds = host.getBoundingClientRect();
    for (const fighter of fighters) {
      const box = fighter.element.getBoundingClientRect();
      fighter.rect = { x: box.left - bounds.left - host.clientLeft, y: host.clientHeight - (box.bottom - bounds.top - host.clientTop), width: box.width, height: box.height };
    }
    render(performance.now());
  }

  function schedule() {
    if (frame || !host || !visible || context.isContextLost()) return;
    if (!reduced.matches || (started && performance.now() - started < 1050)) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (!host || !visible) return;
    if (!document.hidden && now - last >= 32) render(now);
    schedule();
  }

  function render(now) {
    if (!host || context.isContextLost()) return;
    last = now;
    renderer.setScissorTest(false); renderer.clear(); renderer.setScissorTest(true);
    const time = reduced.matches ? 0 : now / 1000;
    for (const fighter of fighters) {
      const { model, rect, enemy, id, hp } = fighter;
      if (!rect?.width || !rect.height) continue;
      const { root, head, torso, armL, armR, legL, legR, tail } = model;
      for (const [object, rest] of model.rest) { object.position.copy(rest.position); object.rotation.copy(rest.rotation); }
      root.visible = true;
      root.rotation.y += enemy ? -.88 : .88;
      const progress = started ? (now - started) / 850 : 2;
      const phase = THREE.MathUtils.clamp((progress - (enemy ? .42 : 0)) / .6, 0, 1);
      const action = reduced.matches ? 0 : Math.sin(phase * Math.PI);
      const breath = Math.sin(time * 1.9 + fighter.rect.x * .01);
      const attacking = hp > 0 && options.strike && phase > 0 && phase < 1;
      const authoredAction = model.animation && !reduced.matches && hp > 0 && options.strike && progress < 1;
      if (model.animation) {
        const clip = authoredAction ? (options.strike.skill === "guard" ? "guard" : "attack") : "idle";
        const sample = clip === "idle" ? Math.max(0, now - idleStart) / 1000 : progress;
        model.animation.sample(clip, reduced.matches ? 0 : sample);
      }
      if (hp <= 0) {
        root.rotation.z += enemy ? .48 : -.48;
        root.position.x += enemy ? .22 : -.22;
        root.position.y -= model.beast ? .15 : .24;
        if (head) head.rotation.x += .3;
        if (legL) legL.rotation.x += .35;
      } else {
        if (torso) torso.rotation.x += breath * .009;
        if (head) head.rotation.y += breath * .028;
        if (tail) tail.rotation.y += breath * .14;
        if (attacking && action > 0) {
          const guard = id === "hero" && options.strike.skill === "guard";
          root.position.x += (enemy ? -1 : 1) * action * (guard ? .02 : .16);
          if (torso) torso.rotation.y += action * (guard ? 0 : -.28);
          if (armR) armR.rotation.x -= action * (model.beast ? .48 : 1.05);
          if (armL) armL.rotation.x -= action * (guard ? .82 : .45);
          if (legL) legL.rotation.x -= action * .15;
          if (legR) legR.rotation.x += action * .18;
        }
      }
      const { min, max } = model.bounds;
      const middleX = (min.x + max.x) / 2;
      const middleY = (Math.min(0, min.y) + max.y) / 2;
      const aspect = rect.width / rect.height;
      const bounds = (attacking && action > .02) || hp <= 0 ? posedBounds.setFromObject(root) : model.bounds;
      const reach = Math.max(bounds.max.x - middleX, middleX - bounds.min.x) * 2;
      const tall = Math.max(bounds.max.y - middleY, middleY - bounds.min.y) * 2;
      const size = Math.max(tall + .22, (reach + (authoredAction ? .34 : .20)) / aspect);
      camera.left = -size * aspect / 2; camera.right = size * aspect / 2;
      camera.top = size / 2; camera.bottom = -size / 2;
      camera.position.set(middleX, middleY + .72, 7);
      camera.lookAt(middleX, middleY - .04, 0); camera.updateProjectionMatrix();
      selector.visible = options.target === id && hp > 0;
      shadow.position.x = root.position.x;
      trail.visible = id === "hero" && hp > 0 && action > .01 && options.strike?.skill !== "guard";
      trail.position.set(.1, middleY, .45);
      trail.rotation.set(0, .8, action * 2 - 1.8);
      trailMat.opacity = action * .75;
      renderer.setViewport(rect.x, rect.y, rect.width, rect.height);
      renderer.setScissor(rect.x, rect.y, rect.width, rect.height);
      renderer.render(scene, camera);
      root.visible = false;
      fighter.element.dataset.modelReady = "true";
      const source = model.source ?? "procedural";
      if (fighter.element.dataset.modelSource !== source) fighter.element.dataset.modelSource = source;
    }
    renderer.setScissorTest(false);
    host.dataset.battleReady = "true";
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    fighters.forEach(({ element }) => {
      delete element.dataset.modelReady;
      delete element.dataset.modelSource;
    });
    if (host) delete host.dataset.battleReady;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    // The PMREM target only lives on the GPU, so Three cannot restore its contents.
    lighting.environment.dispose();
    scene.remove(...scene.children.filter((object) => object.isLight));
    lighting = addStageLighting(renderer, scene);
    resize(); schedule();
  });
  reduced.addEventListener("change", () => { if (host) render(performance.now()); schedule(); });
  return { attach, detach };
}

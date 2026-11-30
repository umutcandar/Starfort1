import * as THREE from "./vendor/three.module.js";

const SARVENIK_URL = new URL("./assets/models/sarvenik.glb", import.meta.url);
const STAGE_HEIGHT = 2.43;
let sarvenikTemplate;

async function readSarvenik() {
  const [{ GLTFLoader }, { clone }] = await Promise.all([
    import("./vendor/addons/loaders/GLTFLoader.js"),
    import("./vendor/addons/utils/SkeletonUtils.js"),
  ]);
  const gltf = await new GLTFLoader().loadAsync(SARVENIK_URL.href);
  let hasMesh = false;
  gltf.scene.traverse((node) => { if (node.isMesh) hasMesh = true; });
  if (!hasMesh) throw new Error("Sarvenik modeli boş.");

  const bounds = new THREE.Box3().setFromObject(gltf.scene, true);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) throw new Error("Sarvenik modelinin ölçüleri geçersiz.");

  const clips = new Map();
  for (const clip of gltf.animations) {
    const label = clip.name.toLowerCase().match(/(?:^|[^a-z])(idle|attack|guard|defeat|walk|hit)(?:[^a-z]|$)/)?.[1];
    if (label && clip.duration > 0 && !clips.has(label)) clips.set(label, clip);
  }
  return { scene: gltf.scene, clone, scale: STAGE_HEIGHT / height, foot: bounds.min.y, clips };
}

function animate(scene, clips) {
  const mixer = new THREE.AnimationMixer(scene);
  let current = null;

  function sample(label, time) {
    const requested = clips.get(label);
    const clip = requested ?? clips.get("idle");
    if (!clip) return;
    if (current?.getClip() !== clip) {
      current?.stop();
      current = mixer.clipAction(clip).reset().play();
      current.paused = true;
    }
    const looping = label === "idle" || !requested;
    current.time = looping ? time % clip.duration : THREE.MathUtils.clamp(time, 0, 1) * clip.duration;
    mixer.update(0);
  }

  return {
    has: (label) => clips.has(label),
    duration: (label) => clips.get(label)?.duration ?? 0,
    sample,
    stop() {
      mixer.stopAllAction();
      current = null;
    },
  };
}

export async function loadSarvenikModel() {
  sarvenikTemplate ??= readSarvenik().catch((error) => {
    sarvenikTemplate = undefined;
    throw error;
  });
  const template = await sarvenikTemplate;
  const scene = template.clone(template.scene);
  const root = new THREE.Group();
  root.name = "Sarvenik";
  const normalized = new THREE.Group();
  normalized.scale.setScalar(template.scale);
  normalized.position.y = -template.foot * template.scale;
  root.add(normalized);
  normalized.add(scene);
  const animation = animate(scene, template.clips);
  animation.sample("idle", 0);
  return { root, animation, source: "blender" };
}

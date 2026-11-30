import * as THREE from "./vendor/three.module.js";

// Procedural stage lighting: ACES tone mapping + sky reflection + key/rim/fill lights.
export function addStageLighting(renderer, scene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const source = document.createElement("canvas");
  source.width = source.height = 256;
  const ctx = source.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, "#adc2df");
  sky.addColorStop(0.5, "#4d5663");
  sky.addColorStop(1, "#171e29");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#fff2d5";
  ctx.fillRect(24, 12, 32, 45);
  ctx.fillStyle = "#a1c2ee";
  ctx.fillRect(172, 16, 12, 58);
  const texture = new THREE.CanvasTexture(source);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromEquirectangular(texture);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.75;
  texture.dispose();
  pmrem.dispose();
  const hemi = new THREE.HemisphereLight(0xd5e3fd, 0x514432, 1.3);
  const key = new THREE.DirectionalLight(0xffe5be, 3.1);
  key.position.set(-3, 5, 4);
  const rim = new THREE.DirectionalLight(0x9abffa, 3.5);
  rim.position.set(3, 3, -4);
  const fill = new THREE.DirectionalLight(0xc4d4f0, 0.7);
  fill.position.set(3, 1, 4);
  scene.add(hemi, key, rim, fill);
  return { environment, key };
}

export function groundShadow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  gradient.addColorStop(0, "#05090fbb");
  gradient.addColorStop(1, "#05090f00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.45), new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.012;
  return mesh;
}

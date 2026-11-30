import * as THREE from "./vendor/three.module.js";
import { createHeroModel } from "./hero-geometry.mjs";

const sphere = new THREE.SphereGeometry(1, 14, 10);
const rock = new THREE.IcosahedronGeometry(1, 1);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
const cone = new THREE.ConeGeometry(1, 1, 8);
const up = new THREE.Vector3(0, 1, 0);

function material(color, metalness = 0, glow = false) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness: metalness ? .46 : .82,
    ...(glow ? { emissive: color, emissiveIntensity: 1.8 } : {}) });
}

function part(parent, geo, mat, pos, size, rotation) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(...pos);
  mesh.scale.set(...size);
  if (rotation) mesh.rotation.set(...rotation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function joint(parent, pos) {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
}

function horn(parent, mat, start, end, radius) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const mesh = part(parent, cone, mat, a.clone().lerp(b, .5).toArray(), [radius, a.distanceTo(b), radius]);
  mesh.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
}

function wolf() {
  const root = new THREE.Group();
  const fur = material(0x4e535f), dark = material(0x242b35), silver = material(0x89949e);
  const bone = material(0xc2b6a5), eye = material(0x9bcbf6, 0, true);
  const torso = joint(root, [0, .96, 0]);
  part(torso, sphere, fur, [0, .1, -.12], [.29, .38, .66]);
  part(torso, sphere, silver, [0, .23, .31], [.36, .47, .36]);
  const head = joint(torso, [0, .45, .53]);
  part(head, sphere, fur, [0, .07, .03], [.24, .25, .28]);
  part(head, sphere, silver, [0, -.02, .26], [.17, .12, .28]);
  part(head, sphere, dark, [0, -.005, .47], [.12, .09, .08]);
  part(head, sphere, dark, [0, -.105, .27], [.14, .025, .22]);
  for (const sign of [-1, 1]) {
    horn(head, fur, [sign * .155, .23, -.04], [sign * .23, .61, -.09], .115);
    part(head, sphere, eye, [sign * .192, .16, .2], [.045, .023, .035]);
    horn(head, bone, [sign * .105, -.09, .34], [sign * .105, -.19, .34], .025);
    for (let i = 0; i < 4; i++) {
      horn(torso, fur, [sign * .22, .27 - i * .15, .36 - i * .08], [sign * (.44 - i * .03), .2 - i * .15, .16 - i * .09], .13);
    }
  }
  const legs = [];
  for (const z of [.4, -.48]) for (const x of [-.22, .22]) {
    const leg = joint(root, [x, .93, z]);
    part(leg, sphere, fur, [0, -.16, -.04], [.13, .27, .13]);
    part(leg, cylinder, silver, [0, -.53, .02], [.064, .48, .065], [.12, 0, 0]);
    part(leg, sphere, dark, [0, -.85, .1], [.1, .1, .19]);
    for (let c = -1; c < 2; c++) horn(leg, bone, [c * .04, -.86, .2], [c * .04, -.88, .3], .018);
    legs.push(leg);
  }
  const tail = joint(torso, [0, .17, -.67]);
  part(tail, sphere, fur, [0, .09, -.31], [.16, .17, .48], [.42, 0, 0]);
  part(tail, sphere, silver, [0, .22, -.59], [.105, .12, .22], [.42, 0, 0]);
  return { root, torso, head, armL: legs[0], armR: legs[1], legL: legs[2], legR: legs[3], tail, beast: true };
}

function golem(kind) {
  const root = new THREE.Group();
  const ancient = kind === "warden", twisted = kind === "wraith";
  const stone = material(ancient ? 0x505b70 : twisted ? 0x454b54 : 0x4d5663);
  const edge = material(ancient ? 0x907b58 : twisted ? 0x848577 : 0x7b8995, ancient ? .5 : .08);
  const jointMat = material(0x18232d), light = material(ancient ? 0xf1ad57 : 0x75b9e3, .2, true);
  const torso = joint(root, [0, 1.32, 0]);
  part(torso, rock, stone, [0, .22, 0], [.6, .64, .36]);
  part(torso, rock, edge, [0, .32, .21], [.42, .43, .19]);
  part(torso, new THREE.OctahedronGeometry(1), light, [0, .35, .39], [.11, .19, .07]);
  const head = joint(torso, [0, .89, 0]);
  part(head, rock, stone, [0, .07, 0], [.24, .31, .22]);
  part(head, rock, edge, [0, -.035, .14], [.23, .12, .16]);
  for (const sign of [-1, 1]) {
    part(head, sphere, light, [sign * .105, .12, .194], [.065, .021, .025]);
    horn(head, edge, [sign * .18, .21, 0], [sign * .36, .57, -.08], .1);
  }
  const arms = [], legs = [];
  for (const sign of [-1, 1]) {
    const arm = joint(torso, [sign * .63, .53, 0]);
    part(arm, rock, edge, [sign * .08, 0, 0], [.32, .3, .32]);
    part(arm, rock, stone, [sign * .08, -.35, 0], [.19, .38, .21]);
    part(arm, sphere, jointMat, [sign * .1, -.62, 0], [.14, .13, .14]);
    part(arm, rock, edge, [sign * .12, -.88, .06], [.27, .3, .3]);
    for (let i = 0; i < 3; i++) {
      part(arm, rock, stone, [sign * (.01 + i * .1), -1.08, .23], [.06, .13, .07]);
      horn(arm, edge, [sign * .13, .12, -.03 - i * .1], [sign * (.39 + i * .06), .42 + i * .1, -.1 - i * .1], .11);
    }
    arms.push(arm);
    const leg = joint(root, [sign * .29, 1.1, 0]);
    part(leg, rock, stone, [0, -.26, 0], [.22, .37, .24]);
    part(leg, sphere, jointMat, [0, -.53, 0], [.14, .12, .14]);
    part(leg, rock, edge, [0, -.73, .03], [.24, .31, .26]);
    part(leg, rock, stone, [0, -.98, .18], [.28, .13, .4]);
    legs.push(leg);
  }
  for (let i = 0; i < 5; i++) {
    const y = .64 - i * .19;
    part(torso, rock, jointMat, [0, y, -.32], [.11, .08, .14]);
    if (twisted) horn(torso, edge, [0, y, -.33], [0, y + .14, -.65], .09);
  }
  if (ancient) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.38, .045, 6, 24, Math.PI * 1.6), edge);
    ring.position.set(0, .26, .08);
    head.add(ring);
  }
  return { root, torso, head, armL: arms[0], armR: arms[1], legL: legs[0], legR: legs[1], beast: true };
}

export function createCreatureModel(kind) {
  if (kind === "wolf") return wolf();
  if (["golem", "wraith", "warden"].includes(kind)) return golem(kind);
  const rig = createHeroModel(kind === "raider" ? "archer" : "knight");
  const cloned = new Map();
  rig.root.traverse((object) => {
    if (!object.isMesh || !object.material?.color) return;
    const original = object.material;
    if (!cloned.has(original)) {
      const copy = original.clone();
      if (kind !== "front") {
        const hsl = {};
        copy.color.getHSL(hsl);
        if (hsl.l < .5 && hsl.s > .13) copy.color.setHSL(.005, Math.min(hsl.s * 1.1, .4), hsl.l * .88);
      } else {
        copy.color.multiplyScalar(.87);
      }
      cloned.set(original, copy);
    }
    object.material = cloned.get(original);
  });
  rig.root.scale.setScalar(kind === "front" ? .94 : 1);
  rig.beast = false;
  return rig;
}

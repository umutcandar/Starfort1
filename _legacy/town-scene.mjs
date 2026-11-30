import * as THREE from "./vendor/three.module.js";

const TAU = 2 * Math.PI;
const clamp = THREE.MathUtils.clamp;
const timeScale = 0.001;

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function canvasTexture(paint, size = 512) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d"), size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function masonry(kind) {
  const slate = kind === "slate";
  const paving = kind === "paving";
  const rows = slate ? 15 : paving ? 13 : 9;
  const columns = slate ? 5 : paving ? 8 : 5;
  const random = randomSource(slate ? 407 : paving ? 311 : 275);
  const texture = canvasTexture((context, size) => {
    const width = size / columns;
    const height = size / rows;
    context.fillStyle = slate ? "#263643" : paving ? "#56564b" : "#787360";
    context.fillRect(0, 0, size, size);
    for (let row = 0; row < rows; row += 1) {
      for (let column = -1; column < columns; column += 1) {
        const offset = random() * 5;
        const left = (column + (row % 2 ? .5 : 0)) * width + 2;
        const top = row * height + 1.4;
        const right = left + width - 4;
        const bottom = top + height - 3;
        const light = (slate ? 31 : paving ? 49 : 64) + random() * (slate ? 13 : 12);
        const hue = slate ? 209 + random() * 15 : 33 + random() * 14;
        const gradient = context.createLinearGradient(left, top, right, bottom);
        gradient.addColorStop(0, `hsl(${hue},${slate ? 23 : 13}%,${light + 5}%)`);
        gradient.addColorStop(.55, `hsl(${hue},${slate ? 23 : 13}%,${light}%)`);
        gradient.addColorStop(1, `hsl(${hue},${slate ? 24 : 10}%,${light - 9}%)`);
        context.beginPath();
        context.moveTo(left + offset, top);
        context.lineTo(right - 1, top + random() * 2);
        context.lineTo(right, bottom - offset);
        context.lineTo(right - offset - 1, bottom);
        context.lineTo(left + 1, bottom - 1);
        context.closePath();
        context.fillStyle = gradient;
        context.fill();
        context.strokeStyle = slate ? "#a7b9c528" : "#f2e7ca55";
        context.lineWidth = slate ? 1 : 1.7;
        context.beginPath();
        context.moveTo(left + offset, top + 2);
        context.lineTo(right - 2, top + 2);
        context.stroke();
      }
    }
    for (let i = 0; i < 17500; i += 1) {
      const alpha = random() * (slate ? .1 : .17);
      context.fillStyle = i % 2 ? `rgba(15,23,19,${alpha})` : `rgba(250,246,229,${alpha})`;
      context.fillRect(random() * size, random() * size, 1 + random() * 3, 1 + random() * 2);
    }
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

function materialSet() {
  const stone = masonry("stone");
  const slate = masonry("slate");
  const pavers = masonry("paving");
  const rough = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .86, ...extra });
  return {
    wall: rough(0xe8dec7, { map: stone, bumpMap: stone, bumpScale: .047 }),
    base: rough(0x979e8e, { map: stone, bumpMap: stone, bumpScale: .065 }),
    trim: rough(0xd4c6aa, { map: stone, bumpMap: stone, bumpScale: .025 }),
    slate: rough(0xa5b5c4, { map: slate, bumpMap: slate, bumpScale: .042 }),
    copper: rough(0x785449, { map: slate, bumpMap: slate, bumpScale: .035 }),
    paving: rough(0xcac0a9, { map: pavers, bumpMap: pavers, bumpScale: .024 }),
    earth: rough(0x45513d),
    wood: rough(0x4c382d),
    oiled: rough(0x715b44),
    dark: rough(0x17212a),
    pane: rough(0xba9d5f, { emissive: 0xe79b32, emissiveIntensity: .32, roughness: .45 }),
    ember: rough(0xffbe6e, { emissive: 0xfc621d, emissiveIntensity: 1.2 }),
    fabric: rough(0x2b5968, { side: THREE.DoubleSide }),
    ochre: rough(0x743c2d, { side: THREE.DoubleSide }),
    gold: rough(0xbb8d4a, { roughness: .44, metalness: .53 }),
    trunk: rough(0x494738),
    pine: rough(0x213d35),
    pineLight: rough(0x3a5340),
    leaf: rough(0x4d6040),
    leafLight: rough(0x6e7448),
    rock: rough(0x6e7366),
  };
}

function meshBuilder(scene, materials) {
  const buckets = new Map();
  const scratch = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const normalTransform = new THREE.Matrix3();
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion();
  const axis = new THREE.Vector3(0, 1, 0);
  const translation = new THREE.Vector3();
  const unit = new THREE.Vector3(1, 1, 1);
  const pickables = [];
  let owner = "";

  function add(source, key, x = 0, y = 0, z = 0, angle = 0, uvScale = [1, 1]) {
    const name = `${owner}:${key}`;
    if (!buckets.has(name)) buckets.set(name, { owner, key, positions: [], normals: [], uvs: [] });
    const { positions, normals, uvs } = buckets.get(name);
    const attributes = source.attributes;
    const index = source.index;
    const count = index ? index.count : attributes.position.count;
    translation.set(x, y, z);
    rotation.setFromAxisAngle(axis, angle);
    matrix.compose(translation, rotation, unit);
    normalTransform.getNormalMatrix(matrix);
    for (let i = 0; i < count; i += 1) {
      const k = index ? index.getX(i) : i;
      scratch.fromBufferAttribute(attributes.position, k).applyMatrix4(matrix);
      normal.fromBufferAttribute(attributes.normal, k).applyMatrix3(normalTransform).normalize();
      positions.push(scratch.x, scratch.y, scratch.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(attributes.uv.getX(k) * uvScale[0], attributes.uv.getY(k) * uvScale[1]);
    }
    source.dispose();
  }

  function box(key, x, bottom, z, width, height, depth, angle = 0) {
    const geometry = new THREE.BoxGeometry(width, height, depth);
    const uv = geometry.attributes.uv;
    const spans = [[depth, height], [depth, height], [width, depth], [width, depth], [width, height], [width, height]];
    for (const [[u, v], face] of spans.map((span, face) => [span, face])) {
      for (let i = face * 4; i < face * 4 + 4; i += 1) {
        uv.setXY(i, uv.getX(i) * u / 3.5, uv.getY(i) * v / 3.5);
      }
    }
    add(geometry, key, x, bottom + height / 2, z, angle);
  }

  function cylinder(key, x, bottom, z, top, foot, height, segments = 12, angle = 0) {
    add(new THREE.CylinderGeometry(top, foot, height, segments), key, x, bottom + height / 2, z, angle, [TAU * foot / 4, height / 3.5]);
  }

  function beam(key, from, to, width, depth = width) {
    const start = new THREE.Vector3(...from);
    const finish = new THREE.Vector3(...to);
    const direction = finish.clone().sub(start);
    const center = start.clone().lerp(finish, .5);
    const geometry = new THREE.BoxGeometry(width, direction.length(), depth);
    const orientation = new THREE.Quaternion().setFromUnitVectors(axis, direction.normalize());
    geometry.applyQuaternion(orientation);
    add(geometry, key, center.x, center.y, center.z);
  }

  function arch(key, x, y, z, width, height, angle = 0) {
    const profile = new THREE.Shape();
    profile.moveTo(-width / 2, 0);
    profile.lineTo(width / 2, 0);
    profile.lineTo(width / 2, height * .65);
    profile.quadraticCurveTo(width / 2, height * .9, 0, height);
    profile.quadraticCurveTo(-width / 2, height * .9, -width / 2, height * .65);
    profile.closePath();
    add(new THREE.ShapeGeometry(profile, 5), key, x, y, z, angle);
  }

  function roof(key, x, bottom, z, width, depth, height) {
    const half = width / 2;
    const side = depth / 2;
    const silhouette = new Float32Array([
      -half, 0, side, half, 0, side, half, height, 0,
      -half, 0, side, half, height, 0, -half, height, 0,
      half, 0, -side, -half, 0, -side, -half, height, 0,
      half, 0, -side, -half, height, 0, half, height, 0,
    ]);
    const slope = Math.hypot(side, height);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(silhouette, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute([
      0, 0, width / 4, 0, width / 4, slope / 4,
      0, 0, width / 4, slope / 4, 0, slope / 4,
      0, 0, width / 4, 0, width / 4, slope / 4,
      0, 0, width / 4, slope / 4, 0, slope / 4,
    ], 2));
    geometry.computeVertexNormals();
    add(geometry, key, x, bottom, z);
    for (const sign of [-1, 1]) {
      const triangle = new THREE.Shape();
      triangle.moveTo(-side, 0);
      triangle.lineTo(side, 0);
      triangle.lineTo(0, height);
      triangle.closePath();
      add(new THREE.ShapeGeometry(triangle), "wood", x + sign * half, bottom, z, sign * Math.PI / 2);
      beam("oiled", [x + sign * half, bottom, z], [x + sign * half, bottom + height, z], .12);
      box("wood", x, bottom - .12, z + side * sign, width + .14, .19, .2);
    }
    box("dark", x, bottom + height - .04, z, width + .15, .17, .14);
  }

  function deck(key, points, y) {
    const shape = new THREE.Shape();
    points.forEach(([x, z], index) => index ? shape.lineTo(x, -z) : shape.moveTo(x, -z));
    shape.closePath();
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2);
    add(geometry, key, 0, y, 0, 0, [.28, .28]);
  }

  function finish() {
    const litWindows = new Map();
    for (const { owner: building, key, positions, normals, uvs } of buckets.values()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      geometry.computeBoundingSphere();
      const material = building && key === "pane" ? materials[key].clone() : materials[key];
      if (building && key === "pane") litWindows.set(building, material);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = !["earth", "paving", "pane", "ember"].includes(key);
      mesh.receiveShadow = true;
      if (building) {
        mesh.userData.building = building;
        pickables.push(mesh);
      }
      scene.add(mesh);
    }
    return litWindows;
  }

  return { add, box, cylinder, beam, arch, roof, deck, finish, pickables, using: (id) => { owner = id; } };
}

function buildTown(scene, materials) {
  const { add, box, cylinder, beam, arch, roof, deck, finish, pickables, using } = meshBuilder(scene, materials);
  const random = randomSource(109);
  const pi = Math.PI;

  function wall(x1, z1, x2, z2, ground, height, thickness = .75, crenels = true) {
    const width = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(z1 - z2, x2 - x1);
    const x = (x1 + x2) / 2;
    const z = (z1 + z2) / 2;
    box("base", x, ground, z, width + .055, height, thickness, angle);
    box("trim", x, ground + height - .16, z, width + .06, .22, thickness + .19, angle);
    if (!crenels) return;
    const count = Math.max(1, Math.round(width / 1.11));
    for (let index = 0; index < count; index += 1) {
      const progress = (index + .5) / count;
      box("wall", THREE.MathUtils.lerp(x1, x2, progress), ground + height, THREE.MathUtils.lerp(z1, z2, progress), .54, .43, thickness + .025, angle);
    }
  }

  function terrace(points, top, bottom, parapet) {
    deck("paving", points, top);
    points.forEach(([x, z], index) => {
      const [endX, endZ] = points[(index + 1) % points.length];
      const gap = index === (points.length === 8 ? 2 : points.length === 7 ? 3 : 2);
      if (gap) return;
      wall(x, z, endX, endZ, bottom, top - bottom + parapet, .66, parapet > 0);
    });
  }

  function stairs(x, z, width, run, low, high) {
    const steps = Math.ceil((high - low) / .22);
    for (let index = 0; index < steps; index += 1) {
      const depth = run / steps;
      const y = THREE.MathUtils.lerp(low, high, (index + 1) / steps);
      box("base", x, low - .12, z + run / 2 - depth * (index + .5), width, y - low + .12, depth + .02);
      box("paving", x, y - .06, z + run / 2 - depth * (index + .5), width + .12, .08, depth + .035);
    }
    for (const sign of [-1, 1]) {
      beam("trim", [x + width / 2 * sign, low + .35, z + run / 2], [x + width / 2 * sign, high + .35, z - run / 2], .21, .36);
      box("wall", x + width / 2 * sign, low, z + run / 2, .38, .59, .38);
    }
  }

  function opening(x, y, z, width, height, angle = 0, lit = true) {
    const acrossX = Math.sin(angle);
    const acrossZ = Math.cos(angle);
    arch("trim", x, y, z, width + .24, height + .19, angle);
    arch("dark", x + .016 * acrossX, y + .08, z + .016 * acrossZ, width, height, angle);
    if (lit) arch("pane", x + .027 * acrossX, y + .19, z + .027 * acrossZ, width * .62, height * .73, angle);
    box("trim", x + .06 * acrossX, y - .08, z + .06 * acrossZ, width + .29, .12, .22, angle);
    if (lit) box("dark", x + .035 * acrossX, y + .16, z + .035 * acrossZ, .05, height * .74, .018, angle);
  }

  function flag(x, bottom, z, width, height, key = "fabric") {
    const profile = new THREE.Shape();
    profile.moveTo(-width / 2, height);
    profile.lineTo(width / 2, height);
    profile.lineTo(width / 2, 0);
    profile.lineTo(0, height * .2);
    profile.lineTo(-width / 2, 0);
    profile.closePath();
    add(new THREE.ShapeGeometry(profile), key, x, bottom, z);
    box("gold", x, bottom + height, z, width + .28, .055, .08);
    box("gold", x, bottom + height * .5, z + .015, width * .24, height * .23, .02, .18);
  }

  function hall(x, y, z, width, depth, height, roofHeight, { key = "slate", floors = 1, gate = true, banner = "" } = {}) {
    box("base", x, y, z, width + .32, .38, depth + .3);
    box("wall", x, y + .22, z, width, height, depth);
    box("trim", x, y + height + .09, z, width + .24, .2, depth + .22);
    roof(key, x, y + height + .29, z, width + .45, depth + .48, roofHeight);
    for (const sign of [-1, 1]) {
      box("base", x + sign * (width / 2 - .22), y, z + depth / 2 + .02, .37, height * .85, .45);
      box("trim", x + sign * (width / 2 - .22), y + height * .85, z + depth / 2 + .02, .46, .18, .5);
      opening(x + sign * width / 2 + sign * .01, y + height * .34, z, .62, 1.08, sign * pi / 2);
    }
    for (let floor = 0; floor < floors; floor += 1) {
      const level = y + .65 + floor * Math.min(2.2, height * .42);
      const count = Math.max(2, Math.floor(width / 1.9));
      for (let i = 0; i < count; i += 1) {
        const location = x - width / 2 + width * ((i + .5) / count);
        if (floor === 0 && gate && Math.abs(location - x) < .9) continue;
        opening(location, level, z + depth / 2 + .01, .51, Math.min(1.28, height / (floors + 1)));
      }
      if (floor > 0) box("trim", x, level - .19, z, width + .14, .12, depth + .13);
    }
    if (gate) opening(x, y + .1, z + depth / 2 + .022, Math.min(width * .3, 1.35), Math.min(height * .76, 2.1), 0, false);
    if (banner) flag(x + width * .35, y + height * .45, z + depth / 2 + .25, .68, 1.58, banner);
  }

  function tower(x, y, z, radius, tall, cap, key = "slate", segments = 12) {
    const rotation = pi / segments;
    cylinder("base", x, y, z, radius, radius * 1.22, .65, segments, rotation);
    cylinder("wall", x, y + .54, z, radius * .92, radius, tall - .68, segments, rotation);
    for (const ribbon of [.28, .65, .9]) {
      cylinder("trim", x, y + tall * ribbon, z, radius * 1.01, radius * 1.02, .18, segments, rotation);
    }
    cylinder("trim", x, y + tall - .24, z, radius * 1.14, radius * .97, .38, segments, rotation);
    cylinder("base", x, y + tall - .05, z, radius * 1.09, radius * 1.08, .2, segments, rotation);
    for (const angle of [-.9, 0, 1.02]) {
      const offset = radius * .94;
      opening(x + offset * Math.sin(angle), y + tall * .68, z + offset * Math.cos(angle), .43, Math.min(1.14, tall * .2), angle);
    }
    if (cap > 0) {
      cylinder(key, x, y + tall, z, .23, radius * 1.24, cap * .73, segments, rotation);
      cylinder(key, x, y + tall + cap * .72, z, .038, .29, cap * .28, segments, rotation);
      cylinder("gold", x, y + tall + cap - .03, z, .035, .082, .29, 7);
    } else {
      for (let i = 0; i < segments; i += 2) {
        const angle = i * TAU / segments;
        box("wall", x + radius * .92 * Math.sin(angle), y + tall + .13, z + radius * .92 * Math.cos(angle), .44, .4, .34, angle);
      }
    }
  }

  const lower = [[-17, -6], [-11, -12], [10, -12], [16, -6], [16, 6], [10, 12], [1, 15], [-11, 13], [-17, 7]];
  terrace(lower, .65, -.72, 0);
  const middle = [[-14, -7], [-9, -10], [10, -10], [14, -4], [13, 3.2], [2, 3.4], [-13, 3.4]];
  terrace(middle, 2.85, .64, .19);
  const upper = [[-3.5, -9], [9, -10], [12, -5], [9, -.7], [5, .35], [-3.2, -.6]];
  terrace(upper, 4.93, 2.85, .19);
  wall(-16, 6.5, -11, 12.85, .45, 2.1);
  wall(-11, 12.85, -.95, 14.35, .45, 2.15);
  wall(2.65, 14.35, 10, 12.15, .45, 2.15);
  wall(10, 12.15, 15.9, 5.95, .45, 2.05);
  wall(15.9, 5.95, 16, -5.7, .45, 1.9);
  wall(-16.8, -4, -16.8, 6.6, .45, 1.93);
  for (const [x, z] of [[-16.8, 6.6], [-11, 12.85], [10, 12.15], [15.9, 5.95]]) tower(x, .58, z, .83, 2.8, .95, "slate", 10);
  for (const x of [-1.16, 2.88]) tower(x, .45, 14.1, .85, 3.3, 1.15, "slate", 10);
  box("base", .87, 2.42, 14.14, 2.84, 1.25, 1.45);
  opening(.87, .76, 14.91, 2.13, 2.32, 0, false);
  box("trim", .87, 3.65, 14.14, 3.22, .19, 1.55);
  for (let i = -2; i <= 2; i += 1) box("wall", .87 + i * .52, 3.82, 14.52, .3, .35, .47);
  stairs(.87, 15.92, 3.32, 2.92, -.58, .67);
  const approach = [[-.84, 17.28], [2.54, 17.28], [5.34, 22], [3.92, 26.3], [1.87, 26.9], [2.2, 22.4]];
  deck("paving", approach, -.48);
  stairs(.87, 4.36, 2.8, 4.52, .68, 2.89);
  stairs(5.45, -.42, 2.45, 3.61, 2.87, 4.98);
  box("trim", .88, .664, 10.2, 2.92, .046, 7.9);
  box("paving", .88, .69, 10.2, 2.67, .059, 7.9);
  box("trim", -2.53, 2.87, .88, 8.6, .055, 2.41);
  box("paving", -2.53, 2.905, .88, 8.51, .044, 2.14);
  for (const x of [-3.9, 4, 13.2]) {
    box("base", x, .671, 9.05, .72, .39, .67);
    box("trim", x, 1.06, 9.05, .89, .16, .82);
  }

  using("keep");
  hall(4.12, 4.95, -5.6, 8.7, 4.8, 4.56, 2.76, { floors: 2, banner: "fabric" });
  hall(4.25, 5.58, -7.13, 5.45, 3.31, 5.65, 2.4, { floors: 2, gate: false });
  tower(4.45, 4.98, -8.7, 1.25, 9.62, 3.75, "slate", 14);
  tower(.03, 4.93, -7.4, 1.09, 6.56, 2.92);
  tower(8.19, 4.93, -7.65, 1.13, 6.88, 2.81);
  tower(.03, 4.95, -3.29, 1.06, 5.84, 2.75);
  tower(8.29, 4.95, -3.22, 1.07, 6.22, 2.39);
  tower(5.65, 4.96, -2.72, .65, 4.15, 1.66, "slate", 10);
  wall(.01, -3.12, 7.13, -3.12, 4.96, 1.5, .47);
  box("trim", 3.08, 5.02, -2.2, 5.65, .27, 2.84);
  box("paving", 3.08, 5.29, -2.2, 5.5, .07, 2.74);
  flag(.08, 8.3, -2.26, .64, 1.65);
  flag(8.28, 8.14, -2.16, .67, 1.72);

  using("reedbeds");
  hall(-9.21, 2.85, -2.45, 4.69, 3.56, 3.65, 1.64, { floors: 2, banner: "fabric" });
  hall(-11.4, 2.85, -4.81, 3.1, 2.9, 2.85, 1.29);
  tower(-9.35, 2.85, -5.5, 1.37, 6.72, 0, "slate", 12);
  cylinder("slate", -9.35, 9.63, -5.5, .94, 1.26, .64, 12);
  cylinder("slate", -9.35, 10.25, -5.5, .17, .96, .65, 12);
  cylinder("gold", -9.35, 10.82, -5.5, .1, .5, .43, 10);
  box("trim", -9.09, 2.865, -.2, 4.36, .19, .85);
  flag(-10.98, 4.2, -.58, .51, 1.16);

  using("barracks");
  hall(7.52, .67, 6.6, 5.98, 4.45, 2.92, 1.95, { banner: "ochre" });
  hall(11.7, .67, 4.7, 3.59, 3.31, 2.51, 1.51, { gate: false });
  box("paving", 8.22, .661, 10, 6.63, .044, 3.9);
  wall(5.05, 9.15, 5.05, 11.51, .67, .49, .34, false);
  wall(11.45, 8.6, 11.45, 10.4, .67, .53, .34, false);
  for (const x of [5.88, 10.47]) {
    cylinder("wood", x, .68, 9.87, .13, .19, 1.57, 8);
    beam("oiled", [x - .48, 1.88, 9.87], [x + .48, 1.88, 9.87], .12);
    cylinder("ochre", x, 1.15, 9.86, .36, .39, .64, 7);
  }
  for (const x of [9.56, 10.18]) box("wood", x, .67, 8.97, .52, .41, .49);

  using("copperworks");
  hall(-6.9, .67, 7.19, 5.05, 3.87, 2.8, 1.54, { key: "copper", gate: false });
  hall(-10.12, .67, 7.79, 3.01, 2.9, 2.53, 1.11, { key: "copper", gate: false });
  for (const [x, z, height] of [[-8.64, 7.01, 5], [-5.14, 6.56, 5.87]]) {
    box("base", x, .67, z, .95, height - .32, .95);
    box("trim", x, height + .28, z, 1.12, .28, 1.12);
    box("dark", x, height + .55, z, .82, .06, .82);
  }
  opening(-6.9, .72, 9.17, 1.31, 1.96, 0, false);
  arch("ember", -6.9, .83, 9.229, .73, 1.03);
  box("paving", -6.98, .66, 9.72, 5.6, .07, 2.63);
  box("wood", -5.51, .73, 10.05, .52, .52, .53);
  box("dark", -5.51, 1.21, 10.05, .94, .22, .44);
  beam("dark", [-5.76, 1.29, 10.05], [-4.82, 1.6, 10.05], .13);
  for (const x of [-8.18, -9.01, -9.65]) box("oiled", x, .69, 9.68 + random() * .7, .58, .46, .62, random() * .9);

  using("");
  hall(-13.57, .66, 2.69, 3.36, 3.1, 2.42, 1.49);
  hall(-13.48, .66, 6.01, 3.27, 2.4, 2.21, 1.24);
  hall(13.37, .65, .27, 2.95, 3.09, 2.46, 1.34);
  hall(-3.5, .67, 8.48, 2.81, 2.63, 2.31, 1.26);
  for (const [x, z, y] of [[-2.41, 12.14, .69], [3.52, 11.44, .69], [2.9, 5.83, .69], [-5.83, 1.2, 2.89], [8.94, 1.62, 2.89]]) {
    cylinder("dark", x, y, z, .062, .21, 1.59, 7);
    box("ember", x, y + 1.53, z, .17, .26, .17);
    cylinder("dark", x, y + 1.79, z, .035, .17, .2, 6);
  }

  addLandscape(scene, add, cylinder, random);
  const windowMaterials = finish();
  const astrolabe = makeAstrolabe(scene, materials);
  return {
    astrolabe, pickables, windowMaterials,
    markers: {
      keep: new THREE.Vector3(3.1, 15.5, -3.9),
      reedbeds: new THREE.Vector3(-9.4, 13.4, -4.5),
      barracks: new THREE.Vector3(7.3, 5.1, 8.2),
      copperworks: new THREE.Vector3(-6.9, 5.25, 8.1),
    },
  };
}

function addLandscape(scene, add, cylinder, random) {
  function elevation(x, z) {
    const hill = (centerX, centerZ, spread, height) => height * Math.exp(-((x - centerX) ** 2 + (z - centerZ) ** 2) / (spread ** 2));
    const distance = Math.sqrt((x * .8) ** 2 + z ** 2);
    const plateau = THREE.MathUtils.smoothstep(distance, 13, 27);
    const lumps = Math.sin(x * .28 + z * .23) + .65 * Math.cos(z * .53 - x * .16) + .28 * Math.sin(x * 1.37 + z * .82);
    return -.79 + plateau * lumps * 1.35
      + hill(-21, -37, 13, 14) + hill(3, -48, 17, 20) + hill(25, -32, 13, 12)
      + hill(-35, -10, 14, 6) + hill(41, -12, 17, 7)
      + hill(17, -65, 15, 27) + hill(-37, -62, 16, 23);
  }

  const terrain = new THREE.PlaneGeometry(175, 159, 92, 84);
  terrain.rotateX(-Math.PI / 2);
  terrain.translate(0, 0, -24);
  const vertices = terrain.attributes.position;
  const colors = [];
  const dark = new THREE.Color(0x31483b);
  const grass = new THREE.Color(0x717d53);
  const granite = new THREE.Color(0x879288);
  for (let index = 0; index < vertices.count; index += 1) {
    const x = vertices.getX(index);
    const z = vertices.getZ(index);
    const y = elevation(x, z);
    vertices.setY(index, y);
    const tint = dark.clone().lerp(grass, (1 + Math.sin(x * .25) * Math.cos(z * .21)) / 2 + random() * .15);
    tint.lerp(granite, clamp((y - 1) / 22, 0, .83));
    colors.push(tint.r, tint.g, tint.b);
  }
  terrain.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  terrain.computeVertexNormals();
  const ground = canvasTexture((context, size) => {
    const grain = randomSource(483);
    context.fillStyle = "#e2e1d5";
    context.fillRect(0, 0, size, size);
    for (let i = 0; i < 9500; i += 1) {
      context.fillStyle = i % 3 ? "#45533d26" : "#fff5cf45";
      context.fillRect(grain() * size, grain() * size, 1 + grain() * 4, 1 + grain() * 2);
    }
  }, 256);
  ground.wrapS = ground.wrapT = THREE.RepeatWrapping;
  ground.repeat.set(28, 25);
  const terrainMesh = new THREE.Mesh(terrain, new THREE.MeshStandardMaterial({ map: ground, vertexColors: true, roughness: .98 }));
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  for (let i = 0; i < 300; i += 1) {
    const x = (random() - .5) * 108;
    const z = random() * 86 - 61;
    if ((Math.abs(x) < 18 && z > -14 && z < 15.6) || (x > -2 && x < 6 && z >= 15.5)) continue;
    const y = elevation(x, z);
    const height = 1.4 + random() * 3.9;
    const phase = random() * TAU;
    if (i % 4 === 0) {
      cylinder("trunk", x, y - .07, z, height * .035, height * .06, height * .77, 5);
      for (let part = 0; part < 4; part += 1) {
        const leaf = new THREE.IcosahedronGeometry(height * (.26 + random() * .09), 1);
        leaf.scale(1.23, .8 + random() * .36, .92);
        const spread = part === 0 ? 0 : height * .24;
        add(leaf, part === 1 || part === 3 ? "leafLight" : "leaf", x + Math.sin(part * 2.1) * spread,
          y + height * (.77 + random() * .21), z + Math.cos(part * 2.1) * spread, phase);
      }
      continue;
    }
    cylinder("trunk", x, y - .04, z, height * .025, height * .037, height * .63, 5);
    for (let tier = 0; tier < 4; tier += 1) {
      const bottom = y + height * (.19 + tier * .15);
      const radius = height * (.31 - tier * .053);
      cylinder(tier % 2 === 0 ? "pine" : "pineLight", x, bottom, z, .012, radius, height * (.48 - tier * .044), 8, phase + tier * .6);
    }
  }
  for (let index = 0; index < 115; index += 1) {
    const x = (random() - .5) * 95;
    const z = random() * 73 - 53;
    if (Math.abs(x) < 16.8 && z > -13 && z < 15) continue;
    if (x > -2 && x < 6 && z >= 15.5) continue;
    const scale = .21 + random() * 1.35;
    const geometry = new THREE.DodecahedronGeometry(scale, 0);
    geometry.scale(.7 + random() * 1.2, .38 + random() * .64, .7 + random() * .75);
    add(geometry, "rock", x, elevation(x, z) + scale * .13, z, random() * TAU);
  }
}

function makeAstrolabe(scene, materials) {
  const frame = new THREE.Group();
  frame.position.set(-9.35, 12.05, -5.5);
  const rings = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(.31, 1),
    new THREE.MeshStandardMaterial({ color: 0xbdebe5, emissive: 0x52c8bc, emissiveIntensity: 1.65, roughness: .32 }),
  );
  const glint = new THREE.MeshBasicMaterial({ color: 0xcceee3, transparent: true, opacity: .68 });
  for (let i = 0; i < 3; i += 1) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(1.09 + i * .14, .043, 7, 48), i === 1 ? glint : materials.gold);
    hoop.rotation.set(i * 1.05, .47 + i * 1.02, i * .63);
    rings.add(hoop);
  }
  frame.add(rings, core);
  scene.add(frame);
  return { rings, core };
}

function skyTexture() {
  return canvasTexture((context, size) => {
    const sky = context.createLinearGradient(0, 0, 0, size);
    sky.addColorStop(0, "#7fa1a9");
    sky.addColorStop(.51, "#ced4bf");
    sky.addColorStop(1, "#a3b2a0");
    context.fillStyle = sky;
    context.fillRect(0, 0, size, size);
    const sun = context.createRadialGradient(size * .21, size * .17, size * .02, size * .21, size * .17, size * .54);
    sun.addColorStop(0, "#fff3ccaf");
    sun.addColorStop(1, "#fff3cc00");
    context.fillStyle = sun;
    context.fillRect(0, 0, size, size);
  }, 256);
}

export function createTownScene() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "default" });
  if (!context) return null;
  canvas.className = "town-webgl";
  canvas.setAttribute("aria-hidden", "true");

  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  scene.background = skyTexture();
  scene.fog = new THREE.Fog(0xb8c7bc, 57, 136);
  scene.add(new THREE.HemisphereLight(0xc7e1ec, 0x565747, 2.08));
  const sun = new THREE.DirectionalLight(0xffe3b4, 2.85);
  sun.position.set(-22, 33, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.camera.left = -27;
  sun.shadow.camera.right = 27;
  sun.shadow.camera.top = 26;
  sun.shadow.camera.bottom = -25;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 95;
  sun.shadow.bias = -.00025;
  sun.shadow.normalBias = .029;
  sun.shadow.radius = 2.1;
  scene.add(sun);
  const dusk = new THREE.DirectionalLight(0x91bacd, .62);
  dusk.position.set(13, 10, -19);
  scene.add(dusk);

  const { astrolabe, pickables, windowMaterials, markers } = buildTown(scene, materialSet());
  renderer.shadowMap.needsUpdate = true;
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .05, 165);
  const aim = new THREE.Vector3(.1, 6.85, 0);
  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const point = new THREE.Vector3();
  const stopMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const compact = window.matchMedia("(max-width: 760px), (pointer: coarse)");
  const dimensions = new ResizeObserver(resize);
  const visibility = new IntersectionObserver((entries) => {
    const entry = entries.find((candidate) => candidate.target === host);
    if (entry) {
      onScreen = entry.isIntersecting;
      schedule();
    }
  });
  const projected = new Map();
  let host = null;
  let options = null;
  let drag = null;
  let onScreen = true;
  let frame = 0;
  let lastFrame = 0;
  let azimuth = .48;
  let targetAzimuth = azimuth;
  let elevation = .43;
  let targetElevation = elevation;
  let magnification = 1;
  let targetMagnification = magnification;
  let width = 0;
  let height = 0;

  function attach(nextHost, nextOptions) {
    if (!nextHost) {
      detach();
      return;
    }
    if (host !== nextHost) {
      detach();
      host = nextHost;
      onScreen = true;
      host.append(canvas);
      dimensions.observe(host);
      visibility.observe(host);
      document.addEventListener("visibilitychange", schedule);
      stopMotion.addEventListener("change", schedule);
    }
    options = nextOptions;
    projected.clear();
    for (const [id, material] of windowMaterials) {
      material.emissiveIntensity = .23 + .098 * clamp(options?.levels?.[id] ?? 1, 1, 5);
    }
    resize();
  }

  function detach() {
    if (!host) return;
    dimensions.unobserve(host);
    visibility.unobserve(host);
    document.removeEventListener("visibilitychange", schedule);
    stopMotion.removeEventListener("change", schedule);
    cancelAnimationFrame(frame);
    frame = 0;
    delete host.dataset.worldReady;
    host = null;
    options = null;
    drag = null;
    canvas.remove();
  }

  function resize() {
    if (!host || context.isContextLost()) return;
    width = host.clientWidth;
    height = host.clientHeight;
    if (width < 2 || height < 2) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, compact.matches ? 1.5 : 1.75));
    renderer.setSize(width, height, false);
    draw(performance.now());
    if (!stopMotion.matches) schedule();
  }

  function schedule() {
    if (frame || !host || !onScreen || document.hidden || context.isContextLost() || !width || !height) return;
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    frame = 0;
    if (!host || !onScreen || document.hidden || context.isContextLost()) return;
    if (!compact.matches || now - lastFrame >= 31 || stopMotion.matches) {
      lastFrame = now;
      draw(now);
    }
    if (!stopMotion.matches) schedule();
  }

  function draw(now) {
    const damping = stopMotion.matches ? 1 : .22;
    azimuth += (targetAzimuth - azimuth) * damping;
    elevation += (targetElevation - elevation) * damping;
    magnification += (targetMagnification - magnification) * damping;
    const aspect = width / height;
    const span = Math.max(29.5, 41 / aspect) / magnification;
    camera.left = -span * aspect / 2;
    camera.right = span * aspect / 2;
    camera.top = span / 2;
    camera.bottom = -span / 2;
    camera.position.set(
      aim.x + 46 * Math.sin(azimuth) * Math.cos(elevation),
      aim.y + 46 * Math.sin(elevation),
      aim.z + 46 * Math.cos(azimuth) * Math.cos(elevation),
    );
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (!stopMotion.matches) {
      astrolabe.rings.rotation.y = now * timeScale * .38;
      astrolabe.core.rotation.set(now * timeScale * .23, now * timeScale * .53, .6);
    }
    renderer.render(scene, camera);
    host.dataset.worldReady = "true";
    if (options?.onProject) {
      for (const [id, target] of Object.entries(markers)) {
        point.copy(target).project(camera);
        const x = Math.round((point.x + 1) * 500) / 10;
        const y = Math.round((1 - point.y) * 500) / 10;
        const previous = projected.get(id);
        if (previous?.x === x && previous.y === y) continue;
        const next = { x, y };
        projected.set(id, next);
        options.onProject(id, next);
      }
    }
  }

  function rotate(amount) {
    if (!Number.isFinite(amount)) return;
    targetAzimuth = clamp(targetAzimuth + amount, -.27, 1.08);
    schedule();
  }

  function zoom(amount) {
    if (!Number.isFinite(amount)) return;
    targetMagnification = clamp(targetMagnification + amount, .81, 1.28);
    schedule();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    if (!drag.moved) {
      drag.moved = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5;
      if (!drag.moved) return;
      canvas.setPointerCapture(event.pointerId);
    }
    rotate((drag.x - event.clientX) * .007);
    targetElevation = clamp(targetElevation + (event.clientY - drag.y) * .0036, .35, .77);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId) return;
    const moved = drag.moved;
    drag = null;
    if (moved || !options?.onSelect) return;
    const rect = canvas.getBoundingClientRect();
    cursor.set((event.clientX - rect.left) * 2 / rect.width - 1, 1 - (event.clientY - rect.top) * 2 / rect.height);
    raycaster.setFromCamera(cursor, camera);
    const first = raycaster.intersectObjects(pickables, false)[0];
    if (first) options.onSelect(first.object.userData.building);
  });
  for (const event of ["pointercancel", "lostpointercapture", "pointerleave"]) {
    canvas.addEventListener(event, () => { if (event !== "pointerleave" || !drag?.moved) drag = null; });
  }
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (host) delete host.dataset.worldReady;
    cancelAnimationFrame(frame);
    frame = 0;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    renderer.shadowMap.needsUpdate = true;
    resize();
  });

  return { attach, detach, rotate, zoom };
}

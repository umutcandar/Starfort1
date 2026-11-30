import * as THREE from "../vendor/three.module.js";

const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const PRIMITIVES = {
  round: new THREE.SphereGeometry(1, 12, 9),
  facet: new THREE.IcosahedronGeometry(1, 1),
  block: new THREE.BoxGeometry(1, 1, 1),
  shaft: new THREE.CylinderGeometry(1, 1, 1, 10),
};

const COSTUMES = {
  knight: {
    name: "Sarvenik",
    body: "#2d3e53", cloth: "#485e76", shadow: "#1b293e", armor: "#889aab",
    edge: "#d1d6cb", metal: "#c7a16d", hide: "#44342a", wrap: "#a18b67",
    skin: "#966046", skinDark: "#704531", hair: "#292823", hairLight: "#4c4a3d",
    eye: "#78694f", accent: "#a4c5a1",
    width: 1.04,
  },
  mage: {
    name: "Liyersa",
    body: "#222c4a", cloth: "#455678", shadow: "#19243c", armor: "#7285a9",
    edge: "#d6d1ba", metal: "#c5a973", hide: "#45352e", wrap: "#ada8a2",
    skin: "#bc8869", skinDark: "#93634d", hair: "#272323", hairLight: "#493a32",
    eye: "#567d75", accent: "#99c8ff",
    width: 0.89,
  },
  archer: {
    name: "Nemikay",
    body: "#353640", cloth: "#625661", shadow: "#2b2838", armor: "#6b676f",
    edge: "#c8b7a2", metal: "#c18c56", hide: "#543c34", wrap: "#a69176",
    skin: "#a46d51", skinDark: "#754937", hair: "#211e24", hairLight: "#3f3539",
    eye: "#7e805a", accent: "#e1a057",
    width: 0.94,
  },
};

const materials = new Map();
let steelMaps;

function steelSurfaceMaps() {
  if (steelMaps) return steelMaps;
  const size = 64;
  const byte = (number) => Math.round(255 * THREE.MathUtils.clamp(number, 0, 1));
  const relief = (x, y) =>
    0.19 * Math.sin((2 * x + 13 * y) * TAU / size) +
    0.11 * Math.sin((5 * x - 17 * y) * TAU / size) +
    0.08 * Math.cos((19 * x + 3 * y) * TAU / size);
  const normal = new Uint8Array(size * size * 4);
  const roughness = new Uint8Array(normal.length);
  const direction = new THREE.Vector3();
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      direction.set(relief(x - 1, y) - relief(x + 1, y), relief(x, y - 1) - relief(x, y + 1), 2.9).normalize();
      normal.set([byte(direction.x * 0.5 + 0.5), byte(direction.y * 0.5 + 0.5), byte(direction.z * 0.5 + 0.5), 255], offset);
      const value = byte(0.88 + relief(x, y) * 0.22);
      roughness.set([value, value, value, 255], offset);
    }
  }
  const finishTexture = (pixels) => {
    const texture = new THREE.DataTexture(pixels, size, size);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  };
  steelMaps = { normalMap: finishTexture(normal), roughnessMap: finishTexture(roughness) };
  return steelMaps;
}

function finish(color, surface = "cloth") {
  const key = `${color}/${surface}`;
  if (materials.has(key)) return materials.get(key);
  const options = { color, roughness: 0.86 };
  if (surface === "metal") {
    Object.assign(options, steelSurfaceMaps(), { normalScale: new THREE.Vector2(0.40, 0.40), roughness: 0.58, metalness: 0.59 });
  }
  if (surface === "polished") {
    Object.assign(options, steelSurfaceMaps(), { normalScale: new THREE.Vector2(0.26, 0.26), roughness: 0.40, metalness: 0.65 });
  }
  if (surface === "mantle") options.side = THREE.DoubleSide;
  if (surface === "arc") {
    Object.assign(options, { roughness: 0.32, metalness: 0.12, emissive: color, emissiveIntensity: 0.33 });
  }
  if (surface === "aura") {
    Object.assign(options, {
      transparent: true, opacity: 0.43, depthWrite: false,
      emissive: color, emissiveIntensity: 0.42,
    });
  }
  const material = new THREE.MeshStandardMaterial(options);
  materials.set(key, material);
  return material;
}

function group(parent, name, x = 0, y = 0, z = 0) {
  const object = new THREE.Group();
  object.name = name;
  object.position.set(x, y, z);
  if (parent) parent.add(object);
  return object;
}

function part(parent, geometry, color, at, scale = [1, 1, 1], surface = "cloth") {
  const mesh = new THREE.Mesh(geometry, finish(color, surface));
  mesh.position.set(...at);
  mesh.scale.set(...scale);
  mesh.castShadow = surface !== "aura";
  mesh.receiveShadow = surface !== "aura";
  parent.add(mesh);
  return mesh;
}

function shape(parent, kind, color, at, scale, surface) {
  return part(parent, PRIMITIVES[kind], color, at, scale, surface);
}

function rod(parent, from, to, radius, color, surface, depth = radius) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const length = start.distanceTo(end);
  const center = start.clone().lerp(end, 0.5);
  const mesh = shape(parent, "shaft", color, center.toArray(), [radius, length, depth], surface);
  mesh.quaternion.setFromUnitVectors(UP, end.sub(start).normalize());
  return mesh;
}

function line(parent, points, radius, color, surface = "cloth") {
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
  const geometry = new THREE.TubeGeometry(curve, Math.max(8, points.length * 3), radius, 6, false);
  return part(parent, geometry, color, [0, 0, 0], undefined, surface);
}

function torus(parent, at, major, minor, color, surface, scale = [1, 1, 1], arc = TAU) {
  return part(parent, new THREE.TorusGeometry(major, minor, 6, 24, arc), color, at, scale, surface);
}

function loft(parent, rings, color, surface = "cloth", segments = 12) {
  const vertices = [];
  const uv = [];
  const indices = [];
  const stride = segments + 1;
  for (const [row, [y, halfWidth, halfDepth, centerZ = 0]] of rings.entries()) {
    for (let side = 0; side < stride; side += 1) {
      const angle = side * TAU / segments;
      vertices.push(Math.sin(angle) * halfWidth, y, centerZ + Math.cos(angle) * halfDepth);
      uv.push(side / segments, row / (rings.length - 1));
    }
  }
  for (let ring = 0; ring < rings.length - 1; ring += 1) {
    for (let side = 0; side < segments; side += 1) {
      const a = ring * stride + side;
      const b = a + 1;
      indices.push(a, b, a + stride, b, b + stride, a + stride);
    }
  }
  const last = (rings.length - 1) * stride;
  for (let side = 1; side < segments - 1; side += 1) {
    indices.push(0, side + 1, side, last, last + side, last + side + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute("normal");
  const seam = new THREE.Vector3();
  for (let row = 0; row < rings.length; row += 1) {
    const left = row * stride;
    const right = left + segments;
    seam.set(normals.getX(left) + normals.getX(right), normals.getY(left) + normals.getY(right), normals.getZ(left) + normals.getZ(right)).normalize();
    normals.setXYZ(left, seam.x, seam.y, seam.z);
    normals.setXYZ(right, seam.x, seam.y, seam.z);
  }
  return part(parent, geometry, color, [0, 0, 0], undefined, surface);
}

function plate(parent, outline, depth, color, at, surface = "cloth", bevel = 0.017) {
  const profile = new THREE.Shape();
  profile.moveTo(...outline[0]);
  for (const point of outline.slice(1)) profile.lineTo(...point);
  profile.closePath();
  const geometry = new THREE.ExtrudeGeometry(profile, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
  });
  return part(parent, geometry, color, at, undefined, surface);
}

function raisedPlate(parent, outline, scale, rise, color, at, surface = "metal") {
  const contour = outline.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(contour)) contour.reverse();
  const vertices = contour.flatMap(({ x, y }) => [x, y, 0]);
  vertices.push(...contour.flatMap(({ x, y }) => [x * scale, y * scale, rise]));
  const uv = contour.flatMap(({ x, y }) => [x, y]);
  uv.push(...contour.flatMap(({ x, y }) => [x * scale, y * scale]));
  const length = contour.length;
  const indices = THREE.ShapeUtils.triangulateShape(contour, []).flat().map((index) => index + length);
  for (let side = 0; side < length; side += 1) {
    const next = (side + 1) % length;
    indices.push(side, next, side + length, next, next + length, side + length);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return part(parent, geometry, color, at, undefined, surface);
}

function studs(parent, positions, radius, color) {
  const mesh = new THREE.InstancedMesh(PRIMITIVES.facet, finish(color, "metal"), positions.length);
  const matrix = new THREE.Matrix4();
  for (const [index, [x, y, z]] of positions.entries()) {
    matrix.makeScale(radius, radius, radius * 0.6);
    matrix.setPosition(x, y, z);
    mesh.setMatrixAt(index, matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function mantle(torso, look, kind) {
  const span = kind === "knight" ? 0.55 : 0.51;
  const tail = kind === "mage" ? -0.98 : kind === "knight" ? -0.71 : -0.54;
  const rows = [
    [0.65, 0.31, -0.13],
    [0.52, span * 0.91, -0.24],
    [0.28, span, -0.30],
    [-0.10, span * 0.96, -0.29],
    [tail * 0.64, span * 0.89, -0.37],
    [tail, span * 0.91, -0.42],
  ];
  const points = [];
  const bottom = [];
  const leftEdge = [];
  const rightEdge = [];
  const indices = [];
  const cols = 9;
  for (const [row, [y, width, z]] of rows.entries()) {
    for (let col = 0; col < cols; col += 1) {
      const t = col / (cols - 1) * 2 - 1;
      const edgeHeight = row === rows.length - 1 ? (0.07 + t * 0.05) * Math.cos(col * 1.95) : 0;
      const asymmetricTail = kind === "archer" ? row * t * 0.068 : 0;
      const point = [
        t * width,
        y + edgeHeight + asymmetricTail,
        z + t * t * 0.13 + Math.cos(col * 2.1) * 0.022,
      ];
      points.push(...point);
      if (col === 0) leftEdge.push(point);
      if (col === cols - 1) rightEdge.push(point);
      if (row === rows.length - 1) bottom.push(point);
      if (row > 0 && col > 0) {
        const i = row * cols + col;
        indices.push(i - cols - 1, i - cols, i, i, i - 1, i - cols - 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  part(torso, geometry, look.shadow, [0, 0, 0], undefined, "mantle");
  for (const hem of [leftEdge, rightEdge, bottom]) line(torso, hem, 0.012, look.wrap);
}

function buildTorso(torso, look, kind) {
  const w = look.width;
  loft(torso, [
    [-0.15, 0.345 * w, 0.175], [0.03, 0.316 * w, 0.177],
    [0.22, 0.27 * w, 0.168], [0.43, 0.368 * w, 0.231, 0.01],
    [0.59, 0.391 * w, 0.20], [0.70, 0.22, 0.142],
  ], look.body);
  mantle(torso, look, kind);
  loft(torso, [
    [0.591, 0.232, 0.175], [0.657, 0.211, 0.163], [0.746, 0.142, 0.125, 0.019],
  ], kind === "mage" ? look.edge : look.cloth);
  shape(torso, "facet", look.metal, [0, 0.657, 0.163], [0.048, 0.04, 0.026], "polished");
  loft(torso, [[0.67, 0.104, 0.109], [0.85, 0.092, 0.089]], look.skin);

  const tunic = [[-0.28, 0], [0.28, 0], [0.26, -0.21], [0.36, -0.41], [0.08, -0.48], [0, -0.35], [-0.10, -0.52], [-0.34, -0.43]];
  plate(torso, tunic, 0.026, look.body, [0, 0.08, 0.132]).rotation.x = -0.13;
  for (const side of [-1, 1]) {
    const flap = [[-0.094, 0], [0.106, 0], [0.117, -0.29], [0.076, -0.49], [-0.090, -0.443]];
    const strip = plate(torso, flap, 0.025, kind === "knight" ? "#b0ada0" : look.cloth, [side * 0.114, 0.083, 0.183]);
    strip.rotation.set(-0.095, side * 0.08, side * 0.06);
    line(strip, [[side * 0.064, -0.07, 0.036], [side * 0.069, -0.22, 0.038], [side * 0.072, -0.39, 0.035]], 0.010, look.metal);
  }
  if (kind === "mage") {
    const mantlePanel = [[-0.11, 0], [0.11, 0], [0.13, -0.55], [0.07, -0.83], [-0.095, -0.74]];
    plate(torso, mantlePanel, 0.027, look.edge, [0.12, 0.14, 0.215]).rotation.x = -0.14;
    plate(torso, mantlePanel, 0.026, look.cloth, [-0.15, 0.14, 0.205]).rotation.x = -0.07;
  }

  if (kind === "knight") {
    for (const [row, y] of [0.194, 0.263, 0.33].entries()) {
      const width = 0.25 + row * 0.028;
      const lame = [[-width, 0.056], [0, 0.020], [width, 0.056], [width - 0.013, -0.031], [0, -0.069], [-width + 0.013, -0.031]];
      raisedPlate(torso, lame, 0.88, 0.042, row === 1 ? look.armor : "#677a8d", [0, y, 0.175 + row * 0.015]);
      studs(torso, [[-width * 0.76, y - 0.008, 0.219 + row * 0.015], [width * 0.76, y - 0.008, 0.219 + row * 0.015]],
        0.017, look.metal);
    }
    const breast = [[-0.338, 0.123], [-0.203, 0.159], [0, 0.105], [0.203, 0.159], [0.338, 0.123],
      [0.331, -0.011], [0.268, -0.103], [0, -0.164], [-0.268, -0.103], [-0.331, -0.011]];
    raisedPlate(torso, breast, 0.82, 0.084, look.armor, [0, 0.443, 0.183], "polished");
    for (const side of [-1, 1]) {
      line(torso, [[side * 0.287, 0.539, 0.239], [side * 0.194, 0.522, 0.275], [side * 0.093, 0.482, 0.279]],
        0.010, look.edge, "polished");
    }
    plate(torso, [[0, 0.081], [0.069, 0.016], [0.059, -0.047], [0, -0.076], [-0.059, -0.047], [-0.069, 0.016]],
      0.023, look.metal, [0, 0.429, 0.273], "polished", 0.009);
    shape(torso, "facet", look.accent, [0, 0.429, 0.311], [0.034, 0.05, 0.026], "arc");
  } else {
    const slope = kind === "archer" ? -1 : 1;
    const harness = [
      [-0.30 * slope, 0.53, 0.178],
      [-0.21 * slope, 0.45, 0.244],
      [0.07 * slope, 0.28, 0.251],
      [0.28 * slope, 0.13, 0.198],
    ];
    line(torso, harness, 0.045, look.hide);
    const trim = harness.map(([x, y, z]) => [x + 0.033 * slope, y + 0.029, z + 0.032]);
    line(torso, trim, 0.013, look.wrap);
    const clasp = shape(torso, "block", look.metal, [-0.03 * slope, 0.346, 0.307], [0.14, 0.105, 0.037], "metal");
    clasp.rotation.z = -0.6 * slope;
    if (kind === "mage") {
      const collar = [[-0.28, 0.025], [-0.14, 0.093], [0.009, -0.068], [0.135, 0.093], [0.26, 0.037], [0, -0.185]];
      raisedPlate(torso, collar, 0.91, 0.03, look.edge, [0, 0.588, 0.155]);
      shape(torso, "facet", look.accent, [0, 0.467, 0.212], [0.042, 0.056, 0.038], "arc");
    } else {
      for (const y of [0.44, 0.36, 0.28]) {
        const lace = shape(torso, "block", look.metal, [0.158, y, 0.233], [0.079, 0.013, 0.020], "polished");
        lace.rotation.z = -0.44;
      }
    }
  }

  loft(torso, [[0.075, 0.329 * w, 0.210], [0.155, 0.325 * w, 0.206]], look.hide);
  const buckleShape = [[-0.083, 0.038], [0.064, 0.048], [0.092, 0], [0.066, -0.048], [-0.067, -0.043], [-0.093, -0.003]];
  plate(torso, buckleShape, 0.036, look.metal, [0, 0.119, 0.209], "polished", 0.009);
  shape(torso, "block", look.shadow, [0, 0.119, 0.252], [0.097, 0.048, 0.011]);
  shape(torso, "block", look.metal, [0, 0.119, 0.27], [0.017, 0.062, 0.015], "polished");
  studs(torso, [[-0.131, 0.122, 0.228], [0.131, 0.122, 0.228]], 0.018, look.metal);
  const pouch = group(torso, "Belt pouch", -0.29 * w, 0.069, 0.128);
  pouch.rotation.z = -0.18;
  shape(pouch, "round", look.hide, [0, -0.089, 0], [0.116, 0.127, 0.088]);
  shape(pouch, "round", look.wrap, [0, -0.032, 0.047], [0.102, 0.037, 0.052]);
  shape(pouch, "facet", look.metal, [0, -0.068, 0.091], [0.024, 0.025, 0.012], "metal");
}

function buildHead(head, look, kind) {
  const width = kind === "knight" ? 1.06 : 0.96;
  loft(head, [
    [0.018, 0.087 * width, 0.100, 0.020], [0.063, 0.135 * width, 0.134, 0.022],
    [0.138, 0.166 * width, 0.150, 0.018], [0.224, 0.178 * width, 0.151, 0.012],
    [0.322, 0.178 * width, 0.148, 0.004], [0.39, 0.121 * width, 0.112, -0.014],
  ], look.skin);
  for (const side of [-1, 1]) {
    shape(head, "round", look.skin, [0.175 * width * side, 0.177, -0.002], [0.040, 0.060, 0.030]);
    shape(head, "round", look.skinDark, [0.192 * width * side, 0.176, 0.024], [0.017, 0.034, 0.012]);
    const x = 0.070 * side;
    const lid = shape(head, "round", look.skinDark, [x, 0.235, 0.152], [0.041, 0.017, 0.020]);
    lid.rotation.z = -side * 0.13;
    shape(head, "round", "#c4b9ab", [x, 0.234, 0.168], [0.029, 0.010, 0.010]);
    shape(head, "round", look.eye, [x - 0.003, 0.234, 0.177], [0.011, 0.009, 0.005]);
    shape(head, "round", "#26211f", [x - 0.003, 0.234, 0.181], [0.0055, 0.007, 0.003]);
    const brow = shape(head, "round", look.hair, [x, 0.261, 0.156], [0.045, kind === "knight" ? 0.009 : 0.007, 0.012]);
    brow.rotation.z = side * 0.10;
    shape(head, "round", look.skinDark, [side * 0.025, 0.15, 0.199], [0.013, 0.007, 0.006]);
  }
  shape(head, "round", look.skin, [0, 0.192, 0.165], [0.037, 0.062, 0.045]);
  shape(head, "round", look.skin, [0, 0.162, 0.186], [0.045, 0.023, 0.028]);
  if (kind === "knight") {
    shape(head, "round", look.hairLight, [0, 0.069, 0.103], [0.143, 0.077, 0.073]);
    shape(head, "round", look.hair, [0, 0.119, 0.166], [0.07, 0.017, 0.026]);
    line(head, [[-0.134, 0.155, 0.088], [-0.108, 0.084, 0.142], [-0.056, 0.035, 0.15]], 0.016, look.hairLight);
    line(head, [[0.133, 0.152, 0.088], [0.109, 0.088, 0.141], [0.058, 0.035, 0.151]], 0.016, look.hairLight);
  }
  shape(head, "round", look.skinDark, [0, 0.108, 0.177], [0.056, 0.010, 0.012]);
  shape(head, "round", look.skin, [0, 0.096, 0.177], [0.040, 0.008, 0.010]);

  shape(head, "round", look.hair, [0, 0.309, -0.063], [0.207, 0.184, 0.177]);
  for (const side of [-1, 1]) {
    line(head, [[-0.025, 0.434, 0.104], [side * 0.098, 0.401, 0.129], [side * 0.17, 0.328, 0.107], [side * 0.181, 0.229, 0.051]],
      kind === "archer" ? 0.047 : 0.037, look.hair);
    line(head, [[side * 0.025, 0.453, 0.077], [side * 0.124, 0.423, 0.088], [side * 0.181, 0.342, 0.058]], 0.011, look.hairLight);
  }
  if (kind === "knight") {
    line(head, [[0.02, 0.361, -0.199], [0.035, 0.207, -0.175], [0.069, 0.076, -0.208], [0.032, -0.047, -0.212]], 0.045, look.hair);
    torus(head, [0.053, 0.103, -0.209], 0.044, 0.01, look.wrap, "cloth").rotation.x = Math.PI / 2;
  } else if (kind === "mage") {
    shape(head, "round", look.hair, [0.055, 0.471, -0.135], [0.111, 0.092, 0.116]);
    line(head, [[-0.074, 0.456, -0.107], [0.016, 0.489, -0.07], [0.131, 0.474, -0.146]], 0.021, look.wrap);
    const circlet = [[-0.179, 0.023], [-0.082, 0.004], [0, 0.073], [0.082, 0.004], [0.179, 0.023],
      [0.167, -0.020], [0.076, -0.032], [0, -0.019], [-0.076, -0.032], [-0.167, -0.020]];
    plate(head, circlet, 0.018, look.metal, [0, 0.356, 0.144], "polished", 0.007);
    shape(head, "facet", look.accent, [0, 0.379, 0.166], [0.024, 0.040, 0.019], "arc");
  } else {
    for (const side of [-1, 1]) {
      line(head, [[side * 0.165, 0.337, 0.079], [side * 0.213, 0.247, 0.078], [side * 0.186, 0.179, 0.099], [side * 0.211, 0.099, 0.028], [side * 0.194, 0.031, 0.081]], 0.023, look.hair);
      line(head, [[side * 0.197, 0.314, -0.029], [side * 0.226, 0.221, -0.052], [side * 0.173, 0.118, -0.083], [side * 0.211, 0.02, -0.066]], 0.032, look.hairLight);
    }
    line(head, [[-0.193, 0.308, 0.047], [-0.105, 0.351, 0.152], [0.067, 0.349, 0.169], [0.181, 0.331, 0.092]], 0.013, look.metal);
    shape(head, "round", look.metal, [0.193, 0.132, 0.047], [0.018, 0.027, 0.012], "metal");
  }
}

function buildArm(arm, look, kind, side) {
  const width = kind === "knight" ? 1.14 : 0.94;
  loft(arm, [
    [-0.38, 0.080 * width, 0.088, 0.018], [-0.28, 0.107 * width, 0.102, 0.011],
    [-0.08, 0.125 * width, 0.11], [0.071, 0.12 * width, 0.11],
  ], look.body);
  const pauldrons = kind === "knight" ? 3 : kind === "mage" ? 2 : side === 1 ? 2 : 1;
  const scale = kind === "knight" ? 1 : kind === "mage" ? 0.82 : 0.75;
  loft(arm, [
    [-0.169, 0.140 * width, 0.132], [-0.078, 0.173 * width, 0.145],
    [0.06, 0.151 * width, 0.130], [0.121, 0.075 * width, 0.060, -0.02],
  ], look.cloth);
  for (let row = pauldrons - 1; row >= 0; row -= 1) {
    const y = -row * 0.071;
    const projection = row === 0 ? 0.264 : 0.227 - row * 0.019;
    const contour = [
      [-0.142, 0.049], [-0.056, 0.118], [0.086, 0.092], [projection, 0.052],
      [projection * 0.82, -0.022], [0.092, -0.087], [-0.092, -0.062],
    ].map(([x, height]) => [x * side * scale, height * scale]);
    raisedPlate(arm, contour, 0.81, 0.049, look.armor, [0, y, 0.095 - row * 0.006], row === 0 ? "polished" : "metal");
  }
  line(arm, [[-0.102 * side * scale, 0.057 * scale, 0.133], [-0.040 * side * scale, 0.095 * scale, 0.143],
    [0.088 * side * scale, 0.067 * scale, 0.150], [0.206 * side * scale, 0.041 * scale, 0.127]],
  0.012, look.edge, "polished");
  studs(arm, [[0.106 * side * scale, -0.032, 0.153], [-0.048 * side, -0.026, 0.153]], 0.021, look.metal);
  loft(arm, [
    [-0.684, 0.076, 0.074, 0.108], [-0.60, 0.087, 0.081, 0.095],
    [-0.435, 0.103 * width, 0.094, 0.044], [-0.333, 0.084 * width, 0.083, 0.023],
  ], look.hide);
  const bracer = raisedPlate(arm, [[0, 0.146], [0.091, 0.093], [0.078, -0.019], [0.056, -0.113],
    [0, -0.137], [-0.056, -0.113], [-0.078, -0.019], [-0.091, 0.093]],
  0.78, 0.041, look.armor, [0, -0.519, 0.13], "polished");
  bracer.rotation.x = -0.24;
  line(arm, [[0, -0.416, 0.157], [0, -0.514, 0.179], [0, -0.609, 0.186]], 0.011, look.metal, "polished");
  loft(arm, [[-0.692, 0.07, 0.067, 0.107], [-0.663, 0.073, 0.070, 0.108]], look.metal, "metal");
  shape(arm, "round", look.hide, [0, -0.724, 0.113], [0.068, 0.069, 0.061]);
  shape(arm, "round", kind === "knight" ? look.hide : look.skin, [side * -0.044, -0.713, 0.148], [0.031, 0.038, 0.031]);
}

function buildLeg(leg, look, kind) {
  const width = kind === "knight" ? 1.1 : 0.95;
  loft(leg, [
    [-0.60, 0.103 * width, 0.106, 0.026], [-0.47, 0.132 * width, 0.132, 0.039],
    [-0.24, 0.145 * width, 0.153, 0.016], [0.02, 0.159 * width, 0.153],
  ], look.shadow);
  loft(leg, [
    [-1.0, 0.084 * width, 0.098], [-0.83, 0.094 * width, 0.114],
    [-0.67, 0.117 * width, 0.132, 0.012], [-0.49, 0.126 * width, 0.125, 0.026],
  ], look.hide);
  const greave = [[0, 0.184], [0.102 * width, 0.128], [0.076 * width, -0.119], [0, -0.218],
    [-0.076 * width, -0.119], [-0.102 * width, 0.128]];
  raisedPlate(leg, greave, 0.81, 0.044, kind === "knight" ? look.armor : look.cloth, [0, -0.718, 0.101]);
  line(leg, [[0, -0.60, 0.159], [0, -0.731, 0.154], [0, -0.841, 0.148], [0, -0.88, 0.134]],
    0.009, look.edge, "polished");
  raisedPlate(leg, [[0, 0.121], [0.089 * width, 0.051], [0.081 * width, -0.036], [0, -0.09], [-0.081 * width, -0.036], [-0.089 * width, 0.051]],
    0.73, 0.050, look.armor, [0, -0.489, 0.122], "polished");
  studs(leg, [[-0.048 * width, -0.49, 0.17], [0.048 * width, -0.49, 0.17]], 0.014, look.metal);
  loft(leg, [
    [-1.115, 0.117 * width, 0.162, 0.091], [-1.060, 0.123 * width, 0.175, 0.091],
    [-1.019, 0.111 * width, 0.167, 0.084],
  ], look.shadow);
  loft(leg, [
    [-1.059, 0.117 * width, 0.163, 0.09], [-1.011, 0.108 * width, 0.158, 0.083],
    [-0.959, 0.090 * width, 0.102, 0.023],
  ], look.hide);
  for (const [section, front] of [0.131, 0.184, 0.234].entries()) {
    const half = (0.106 - section * 0.011) * width;
    const plateY = -1.005 - section * 0.016;
    const toe = shape(leg, "round", look.armor, [0, plateY, front], [half, 0.033, 0.048], "metal");
    toe.rotation.x = 0.26;
  }
}

function sarvenikGear(armL, armR, look) {
  const shield = group(armL, "Forged pine shield", 0.094, -0.54, 0.185);
  shield.rotation.set(0.10, -0.33, 0.11);
  const outline = [[-0.309, 0.345], [-0.191, 0.448], [0, 0.412], [0.191, 0.448], [0.309, 0.345],
    [0.326, 0.105], [0.241, -0.275], [0.113, -0.420], [0, -0.509], [-0.113, -0.420], [-0.241, -0.275], [-0.326, 0.105]];
  plate(shield, outline, 0.047, "#313c45", [0, 0, 0], "metal", 0.024);
  raisedPlate(shield, outline, 0.85, 0.067, look.armor, [0, 0, 0.043], "polished");
  const inset = outline.map(([x, y]) => [x * 0.787, y * 0.803]);
  plate(shield, inset, 0.019, "#2f4058", [0, 0, 0.111], "metal", 0.012);
  const binding = outline.map(([x, y]) => [x * 0.925, y * 0.925, 0.08]);
  line(shield, [...binding, binding[0]], 0.014, look.metal, "polished");
  const crest = [[0, 0.368], [0.113, 0.206], [0.073, 0.206], [0.178, 0.065], [0.126, 0.065], [0.205, -0.07],
    [0.052, -0.07], [0.041, -0.235], [-0.04, -0.235], [-0.051, -0.07], [-0.205, -0.07],
    [-0.126, 0.065], [-0.178, 0.065], [-0.073, 0.206], [-0.113, 0.206]];
  raisedPlate(shield, crest.map(([x, y]) => [x * 0.81, y * 0.88]), 0.73, 0.023, "#9eaa9c", [0, 0, 0.135], "polished");
  for (const side of [-1, 1]) {
    line(shield, [[side * 0.26, 0.313, 0.128], [side * 0.24, 0.24, 0.143], [side * 0.27, 0.132, 0.126]],
      0.012, look.metal, "metal");
    line(shield, [[side * 0.242, -0.244, 0.13], [side * 0.172, -0.311, 0.147], [side * 0.089, -0.343, 0.13]],
      0.012, look.metal, "metal");
  }
  studs(shield, binding, 0.026, look.metal);
  shape(shield, "facet", look.metal, [0, 0.10, 0.157], [0.035, 0.046, 0.023], "metal");

  const sword = group(armR, "Forged ridge blade", 0, -0.714, 0.128);
  sword.rotation.set(-0.07, 0.13, -0.40);
  rod(sword, [0, -0.147, 0], [0, 0.135, 0], 0.044, look.hide);
  for (const y of [0.075, 0.017, -0.048]) {
    torus(sword, [0, y, 0], 0.044, 0.007, look.wrap, "cloth").rotation.x = Math.PI / 2;
  }
  shape(sword, "facet", look.metal, [0, 0.151, 0], [0.057, 0.045, 0.045], "polished");
  plate(sword, [[-0.163, -0.029], [-0.111, 0.036], [-0.056, 0.020], [0, 0.045], [0.056, 0.020], [0.111, 0.036],
    [0.163, -0.029], [0.111, -0.060], [0, -0.035], [-0.111, -0.060]],
  0.038, look.metal, [0, -0.118, -0.018], "polished", 0.011);
  const blade = [[-0.079, 0.349], [0.079, 0.349], [0.067, 0.129], [0.053, -0.229],
    [0, -0.393], [-0.053, -0.229], [-0.067, 0.129]];
  plate(sword, blade, 0.012, "#9eacb9", [0, -0.499, -0.007], "polished", 0.009);
  raisedPlate(sword, blade, 0.71, 0.026, "#c2c8c8", [0, -0.499, 0.004], "polished");
  raisedPlate(sword, blade, 0.71, 0.024, "#9aabbb", [0, -0.499, -0.007], "polished").rotation.y = Math.PI;
  line(sword, [[0, -0.19, 0.034], [0, -0.39, 0.032], [0, -0.66, 0.032], [0, -0.755, 0.023]], 0.007, "#73879a", "metal");
  return shield;
}

function liyersaGear(armR, look) {
  const staff = group(armR, "Crescent storm staff", -0.012, -0.715, 0.122);
  staff.rotation.set(0.08, -0.15, 0.41);
  line(staff, [[0.039, -0.99, -0.035], [0.02, -0.45, 0], [0, 0.165, 0], [0.025, 0.805, -0.028], [0, 1.17, 0]], 0.035, look.hide);
  rod(staff, [0.035, -1.009, -0.035], [0.032, -0.857, -0.024], 0.043, look.metal, "metal");
  rod(staff, [0.005, -0.142, 0], [0.005, 0.157, 0], 0.045, look.wrap);
  rod(staff, [0.018, 0.788, -0.024], [0.014, 1.096, -0.008], 0.047, look.metal, "metal");
  const crest = group(staff, "Crescent head", -0.034, 1.185, -0.014);
  crest.rotation.z = 0.13;
  const crescent = [[0.216, 0.240], [0.061, 0.318], [-0.099, 0.279], [-0.220, 0.183], [-0.280, 0.042],
    [-0.268, -0.113], [-0.168, -0.231], [-0.007, -0.268], [0.151, -0.202], [0.238, -0.09], [0.105, -0.136],
    [-0.031, -0.124], [-0.111, -0.054], [-0.14, 0.043], [-0.104, 0.139], [-0.016, 0.207], [0.099, 0.226]];
  plate(crest, crescent, 0.039, look.metal, [0, 0, -0.016], "polished", 0.021);
  line(crest, [[0.102, 0.256, 0.042], [-0.064, 0.241, 0.047], [-0.202, 0.106, 0.047], [-0.184, -0.104, 0.047], [-0.054, -0.205, 0.047], [0.103, -0.183, 0.042]],
    0.018, look.accent, "arc");
  const gem = shape(crest, "facet", look.accent, [0.073, 0.044, 0.013], [0.083, 0.113, 0.072], "arc");
  gem.rotation.y = 0.44;
  for (const [start, end] of [
    [[0.158, 0.247, 0.010], [0.092, 0.162, 0.029]], [[0.092, 0.162, 0.029], [0.138, 0.145, 0.027]],
    [[0.138, 0.145, 0.027], [0.066, 0.035, 0.051]], [[0.102, -0.017, 0.03], [0.149, -0.062, 0.018]],
    [[0.149, -0.062, 0.018], [0.121, -0.087, 0.026]], [[0.121, -0.087, 0.026], [0.203, -0.131, 0.021]],
  ]) rod(crest, start, end, 0.009, "#d0e8ff", "arc");
  torus(crest, [0.073, 0.044, 0.013], 0.142, 0.009, look.accent, "arc", [1.22, 0.86, 1], 4.72).rotation.set(0.66, 0.37, 0.70);
  return staff;
}

function nemikayGear(armL, armR, look) {
  const buckler = group(armL, "Riveted copper buckler", 0.063, -0.479, 0.172);
  buckler.rotation.set(0.13, -0.28, 0.14);
  shape(buckler, "round", look.hide, [0, 0, 0.002], [0.259, 0.254, 0.050]);
  shape(buckler, "round", look.metal, [0, 0, 0.037], [0.245, 0.241, 0.059], "metal");
  shape(buckler, "round", "#815739", [0, 0.005, 0.076], [0.190, 0.181, 0.033], "metal");
  torus(buckler, [0, 0, 0.066], 0.214, 0.017, look.edge, "metal");
  studs(buckler, Array.from({ length: 9 }, (_, i) => [Math.sin(i * TAU / 9) * 0.207, Math.cos(i * TAU / 9) * 0.204, 0.09]), 0.020, look.metal);
  shape(buckler, "facet", look.metal, [0, 0, 0.126], [0.093, 0.091, 0.057], "metal");

  const sling = group(armR, "Cord and fired-clay sling", -0.011, -0.717, 0.13);
  sling.rotation.z = -0.21;
  line(sling, [[-0.017, 0.027, 0.006], [-0.075, -0.11, 0.068], [-0.107, -0.26, 0.114], [-0.19, -0.38, 0.139]], 0.018, look.wrap);
  line(sling, [[0.019, 0.025, 0.035], [0.058, -0.13, 0.112], [0.057, -0.26, 0.186], [-0.067, -0.433, 0.161]], 0.018, look.wrap);
  const cradle = shape(sling, "round", look.hide, [-0.123, -0.415, 0.153], [0.101, 0.059, 0.072]);
  cradle.rotation.z = -0.28;
  shape(sling, "facet", "#afa98d", [-0.125, -0.387, 0.176], [0.051, 0.043, 0.045]);
  studs(sling, [[-0.179, -0.392, 0.188], [-0.071, -0.43, 0.194]], 0.014, look.metal);
  return sling;
}

export function createHeroModel(classId) {
  const kind = Object.hasOwn(COSTUMES, classId) ? classId : "knight";
  const look = COSTUMES[kind];
  const root = group(null, look.name);
  const torso = group(root, "Waist", 0, 1.27);
  const head = group(torso, "Neck", 0, 0.837, 0.008);
  head.scale.set(0.77, 0.73, 0.79);
  const armL = group(torso, "Left shoulder", 0.389 * look.width, 0.57);
  const armR = group(torso, "Right shoulder", -0.389 * look.width, 0.57);
  const legL = group(root, "Left hip", 0.163 * look.width, 1.283, 0.054);
  const legR = group(root, "Right hip", -0.163 * look.width, 1.283, -0.054);
  legL.scale.set(0.93, 1.147, 0.92);
  legR.scale.copy(legL.scale);
  armL.rotation.set(kind === "knight" ? -0.22 : -0.12, 0.025, 0.18);
  armR.rotation.set(-0.16, -0.025, kind === "mage" ? -0.12 : -0.19);
  legL.rotation.set(-0.032, 0.10, 0.045);
  legR.rotation.set(0.025, -0.16, -0.043);

  buildTorso(torso, look, kind);
  buildHead(head, look, kind);
  buildArm(armL, look, kind, 1);
  buildArm(armR, look, kind, -1);
  buildLeg(legL, look, kind);
  buildLeg(legR, look, kind);

  let weapon;
  if (kind === "knight") weapon = sarvenikGear(armL, armR, look);
  if (kind === "mage") weapon = liyersaGear(armR, look);
  if (kind === "archer") weapon = nemikayGear(armL, armR, look);
  const aura = group(root, "Ground sigil", 0, 0.047);
  torus(aura, [0, 0, 0], 0.52, 0.013, look.accent, "aura", [1.04, 0.91, 1], 4.92).rotation.x = -Math.PI / 2;
  torus(aura, [0, -0.004, 0], 0.60, 0.009, look.accent, "aura", [1.02, 0.91, 1], 2.35).rotation.set(-Math.PI / 2, 0, Math.PI * 0.76);
  return { root, torso, head, armL, armR, legL, legR, weapon, aura };
}

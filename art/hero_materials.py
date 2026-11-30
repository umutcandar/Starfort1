"""Original tileable armor textures and glTF-ready Blender materials."""

from pathlib import Path
import struct
import zlib

import bpy
import numpy as np


SIZE = 1024
SEEDS = {
    "steel": 2421,
    "darksteel": 7149,
    "gold": 5343,
    "cloth": 4312,
    "leather": 2562,
    "mail": 9831,
    "glow": 1073,
}
MATERIAL_PROPERTIES = {
    "steel": ("Silvered armor steel", (0.49, 0.55, 0.62), 0.92, 0.36),
    "darksteel": ("Blued armor steel", (0.20, 0.24, 0.29), 0.88, 0.43),
    "gold": ("Aged bronze trim", (0.65, 0.51, 0.33), 0.86, 0.43),
    "cloth": ("Indigo woven cloth", (0.11, 0.16, 0.24), 0.0, 0.77),
    "leather": ("Oiled brown leather", (0.18, 0.12, 0.085), 0.0, 0.67),
    "mail": ("Riveted steel mail", (0.30, 0.34, 0.38), 0.83, 0.47),
    "glow": ("Ice-cyan rune inlay", (0.21, 0.64, 0.73), 0.06, 0.28),
}


def _noise(rng, columns, rows):
    grid = rng.random((rows, columns), dtype=np.float32)
    phase = np.arange(SIZE, dtype=np.float32) / SIZE
    x, y = phase * columns, phase * rows
    left, top = x.astype(np.int32), y.astype(np.int32)
    dx, dy = x - left, y - top
    dx = dx * dx * (3 - 2 * dx)
    dy = (dy * dy * (3 - 2 * dy))[:, None]
    right, bottom = (left + 1) % columns, (top + 1) % rows
    upper = (1 - dx) * grid[np.ix_(top, left)] + dx * grid[np.ix_(top, right)]
    lower = (1 - dx) * grid[np.ix_(bottom, left)] + dx * grid[np.ix_(bottom, right)]
    return ((1 - dy) * upper + dy * lower).astype(np.float32)


def _smooth(value, low, high):
    t = np.clip((value - low) / (high - low), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _tint(color, value):
    return np.asarray(color, dtype=np.float32)[None, None, :] * value[..., None]


def _scratches(rng):
    lines = np.zeros((SIZE, SIZE), dtype=np.float32)
    for index in range(1550):
        length = rng.integers(8, 128) if index % 9 == 0 else rng.integers(3, 35)
        start_x, start_y = rng.uniform(0, SIZE, 2)
        angle = rng.normal(0.27, 0.15) if index % 3 else rng.uniform(-np.pi, np.pi)
        offsets = np.linspace(0, length, length * 2, dtype=np.float32)
        x = np.rint(start_x + offsets * np.cos(angle)).astype(np.int32) % SIZE
        y = np.rint(start_y + offsets * np.sin(angle)).astype(np.int32) % SIZE
        taper = np.sin(np.linspace(0, np.pi, len(offsets))).clip(0, 1)
        strength = taper * rng.uniform(0.16, 0.9)
        np.maximum.at(lines, (y, x), strength)
    return lines


def _metal(rng, key, color, roughness):
    cloudy = _noise(rng, 11, 13)
    mottled = _noise(rng, 36, 38)
    brushed = _noise(rng, 34, 512)
    micro = rng.random((SIZE, SIZE), dtype=np.float32) - 0.5
    wear = _scratches(rng)
    pits = _smooth(_noise(rng, 173, 186), 0.7, 0.99) * _smooth(mottled, 0.37, 0.83)
    density = (0.91 + 0.15 * cloudy + 0.08 * (mottled - 0.5)
               + 0.055 * (brushed - 0.5) + micro * 0.009)

    if key == "gold":
        oxidation = _smooth(cloudy * 0.71 + mottled * 0.29, 0.53, 0.9)
        rgb = _tint(color, density * (1.0 - 0.25 * oxidation))
        rgb += oxidation[..., None] * np.array((0.0, 0.019, 0.023), dtype=np.float32)
        rgb += wear[..., None] * np.array((0.037, 0.035, 0.027), dtype=np.float32)
        rough = roughness + oxidation * 0.15 + pits * 0.06 - wear * 0.04
    else:
        rgb = _tint(color, density - pits * 0.105)
        rgb += (cloudy - 0.48)[..., None] * np.array((0.012, 0.016, 0.024), dtype=np.float32)
        rgb += wear[..., None] * (0.044 if key == "darksteel" else 0.027)
        rough = roughness + 0.11 * (mottled - 0.5) + pits * 0.08 - wear * 0.055

    height = (0.020 * (brushed - 0.5) + 0.011 * (mottled - 0.5)
              - 0.025 * wear - 0.023 * pits + 0.004 * micro)
    return rgb, rough + (brushed - 0.5) * 0.038, height, 8.0


def _cloth(rng, color, roughness):
    phase = np.arange(SIZE, dtype=np.float32) / SIZE
    columns, rows = phase[None, :] * 150, phase[:, None] * 170
    warp = 0.5 - 0.5 * np.cos(columns * 2 * np.pi)
    weft = 0.5 - 0.5 * np.cos(rows * 2 * np.pi)
    over = ((columns.astype(np.int32) + rows.astype(np.int32)) & 1) == 0
    thread = np.where(over, warp * (0.55 + weft * 0.45), weft * (0.55 + warp * 0.45))
    dye = _noise(rng, 11, 8) * 0.75 + _noise(rng, 38, 42) * 0.25
    filament = _noise(rng, 192, 370) - 0.5
    rgb = _tint(color, 0.82 + dye * 0.26 + thread * 0.13 + filament * 0.07)
    rough = roughness + 0.085 * (dye - 0.5) + 0.10 * (0.5 - thread)
    height = thread * 0.044 + filament * 0.013 + _noise(rng, 71, 64) * 0.022
    return rgb, rough, height, 10.0


def _grain_edges(rng):
    count = 94
    phase = np.arange(SIZE, dtype=np.float32) / SIZE * count
    x = phase[None, :] + 0.44 * (_noise(rng, 122, 111) - 0.5)
    y = phase[:, None] + 0.44 * (_noise(rng, 106, 128) - 0.5)
    col, row = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    jitter = rng.uniform(0.18, 0.82, (count, count, 2)).astype(np.float32)
    nearest = np.full((SIZE, SIZE), 9.0, dtype=np.float32)
    second = nearest.copy()
    for horizontal in (-1, 0, 1):
        for vertical in (-1, 0, 1):
            cx, cy = col + horizontal, row + vertical
            delta = jitter[cy % count, cx % count]
            distance = (x - (cx + delta[..., 0])) ** 2 + (y - (cy + delta[..., 1])) ** 2
            second = np.minimum(second, np.maximum(nearest, distance))
            nearest = np.minimum(nearest, distance)
    difference = np.sqrt(second) - np.sqrt(nearest)
    return np.exp(-((difference * 7.5) ** 2)).astype(np.float32)


def _leather(rng, color, roughness):
    wrinkle = _grain_edges(rng)
    dye = _noise(rng, 12, 13) * 0.63 + _noise(rng, 32, 35) * 0.37
    pores = _smooth(_noise(rng, 265, 271), 0.56, 0.99)
    rubbed = _smooth(dye, 0.55, 0.9)
    rgb = _tint(color, 0.82 + dye * 0.29 - wrinkle * 0.105 - pores * 0.055)
    rgb += rubbed[..., None] * np.array((0.027, 0.017, 0.008), dtype=np.float32)
    rough = roughness - rubbed * 0.105 + wrinkle * 0.075 + pores * 0.055
    height = -0.05 * wrinkle - 0.026 * pores + 0.023 * dye
    return rgb, rough, height, 12.0


def _mail(rng, color, roughness):
    phase = np.arange(SIZE, dtype=np.float32) / SIZE
    x, y = phase[None, :] * 20, phase[:, None] * 26
    base_row = np.floor(y)
    selected = np.zeros((SIZE, SIZE), dtype=np.float32)
    silhouette = selected.copy()
    ridge = selected.copy()
    rivets = selected.copy()

    for vertical in (-1, 0, 1):
        row = base_row + vertical
        stagger = np.mod(row, 2) * 0.5
        for horizontal in (-1, 0, 1):
            column = np.floor(x - stagger) + horizontal
            dx = x - column - stagger - 0.5
            dy = (y - row - 0.5) * 0.71
            turn = np.where(np.mod(row + column, 2) == 0, 0.54, -0.54)
            along = dx * np.cos(turn) - dy * np.sin(turn)
            across = dx * np.sin(turn) + dy * np.cos(turn)
            distance = np.sqrt((along / 0.61) ** 2 + (across / 0.405) ** 2)
            cross_section = np.abs(distance - 1.0) / 0.165
            coverage = 1 - _smooth(cross_section, 0.79, 1.08)
            wire = np.sqrt(np.maximum(0, 1 - np.minimum(1, cross_section) ** 2))
            overlap = np.where((dx > 0) == (turn > 0), 0.115, 0.0)
            depth = (0.32 + overlap + wire * 0.53) * coverage
            at_front = depth > selected
            rivet = np.exp(-(((along - 0.445) * 21) ** 2 + ((across - 0.26) * 24) ** 2))
            selected = np.where(at_front, depth, selected)
            silhouette = np.where(at_front, coverage, silhouette)
            ridge = np.where(at_front, wire, ridge)
            rivets = np.where(at_front, rivet * coverage, rivets)

    tone = _noise(rng, 31, 37)
    iron = _tint(color, 0.72 + tone * 0.29 + ridge * 0.20 + rivets * 0.16)
    backing = _tint((0.067, 0.076, 0.085), 0.73 + tone * 0.34)
    rgb = backing + silhouette[..., None] * (iron - backing)
    rough = 0.79 + silhouette * (roughness - 0.79) + (tone - 0.5) * 0.086
    height = selected * 0.27 + rivets * 0.033 + tone * 0.014
    return rgb, rough, height, 8.4


def _glow(rng, color, roughness):
    underglass = _noise(rng, 11, 13) * 0.63 + _noise(rng, 46, 39) * 0.37
    lines = 1 - np.abs(underglass * 2 - 1)
    frost = _smooth(underglass, 0.56, 0.83) * _noise(rng, 151, 133)
    rgb = _tint(color, 0.77 + 0.27 * lines + frost * 0.22)
    rgb += frost[..., None] * np.array((0.12, 0.08, 0.052), dtype=np.float32)
    rough = roughness + (underglass - 0.5) * 0.13
    height = 0.035 * underglass + 0.009 * frost
    return rgb, rough, height, 9.0


def _normal_map(height, strength):
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * (strength / 2)
    dy = (np.roll(height, 1, axis=0) - np.roll(height, -1, axis=0)) * (strength / 2)
    length = np.sqrt(1.0 + dx * dx + dy * dy)
    return np.stack((-dx / length, -dy / length, 1.0 / length), axis=-1) * 0.5 + 0.5


def _maps(key, color, roughness):
    rng = np.random.default_rng(SEEDS[key])
    if key in ("steel", "darksteel", "gold"):
        rgb, rough, height, strength = _metal(rng, key, color, roughness)
    else:
        surface = {"cloth": _cloth, "leather": _leather, "mail": _mail, "glow": _glow}[key]
        rgb, rough, height, strength = surface(rng, color, roughness)
    return {"albedo": rgb, "roughness": rough, "normal": _normal_map(height, strength)}


def _write_png(path, values):
    """Write deterministic RGB or grayscale PNGs with Blender's own dependencies."""
    pixel_data = np.rint(np.clip(values, 0.0, 1.0) * 255).astype(np.uint8)
    channels = 1 if pixel_data.ndim == 2 else 3
    raw = pixel_data.reshape(SIZE, -1)
    horizontal = raw.copy()
    horizontal[:, channels:] -= raw[:, :-channels]
    vertical = raw.copy()
    vertical[1:] -= raw[:-1]
    horizontal_cost = np.abs(horizontal.view(np.int8).astype(np.int16)).sum(axis=1)
    vertical_cost = np.abs(vertical.view(np.int8).astype(np.int16)).sum(axis=1)
    use_vertical = vertical_cost < horizontal_cost
    rows = np.empty((SIZE, 1 + SIZE * channels), dtype=np.uint8)
    rows[:, 0] = np.where(use_vertical, 2, 1)
    rows[:, 1:] = np.where(use_vertical[:, None], vertical, horizontal)
    color_type = 0 if channels == 1 else 2

    def chunk(kind, payload):
        checksum = zlib.crc32(kind + payload) & 0xFFFFFFFF
        return struct.pack(">I", len(payload)) + kind + payload + struct.pack(">I", checksum)

    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, color_type, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
                     + chunk(b"IDAT", zlib.compress(rows.tobytes(), level=6)) + chunk(b"IEND", b""))


def _image_node(nodes, path, label, data, location):
    image = bpy.data.images.load(str(path), check_existing=False)
    if data:
        image.colorspace_settings.name = "Non-Color"
    image.pack()
    node = nodes.new("ShaderNodeTexImage")
    node.label = label
    node.image = image
    node.interpolation = "Linear"
    node.extension = "REPEAT"
    node.location = location
    return node


def make_materials(output_dir):
    """Write and pack the armor PNG maps and return the named Blender materials."""
    destination = Path(output_dir).resolve()
    destination.mkdir(parents=True, exist_ok=True)
    materials = {}

    for key, (name, color, metallic, roughness) in MATERIAL_PROPERTIES.items():
        paths = {}
        for channel, values in _maps(key, color, roughness).items():
            path = destination / f"sarvenik-{key}-{channel}.png"
            _write_png(path, values)
            paths[channel] = path

        material = bpy.data.materials.new(name=f"Sarvenik / {name}")
        material.use_nodes = True
        material.diffuse_color = (*color, 1.0)
        nodes, links = material.node_tree.nodes, material.node_tree.links
        shader = nodes.get("Principled BSDF")
        shader.location = (230, 100)
        nodes.get("Material Output").location = (590, 100)
        shader.inputs["Base Color"].default_value = (*color, 1.0)
        shader.inputs["Metallic"].default_value = metallic
        shader.inputs["Roughness"].default_value = roughness

        albedo = _image_node(nodes, paths["albedo"], "Albedo", False, (-470, 265))
        rough = _image_node(nodes, paths["roughness"], "Roughness", True, (-470, -30))
        normal_image = _image_node(nodes, paths["normal"], "Tangent normal", True, (-470, -325))
        normal = nodes.new("ShaderNodeNormalMap")
        normal.location = (-130, -285)
        normal.space = "TANGENT"
        normal.inputs["Strength"].default_value = 0.84 if key == "cloth" else 1.0

        links.new(albedo.outputs["Color"], shader.inputs["Base Color"])
        links.new(rough.outputs["Color"], shader.inputs["Roughness"])
        links.new(normal_image.outputs["Color"], normal.inputs["Color"])
        links.new(normal.outputs["Normal"], shader.inputs["Normal"])
        if key == "glow":
            links.new(albedo.outputs["Color"], shader.inputs["Emission Color"])
            shader.inputs["Emission Strength"].default_value = 1.2
        materials[key] = material

    return materials

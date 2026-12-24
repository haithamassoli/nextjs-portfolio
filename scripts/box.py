"""The question box of /story/box, in two layers that slips of paper stand between.

blender -b --factory-startup -P scripts/box.py -- <out dir> [samples] [width]

Writes box-back.png (everything) and box-front.png (the outline of the front wall).
"""
import bpy, bmesh, math, sys
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:]
OUT, SAMPLES, WIDTH = ARGS[0], int(ARGS[1]) if len(ARGS) > 1 else 160, int(ARGS[2]) if len(ARGS) > 2 else 1600
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
W, D, H, T = 10.0, 6.0, 5.2, 0.42


def lin(h):
    r = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in r] + [1]


def material(name, color, rough=.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def wood(name, dark, light, along="X", rough=.42):
    m = material(name, dark, rough)
    t = m.node_tree
    b = next(n for n in t.nodes if n.type == "BSDF_PRINCIPLED")
    co, mp, n1, n2 = (t.nodes.new(x) for x in ("ShaderNodeTexCoord", "ShaderNodeMapping", "ShaderNodeTexNoise", "ShaderNodeTexNoise"))
    ramp, mix, bump = t.nodes.new("ShaderNodeValToRGB"), t.nodes.new("ShaderNodeMath"), t.nodes.new("ShaderNodeBump")
    s = [7.0, 7.0, 7.0]
    s["XYZ".index(along)] = .35
    mp.inputs["Scale"].default_value = s
    n1.inputs["Scale"].default_value, n1.inputs["Detail"].default_value, n1.inputs["Distortion"].default_value = 1.1, 6, .6
    n2.inputs["Scale"].default_value, n2.inputs["Detail"].default_value = 6, 3
    mix.operation = "ADD"
    scale = t.nodes.new("ShaderNodeMath")
    scale.operation = "MULTIPLY_ADD"
    scale.inputs[1].default_value, scale.inputs[2].default_value = .35, -.17
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = .34, .68
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = lin(dark), lin(light)
    L = t.links.new
    L(co.outputs["Object"], mp.inputs["Vector"])
    L(mp.outputs["Vector"], n1.inputs["Vector"])
    L(mp.outputs["Vector"], n2.inputs["Vector"])
    L(n2.outputs[0], scale.inputs[0])
    L(n1.outputs[0], mix.inputs[0])
    L(scale.outputs[0], mix.inputs[1])
    L(mix.outputs[0], ramp.inputs["Fac"])
    L(ramp.outputs["Color"], b.inputs["Base Color"])
    L(mix.outputs[0], bump.inputs["Height"])
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = .25, .03
    L(bump.outputs["Normal"], b.inputs["Normal"])
    return m


WALNUT, WALNUT_UP = wood("walnut", "#3a2114", "#6d4226"), wood("walnut-up", "#3a2114", "#6d4226", "Z")
PALE = wood("pale", "#a9733f", "#d3a56a", "X", .4)
DARK = wood("dark", "#1f120b", "#3a2316")
BRASS = material("brass", "#dba44c", .3, 1)
FELT = material("felt", "#2f5d4a", .95)
FRONT = []


def add(name, points, h, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.05, front=False):
    """A flat shape pushed up by h."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in points])
    e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, h), verts=[v for v in e["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    me.materials.append(m)
    o.location, o.rotation_euler = loc, rot
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, 3, "ANGLE"
    for p in me.polygons:
        p.use_smooth = False
    if front:
        FRONT.append(o)
    return o


rect = lambda w, h: [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
disc = lambda r, n=40: [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n)) for i in range(n)]
star = lambda r: [((r if i % 2 == 0 else r * .765) * math.cos(math.pi * i / 8), (r if i % 2 == 0 else r * .765) * math.sin(math.pi * i / 8)) for i in range(16)]
UP = (math.radians(90), 0, 0)  # a shape drawn on the floor, stood up to face the front


def panel(y, front, w=W, h=H, z=0.0, rot=UP, cols=7, rows=3):
    """Stars and crosses let into dark wood, inside a brass line and a frame."""
    def on(name, pts, t, m, x, up, out, b=.03):
        return add(name, pts, t, m, (x, y - out, z + up), rot, b, front)
    on("wall", rect(w, h), T, WALNUT, 0, h / 2, -T, .09)
    iw, ih = w - 1.7, h - 1.7
    on("field", rect(iw + .28, ih + .28), .05, BRASS, 0, h / 2, 0, .02)
    on("ground", rect(iw, ih), .07, DARK, 0, h / 2, 0, .01)
    sx, sy = iw / cols, ih / rows
    r = min(sx, sy) * .5
    for i in range(cols):
        for j in range(rows):
            x, up = (i - (cols - 1) / 2) * sx, h / 2 + (j - (rows - 1) / 2) * sy
            on("star", star(r * .985), .15, PALE, x, up, 0, .03)
            on("ring", star(r * .62), .17, BRASS, x, up, 0, .012)
            on("heart", star(r * .55), .19, WALNUT, x, up, 0, .02)
            on("eye", disc(r * .14, 24), .23, BRASS, x, up, 0, .02)
    for i in range(cols + 1):
        for j in range(rows + 1):
            x, up = (i - cols / 2) * sx, h / 2 + (j - rows / 2) * sy
            if 0 < i < cols and 0 < j < rows:
                on("cross", star(r * .26), .13, BRASS, x, up, 0, .02)


# The box: floor, back, sides, front.
add("floor", rect(W, D), T, WALNUT, (0, 0, 0))
add("lining", rect(W - 2 * T, D - 2 * T), .05, FELT, (0, 0, T), bevel=0)
add("back", rect(W, H), T, WALNUT, (0, D / 2, H / 2), UP, .09)
add("back-lining", rect(W - 2 * T, H - T), .04, FELT, (0, D / 2 - T, H / 2 + .1), UP, 0)
for s in (-1, 1):
    add("side", rect(D - .1, H), T, WALNUT, (s * W / 2 - (T if s > 0 else 0), 0, H / 2), (math.radians(90), 0, math.radians(90)), .09)
panel(-D / 2 + T, True)
y = -D / 2
for z in (.12, H - .12):
    add("edge", rect(W + .16, .2), .12, BRASS, (0, y + .03, z), UP, .04, True)
for sx in (-1, 1):
    for z in (.62, H - .62):
        add("corner", rect(1.1, 1.1), .09, BRASS, (sx * (W / 2 - .5), y + .01, z), UP, .03, True)
        add("nail", disc(.12, 24), .17, BRASS, (sx * (W / 2 - .5), y + .01, z), UP, .05, True)
    for yy in (-D / 2 + .6, D / 2 - .6):
        add("foot", disc(.42), .5, BRASS, (sx * (W / 2 - .7), yy, -.5), bevel=.1)
add("plate", star(.62), .16, BRASS, (0, y + .02, H - .55), UP, .04, True)
add("keyhole", disc(.13, 24), .2, DARK, (0, y + .02, H - .48), UP, 0, True)
add("keyslot", rect(.1, .34), .2, DARK, (0, y + .02, H - .66), UP, 0, True)

# The lid, standing open behind: its inside is felt, with a star.
tilt = math.radians(90 - 14)
hinge = Vector((0, D / 2 + .1, H))
def lid(name, pts, t, m, x, up, out, b=.04):
    o = add(name, pts, t, m, bevel=b)
    o.rotation_euler = (tilt, 0, 0)
    n = Vector((0, -math.sin(tilt), math.cos(tilt)))
    o.location = hinge + Vector((x, 0, 0)) + Vector((0, math.cos(tilt), math.sin(tilt))) * up + n * out
L = 4.3
lid("lid", rect(W, L), .5, WALNUT, 0, L / 2, -.5, .1)
lid("lid-line", rect(W - 1.0, L - 1.0), .04, BRASS, 0, L / 2, 0, .02)
lid("lid-felt", rect(W - 1.2, L - 1.2), .06, FELT, 0, L / 2, 0, 0)
for i, r in ((-1, .55), (0, 1.0), (1, .55)):
    lid("lid-star", star(r), .1, BRASS, i * 2.6, L / 2, 0, .02)
    lid("lid-star2", star(r * .84), .12, FELT, i * 2.6, L / 2, 0, 0)
    lid("lid-star3", star(r * .5), .14, BRASS, i * 2.6, L / 2, 0, .02)

bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -.5))
bpy.context.active_object.is_shadow_catcher = True

# Something warm for the brass on the front to reflect: it faces the floor before the box.
glow = material("glow", "#000000", 1)
g = next(n for n in glow.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
g.inputs["Emission Color"].default_value, g.inputs["Emission Strength"].default_value = (1, .74, .42, 1), 1.5
for x, wide in ((-9, 7), (4, 3), (13, 5)):
    card = add("card", rect(wide, 22), .01, glow, (x, -20, -.46), bevel=0)
    card.visible_camera = card.visible_diffuse = card.visible_shadow = False

w = bpy.data.worlds.new("w")
scene.world = w
w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.55, .7, .85, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = .22
for loc, e, size, color in (((-13, -15, 17), 5200, 5, (1, .82, .58)), ((15, -12, 8), 900, 10, (.7, .85, 1)), ((2, 13, 15), 2200, 6, (1, .86, .66))):
    li = bpy.data.lights.new("l", "AREA")
    li.energy, li.size, li.color = e, size, color
    o = bpy.data.objects.new("l", li)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector((0, 0, 3)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()

cam = bpy.data.cameras.new("c")
cam.lens = 85
c = bpy.data.objects.new("c", cam)
scene.collection.objects.link(c)
scene.camera = c
look = Vector((0, 0, 4.15))
c.location = look + Vector((0, -math.cos(math.radians(17)), math.sin(math.radians(17)))) * 33
c.rotation_euler = (look - c.location).to_track_quat("-Z", "Y").to_euler()

r = scene.render
r.engine = "CYCLES"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons["cycles"].preferences
    p.compute_device_type = "METAL"
    p.get_devices()
    for d in p.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as err:
    print(err)
r.film_transparent = True
r.resolution_x, r.resolution_y = WIDTH, round(WIDTH * .95)
r.image_settings.file_format, r.image_settings.color_mode = "PNG", "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
r.filepath = f"{OUT}/box-back.png"
bpy.ops.render.render(write_still=True)
for o in scene.objects:
    if o.type == "MESH" and o not in FRONT:
        o.visible_camera = False
r.filepath = f"{OUT}/box-front.png"
scene.cycles.samples = 16  # only its outline is used
bpy.ops.render.render(write_still=True)

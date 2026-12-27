# Builds one Monthly Cleanse recipe model in a fresh, empty Blender file.
#
# Usage (Blender 5.3, from the repository root; copies keep the sources untouched):
#   tmp="$(mktemp -d)"
#   cp 3d-source/smoothie-berry.blend "$tmp/glass.blend"
#   cp 3d-source/soup-green.blend "$tmp/bowl.blend"
#   blender -b --factory-startup --python 3d-source/scripts/build_models.py -- <asset> "$PWD" "$tmp/glass.blend" "$tmp/bowl.blend"
# <asset> is the file name without extension, for example broth or juice-apple-sliced.
# It refuses to overwrite an existing .blend or GLB, so build into a fresh
# checkout or move the old files aside first. Shapes are seeded per asset name.
# Bases are appended from scratch copies (never the originals):
#   glass  <- smoothie-berry.blend copy (adapted from "Juice" by Poly by Google, CC BY 3.0)
#   bowl   <- soup-green.blend copy (made for Monthly Cleanse)
# Everything else is built here from primitives. Saves a new .blend and GLB and
# refuses to overwrite existing files.
import bpy, bmesh, sys, os, math, random
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
asset, repo, glass_copy, bowl_copy = args[:4]
OUT_BLEND = os.path.join(repo, '3d-source', asset + '.blend')
OUT_GLB = os.path.join(repo, 'public', 'models', asset + '.glb')
for f in (OUT_BLEND, OUT_GLB):
    if os.path.exists(f): raise SystemExit('refusing to overwrite ' + f)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = random.Random(asset)
MATS = {}

def mat(name, rgb, rough=0.5, alpha=1.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Alpha'].default_value = alpha
    if alpha < 1: m.surface_render_method = 'BLENDED'
    MATS[name] = m; return m

def assign(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o

def prim(kind, name, m, loc=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0), **kw):
    ops = {'cube': bpy.ops.mesh.primitive_cube_add, 'uv': bpy.ops.mesh.primitive_uv_sphere_add,
           'ico': bpy.ops.mesh.primitive_ico_sphere_add, 'cyl': bpy.ops.mesh.primitive_cylinder_add,
           'cone': bpy.ops.mesh.primitive_cone_add, 'torus': bpy.ops.mesh.primitive_torus_add}
    ops[kind](**kw)
    o = bpy.context.active_object; o.name = name
    o.location, o.scale, o.rotation_euler = loc, scale, rot
    if kind in ('uv', 'ico', 'torus'): bpy.ops.object.shade_smooth()
    return assign(o, m)

def append(path, names):
    with bpy.data.libraries.load(path) as (src, dst): dst.objects = names
    for o in dst.objects: scene.collection.objects.link(o)
    return dst.objects

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join(); o = bpy.context.active_object; o.name = name; return o

def drop_half(o, keep_below=True, normal=(0, 0, 1), fill=False):
    """Remove the half of a mesh on the +normal side; optionally close the cut."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=normal,
                                 clear_outer=keep_below, clear_inner=not keep_below)
    if fill: bmesh.ops.holes_fill(bm, edges=[e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    bm.to_mesh(o.data); bm.free()

PORCELAIN = mat('Porcelain', (0.92, 0.92, 0.9), 0.3)

# ---- bases ---------------------------------------------------------------
FILL_Z, R_IN = 0.575, 0.9   # soup bowl inner surface height and radius

def bowl(surface_mat=None):
    b, s = append(bowl_copy, ['Circle', 'Circle.001'])
    b.name, s.name = 'Bowl', 'Surface'
    assign(b, PORCELAIN)
    if surface_mat: assign(s, surface_mat)
    else: bpy.data.objects.remove(s, do_unlink=True)
    return b

def glass(liquid_mat, level=0.80):
    g, l = append(glass_copy, ['Tumbler', 'Smoothie'])
    g.name, l.name = 'Glass', 'Juice'
    bm = bmesh.new(); bm.from_mesh(l.data)
    res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, level), plane_no=(0, 0, 1), clear_outer=True)
    bmesh.ops.holes_fill(bm, edges=[e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])
    bm.to_mesh(l.data); bm.free()
    assign(l, liquid_mat)
    for p in l.data.polygons: p.material_index = 0
    return g, l

def plate():
    p = prim('cyl', 'Plate', PORCELAIN, (0, 0, 0.03), (1.05, 1.05, 0.03), vertices=48)
    prim('torus', 'Plate rim', PORCELAIN, (0, 0, 0.06), (1, 1, 0.6), major_radius=1.0, minor_radius=0.06, major_segments=48, minor_segments=8)
    return p

def ramekin(r=0.5, h=0.45, loc=(0, 0, 0)):
    o = prim('cyl', 'Ramekin', PORCELAIN, (loc[0], loc[1], loc[2] + h / 2), (r, r, h / 2), vertices=32)
    return o

# Garnish facing the default camera (theta 35deg) and straddling the glass rim.
CAM = math.radians(35)
RIM_DIR = Vector((math.cos(CAM), math.sin(CAM), 0))  # perpendicular to the view, so the face is seen

def on_rim(o, radius, top=1.0, rim_r=0.324):
    o.rotation_euler = (math.radians(90), 0, CAM)
    o.location = RIM_DIR * (rim_r + 0.01) + Vector((0, 0, top - radius * 0.35))

def citrus_slice(name, rind, flesh, seg, r=0.17, half=False, flesh_ratio=0.86):
    parts = [prim('cyl', name + ' rind', rind, (0, 0, 0), (r, r, 0.018), vertices=24),
             prim('cyl', name + ' flesh', flesh, (0, 0, 0), (r * flesh_ratio, r * flesh_ratio, 0.021), vertices=24)]
    if seg:
        for i in range(8):
            a = math.pi * 2 * i / 8
            for z in (0.022, -0.022):
                parts.append(prim('cube', name + ' segment', seg, (math.cos(a) * r * 0.42, math.sin(a) * r * 0.42, z),
                                  (r * 0.42, 0.006, 0.002), (0, 0, a)))
    o = join(parts, name)
    if half: drop_half(o, normal=(0, 1, 0), fill=True)  # cut across the diameter: a half-moon slice
    return o

# Instancing: one prototype mesh per fruit type, shared by every copy, so the
# GLB stores each mesh once however many pieces are placed.
PROTOS = {}
def proto(key, kind, m, scale, rot=(0, 0, 0), **kw):
    if key not in PROTOS:
        o = prim(kind, key, m, (0, 0, 0), scale, rot, **kw)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        scene.collection.objects.unlink(o)
        PROTOS[key] = o
    return PROTOS[key]

def place(p, loc, s=1.0, rot=None):
    o = p.copy(); scene.collection.objects.link(o)
    o.location = loc; o.scale = (s, s, s)
    o.rotation_euler = rot if rot else (rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), rng.uniform(0, math.tau))
    return o

def joined_proto(key, parts):
    """Prototype built from several primitives (e.g. fruit body + calyx)."""
    if key not in PROTOS:
        o = join(parts, key)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        scene.collection.objects.unlink(o)
        PROTOS[key] = o
    return PROTOS[key]

def mound(r, z0, h, n, pick):
    """Fill a bowl with layered pieces so it reads as full, not as a liquid with toppings."""
    for i in range(n):
        a, d = rng.uniform(0, math.tau), r * math.sqrt(rng.random())
        z = z0 + h * (1 - (d / r) ** 2) * rng.uniform(0.55, 1.0)
        p, s = pick(i)
        place(p, (math.cos(a) * d, math.sin(a) * d, z), s * rng.uniform(0.85, 1.15))

def heap(n, r, z0, h, make):
    for i in range(n):
        a, d = rng.uniform(0, math.tau), r * math.sqrt(rng.random())
        make(i, (math.cos(a) * d, math.sin(a) * d, z0 + h * (1 - (d / r) ** 2) + rng.uniform(0, 0.03)))

def leaf(name, m, loc, size, rot=(0, 0, 0)):
    o = prim('uv', name, m, loc, size, rot, segments=12, ring_count=6)
    return o

def boat(x, m):
    """Romaine leaf boat: lower half of a long ellipsoid, a cup to fill."""
    o = prim('uv', 'Romaine leaf', m, (x, 0, 0.18), (0.24, 0.62, 0.14), (0, 0, 0), segments=16, ring_count=8)
    drop_half(o)
    o.location.z = 0.2
    prim('cube', 'Leaf rib', mat('Romaine rib', (0.78, 0.9, 0.55), 0.5), (x, 0, 0.075), (0.025, 0.55, 0.01))
    return o

# ---- colours (rich, saturated) -------------------------------------------
GREEN_LEAF = mat('Herb green', (0.04, 0.32, 0.03), 0.5)
ROMAINE = mat('Romaine green', (0.16, 0.5, 0.06), 0.45)
TOMATO = mat('Tomato red', (0.8, 0.05, 0.03), 0.35)
CARROT = mat('Carrot orange', (0.92, 0.27, 0.01), 0.45)

def build(asset):
    if asset == 'water-lemon':
        glass(mat('Lemon water', (1.0, 0.97, 0.72), 0.05, 0.16))
        w = citrus_slice('Lemon slice', mat('Lemon rind', (1.0, 0.75, 0.0), 0.4), mat('Lemon flesh', (1.0, 0.88, 0.32), 0.5), mat('Lemon pith', (0.99, 0.97, 0.86), 0.5))
        on_rim(w, 0.17)
    elif asset == 'juice-celery':
        glass(mat('Celery juice', (0.10, 0.42, 0.035), 0.18))
        celery = mat('Celery stalk', (0.42, 0.68, 0.16), 0.45)
        prim('cube', 'Celery stalk', celery, (0.06, 0.03, 0.9), (0.05, 0.07, 0.42), (math.radians(-8), math.radians(10), 0))
        for i, a in enumerate((-0.5, 0, 0.5)):
            leaf('Celery leaf', mat('Celery leaf', (0.12, 0.45, 0.05), 0.5), (0.14 + 0.06 * a, 0.0 + 0.05 * a, 1.36 + 0.02 * i), (0.07, 0.12, 0.02), (math.radians(60), 0, a))
    elif asset == 'juice-greens':
        glass(mat('Greens juice', (0.03, 0.22, 0.02), 0.18))
        prim('cyl', 'Parsley stem', mat('Parsley stem', (0.2, 0.5, 0.1), 0.5), (0.2, 0.1, 1.02), (0.012, 0.012, 0.16), (math.radians(-20), math.radians(25), 0))
        for i in range(7):
            prim('ico', 'Parsley', mat('Parsley', (0.05, 0.38, 0.04), 0.6), (0.27 + rng.uniform(-0.06, 0.06), 0.13 + rng.uniform(-0.05, 0.05), 1.15 + rng.uniform(-0.04, 0.05)), (0.055, 0.055, 0.04), subdivisions=1)
    elif asset == 'juice-cucumber':
        glass(mat('Cucumber juice', (0.36, 0.62, 0.10), 0.18))
        s = citrus_slice('Cucumber slice', mat('Cucumber skin', (0.04, 0.22, 0.03), 0.4), mat('Cucumber flesh', (0.72, 0.88, 0.5), 0.5), None, r=0.15)
        for i in range(6):
            a = math.tau * i / 6
            prim('uv', 'Cucumber seed', mat('Cucumber seed', (0.92, 0.95, 0.8), 0.5), (math.cos(a) * 0.05, math.sin(a) * 0.05, 0.022), (0.012, 0.022, 0.004), (0, 0, a), segments=8, ring_count=4)
        seeds = [o for o in bpy.data.objects if o.name.startswith('Cucumber seed')]
        s = join([s] + seeds, 'Cucumber slice')
        on_rim(s, 0.15)
    elif asset == 'juice-apple':
        glass(mat('Apple celery cucumber juice', (0.52, 0.66, 0.12), 0.18))
        a = citrus_slice('Apple wedge', mat('Apple skin', (0.72, 0.03, 0.03), 0.35), mat('Apple flesh', (0.98, 0.93, 0.72), 0.5), None, r=0.17, half=True)
        on_rim(a, 0.0)
    elif asset in ('juice-apple-slice', 'juice-apple-sliced'):
        glass(mat('Apple celery cucumber juice', (0.52, 0.66, 0.12), 0.18))
        r = 0.17
        parts = [citrus_slice('Apple slice', mat('Apple peel', (0.72, 0.03, 0.03), 0.35), mat('Apple flesh', (0.98, 0.93, 0.72), 0.5), None, r=r, flesh_ratio=0.93)]
        core = mat('Apple core', (0.9, 0.82, 0.55), 0.5)
        seed = mat('Apple seed', (0.24, 0.1, 0.03), 0.3)
        for i in range(5):
            a = math.tau * i / 5 + math.pi / 2
            for z in (0.023, -0.023):  # both faces, so it reads from either side
                parts.append(prim('cube', 'Core star', core, (math.cos(a) * 0.035, math.sin(a) * 0.035, z), (0.035, 0.008, 0.002), (0, 0, a)))
                parts.append(prim('uv', 'Apple seed', seed, (math.cos(a) * 0.045, math.sin(a) * 0.045, z), (0.011, 0.02, 0.005), (0, 0, a - math.pi / 2), segments=8, ring_count=4))
        on_rim(join(parts, 'Apple slice'), r)
    elif asset == 'broth':
        bowl(mat('Golden broth', (0.62, 0.30, 0.04), 0.1))
        for i in range(8):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.1, 0.7)
            prim('cyl', 'Carrot coin', CARROT, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.01), (0.09, 0.09, 0.018), vertices=16)
        for i in range(14):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.05, 0.8)
            prim('ico', 'Parsley', GREEN_LEAF, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.01), (0.04, 0.03, 0.01), subdivisions=1)
    elif asset == 'soup-tortilla':
        bowl(mat('Tomato soup', (0.68, 0.10, 0.02), 0.25))
        for i in range(9):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.1, 0.72)
            prim('cube', 'Sweet potato', mat('Sweet potato', (0.96, 0.4, 0.04), 0.5), (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.02), (0.065, 0.065, 0.05), (rng.random(), rng.random(), rng.random()))
        for i in range(7):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.0, 0.5)
            leaf('Cilantro', GREEN_LEAF, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.06), (0.07, 0.05, 0.012), (0, 0, rng.uniform(0, 3)))
    elif asset == 'stew':
        bowl(mat('Stew broth', (0.5, 0.24, 0.06), 0.3))
        potato = mat('Potato', (0.88, 0.72, 0.32), 0.55)
        for i in range(16):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.0, 0.75)
            prim('cube', 'Potato', potato, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.03), (0.085, 0.085, 0.075), (rng.random(), rng.random(), rng.random()))
        for i in range(9):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.0, 0.75)
            prim('cube', 'Carrot', CARROT, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.04), (0.06, 0.06, 0.05), (rng.random(), rng.random(), rng.random()))
        for i in range(7):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.1, 0.7)
            prim('cube', 'Cabbage', mat('Cabbage', (0.55, 0.75, 0.28), 0.5), (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.06), (0.16, 0.04, 0.012), (0.2, 0.1, rng.uniform(0, 3)))
        for i in range(18):
            a, d = rng.uniform(0, math.tau), rng.uniform(0.0, 0.8)
            prim('cube', 'Dill', GREEN_LEAF, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.1), (0.03, 0.006, 0.004), (0, 0, rng.uniform(0, 3)))
    elif asset == 'mash':
        bowl()
        cream = mat('Cauliflower potato mash', (0.94, 0.84, 0.58), 0.65)
        prim('uv', 'Mash', cream, (0, 0, 0.5), (0.86, 0.86, 0.34), segments=32, ring_count=16)
        for i in range(6):
            a = math.tau * i / 6 + 0.3
            prim('uv', 'Mash peak', cream, (math.cos(a) * 0.35, math.sin(a) * 0.35, 0.78), (0.18, 0.18, 0.1), segments=16, ring_count=8)
        for i in range(16):
            a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.55)
            prim('ico', 'Parsley', GREEN_LEAF, (math.cos(a) * d, math.sin(a) * d, 0.84 - d * 0.25), (0.03, 0.025, 0.01), subdivisions=1)
        for i in range(24):
            a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.6)
            prim('cube', 'Paprika', mat('Paprika', (0.62, 0.06, 0.01), 0.6), (math.cos(a) * d, math.sin(a) * d, 0.845 - d * 0.25), (0.008, 0.008, 0.004))
    elif asset in ('fruit-berries', 'fruit-mojito'):
        bowl(mat('Fruit bed', (0.4, 0.03, 0.06), 0.5))
        def strawberry(i, p):
            prim('cone', 'Strawberry', mat('Strawberry', (0.85, 0.03, 0.04), 0.35), p, (0.09, 0.09, 0.08), (math.radians(180 + rng.uniform(-40, 40)), 0, 0), vertices=10)
            prim('cone', 'Strawberry top', GREEN_LEAF, (p[0], p[1], p[2] + 0.08), (0.07, 0.07, 0.02), vertices=6)
        if asset == 'fruit-berries':
            def berry(i, p):
                k = i % 4
                if k == 0: strawberry(i, p)
                elif k == 1: prim('ico', 'Raspberry', mat('Raspberry', (0.78, 0.04, 0.16), 0.5), p, (0.06, 0.06, 0.065), subdivisions=2)
                elif k == 2: prim('uv', 'Blueberry', mat('Blueberry', (0.07, 0.1, 0.4), 0.35), p, (0.055, 0.055, 0.05), segments=12, ring_count=8)
                else: prim('ico', 'Blackberry', mat('Blackberry', (0.05, 0.01, 0.07), 0.4), p, (0.065, 0.065, 0.07), subdivisions=2)
            heap(46, 0.78, FILL_Z + 0.06, 0.18, berry)
            prim('torus', 'Honey drizzle', mat('Honey', (0.9, 0.45, 0.02), 0.1), (0, 0, FILL_Z + 0.27), (1, 0.6, 0.5), major_radius=0.32, minor_radius=0.014, major_segments=32, minor_segments=6)
        else:
            def mojito(i, p):
                k = i % 5
                if k in (0, 1): prim('uv', 'Grape', mat('Grape purple' if k == 0 else 'Grape red', (0.22, 0.03, 0.28) if k == 0 else (0.55, 0.04, 0.14), 0.25), p, (0.07, 0.07, 0.065), segments=12, ring_count=8)
                elif k == 2: strawberry(i, p)
                elif k == 3: prim('uv', 'Peach slice', mat('Peach', (0.98, 0.52, 0.12), 0.45), p, (0.14, 0.05, 0.045), (0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3)), segments=12, ring_count=6)
                else: leaf('Mint', mat('Mint', (0.05, 0.48, 0.08), 0.45), (p[0], p[1], p[2] + 0.07), (0.07, 0.04, 0.01), (0.3, 0, rng.uniform(0, 3)))
            heap(46, 0.78, FILL_Z + 0.06, 0.18, mojito)
            prim('cyl', 'Lime wedge', mat('Lime', (0.35, 0.68, 0.06), 0.4), (0.25, -0.2, FILL_Z + 0.3), (0.1, 0.1, 0.03), (math.radians(70), 0, 0.4), vertices=16)
    elif asset == 'fruit-layered':
        g = prim('cyl', 'Glass dish', mat('Clear glass', (0.75, 0.85, 0.9), 0.1, 0.18), (0, 0, 0.5), (0.8, 0.8, 0.5), vertices=40)
        layers = [('Papaya', (0.96, 0.33, 0.08)), ('Strawberry', (0.82, 0.03, 0.06)), ('Mango', (1.0, 0.6, 0.02)), ('Blueberry', (0.08, 0.1, 0.42)), ('Kiwi', (0.34, 0.64, 0.06))]
        for i, (n, c) in enumerate(layers):
            prim('cyl', n + ' layer', mat(n, c, 0.45), (0, 0, 0.08 + i * 0.175), (0.76, 0.76, 0.085), vertices=40)
        for i in range(6):
            a = math.tau * i / 6
            prim('cyl', 'Kiwi slice', mat('Kiwi slice', (0.45, 0.72, 0.1), 0.45), (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.98), (0.14, 0.14, 0.02), (0.25, 0, a), vertices=16)
        heap(10, 0.25, 0.99, 0.04, lambda i, p: prim('uv', 'Blueberry', MATS['Blueberry'], p, (0.055, 0.055, 0.05), segments=12, ring_count=8))
    elif asset == 'burrito-bowl':
        bowl(mat('Cauliflower rice bed', (0.9, 0.86, 0.72), 0.7))
        rice = MATS['Cauliflower rice bed']
        quad = lambda q, d, a: (math.cos(q * math.pi / 2 + a) * d, math.sin(q * math.pi / 2 + a) * d)
        for i in range(40):
            x, y = quad(0, rng.uniform(0.15, 0.75), rng.uniform(0.15, 1.4)); prim('cube', 'Cauliflower rice', rice, (x, y, FILL_Z + 0.03), (0.03, 0.03, 0.025), (rng.random(), rng.random(), 0))
        for i in range(28):
            x, y = quad(1, rng.uniform(0.15, 0.75), rng.uniform(0.15, 1.4)); prim('cube', 'Salsa', TOMATO if i % 5 else GREEN_LEAF, (x, y, FILL_Z + 0.04), (0.045, 0.045, 0.04), (rng.random(), rng.random(), 0))
        x, y = quad(2, 0.42, 0.78); prim('uv', 'Mashed avocado', mat('Avocado', (0.36, 0.56, 0.06), 0.55), (x, y, FILL_Z + 0.04), (0.32, 0.32, 0.13), segments=20, ring_count=10)
        for i in range(6):
            x, y = quad(3, rng.uniform(0.3, 0.7), rng.uniform(0.2, 1.3)); leaf('Romaine', ROMAINE, (x, y, FILL_Z + 0.08), (0.16, 0.08, 0.02), (0.4, 0, rng.uniform(0, 3)))
        prim('cyl', 'Lime wedge', mat('Lime', (0.35, 0.68, 0.06), 0.4), (0, 0, FILL_Z + 0.12), (0.12, 0.12, 0.035), (math.radians(70), 0, 0.6), vertices=16)
    elif asset == 'cucumber-noodles':
        plate()
        noodle = mat('Cucumber noodle', (0.42, 0.66, 0.14), 0.4)
        for i in range(12):
            prim('torus', 'Cucumber noodle', noodle, (rng.uniform(-0.12, 0.12), rng.uniform(-0.12, 0.12), 0.1 + i * 0.012), (1, 1, 1), (rng.uniform(-0.25, 0.25), rng.uniform(-0.25, 0.25), 0),
                 major_radius=rng.uniform(0.25, 0.55), minor_radius=0.03, major_segments=32, minor_segments=6)
        heap(20, 0.35, 0.3, 0.06, lambda i, p: prim('cube', 'Tomato', TOMATO, p, (0.05, 0.05, 0.045), (rng.random(), rng.random(), 0)))
        for i in range(4):
            a = math.tau * i / 4 + 0.4
            leaf('Basil', mat('Basil', (0.03, 0.35, 0.03), 0.4), (math.cos(a) * 0.18, math.sin(a) * 0.18, 0.42), (0.1, 0.055, 0.015), (0.3, 0, a))
    elif asset in ('boats-banana', 'boats-mango'):
        plate()
        for x in (-0.48, 0, 0.48):
            boat(x, ROMAINE)
            if asset == 'boats-banana':
                prim('uv', 'Banana half', mat('Banana', (0.98, 0.82, 0.38), 0.45), (x, 0, 0.21), (0.08, 0.44, 0.05), segments=16, ring_count=8)
                for j in range(3):
                    prim('cube', 'Date caramel', mat('Date caramel', (0.32, 0.11, 0.02), 0.2), (x, -0.25 + j * 0.25, 0.26), (0.11, 0.015, 0.012), (0, 0, 0.5))
            else:
                for j in range(12):
                    m = [mat('Mango', (1.0, 0.55, 0.02), 0.45), TOMATO, mat('Cucumber', (0.38, 0.68, 0.18), 0.45)][j % 3]
                    prim('cube', 'Salsa', m, (x + rng.uniform(-0.07, 0.07), rng.uniform(-0.38, 0.38), 0.22), (0.045, 0.045, 0.04), (rng.random(), rng.random(), 0))
                leaf('Cilantro', GREEN_LEAF, (x, 0.1, 0.27), (0.05, 0.04, 0.01))
    elif asset == 'fries':
        plate()
        fry = mat('Fries', (0.95, 0.62, 0.12), 0.6)
        for i in range(24):
            prim('cube', 'Fry', fry, (rng.uniform(-0.35, 0.25), rng.uniform(-0.3, 0.3), 0.1 + (i % 6) * 0.04), (0.045, 0.045, 0.36), (math.radians(90), 0, rng.uniform(-0.8, 0.8)))
        for (x, y), (n, c) in zip(((0.62, 0.3), (0.62, -0.25), (0.15, -0.68)), (('Ketchup', (0.65, 0.04, 0.02)), ('Honey mustard', (0.92, 0.6, 0.05)), ('Pesto', (0.12, 0.35, 0.05)))):
            ramekin(0.2, 0.16, (x, y, 0.06))
            prim('cyl', n, mat(n, c, 0.2), (x, y, 0.21), (0.17, 0.17, 0.012), vertices=24)
    elif asset in ('dip-ketchup', 'dip-mustard', 'dip-pesto'):
        ramekin(0.55, 0.42)
        name, c, rough = {'dip-ketchup': ('Ketchup', (0.65, 0.04, 0.02), 0.15), 'dip-mustard': ('Honey mustard', (0.92, 0.6, 0.05), 0.15), 'dip-pesto': ('Pesto', (0.12, 0.35, 0.05), 0.55)}[asset]
        prim('uv', name, mat(name, c, rough), (0, 0, 0.42), (0.5, 0.5, 0.06), segments=32, ring_count=12)
        prim('cone', name + ' swirl', MATS[name], (0, 0, 0.5), (0.18, 0.18, 0.08), vertices=24)
        if asset == 'dip-pesto':
            for i in range(20):
                a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.42)
                prim('cube', 'Basil fleck', mat('Basil fleck', (0.02, 0.18, 0.02), 0.6), (math.cos(a) * d, math.sin(a) * d, 0.475), (0.02, 0.012, 0.004), (0, 0, a))
    elif asset == 'mash-garnished':
        bowl()
        cream = mat('Buttery mash', (0.96, 0.8, 0.45), 0.6)
        prim('uv', 'Mash', cream, (0, 0, 0.5), (0.86, 0.86, 0.34), segments=32, ring_count=16)
        for i in range(6):
            a = math.tau * i / 6 + 0.3
            prim('uv', 'Mash peak', cream, (math.cos(a) * 0.35, math.sin(a) * 0.35, 0.78), (0.2, 0.2, 0.11), segments=16, ring_count=8)
        prim('uv', 'Mash peak', cream, (0, 0, 0.86), (0.18, 0.18, 0.1), segments=16, ring_count=8)
        surf = lambda d: 0.5 + 0.34 * math.sqrt(max(0.0, 1 - (d / 0.86) ** 2))   # top of the mound at distance d
        for i in range(26):
            a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.62)
            leaf('Parsley', mat('Parsley', (0.05, 0.38, 0.04), 0.5), (math.cos(a) * d, math.sin(a) * d, surf(d) + 0.035), (0.045, 0.03, 0.01), (0, 0, a))
        for i in range(40):
            a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.62)
            prim('ico', 'Paprika', mat('Paprika', (0.62, 0.06, 0.01), 0.6), (math.cos(a) * d, math.sin(a) * d, surf(d) + 0.03), (0.016, 0.016, 0.008), subdivisions=1)
    elif asset in ('fruit-berries-full', 'fruit-mojito-full'):
        bowl(mat('Fruit shadow', (0.12, 0.01, 0.03), 0.6))
        def strawberry(p, s=1.25):
            prim('cone', 'Strawberry', mat('Strawberry', (0.85, 0.03, 0.04), 0.35), p, (0.09 * s, 0.09 * s, 0.08 * s), (math.radians(180 + rng.uniform(-50, 50)), 0, rng.uniform(0, 3)), vertices=10)
            prim('cone', 'Strawberry top', GREEN_LEAF, (p[0], p[1], p[2] + 0.08 * s), (0.07 * s, 0.07 * s, 0.02), vertices=6)
        def fill(make, n):
            for layer, (z0, r) in enumerate(((FILL_Z - 0.02, 0.86), (FILL_Z + 0.08, 0.74), (FILL_Z + 0.18, 0.55), (FILL_Z + 0.27, 0.32))):
                heap(n // 4 * (4 - layer) // 2 + 6, r, z0, 0.03, make)
        if asset == 'fruit-berries-full':
            def berry(i, p):
                k = i % 4
                if k == 0: strawberry(p)
                elif k == 1: prim('ico', 'Raspberry', mat('Raspberry', (0.78, 0.04, 0.16), 0.5), p, (0.08, 0.08, 0.085), subdivisions=2)
                elif k == 2: prim('uv', 'Blueberry', mat('Blueberry', (0.07, 0.1, 0.4), 0.35), p, (0.07, 0.07, 0.065), segments=12, ring_count=8)
                else: prim('ico', 'Blackberry', mat('Blackberry', (0.05, 0.01, 0.07), 0.4), p, (0.085, 0.085, 0.09), subdivisions=2)
            fill(berry, 120)
            for i in range(7):
                a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.35)
                prim('uv', 'Honey', mat('Honey', (0.9, 0.45, 0.02), 0.08), (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.36), (0.07, 0.07, 0.02), segments=12, ring_count=6)
        else:
            def mojito(i, p):
                k = i % 5
                if k in (0, 1): prim('uv', 'Grape', mat('Grape purple' if k == 0 else 'Grape red', (0.22, 0.03, 0.28) if k == 0 else (0.55, 0.04, 0.14), 0.25), p, (0.085, 0.085, 0.08), segments=12, ring_count=8)
                elif k == 2: strawberry(p)
                elif k == 3: prim('uv', 'Peach slice', mat('Peach', (0.98, 0.52, 0.12), 0.45), p, (0.17, 0.065, 0.055), (0, rng.uniform(-0.4, 0.4), rng.uniform(0, 3)), segments=12, ring_count=6)
                else: leaf('Mint', mat('Mint', (0.05, 0.48, 0.08), 0.45), (p[0], p[1], p[2] + 0.07), (0.09, 0.05, 0.012), (0.3, 0, rng.uniform(0, 3)))
            fill(mojito, 120)
    elif asset == 'fruit-layered-clear':
        prim('cyl', 'Glass dish', mat('Clear glass thin', (0.8, 0.9, 0.95), 0.05, 0.07), (0, 0, 0.5), (0.8, 0.8, 0.5), vertices=40)
        layers = [('Papaya', (0.96, 0.33, 0.08)), ('Strawberry', (0.82, 0.03, 0.06)), ('Mango', (1.0, 0.6, 0.02)), ('Blueberry', (0.08, 0.1, 0.42)), ('Kiwi', (0.34, 0.64, 0.06))]
        for i, (n, c) in enumerate(layers):
            prim('cyl', n + ' layer', mat(n, c, 0.45), (0, 0, 0.08 + i * 0.175), (0.77, 0.77, 0.085), vertices=40)
        for i in range(6):
            a = math.tau * i / 6
            prim('cyl', 'Kiwi slice', mat('Kiwi slice', (0.45, 0.72, 0.1), 0.45), (math.cos(a) * 0.42, math.sin(a) * 0.42, 0.98), (0.14, 0.14, 0.02), (0.25, 0, a), vertices=16)
        heap(10, 0.25, 0.99, 0.04, lambda i, p: prim('uv', 'Blueberry', MATS['Blueberry'], p, (0.055, 0.055, 0.05), segments=12, ring_count=8))
    elif asset == 'burrito-bowl-sections':
        bowl(mat('Bowl bed', (0.82, 0.78, 0.66), 0.7))
        sector = lambda q, d, a: (math.cos(q * math.pi / 2 + a) * d, math.sin(q * math.pi / 2 + a) * d)
        rice = mat('Cauliflower rice', (0.96, 0.93, 0.82), 0.7)
        for i in range(90):
            x, y = sector(0, rng.uniform(0.12, 0.82), rng.uniform(0.1, 1.47)); prim('cube', 'Cauliflower rice', rice, (x, y, FILL_Z + 0.03 + rng.uniform(0, 0.05)), (0.032, 0.026, 0.024), (rng.random(), rng.random(), 0))
        for i in range(70):
            x, y = sector(1, rng.uniform(0.12, 0.82), rng.uniform(0.1, 1.47)); prim('cube', 'Salsa', TOMATO if i % 6 else mat('Red onion', (0.55, 0.12, 0.35), 0.4), (x, y, FILL_Z + 0.04 + rng.uniform(0, 0.05)), (0.05, 0.05, 0.045), (rng.random(), rng.random(), 0))
        x, y = sector(2, 0.45, 0.78); prim('uv', 'Mashed avocado', mat('Avocado', (0.27, 0.48, 0.04), 0.55), (x, y, FILL_Z + 0.05), (0.36, 0.36, 0.15), segments=20, ring_count=10)
        for i in range(55):
            x, y = sector(3, rng.uniform(0.12, 0.82), rng.uniform(0.1, 1.47)); prim('cube', 'Shredded romaine', ROMAINE if i % 3 else mat('Romaine pale', (0.45, 0.72, 0.2), 0.5), (x, y, FILL_Z + 0.05 + rng.uniform(0, 0.05)), (0.15, 0.022, 0.01), (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 3)))
        w = citrus_slice('Lime wedge', mat('Lime peel', (0.12, 0.45, 0.04), 0.4), mat('Lime flesh', (0.55, 0.82, 0.25), 0.5), None, r=0.16, half=True, flesh_ratio=0.9)
        w.rotation_euler = (math.radians(75), 0, 0.6); w.location = (0.05, -0.05, FILL_Z + 0.22)
    elif asset in ('fruit-berries-bowl', 'fruit-mojito-bowl'):
        bowl(mat('Fruit shadow', (0.1, 0.01, 0.03), 0.7))
        straw = joined_proto('Strawberry', [prim('cone', 's', mat('Strawberry', (0.86, 0.03, 0.04), 0.35), (0, 0, 0), (0.075, 0.075, 0.07), (math.pi, 0, 0), vertices=10),
                                            prim('cone', 'c', mat('Calyx', (0.06, 0.4, 0.04), 0.5), (0, 0, 0.07), (0.07, 0.07, 0.015), vertices=6)])
        if asset == 'fruit-berries-bowl':
            types = [(straw, 1.25),
                     (proto('Raspberry', 'ico', mat('Raspberry', (0.78, 0.04, 0.17), 0.5), (0.065, 0.065, 0.07), subdivisions=1), 1.0),
                     (proto('Blueberry', 'uv', mat('Blueberry', (0.06, 0.09, 0.38), 0.3), (0.055, 0.055, 0.05), segments=10, ring_count=6), 1.0),
                     (proto('Blackberry', 'ico', mat('Blackberry', (0.05, 0.01, 0.08), 0.35), (0.065, 0.065, 0.075), subdivisions=1), 1.0)]
            mound(0.84, FILL_Z + 0.02, 0.34, 230, lambda i: types[i % 4])
            drop = proto('Honey drop', 'uv', mat('Honey', (0.9, 0.45, 0.02), 0.06), (0.06, 0.06, 0.02), segments=10, ring_count=5)
            for i in range(9):
                a, d = rng.uniform(0, math.tau), rng.uniform(0, 0.4)
                place(drop, (math.cos(a) * d, math.sin(a) * d, FILL_Z + 0.4 - d * 0.2), 1.0, (0, 0, 0))
        else:
            half = joined_proto('Strawberry half', [prim('cone', 's', MATS['Strawberry'], (0, 0, 0), (0.08, 0.08, 0.075), (math.pi, 0, 0), vertices=10)])
            drop_half(half, normal=(0, 1, 0), fill=True)
            half.data.materials.append(mat('Strawberry flesh', (0.98, 0.6, 0.6), 0.5))
            for poly in half.data.polygons:
                if abs(poly.normal.y) > 0.9: poly.material_index = 1   # the cut face shows pale flesh
            types = [(proto('Grape purple', 'uv', mat('Grape purple', (0.22, 0.03, 0.28), 0.22), (0.07, 0.07, 0.065), segments=10, ring_count=6), 1.0),
                     (proto('Grape red', 'uv', mat('Grape red', (0.58, 0.05, 0.15), 0.22), (0.07, 0.07, 0.065), segments=10, ring_count=6), 1.0),
                     (half, 1.3),
                     (proto('Peach slice', 'torus', mat('Peach', (0.99, 0.52, 0.1), 0.45), (1, 1, 1.6), major_radius=0.1, minor_radius=0.035, major_segments=10, minor_segments=6), 1.0),
                     (proto('Mint leaf', 'uv', mat('Mint', (0.05, 0.48, 0.08), 0.45), (0.08, 0.045, 0.01), segments=8, ring_count=4), 1.0)]
            mound(0.84, FILL_Z + 0.02, 0.32, 210, lambda i: types[i % 5])
            w = citrus_slice('Lime wedge', mat('Lime peel', (0.12, 0.45, 0.04), 0.4), mat('Lime flesh', (0.55, 0.82, 0.25), 0.5), None, r=0.15, half=True, flesh_ratio=0.9)
            w.rotation_euler = (math.radians(70), 0, 0.5); w.location = (0.3, -0.25, FILL_Z + 0.38)
    elif asset == 'fruit-layered-pieces':
        prim('cyl', 'Glass dish', mat('Clear glass thin', (0.8, 0.9, 0.95), 0.05, 0.07), (0, 0, 0.5), (0.8, 0.8, 0.5), vertices=40)
        straw = joined_proto('Strawberry half', [prim('cone', 's', mat('Strawberry', (0.86, 0.03, 0.04), 0.35), (0, 0, 0), (0.08, 0.08, 0.075), (math.pi, 0, 0), vertices=10)])
        kiwi = joined_proto('Kiwi slice', [prim('cyl', 'k', mat('Kiwi', (0.36, 0.66, 0.06), 0.45), (0, 0, 0), (0.12, 0.12, 0.02), vertices=14),
                                          prim('cyl', 'kc', mat('Kiwi core', (0.9, 0.95, 0.7), 0.5), (0, 0, 0), (0.035, 0.035, 0.022), vertices=8)]
                                         + [prim('uv', 'ks', mat('Kiwi seed', (0.05, 0.03, 0.02), 0.4), (math.cos(t) * 0.06, math.sin(t) * 0.06, 0.021), (0.008, 0.012, 0.004), segments=6, ring_count=3) for t in [math.tau * j / 10 for j in range(10)]])
        layers = [(proto('Papaya cube', 'cube', mat('Papaya', (0.97, 0.36, 0.08), 0.45), (0.055, 0.055, 0.05)), 1.0),
                  (straw, 1.0),
                  (proto('Mango cube', 'cube', mat('Mango', (1.0, 0.62, 0.02), 0.45), (0.055, 0.055, 0.05)), 1.0),
                  (proto('Blueberry', 'uv', mat('Blueberry', (0.06, 0.09, 0.38), 0.3), (0.055, 0.055, 0.05), segments=10, ring_count=6), 1.0),
                  (kiwi, 1.0)]
        for li, (p, sc) in enumerate(layers):
            z0 = 0.06 + li * 0.18
            for j in range(70 if li < 4 else 28):
                a, d = rng.uniform(0, math.tau), 0.72 * math.sqrt(rng.random())
                place(p, (math.cos(a) * d, math.sin(a) * d, z0 + rng.uniform(0, 0.11)), sc, None if li < 4 else (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 3)))
    elif asset == 'burrito-bowl-full':
        bowl(mat('Bowl shadow', (0.18, 0.12, 0.06), 0.8))
        sector = lambda q: (lambda a, d: (math.cos(q * math.pi / 2 + a) * d, math.sin(q * math.pi / 2 + a) * d))
        def pile(q, n, pick, h=0.14):
            for i in range(n):
                a, d = rng.uniform(0.08, math.pi / 2 - 0.08), rng.uniform(0.1, 0.84)
                x, y = sector(q)(a, d)
                p, s = pick(i)
                place(p, (x, y, FILL_Z + 0.03 + h * (1 - (d / 0.88) ** 2) * rng.uniform(0.5, 1.0)), s)
        grains = [proto('Rice grain', 'ico', mat('Cauliflower rice', (0.97, 0.95, 0.86), 0.7), (0.03, 0.022, 0.02), subdivisions=1),
                  proto('Rice grain cream', 'ico', mat('Cauliflower rice cream', (0.9, 0.84, 0.66), 0.7), (0.03, 0.022, 0.02), subdivisions=1)]
        pile(0, 260, lambda i: (grains[i % 2], rng.uniform(0.8, 1.2)))
        salsa = [proto('Tomato dice', 'cube', TOMATO, (0.045, 0.045, 0.04)), proto('Red onion dice', 'cube', mat('Red onion', (0.55, 0.1, 0.35), 0.4), (0.035, 0.035, 0.03)),
                 proto('Cilantro', 'uv', mat('Cilantro', (0.05, 0.4, 0.04), 0.5), (0.04, 0.03, 0.008), segments=8, ring_count=4)]
        pile(1, 120, lambda i: (salsa[0] if i % 5 < 3 else salsa[1] if i % 5 == 3 else salsa[2], 1.0))
        x, y = sector(2)(0.78, 0.45)
        prim('uv', 'Mashed avocado', mat('Avocado', (0.26, 0.46, 0.04), 0.55), (x, y, FILL_Z + 0.06), (0.34, 0.34, 0.15), segments=20, ring_count=10)
        slice_ = joined_proto('Avocado slice', [prim('uv', 'a', mat('Avocado slice', (0.55, 0.72, 0.18), 0.45), (0, 0, 0), (0.05, 0.16, 0.025), segments=12, ring_count=6),
                                                 prim('uv', 'ap', mat('Avocado skin', (0.06, 0.16, 0.03), 0.4), (0.04, 0, 0), (0.015, 0.155, 0.024), segments=12, ring_count=6)])
        for k in range(4):
            place(slice_, (x + 0.08 * (k - 1.5), y - 0.25, FILL_Z + 0.2), 1.0, (0.3, 0, 0.3))
        greens = [proto('Romaine shred', 'cube', ROMAINE, (0.13, 0.02, 0.008)), proto('Romaine shred pale', 'cube', mat('Romaine pale', (0.48, 0.74, 0.2), 0.5), (0.13, 0.02, 0.008))]
        pile(3, 140, lambda i: (greens[i % 2], 1.0))
        w = citrus_slice('Lime wedge', mat('Lime peel', (0.12, 0.45, 0.04), 0.4), mat('Lime flesh', (0.55, 0.82, 0.25), 0.5), None, r=0.16, half=True, flesh_ratio=0.9)
        w.rotation_euler = (math.radians(75), 0, 0.6); w.location = (0.0, 0.0, FILL_Z + 0.26)
    else:
        raise SystemExit('unknown asset ' + asset)

build(asset)
bpy.ops.wm.save_as_mainfile(filepath=OUT_BLEND, copy=True)
GLASS_CREDIT = ('Glass from Juice by Poly by Google [CC-BY] (https://creativecommons.org/licenses/by/3.0/) via Poly Pizza (https://poly.pizza/m/f9zLzhRRkZg), '
                'adapted for Monthly Cleanse | ')
uses_glass = asset.startswith(('water-', 'juice-'))  # every drink is built on the Juice-derived glass
bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format='GLB', export_apply=True, export_cameras=False, export_lights=False,
                          export_copyright=(GLASS_CREDIT if uses_glass else '') + 'Monthly Cleanse ' + asset + ' model, made in Blender for Monthly Cleanse.')
tris = sum(len(p.vertices) - 2 for o in scene.objects if o.type == 'MESH' for p in o.data.polygons)
print('BUILT', asset, 'tris', tris)

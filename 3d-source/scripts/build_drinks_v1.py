# First-pass drink builder. Of its outputs only shots ships; the other drinks
# are built by build_models.py.
#
# Usage (Blender 5.3, from the repository root):
#   tmp="$(mktemp -d)"; cp 3d-source/smoothie-berry.blend "$tmp/glass.blend"
#   blender -b "$tmp/glass.blend" --python 3d-source/scripts/build_drinks_v1.py -- shots "$PWD" "$PWD/3d-source/Juice by Poly by Google - f9zLzhRRkZg.glb"
#
# Builds one variant from a scratch copy of the adapted smoothie tumbler.
# Saves a new .blend and GLB; refuses to overwrite anything.
import bpy, bmesh, sys, os
from mathutils import Matrix, Vector
args = sys.argv[sys.argv.index('--') + 1:]
variant, repo, juice_src = args[0], args[1], args[2]
out_blend = os.path.join(repo, '3d-source', variant + '.blend')
out_glb = os.path.join(repo, 'public', 'models', variant + '.glb')
for f in (out_blend, out_glb):
    if os.path.exists(f): raise SystemExit('refusing to overwrite ' + f)

def material(name, rgb, rough=0.2, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1); p.inputs['Roughness'].default_value = rough
    p.inputs['Alpha'].default_value = alpha
    if alpha < 1: m.surface_render_method = 'BLENDED'
    return m

def flat_liquid(obj, level, mat):
    """Cut the smoothie liquid flat at `level` (juice has no whipped top) and fill the top."""
    bm = bmesh.new(); bm.from_mesh(obj.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, level), plane_no=(0, 0, 1), clear_outer=True)
    cut = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge)]
    bmesh.ops.holes_fill(bm, edges=cut)
    bm.to_mesh(obj.data); bm.free()
    obj.data.materials.clear(); obj.data.materials.append(mat)
    for poly in obj.data.polygons: poly.material_index = 0

for name in ('Microfoam', 'Paper straw'):
    bpy.data.objects.remove(bpy.data.objects[name], do_unlink=True)
glass, liquid = bpy.data.objects['Tumbler'], bpy.data.objects['Smoothie']
LEVEL = 0.80

if variant == 'juice-green':
    flat_liquid(liquid, LEVEL, material('Celery green juice', (0.10, 0.42, 0.035), 0.18))
elif variant == 'juice-light-green':
    flat_liquid(liquid, LEVEL, material('Cucumber green juice', (0.36, 0.62, 0.10), 0.18))
elif variant == 'lemon-water':
    flat_liquid(liquid, LEVEL, material('Lemon water', (0.95, 0.93, 0.62), 0.05, 0.3))
    # Reuse the original model's citrus wheel, scaled with the same factor as the tumbler.
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=juice_src)
    new = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    orig_glass = max(new, key=lambda o: o.dimensions.z)
    s = 1.0 / orig_glass.dimensions.z
    for o in new: o.matrix_world = Matrix.Scale(s, 4) @ o.matrix_world
    bpy.context.view_layer.update()
    corners = [orig_glass.matrix_world @ Vector(c) for c in orig_glass.bound_box]
    base = Vector(((min(c.x for c in corners) + max(c.x for c in corners)) / 2, (min(c.y for c in corners) + max(c.y for c in corners)) / 2, min(c.z for c in corners)))
    for o in new: o.matrix_world = Matrix.Translation(-base) @ o.matrix_world
    wheel = next(o for o in new if len(o.material_slots) == 2)  # yellow rind + white pith
    for o in new:
        if o is not wheel: bpy.data.objects.remove(o, do_unlink=True)
    wheel.name = 'Lemon wheel'
    wheel.material_slots[0].material = material('Lemon rind', (1.0, 0.78, 0.02), 0.4)
    wheel.material_slots[1].material = material('Lemon pith', (0.98, 0.96, 0.84), 0.5)
elif variant == 'shots':
    flat_liquid(liquid, LEVEL, material('Turmeric ginger', (0.86, 0.36, 0.01), 0.15))
    for o in (glass, liquid): o.matrix_world = Matrix.Diagonal((0.52, 0.52, 0.42, 1)) @ o.matrix_world
    glass2, liquid2 = glass.copy(), liquid.copy()
    bpy.context.collection.objects.link(glass2); bpy.context.collection.objects.link(liquid2)
    for o in (glass, liquid): o.matrix_world = Matrix.Translation((-0.19, 0.0, 0)) @ o.matrix_world
    for o in (glass2, liquid2): o.matrix_world = Matrix.Translation((0.19, 0.06, 0)) @ o.matrix_world
else:
    raise SystemExit('unknown variant ' + variant)

liquid.name = 'Juice' if variant != 'lemon-water' else 'Water'
bpy.ops.wm.save_as_mainfile(filepath=out_blend, copy=True)
copyright = ('Juice by Poly by Google [CC-BY] (https://creativecommons.org/licenses/by/3.0/) via Poly Pizza (https://poly.pizza/m/f9zLzhRRkZg) | '
             'Monthly Cleanse juice variants (lemon water, green juice, light green juice, shots), adapted from the Monthly Cleanse smoothie tumbler.')
bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', export_apply=True, export_copyright=copyright, export_cameras=False, export_lights=False)
print('BUILT', variant, out_blend, out_glb)

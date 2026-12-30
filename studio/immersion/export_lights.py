"""Run on the completed V22 blend file with -- destination.glb."""
import bpy, sys
scene=bpy.context.scene
assert len(scene.timeline_markers)==4 and scene.render.film_transparent
assert not [i for i in bpy.data.images if i.source=='FILE' and not i.packed_file]
for minute in [420,720,1080,1290]:
    scene.frame_set(minute)
    energy=bpy.data.lights['Dining'].energy
    if minute==720:assert energy==0
    if minute==1290:assert energy>70
# Match the direct-light scale used by the web viewer at dusk.
scene.frame_set(1080)
bpy.ops.export_scene.gltf(filepath=sys.argv[-1],export_format='GLB',export_lights=True,export_extras=True,use_visible=True,
    export_import_convert_lighting_mode='COMPAT',export_animations=False,
    export_current_frame=True,export_apply=True)

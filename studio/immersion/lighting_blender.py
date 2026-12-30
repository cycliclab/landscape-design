"""Run on the packed Red Hill study with -- sky.json destination.blend."""
import bpy, sys, math, json
from pathlib import Path
from mathutils import Vector
source,dest=sys.argv[sys.argv.index('--')+1:]
sky=json.loads(Path(source).read_text())
scene=bpy.context.scene
scene.frame_start=0
scene.frame_end=1440
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.world.use_nodes=True
tree=scene.world.node_tree
bg=tree.nodes.get('Background')
image=bpy.data.images.new('Red Hill HDR',sky['width'],sky['height'],float_buffer=True)
image.pixels.foreach_set(sky['pixels'])
image.filepath_raw=str(Path(source).with_suffix('.hdr'))
image.file_format='HDR'
image.save()
image.pack()
env=tree.nodes.new('ShaderNodeTexEnvironment')
env.image=image
env.location=(-520,240)
tree.links.new(env.outputs[0],bg.inputs[0])
mapping=tree.nodes.new('ShaderNodeMapping')
mapping.location=(-830,240)
coords=tree.nodes.new('ShaderNodeTexCoord')
coords.location=(-1090,240)
tree.links.new(coords.outputs['Generated'],mapping.inputs['Vector'])
tree.links.new(mapping.outputs[0],env.inputs[0])
sun=next(o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SUN')
sun.data.angle=math.radians(3.5)
sun.rotation_mode='QUATERNION'
rig=bpy.data.collections.new('Garden lighting')
scene.collection.children.link(rig)
fixtures=[]
def light(label,x,y,z,power,radius=.25,color=(1,.45,.17)):
    lamp=bpy.data.lights.new(label,'POINT')
    lamp.color=color
    lamp.shadow_soft_size=radius
    item=bpy.data.objects.new(label,lamp)
    item.location=(x,-z,y)
    rig.objects.link(item)
    fixtures.append((lamp,power))
for z in [-2.4,-1,.4]:light('Dining',7,2.12,z,76)
for z in [-6,-1,3,7]:light('Path',-3.4,.68,z,19,.12)
for z in [-6.5,6.6]:light('Path',2.75,.68,z,19,.12)
for z in [0,2.5,5]:light('Pool',1.78,-.37,z,40,.14,(.28,.83,1))
light('Fire',0,.94,-4.8,76)
light('Gum tree',-3.82,.52,-2.9,83)
light('Kitchen',7.6,2.55,-4.55,124)
light('Lounge',7.6,2.55,3.62,124)
light('Pantry',6.85,2.41,-6.92,72)
light('Deck',3.8,2,3,89)
for time,label in [(420,'Morning'),(720,'Noon'),(1080,'Dusk'),(1290,'Night')]:
    scene.timeline_markers.new(label,frame=time)
for f in sky['frames']:
    k=f['minute']
    d,s=f['day'],f['sunset']
    direction=Vector(f['dir'])
    sun.rotation_quaternion=(-direction).to_track_quat('-Z','Y')
    sun.keyframe_insert('rotation_quaternion',frame=k)
    night=(1-d)*(1-s)
    sun.data.energy=.14+.32*night+2.7*d+1.15*s
    sun.data.color=tuple((a*(1-d)+b*d)*(1-s)+c*s for a,b,c in zip((.3,.48,1),(1,.89,.69),(1,.41,.14)))
    for prop in ['energy','color']:sun.data.keyframe_insert(prop,frame=k)
    spin=mapping.inputs['Rotation']
    spin.default_value[2]=-math.atan2(direction.y,direction.x)
    spin.keyframe_insert('default_value',index=2,frame=k)
    level=bg.inputs['Strength']
    level.default_value=.065+.29*night+.61*d+.14*s
    level.keyframe_insert('default_value',frame=k)
    for lamp,power in fixtures:
        lamp.energy=power*f['lamps'] if lamp.name!='Fire' else power
        lamp.keyframe_insert('energy',frame=k)
scene.frame_set(1080)
bpy.ops.wm.save_as_mainfile(filepath=str(Path(dest).resolve()),compress=True)

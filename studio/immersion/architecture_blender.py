"""blender -b -t 2 -P immersion/architecture_blender.py -- layout.json output.blend"""
import bpy, sys, json, math
from pathlib import Path
from mathutils import Matrix,Vector
source,dest=sys.argv[sys.argv.index('--')+1:]
data=json.loads(Path(source).read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
groups={}
def group(name):
    if name not in groups:
        col=bpy.data.collections.new(name)
        scene.collection.children.link(col)
        groups[name]=col
    return groups[name]
def material(c,alpha=1):
    if c in bpy.data.materials:return bpy.data.materials[c]
    m=bpy.data.materials.new(c)
    def linear(v):
        return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
    rgb=[linear(int(c[k:k+2],16)/255) for k in (0,2,4)]
    m.diffuse_color=(*rgb,alpha)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*rgb,1)
    bs.inputs['Alpha'].default_value=alpha
    return m
# glTF uses R for occlusion, G for roughness and B for metallic.
output=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
output.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
output.nodes.new('NodeGroupInput')
output.nodes.new('NodeGroupOutput')
def finish(p,alpha):
    key=p.get('finish')
    if not key:return material(p['color'],alpha)
    label=key+'.'+p['color']
    if label in bpy.data.materials:return bpy.data.materials[label]
    m=material(p['color']).copy()
    m.name=label
    tree=m.node_tree
    bs=tree.nodes.get('Principled BSDF')
    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    def image(role,y):
        tex=node('TexImage',-1060,y)
        path=Path(source).with_suffix('.maps')/(key+'-'+role+'.png')
        tex.image=bpy.data.images.load(str(path),check_existing=True)
        if role!='base':tex.image.colorspace_settings.name='Non-Color'
        return tex.outputs[0]
    link=tree.links.new
    mix=node('Mix',-500,420)
    mix.data_type='RGBA'
    mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1
    mix.inputs[7].default_value=m.diffuse_color
    link(image('base',480),mix.inputs[6])
    link(mix.outputs[2],bs.inputs['Base Color'])
    if key=='bark':return m
    channels=node('SeparateColor',-630,40)
    link(image('orm',100),channels.inputs[0])
    link(channels.outputs[1],bs.inputs['Roughness'])
    link(channels.outputs[2],bs.inputs['Metallic'])
    ao=node('Group',-340,-160)
    ao.node_tree=output
    link(channels.outputs[0],ao.inputs[0])
    normals=node('NormalMap',-500,-390)
    link(image('normal',-310),normals.inputs['Color'])
    link(normals.outputs[0],bs.inputs['Normal'])
    return m

def panel_mesh(mesh,p):
    points,uv,quads=p['points'],p['uv'],p['quads']
    # Weld face corners while retaining their individual UV seams.
    ids={}
    corners=[]
    for j in quads:
        x,y,z=points[j*3:j*3+3]
        corners.append(ids.setdefault((x,-z,y),len(ids)))
    mesh.from_pydata(list(ids),[],[corners[k:k+4] for k in range(0,len(corners),4)])
    layer=mesh.uv_layers.new(name='Surface')
    layer.data.foreach_set('uv',[a for j in quads for a in uv[2*j:2*j+2]])

def identify(obj,key,layer):
    obj['red_hill_id']=key
    obj['red_hill_layer']=layer+1

def block(i,p,alpha=1):
    name=f"{p['group']}.{i:04d}"
    w,d,h=p['w']/2,p['d']/2,p['h']/2
    assert min(w,d,h)>0
    mesh=bpy.data.meshes.new(name)
    if 'points' in p:
        panel_mesh(mesh,p)
    else:
        mesh.from_pydata([(x,y,z) for z in (-h,h) for y in (-d,d) for x in (-w,w)],[],
        [(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
    mesh.update()
    o=bpy.data.objects.new(name,mesh)
    if 'id' in p:identify(o,p['id'],p['layer'])
    o.location=(p['x'],-p['z'],p['y'])
    group(p['group']).objects.link(o)
    o.data.materials.append(finish(p,alpha))
    if p.get('radius') or min(w,d,h)>.009:
        bevel=o.modifiers.new('Edge radius','BEVEL')
        bevel.width=p.get('radius') or min(.007,min(w,d,h)*.16)
        bevel.segments=4 if bevel.width>.014 else 2
        bevel.harden_normals=True
for i,p in enumerate(data['parts']):block(i,p)
block(1,dict(id='water',layer=3,group='Water',x=-.25,y=-.052,z=3,w=4.5,h=.008,d=10,color='419ca6'),.48)
block(1,dict(id='glass',layer=4,group='Glass',x=4.925,y=1.64,z=-2,w=.012,h=2.72,d=3.96,color='87a9b1'),.22)
# Convert Y-up instance transforms to Blender Z-up, retaining linked instances.
basis=Matrix.Rotation(math.pi/2,4,'X')
for asset in data['placements']:
    src=Path(__file__).resolve().parents[1]/'assets/gardens/red-hill/models'/(asset['name']+'.glb')
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(src))
    added=set(bpy.data.objects)-before
    obj=next(o for o in added if o.type=='MESH')
    geo=obj.data.copy()
    geo.transform(obj.matrix_world)
    lo=[min(v.co[k] for v in geo.vertices) for k in range(3)]
    hi=[max(v.co[k] for v in geo.vertices) for k in range(3)]
    geo.transform(Matrix.Translation((-(lo[0]+hi[0])/2,-(lo[1]+hi[1])/2,-lo[2])))
    scale=asset['height']/(hi[2]-lo[2])
    geo.transform(Matrix.Scale(scale,4))
    for o in added:bpy.data.objects.remove(o,do_unlink=True)
    for j,mat in enumerate(asset['matrices']):
        m=Matrix([mat[i:i+4] for i in range(0,16,4)]).transposed()
        instance=bpy.data.objects.new(f"{asset['name']}.{j:03d}",geo)
        group('Garden assets').objects.link(instance)
        kind=asset['name']
        identify(instance,f'{kind}-{j}',7 if kind=='Bollard' else 8 if kind in ('Planter','Lounge') else 6)
        instance.matrix_world=basis@m@basis.inverted()
for item in data.get('vegetation',[]):
    name=item['name']
    pts=item['points']
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(list(zip(pts[::3],pts[1::3],pts[2::3])),[],
                    [(i,i+1,i+2) for i in range(0,len(pts)//3,3)])
    geo.transform(basis)
    colors=item['colors']
    if colors:
        attr=geo.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
        attr.data.foreach_set('color',[v for i in range(0,len(colors),3) for v in (*colors[i:i+3],1)])
        mat=bpy.data.materials.new(name)
        mat.diffuse_color=(*[sum(colors[k::3])*3/len(colors) for k in range(3)],1)
        mat.use_nodes=True
        tree=mat.node_tree
        node=tree.nodes.new('ShaderNodeVertexColor')
        node.layer_name='Tint'
        tree.links.new(node.outputs['Color'],tree.nodes['Principled BSDF'].inputs['Base Color'])
    else:
        layer=geo.uv_layers.new(name='Bark')
        layer.data.foreach_set('uv',item['uv'])
        mat=finish(dict(finish='bark',color='d5c7b5'),1)
    geo.materials.append(mat)
    for j,values in enumerate(item['ms']):
        obj=bpy.data.objects.new(f"{name}.{j:03d}",geo)
        group('Trees' if name.startswith(('Eucalyptus','Bark')) else 'Understorey').objects.link(obj)
        m=Matrix([values[i:i+4] for i in range(0,16,4)]).transposed()
        identify(obj,'Tree-0' if name.startswith('Bark') else f'{name}-{j}',6)
        obj.matrix_world=basis@m@basis.inverted()
# Keep indicative services out of standard views and the presentation GLB.
if data.get('services'):
    services=group('Concept only - foundations and services')
    for row in data['services']:
        dims=[row['w'],row['h'],row['d']]
        axis=row.get('axis')
        if axis is None:
            bpy.ops.mesh.primitive_cube_add(size=1)
            obj=bpy.context.object
            obj.scale=(dims[0],dims[2],dims[1])
        else:
            bpy.ops.mesh.primitive_cylinder_add(vertices=16,radius=min(dims)/2,depth=dims[axis])
            obj=bpy.context.object
            obj.rotation_euler=(math.pi/2 if axis==2 else 0,math.pi/2 if axis==0 else 0,0)
        obj.name=row['id']
        obj.location=(row['x'],-row['z'],row['y'])
        obj.data.materials.append(material(row['color'][1:]))
        identify(obj,row['id'],row['layer'])
        for col in list(obj.users_collection):col.objects.unlink(obj)
        services.objects.link(obj)
    services.hide_render=services.hide_viewport=True
bpy.ops.object.camera_add(location=(-15,-33,37))
cam=bpy.context.object
cam.rotation_euler=(Vector((1,0,0))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=45;scene.camera=cam
bpy.ops.object.light_add(type='SUN',location=(0,0,15))
sun=bpy.context.object;sun.rotation_euler=(.39,-.5,.22);sun.data.energy=3
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.33,.35,.38)
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            a.spaces.active.region_3d.view_distance=36
            a.spaces.active.shading.color_type='MATERIAL'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(Path(dest).resolve()),compress=True)
print('SAVED',len(scene.objects),{n:len(c.objects) for n,c in groups.items()})

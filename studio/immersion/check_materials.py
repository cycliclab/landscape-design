"""Check the actual exported Red Hill GLB, including colour multipliers."""
import json, struct, sys
from pathlib import Path

with Path(sys.argv[1]).open('rb') as f:
    magic,version,length,size,kind=struct.unpack('<4sIII4s',f.read(20))
    assert magic==b'glTF' and version==2 and kind==b'JSON'
    assert length==Path(sys.argv[1]).stat().st_size
    model=json.loads(f.read(size))
    binary=f.tell()+8
def check_size(texture,key):
    image=model['images'][model['textures'][texture['index']]['source']]
    view=model['bufferViews'][image['bufferView']]
    size=1024 if key in {'sandstone','oak','brushed','linen'} else 512
    with Path(sys.argv[1]).open('rb') as data:
        data.seek(binary+view.get('byteOffset',0))
        header=data.read(24)
    assert header[:4]==b'\x89PNG' and struct.unpack('>II',header[16:24])==(size,size),image
assert all('bufferView' in image for image in model['images'])
surfaces=set()
textured=0
for mesh in model['meshes']:
    for prim in mesh['primitives']:
        mat=model['materials'][prim['material']]
        name=mat['name']
        if 'TEXCOORD_0' in prim['attributes']:textured+=1
        if '.' not in name:continue
        key,hexcode=name.split('.',1)
        if key not in {'basalt','sandstone','linen','brushed','powder','oak','soil','concrete','ceramic','bark'}:continue
        assert 'TEXCOORD_0' in prim['attributes'],mesh['name']
        pbr=mat['pbrMetallicRoughness']
        assert 'baseColorTexture' in pbr
        for i,channel in enumerate(pbr.get('baseColorFactor',[1]*4)[:3]):
            srgb=int(hexcode[2*i:2*i+2],16)/255
            linear=srgb/12.92 if srgb<=.04045 else ((srgb+.055)/1.055)**2.4
            assert abs(linear-channel)<.001,name
        if key=='bark':continue
        assert 'normalTexture' in mat
        assert mat['occlusionTexture']['index']==pbr['metallicRoughnessTexture']['index']
        if '--v30' in sys.argv:
            for tex in [pbr['baseColorTexture'],pbr['metallicRoughnessTexture'],mat['normalTexture']]:
                check_size(tex,key)
        surfaces.add(key)
assert len(surfaces)==9 and textured>=1091
print('PASS',len(surfaces),'PBR families,',textured,'UV primitives')
if '--delivery' in sys.argv:
    extras=[node.get('extras',{}) for node in model['nodes']]
    panels=[e['red_hill_id'] for e in extras if e.get('red_hill_id','').startswith('panel-')]
    assert len(panels)==1294 and set(panels)=={f'panel-{i}' for i in range(1,1295)}
    assert {e['red_hill_layer'] for e in extras if 'red_hill_id' in e}==set(range(1,10))
    assert not any(e.get('red_hill_id') in {'drain','filter','feed','return'} for e in extras)
    print('PASS: all 1294 panel IDs, nine layer keys, presentation export')

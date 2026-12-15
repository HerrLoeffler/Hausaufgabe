"""Separate, temporary Blender data. Reads 4 poses from POSE_VERGLEICH and leaves the film untouched."""
import json,runpy,re
from pathlib import Path
import math,bpy,numpy as np
from mathutils import Matrix

ROOT=Path(__file__).resolve().parents[1]
plan_for=runpy.run_path(str(ROOT/'pose'/'uebernehmen.py'))['uebernehmen']
def copy_pose(source,pose,scene,anchor):
    n=pose['actor'].title()
    geom=[obj for obj in source.objects if obj.type=='MESH' and 'Grundfarbe' in obj and obj.name.startswith(n+' • ')]
    if len(geom)!=len(pose['parts']):raise ValueError(n+' passt nicht zur Filmfassung')
    axis=bpy.data.objects.new(n+' • Probe',None)
    scene.collection.objects.link(axis)
    axis.location=anchor;axis.rotation_euler.x=-math.pi/2
    table={None:axis}
    observed=[]
    def create(data,record):
        obj=bpy.data.objects.new(record['object']+' · Test',data)
        scene.collection.objects.link(obj)
        obj.parent=table[record['parent']]
        obj.matrix_parent_inverse=Matrix(record['matrix_parent_inverse'])
        obj.location=record['location'];obj.rotation_euler=record['rotation_euler'];obj.scale=record['scale']
        obj.hide_render=record['hidden']
        observed.append((obj,record))
        return obj
    for name,row in pose['joints'].items():table[name]=create(None,row)
    parts=json.loads((ROOT/'layout'/(pose['actor']+'.json')).read_text())['part']
    for i,row in pose['parts'].items():
        key=re.sub(r'\.\d+$','',row['object'])
        if (not geom[i].name.startswith(key[:48]) or len(geom[i].data.vertices)!=parts[i][3]
            or len(geom[i].data.polygons)!=parts[i][5] or geom[i]['Grundfarbe']!=parts[i][7]):
            raise ValueError((geom[i].name,row['object'],i))
        create(geom[i].data,row)
    return axis,observed
def run():
    assert not bpy.app.is_job_running('RENDER')
    folder=ROOT/'proof'
    src=bpy.data.scenes[(folder/'scene').read_text()]
    assert src.get('GC05')
    casts=[]
    temp=bpy.data.scenes.new('Atelier • isolierte Posenprobe 05')
    try:
        for i,name in enumerate(('coco','remy','emmi','wilma')):
            pose=plan_for((folder/('schnitt-'+name+'.json')).read_text())
            casts.append(copy_pose(src,pose,temp,([-2.77,-.88,1.04,2.77][i],-1.,0.)))
        camera=bpy.data.objects.new('Atelier • Probe',src.camera.data)
        camera.location=(0,.08,12)
        temp.collection.objects.link(camera);temp.camera=camera
        temp.world=src.world
        temp.render.engine='BLENDER_WORKBENCH'
        temp.display.shading.light='FLAT';temp.display.shading.color_type='TEXTURE'
        temp.display.shading.show_shadows=False;temp.display.shading.show_cavity=False
        temp.view_settings.view_transform='Standard'
        temp.render.resolution_x=1152;temp.render.resolution_y=480;temp.render.resolution_percentage=100
        temp.render.image_settings.file_format='JPEG'
        temp.render.filepath=str(folder/'Atelier.jpg')
        temp.render.use_overwrite=True
        temp.frame_set(1)
        bpy.ops.render.render(write_still=True,scene=temp.name)
        counts=[len(c[1]) for c in casts]
        err=[]
        # In a background scene matrix_world can be stale on a hidden lid.
        # Compose Blender's current local matrices, including corrective parenting, even for hidden pieces.
        for axis,observed in casts:
            composed={axis:Matrix.Identity(4)}
            for ob,ref in observed:
                composed[ob]=composed[ob.parent] @ ob.matrix_parent_inverse @ ob.matrix_basis
                actual=np.array(composed[ob])
                err.append(float(np.max(abs(actual-np.array(ref['world'])))))
        details={'models':len(casts),'counts':counts,'parts_and_joints':sum(counts),'max_error':max(err)}
        (folder/'atelierprobe.json').write_text(json.dumps(details,indent=2))
        assert max(err)<2e-5,details
        print(details)
    finally:
        owned=list(temp.objects)
        bpy.data.scenes.remove(temp)
        bpy.data.batch_remove(ids=[obj for obj in owned if not obj.users])
if __name__=='__main__':run()

import bpy, math, os
from mathutils import Vector
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
def mat(name, color, rough=.6, metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    return m
def box(name, loc, size, material):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material);return o
def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
green=mat('Green acrylic',(.035,.22,.115),.87);surround=mat('Dark forest',(.024,.077,.054),.88);white=mat('Ivory lines',(.88,.9,.76),.65);wall=mat('Lime plaster',(.59,.65,.49),.8);tile=mat('Glazed ceramic',(.028,.22,.12),.28);iron=mat('Green steel',(.022,.048,.036),.4,.4);net=mat('Net',(.12,.17,.13),.8)
# Material surface variation and fine physical relief.
def surface_noise(material, low, high, scale, strength, distance):
    nt=material.node_tree
    bs=nt.nodes.get('Principled BSDF')
    tex=nt.nodes.new('ShaderNodeTexNoise');tex.inputs['Scale'].default_value=scale;tex.inputs['Detail'].default_value=3
    coords=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(coords.outputs['Object'],tex.inputs['Vector'])
    ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.color_ramp.elements[0].position=.15;ramp.color_ramp.elements[0].color=(*low,1);ramp.color_ramp.elements[1].position=.85;ramp.color_ramp.elements[1].color=(*high,1)
    nt.links.new(tex.outputs['Fac'],ramp.inputs['Fac']);nt.links.new(ramp.outputs['Color'],bs.inputs['Base Color'])
    bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=distance
    nt.links.new(tex.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
surface_noise(green,(.026,.155,.077),(.047,.245,.124),115,.28,.009)
surface_noise(surround,(.016,.057,.039),(.031,.091,.063),65,.18,.012)
surface_noise(wall,(.52,.57,.44),(.70,.72,.57),18,.15,.014)
surface_noise(tile,(.018,.16,.08),(.043,.26,.14),10,.09,.003)
box('Foundation',(0,0,-.22),(22,34,.4),surround)
box('Court',(0,0,-.045),(12,25,.08),green)
# 23.77 x 10.97 metre doubles lines; 8.23 metre singles.
def line(x,y,w,h):box('Court marking',(x,y,.002),(w,h,.008),white)
for x in [-5.485,5.485,-4.115,4.115]:line(x,0,.05,23.77)
for y in [-11.885,11.885]:line(0,y,10.97,.05)
for y in [-6.4,6.4]:line(0,y,8.23,.05)
line(0,0,.05,12.8)
for y in [-11.6,11.6]:line(0,y,.05,.5)
# Fine net strands, tape and posts.
for i in range(75):box('Net vertical',(-5.65+i*11.3/74,0,.48),(.013,.014,.94),net)
for i in range(13):box('Net horizontal',(0,0,.08+i*.07),(11.3,.014,.012),net)
box('Net tape',(0,0,.98),(11.45,.055,.055),white)
for x in [-5.8,5.8]:box('Net post',(x,0,.52),(.1,.1,1.04),iron)
# Andalusian club pavilion, glazed geometric frieze.
box('Far wall',(0,14.4,1.2),(21,.42,2.4),wall)
box('Wall base',(0,14.15,.42),(21,.12,.84),tile)
for i in range(34):
    x=-9.9+i*.6
    box('Ivory tile',(x,14.07,.75),(.57,.055,.57),white)
    o=box('Ceramic diamond',(x,14.035,.75),(.32,.025,.32),tile);o.rotation_euler.y=math.pi/4
    o=box('Small ivory diamond',(x,14.015,.75),(.12,.025,.12),white);o.rotation_euler.y=math.pi/4
box('Glazed cap',(0,14.06,1.08),(21,.22,.08),tile)
for x in [-10,-5,0,5,10]:
    box('Wall pilaster',(x,14.0,1.7),(.28,.65,3.4),wall)
    box('Pilaster cap',(x,14,3.4),(.45,.8,.14),white)
for x in [-10.2,10.2]:
    box('Side wall',(x,0,.5),(.3,28,1),tile)
    for y in range(-13,15,2):box('Fence post',(x,y,1.5),(.09,.09,3),iron)
    for z in [1.1,1.7,2.3,2.9]:box('Fence rail',(x,0,z),(.055,28,.055),iron)
# Floodlights, soft architectural lighting.
for x in [-8.7,8.7]:
    for y in [-9,9]:
        box('Light mast',(x,y,4.2),(.14,.14,8.4),iron)
        box('Lamp housing',(x,y,8.2),(1.2,.35,.28),white)
        bpy.ops.object.light_add(type='AREA',location=(x,y,8.05));l=bpy.context.object;l.data.energy=2900;l.data.shape='RECTANGLE';l.data.size=2.2;l.data.size_y=.7;l.data.color=(.92,1,.91);aim(l,(0,y*.35,0))
bpy.ops.object.light_add(type='AREA',location=(0,-6,12));l=bpy.context.object;l.data.energy=1200;l.data.size=9;aim(l,(0,0,0))
s=bpy.context.scene
s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.055,.10,.08,1);s.world.node_tree.nodes['Background'].inputs[1].default_value=.32
bpy.ops.object.camera_add(location=(0,-22.6,20.8));cam=bpy.context.object;aim(cam,(0,1.2,0));cam.data.type='PERSP';cam.data.lens=36;s.camera=cam
s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=False;s.cycles.samples=96
s.render.resolution_x=960;s.render.resolution_y=1180;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.filepath=os.environ.get('COURT_OUTPUT','/tmp/fantasy-court.png')
bpy.ops.render.render(write_still=True)

import bpy, math, os
from math import *
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def link(o):
 bpy.context.collection.objects.link(o)
 return o
def material(name,c,m=0,r=.36):
 a=bpy.data.materials.new(name); a.use_nodes=True
 b=a.node_tree.nodes['Principled BSDF'].inputs
 b['Base Color'].default_value=(*c,1); b['Metallic'].default_value=m;b['Roughness'].default_value=r
 if name=='Pearl': b['Coat Weight'].default_value=.55
 if name=='Smoke': b['Alpha'].default_value=.91;a.surface_render_method='BLENDED'
 return a
white=material('Pearl',(.91,.92,.89),.28,.18)
glass=material('Smoke',(.009,.023,.043),.45,.115)
trim=material('Trim',(.009,.011,.014))
rubber=material('Rubber',(.016,.017,.02),0,.72)
steel=material('Gunmetal',(.095,.102,.115),.78,.28)
silver=material('Chrome',(.72,.75,.79),.93,.15)
red=material('Tail',(.52,.003,.019),.38,.19)
lamp=material('Head',(.65,.76,.82),.57,.14)
fog=material('Fog',(.49,.55,.6),.6,.19)
lens=material('Lens',(.34,.48,.55),.63,.085)
lens.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.42
lens.surface_render_method='BLENDED'
clear=material('Reverse',(.67,.64,.59),.49,.25)
dash=material('Dash',(.02,.38,.49))
def hinge(n,p):
 o=link(bpy.data.objects.new(n,None));o.location=p;return o
hood=hinge('Hood',(0,-.89,.984));boot=hinge('Trunk',(0,1.58,1.033))
parts={}
def mesh(mat,v,f,parent=None,smooth=True):
 vs,fs,flags=parts.setdefault((parent,mat),([],[],[]));n=len(vs)
 vs.extend(v);fs.extend(tuple(i+n for i in face) for face in f);flags.extend([smooth]*len(f))
def grid(m,rows,p=None):
 n=len(rows[0]);mesh(m,sum(rows,[]),[(k,k+1,k+n+1,k+n) for j in range(len(rows)-1) for i in range(n-1) for k in [j*n+i]],p)
def seq(n):return [i/n for i in range(n+1)]
def ball(m,c,d,p=None,n=16):
 grid(m,[[(c[0]+d[0]*cos(a)*cos(b),c[1]+d[1]*sin(a)*cos(b),c[2]+d[2]*sin(b)) for a in [t*2*pi for t in seq(n)]] for b in [(t-.5)*pi for t in seq(8)]],p)
def tube(m,path,r,p=None,n=8):
 rows=[]
 for i,c in enumerate(path):
  w=(Vector(path[min(i+1,len(path)-1)])-Vector(path[max(i-1,0)])).normalized()
  u=w.orthogonal().normalized() if not i else (u-w*u.dot(w)).normalized()
  rows.append([Vector(c)+r*(u*cos(t*2*pi)+w.cross(u)*sin(t*2*pi)) for t in seq(n)])
 grid(m,rows,p)
def poly(m,points,p=None):
 mesh(m,points,[range(len(points))],p,False)
def curve(keys,x):
 for (a,b),(c,d) in zip(keys,keys[1:]):
  if x<=c:return b+(x-a)*(d-b)/(c-a)
 return keys[-1][1]
def belt(y):return curve([(-2.17,.756),(-1.84,.844),(-1.3,.92),(-.89,.967),(.45,1.016),(1.6,1.075),(2.17,1.026)],y)
def width(y):return curve([(-2.17,.51),(-2.1,.684),(-1.96,.776),(-1.75,.837),(-1.43,.848),(0,.843),(1.54,.85),(1.96,.812),(2.1,.75),(2.17,.562)],y)
def side(y,z):return width(y)+curve([(0,-.035),(.175,-.025),(.21,-.016),(.257,-.023),(.34,-.007),(.63,.003),(.82,.001),(.875,.004),(.92,-.016),(1.4,-.12)],z)
def bottom(y):
 a=abs(abs(y)-1.275)
 return .32+sqrt(.366**2-a*a) if a<=.366 else .159
def panel(y,x):
 z=belt(y)
 return (side(y,z)*x,y,z+(.024+.033*min(1,abs(y+.89)))*(1-x*x))
for p,a,b in [(hood,-2.17,-.89),(boot,1.58,2.17)]:
 for l,h,par in [(-1,-.715,None),(-.711,.711,p),(.715,1,None)]:
  grid(white,[[panel(a+(b-a)*t,l+(h-l)*u) for u in seq(20)] for t in seq(54)],par)
 for x in [-.713,.713]:tube(trim,[panel(a+(b-a)*t,x) for t in seq(40)],.002)
for s in [-1,1]:
 front=hinge('FrontDoor'+str(s),(s*.816,-.878,.82))
 rear=hinge('RearDoor'+str(s),(s*.816,.225,.85))
 for a,b,p in [(-2.17,-.882,None),(-.877,.216,front),(.221,1.176,rear),(1.181,2.17,None)]:
  rows=[]
  for t in seq(82):
   y=a+t*(b-a);lo=bottom(y);hi=belt(y)
   rows.append([(s*side(y,z),y,z) for z in [lo]+[max(lo,v) for v in [.19,.215,.26,.34,.62,hi-.105,hi-.086,hi-.07,hi-.02,hi]]])
  grid(white,rows,p)
  if p:
   tube(trim,rows[0],.003,p);tube(trim,rows[-1],.003,p)
   y=b-(.165 if p==front else .226);z=belt(y)-.117
   ball(steel,(s*.84,y,z),(.01,.09,.023),p);ball(white,(s*.857,y,z),(.018,.097,.019),p)
 tube(white,[(s*.81,y,.174) for y in [-.91,.91]],.03)
 for y in [-1.275,1.275]:
  arc=[(s*(width(y)+.003),y+.364*cos(t*pi),.32+.364*sin(t*pi)) for t in seq(48)]
  tube(white,arc,.012)
  grid(trim,[arc,[(s*.57,b,c) for a,b,c in arc]])
  poly(trim,[(s*.57,b,c) for a,b,c in arc])
 # window surrounds and pillars
 def win(y,t):
  h=curve([(-.89,.001),(-.55,.228),(-.28,.371),(-.07,.427),(.22,.433),(.66,.39),(.88,.318),(1.12,.194),(1.58,.002)],y)
  z=belt(y)+h*t
  return (s*(side(y,belt(y))-.156*t*h/.43),y,z)
 for a,b,p in [(-.89,.218,front),(.218,1.17,rear),(1.17,1.58,None)]:
  def strip(m,l,h,off):
   grid(m,[[Vector(win(a+(b-a)*u,l+(h-l)*t))+Vector((s*off,0,0)) for t in seq(5)] for u in seq(50)],p)
  strip(white,0,.05,0);strip(white,.89,1,0)
  if not p:strip(white,.05,.89,0);continue
  strip(glass,.05,.89,0);strip(trim,.05,.078,.002);strip(trim,.84,.91,.006);strip(glass,.77,.86,.013)
  for y in ([a+.09,b-.025] if p==front else [a+.023,.925,b-.04]):
   tube(trim,[win(y+.03*t,t) for t in [.04,.92]],.024 if y!=.925 else .009,p)
 tube(trim,[(s*.802,-.69,1.006),(s*.941,-.71,1.042)],.027,front)
 ball(trim,(s*.934,-.71,1.064),(.109,.065,.061),front)
 ball(white,(s*.934,-.73,1.077),(.11,.06,.052),front)
 ball(silver,(s*.934,-.651,1.065),(.088,.01,.04),front)
 # wheels, revolved tire and rim profiles
 for y in [-1.275,1.275]:
  def wheel(m,profile):
   grid(m,[[(s*x,y+r*cos(a),.318+r*sin(a)) for a in [t*2*pi for t in seq(64)]] for x,r in profile])
  wheel(rubber,[(.64,.196),(.63,.283),(.646,.31),(.665,.318),(.8,.318),(.817,.312),(.832,.284),(.835,.223),(.82,.2)])
  for i in range(56):
   a=i*pi/28
   for x,d in [(.666,1),(.802,-1)]:
    grid(trim,[[(s*(x+d*u*.032),y+.3185*cos(a+.05*u+t),.318+.3185*sin(a+.05*u+t)) for u in [0,1]] for t in [0,.012]])
  for x in [.68,.714,.75,.79]:wheel(trim,[(x-.004,.319),(x+.004,.319)])
  for r in [.222,.282,.286]:wheel(trim,[(.835,r),(.836,r+.002)])
  wheel(steel,[(.65,.209),(.835,.213),(.839,.203),(.83,.19),(.657,.19)])
  wheel(trim,[(.778,0),(.778,.2)])
  wheel(steel,[(.787,.045),(.787,.158)])
  wheel(silver,[(.84,0),(.84,.028)])
  for i in range(10):
   a=i*pi/5
   grid(steel,[[(s*(x-d),y+r*cos(a+b+q),.318+r*sin(a+b+q)) for q,d in [(-w,.018),(-w,0),(w,0),(w,.018)]] for x,r,w,b in [(.837,.022,.345,0),(.819,.069,.188,0),(.838,.178,.054,.105),(.833,.209,.077,.12)]])
  for i in range(4):ball(silver,(s*.841,y+.04*cos(i*pi/2),.318+.04*sin(i*pi/2)),(.007,.008,.008))
for a,b,m in [(-.89,-.16,glass),(-.16,.806,white),(.806,1.58,glass)]:
 for l,h,k in [(-1,-.926,white),(-.926,.926,m),(.926,1,white)]:
  grid(k,[[(x*u,y,z+.032*(1-u*u)) for u in [l+(h-l)*v for v in seq(32)]] for x,y,z in [win(a+(b-a)*t,1) for t in seq(44)]])
# fascia surface follows corner radii
for s in [-1,1]:
 def face(x,z,d=.006):
  y=curve([(0,2.174),(.49,2.17),(.677,2.101),(.77,1.96),(.831,1.76)],abs(x)) if s<0 else curve([(0,2.174),(.54,2.17),(.751,2.1),(.81,1.96),(.85,1.54)],abs(x))
  return (x*(1+.011*min(1,abs(x)**6*5)),s*(y+d),z)
 def band(m,keys,d=.01,p=None):
  for k,l in zip(keys,keys[1:]):
   a,b,z,h=k;c,e,f,g=l
   grid(m,[[face((a+(b-a)*t)*(1-u)+(c+(e-c)*t)*u,(z+(h-z)*t)*(1-u)+(f+(g-f)*t)*u,d) for u in seq(22)] for t in seq(4)],p)
 for low,high,par in [(.159,.56,None),(.56,belt(s*2.17),boot if s>0 else None)]:
  grid(white,[[(x*side(s*2.17,z),s*2.17,z+t*.057*(1-x*x) if low>.5 else z) for x in [2*u-1 for u in seq(40)]] for t in seq(10) for z in [low+(high-low)*t]],par)
 for j in [-1,1]:
  grid(white,[[face(j*.782*u,z,d*(1-u**6)) for u in seq(48)] for z,d in [(.159,0),(.17,.022),(.203,.032),(.235,.009),(.345,.006),(.396,.016),(.46,.019),(.512,.014),(.55,0)]])
  tube(white,[face(j*.78*u,.179,.022*(1-u**6)) for u in seq(32)],.014)
 for j in [-1,1]:
  if s<0:
   keys=[(.344,.416,.511,.752),(.59,.625,.568,.762),(.742,.755,.645,.779),(.798,.8,.737,.791)]
   band(trim,[(j*a,j*b,c,d) for a,b,c,d in keys],.026)
   band(steel,[(j*a,j*b,c+.012,d-.013) for a,b,c,d in keys],.029)
   tube(silver,[face(j*x,.558+.105*(x-.56),.035) for x in [.385,.47,.56]],.005)
   for x,r,z in [(.48,.056,.647),(.615,.049,.675),(.718,.029,.72)]:
    for m,q in [(silver,1),(trim,.84),(lamp,.63)]:
     grid(m,[[face(j*(x+r*q*u*cos(t*2*pi)),z+r*q*u*sin(t*2*pi),.032+(1-q)*.021) for t in seq(24)] for u in [.001,.55,1]])
   for z in [.728,.737]:
    tube(silver,[face(j*x,z+.048*(x-.4),.046) for x in [.42,.49,.58,.68,.735,.773]],.003)
   band(lens,[(j*a,j*b,c+.004,d-.006) for a,b,c,d in keys],.049)
   grid(trim,[[face(j*(.59+.107*r*cos(t*2*pi)),.289+.052*r*sin(t*2*pi),.022) for t in seq(32)] for r in [.001,.5,1]])
   ball(fog,face(j*.594,.287,.031),(.039,.019,.033))
  else:
   band(red,[(j*.473,j*.478,.647,.877),(j*.68,j*.72,.65,.96),(j*.79,j*.815,.685,.879)],.024)
   band(clear,[(j*.48,j*.484,.65,.726),(j*.68,j*.707,.654,.734),(j*.79,j*.796,.69,.747)],.029)
   grid(white,[[(j*x,y,z) for y,z in [(1.707,1.08),(2.108,1.06),(2.233,1.288),(2.055,1.292),(1.707,1.08)]] for x in [.566,.607]],boot)
   for x in [.566,.607]:poly(white,[(j*x,y,z) for y,z in [(1.707,1.08),(2.108,1.06),(2.233,1.288),(2.055,1.292)]],boot)
 if s<0:
  band(trim,[(-.43,.43,.749,.749),(-.345,.345,.509,.509)])
  for i in range(3):
   w=.345+.028*i;z=.52+.078*i
   band(steel,[(-w,w,z,z),(-w-.023,w+.023,z+.049,z+.049)],.02)
   tube(silver,[face(x,z,.023) for x in [-w,w]],.004)
  band(trim,[(-.39,.39,.385,.385),(-.34,.34,.208,.208)],.032)
  for z in [.24,.29,.34]:tube(steel,[face(x,z,.037) for x in [-.34,.34]],.005)
 else:
  ball(white,(0,2.145,1.292),(.65,.102,.023),boot)
  band(silver,[(-.437,.437,.821,.821),(-.41,.41,.869,.869)],.026,boot)
  tube(steel,[(.46,1.86,.142),(.46,2.212,.142)],.041)
  ball(trim,(.46,2.212,.142),(.036,.003,.036))
 p=boot if s>0 else None
 z=.93 if p else .637
 for path in [[(-.06,.049),(-.051,-.048),(.051,-.048),(.06,.049),(-.06,.049)],[(-.034,.046),(-.026,0),(.026,0),(.034,.046)],[(-.026,0),(-.03,-.047)],[(.026,0),(.03,-.047)]]:
  tube(silver,[(x,s*2.217,z+h) for x,h in path],.007,p)
 z=.703 if p else .423
 band(white,[(-.195,.195,z-.069,z-.069),(-.195,.195,z+.069,z+.069)],.052,p)
 font=bpy.data.curves.new('Plate','FONT');font.body='jmendiola.com';font.align_x='CENTER';font.align_y='CENTER';font.size=.073;font.extrude=.001;font.materials.append(trim)
 o=link(bpy.data.objects.new('Plate',font));o.rotation_euler=(pi/2,0,pi if p else 0);o.location=(0,s*2.231,z)
 bpy.context.view_layer.update()
 font.size *= .352 / o.dimensions.x
 bpy.context.view_layer.update()
 bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False)
 if p:o.parent=p;o.location-=p.location
for x in [-.805,.805]:
 for y in [-.88,.218]:
  tube(trim,[(x,y,.203),(x,y,1.0)],.025)
 tube(trim,[(x,-.88,.215),(x,.94,.215)],.026)
for x in [-.39,.39]:
 for y in [-.08,.757]:
  ball(trim,(x,y,.505),(.29,.298,.112));ball(trim,(x,y+.218,.83),(.281,.119,.339));ball(trim,(x,y+.224,1.159),(.144,.085,.103))
ball(trim,(0,-.69,.855),(.81,.272,.127))
tube(trim,[(-.39+.171*cos(t*2*pi),-.4,.85+.171*sin(t*2*pi)) for t in seq(32)],.019)
for i in range(3):ball(dash,(-.49+i*.099,-.45,.887),(.043,.025,.044))
for i in range(6):ball(steel,(-.39+i*.154,-1.44,.652),(.083,.326,.122))
for y in [-.89,1.58]:
 poly(trim,[(-.79,y,.25),(.79,y,.25),(.79,y,.97),(-.79,y,.97)])
for x in [-.59,.59]:poly(trim,[(x,1.58,.25),(x,2.16,.25),(x,2.16,.97),(x,1.58,1.04)])
poly(trim,[(-.76,-2,.26),(.76,-2,.26),(.76,2,.26),(-.76,2,.26)])
for (p,m),(vs,fs,flags) in parts.items():
 data=bpy.data.meshes.new(m.name)
 data.from_pydata([Vector(v)-p.location for v in vs] if p else vs,[],fs);data.materials.append(m)
 for f,b in zip(data.polygons,flags):f.use_smooth=b
 o=link(bpy.data.objects.new(m.name,data));o.parent=p
bpy.ops.wm.save_as_mainfile(filepath=root+'/assets/City.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=root+'/public/city.glb',export_format='GLB',export_yup=True,export_cameras=False)

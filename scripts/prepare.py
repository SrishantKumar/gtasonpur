"""Run from project root with the overturemaps environment after replacing either source."""
import json, math, random, hashlib
from pathlib import Path
import shapely as s
from shapely.geometry import shape
from shapely.affinity import rotate
from shapely.ops import transform

base = Path('public')
widths = json.load(open('src/data/widths.json'))
sx = 111320*math.cos(math.radians(25.70))
bounds = s.box(-.03*sx,-2210.8,.03*sx,2210.8)
def project(f):
    return s.make_valid(transform(lambda x,y: ((x-85.18)*sx,(25.70-y)*110540),shape(f['geometry'])))
def load(name):
    return json.loads((base/(name+'.geojson')).read_bytes())['features']
def polygons(g):
    if g.geom_type=='Polygon' and g.area>=4:
        yield g
    elif hasattr(g,'geoms'):
        for part in g.geoms:
            yield from polygons(part)
def coords(g):
    return [s.geometry.mapping(p)['coordinates'] for p in polygons(g)]

excluded, streets = [], []
for f in load('sonepur'):
    p=f['properties']
    if p.get('building'): continue
    g=project(f).intersection(bounds)
    if g.is_empty: continue
    if p.get('highway')=='residential': streets.append(g)
    if p.get('highway'): radius=widths[p['highway']]/2
    elif p.get('railway'): radius=2.25
    elif p.get('waterway'): radius=1 if p['waterway']=='ditch' else 7
    else: radius=0
    excluded.append(g.buffer(radius+.42))
barrier=s.union_all(excluded)
s.prepare(barrier)
source=load('buildings')
footprints=[project(f).intersection(bounds) for f in source]
index=s.STRtree(footprints)
overrides,accepted={},{}
for i in sorted(range(len(source)),key=lambda k:-footprints[k].area):
    original=footprints[i]
    g=original
    if s.intersects(barrier,g): g=g.difference(barrier)
    for j in index.query(original):
        if j in accepted and g.intersects(accepted[j]):
            g=g.difference(accepted[j].buffer(.05))
    if g.area<max(4,original.area*.35): g=s.Polygon()
    if not g.is_empty: accepted[i]=g
    if g is not original or not bounds.contains_properly(g) or g.is_empty:
        overrides[source[i]['id']]=coords(g)
print('Kept',len(accepted),'Modified or omitted',len(overrides),flush=True)
# Reserve a wide gap around every source footprint, even discarded detections.
rng=random.Random(42)
houses=[]
for street in streets:
    if street.geom_type!='LineString':continue
    for d in range(20,int(street.length),64):
        a,b=street.interpolate(d),street.interpolate(d+1)
        angle=math.atan2(b.y-a.y,b.x-a.x)
        side=rng.choice([-1,1])
        x,y=a.x-side*11*math.sin(angle),a.y+side*11*math.cos(angle)
        h=rotate(s.box(x-4,y-3,x+4,y+3),angle,use_radians=True)
        if not bounds.contains(h) or barrier.intersects(h) or len(index.query(h,predicate='dwithin',distance=45)): continue
        if all(h.distance(k)>28 for k in houses):houses.append(h)
houseIndex=s.STRtree(houses)
trees=[]
for i in range(40300):
    x,y=rng.uniform(-3000,3000),rng.uniform(-2206,2206)
    point=s.Point(x,y)
    if barrier.intersects(point.buffer(2.5)) or len(index.query(point,predicate='dwithin',distance=3)):continue
    if len(houseIndex.query(point,predicate="dwithin",distance=3)):continue
    trees.append([round(x,2),round(y,2)])
print('Generated houses',len(houses),'Decorative trees',len(trees))
fixtures=[]
for i,g in accepted.items():
    if g.area<42 or rng.random()>.47:continue
    safe=g.buffer(-1.85)
    if safe.is_empty:continue
    center=safe.representative_point()
    fixtures.append([source[i]['id'],round(center.x,3),round(center.y,3)])
out=dict(fixtures=fixtures,overrides=overrides,houses=[dict(generated=True,parts=coords(h)) for h in houses],trees=trees,
         hashes={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in base.glob('*.geojson')})
(base/'layout.json').write_text(json.dumps(out,separators=(',',':')))

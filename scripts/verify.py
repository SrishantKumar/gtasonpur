"""Independent clearance audit of the delivered layout, using the overturemaps venv."""
import hashlib,json,math
from pathlib import Path
import shapely as s
from shapely.geometry import shape
data=Path('public')
layout=json.load(open(data/'layout.json'))
widths=json.load(open('src/data/widths.json'))
for path,digest in layout['hashes'].items():
    assert hashlib.sha256((data/path).read_bytes()).hexdigest()==digest
scale=111320*math.cos(math.radians(25.7))
box=s.box(-.03*scale,-2210.8,.03*scale,2210.8)
def world(f):
    return s.transform(shape(f['geometry']),lambda xy:(xy-[85.18,25.70])*[scale,-110540])
barriers=[]
for f in json.load(open(data/'sonepur.geojson'))['features']:
    p=f['properties']
    if 'building' in p:continue
    radius=widths[p['highway']]/2 if 'highway' in p else 2 if 'railway' in p else {'ditch':1,'river':7}.get(p.get('waterway'),0)
    barriers.append(world(f).intersection(box).buffer(radius))
buildings=[]
ids=set()
for f in json.load(open(data/'buildings.geojson'))['features']:
    key=f['id']
    assert key not in ids
    ids.add(key)
    if key in layout['overrides']:
        buildings.extend(s.Polygon(r[0],r[1:]) for r in layout['overrides'][key])
    else: buildings.append(world(f))
for home in layout['houses']:
    assert home['generated']
    buildings.extend(s.Polygon(r[0],r[1:]) for r in home['parts'])
assert all(s.is_valid(buildings))
assert all(s.covers(box,buildings))
a,b=s.STRtree(barriers).query(buildings,predicate='intersects')
print('Intersections with roads, railway or water:',len(a))
assert len(a)==0
a,b=s.STRtree(buildings).query(buildings,predicate='intersects')
pairs=[(i,j) for i,j in zip(a,b) if i<j and buildings[i].intersection(buildings[j]).area>1e-6]
print('Overlapping building pairs:',len(pairs),'Polygons checked:',len(buildings))
assert not pairs

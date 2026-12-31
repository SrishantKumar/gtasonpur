import widths from './widths.json' with { type: 'json' }
export const sx=111320*Math.cos(25.70*Math.PI/180), X=.03*sx, Z=2210.8
export const project=([lon,lat])=>[(lon-85.18)*sx,(25.7-lat)*110540]
export const roadWidth=type=>widths[type]??5
export function parts({type,coordinates:c}) {
  if(type==='LineString') return [[c.map(project)]]
  if(type==='MultiLineString') return c.map(line=>[line.map(project)])
  return (type==='Polygon'?[c]:type==='MultiPolygon'?c:[]).map(poly=>poly.map(r=>r.map(project)))
}
export function hash(id) {
  let n=2166136261
  for(const ch of id) n=Math.imul(n^ch.charCodeAt(0),16777619)
  return (n>>>0)/4294967296
}
export function height(p,id){
  const floors=Number(p.num_floors??p['building:levels'])
  return Number(p.height)>0?Number(p.height):floors>0?floors*3:3+hash(id)*6
}
export async function load(){
  const [osm,buildings,layout]=await Promise.all(['sonepur.geojson','buildings.geojson','layout.json'].map(async file=>{
    const res=await fetch('/'+file)
    if(!res.ok)throw Error('Cannot load '+file)
    return res.json()
  }))
  const homes=[]
  for(const f of buildings.features){
    const polygons=layout.overrides[f.id]??parts(f.geometry)
    if(polygons.length)homes.push({parts:polygons,height:height(f.properties,f.id),id:f.id})
  }
  for(const [i,h] of layout.houses.entries())homes.push({...h,id:'generated'+i,height:3+hash(String(i))*3})
  return {homes,fixtures:layout.fixtures,trees:layout.trees,features:osm.features.filter(f=>!f.properties.building)}
}

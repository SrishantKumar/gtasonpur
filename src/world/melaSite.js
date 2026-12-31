import {sx,project} from '../data/map.js'

// Anchor the east approach at the supplied GPS pin. Fit the midway between
// the existing neighbourhood to the north and the tracks to the south.
const [x,z]=project([85.18318,25.69318])
export const melaGate={name:'Sonepur Mela',x,z,yaw:Math.PI/2}
export const scale=.75,mx=x-108*scale,mz=z+20*scale
export const melaPoint=(u,v)=>({x:mx+u*scale,z:mz+v*scale})
export const inMela=([a,b])=>Math.abs(a-mx)<59*scale&&Math.abs(b-mz)<61*scale||
  Math.abs(a-mx)<5&&b>=mz-86&&b<mz||
  a>=mx&&a<=x+4&&b>=z-14&&b<mz+39

const lanes=[
  [[0,-70],[0,-20],[0,40]],
  [[49,-20],[102,-20],[108,-20]],
  [[102,-20],[102,40],[49,40]],
  [[0,-20],[-49,-20],[-49,40],[0,40],[49,40],[49,-20],[0,-20]]
]
// Routing uses shared vertices. Insert the north junction on the existing
// secondary road without changing the line or the source GeoJSON file.
export function connectMela(features){
  const road=features.find(f=>f.id==='way/44692423')
  const points=road.geometry.coordinates
  const lon=85.18+mx/sx
  const i=points.findIndex(([a,b],j)=>j>0&&a<lon&&points[j-1][0]>lon&&Math.abs(project([a,b])[1]-mz)<130)
  if(i<1)throw Error('Missing northern Mela junction')
  const [a,b]=points[i-1],[c,d]=points[i]
  const junction=[lon,b+(d-b)*(lon-a)/(c-a)]
  points.splice(i,0,junction)
  const roads=lanes.map((line,i)=>({
  id:'mela-'+i,type:'Feature',properties:{highway:'living_street',name:'Sonepur Mela'},
  geometry:{type:'LineString',coordinates:line.map(([x,z])=>[85.18+(mx+x*scale)/sx,25.7-(mz+z*scale)/110540])}
  }))
  roads[0].geometry.coordinates.unshift(junction)
  features.push(...roads)
}

export const stalls=[]
for(const side of [-1,1]){
  for(const z of [-46,-40,-34,-28,-12,-6,0,6,12,18,24,30])
    stalls.push([side*8,z,side])
  for(const z of [-12,-6,0,6,12,18,24,30])
    stalls.push([side*55,z,side])
}
// Small groups leave the lane open and gaps for pedestrians between shops.
export const shoppers=[]
for(const [x,z,s] of stalls){
  shoppers.push([x-s*3.4,z-1.3],[x-s*3.7,z-.55])
  if(z%4)shoppers.push([x-s*4.2,z+1.55])
}
export const booths=[[-37,-28],[-22,-28],[74,-7],[-34,-5],[-21,-5],[21,-9],[34,-9]]
for(const [x,z] of booths){
  const dir=z===-28?1:-1
  for(let i=0;i<9;i++)shoppers.push([x+Math.sin(i*8)*1.45,z+dir*(2+i*.39)])
}
// Shared footprints for navigation and the map.
export const plots=[
  [86,-26,2,2],[86,-14,2,2],[90,-33,1,10],
  ...booths.map(([x,z])=>[x,z,4,3]),
  ...stalls.map(([x,z])=>[x,z,4.8,5.8]),
  [-27,8,36,12],[26,9,25,25],[-30,-38,25,12],[81,13,27,27],
  [0,53,32,10],[-6,-54,3,3],[6,-54,3,3]
]
export function melaSurface(x,z,r){
  if(!inMela([x,z]))return
  x=(x-mx)/scale;z=(z-mz)/scale;r/=scale
  for(const [u,v,w,d] of plots)
    if(Math.abs(x-u)<w/2+r&&Math.abs(z-v)<d/2+r)return null
  for(const [u,v] of shoppers)if(Math.abs(x-u)<r+.24&&Math.abs(z-v)<r+.24)return null
  return 'Sonepur Mela'
}

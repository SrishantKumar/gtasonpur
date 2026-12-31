import {project,sx} from '../data/map.js'
import {housePoint} from './villageHouse.js'

// Metres. Pin used as centre, long axis estimated from the marked roof.
// Local +X goes into the property and +Z is right when facing the gate.
export const houseConfig={
  pin:[85.1649532671728,25.695420730152826],angle:16,
  width:8.2,depth:24.5,floor:3.2,parapet:1,
  plinth:.42,step:.36,rampWidth:.7,rampRun:1.12,
  bay:1.98,opening:3.46,gate:2.78,bevel:.88,cut:.52,
  sill:1.08,upperOpening:1.52,recess:.13,
  lip:.48,slab:.14,railBase:.22,rail:.035,
  laneOffset:2.25,poleOffset:.36,poleZ:-3.88,apron:.1525,apronWidth:4.35,apronLength:12.8
}
const c=houseConfig,[x,z]=project(c.pin)
export const homeYaw=-c.angle*Math.PI/180
const co=Math.cos(homeYaw),si=Math.sin(homeYaw)
export const front=-c.depth/2
const laneX=front-c.laneOffset
export function homePoint(u,v,yaw=homeYaw-Math.PI/2){
  return {x:x+u*co+v*si,z:z-u*si+v*co,yaw}
}
export function homeLocal(a,b){
  return [(a-x)*co-(b-z)*si,(a-x)*si+(b-z)*co]
}
export const visitHome={name:"Srishant’s home",onFoot:true,...homePoint(laneX,1.3),
  parking:homePoint(laneX+.34,3.55,homeYaw)}
export const homeLot=[[front,-c.width/2],[front,c.width/2],[-front,c.width/2],[-front,-c.width/2]]
  .map(([u,v])=>{const p=homePoint(u,v);return [p.x,p.z]})

export function apronHeight(a,b){
  if(Math.abs(a-x)>22||Math.abs(b-z)>14)return 0
  const [u,v]=homeLocal(a,b)
  return u>front-c.apronWidth&&u<front&&Math.abs(v)<c.apronLength/2?c.apron:0
}

export function homeSurface(a,b,r,bike){
  if(Math.abs(a-x)>22||Math.abs(b-z)>16)return
  const [u,v]=homeLocal(a,b)
  for(const offset of [-5,0,14])if(Math.hypot(u-front+c.poleOffset,v-c.poleZ-offset*.85)<.1+r)return null
  if(u>front-r&&u<front+3.68+r&&v>c.width/2-r&&v<c.width/2+.28+r)return null
  if(u>front-r&&u<front+.18+r&&v< -c.width/2+r&&v> -c.width/2-2.3-r)return null
  if(Math.abs(v)>c.width/2+r||u> -front+r)return
  const d=front-u
  if(d<r||bike&&d<2*c.step+r)return null
  if(Math.abs(v-c.bay)<c.rampWidth/2&&d<c.rampRun)return {y:c.plinth-(c.plinth-c.apron)*d/c.rampRun,label:visitHome.name}
  if(d<2*c.step)return {y:d<c.step?c.plinth:c.plinth/2,label:visitHome.name}
}

// Clip replacement candidates against oriented rectangles, including crossings
// where none of the original vertices land inside the new road or house.
function corridor([a,b],[e,f],half,pad=0){
  const len=Math.hypot(e-a,f-b),dx=(e-a)/len,dz=(f-b)/len
  return ring=>{
    let pts=ring.map(([u,v])=>[(u-a)*dx+(v-b)*dz,(v-b)*dx-(u-a)*dz])
    for(const [axis,sign,limit] of [[0,-1,pad],[0,1,len+pad],[1,1,half],[1,-1,half]]){
      if(!pts.length)return false
      const next=[]
      let p=pts.at(-1)
      for(const q of pts){
        const l=sign*p[axis]-limit,h=sign*q[axis]-limit
        if((l>0)!==(h>0))next.push(p.map((v,i)=>v+(q[i]-v)*l/(l-h)))
        if(h<=0)next.push(q)
        p=q
      }
      pts=next
    }
    return pts.length>0
  }
}
const xy=({x,z})=>[x,z]
const geo=([a,b])=>[85.18+a/sx,25.7-b/110540]

// GPS joins shared vertices. Split the actual way at each end of the lane.
function joinRoad(data,id,target){
  const main=data.features.find(f=>f.id===id).geometry.coordinates
  let best=Infinity,index,junction
  for(let i=1;i<main.length;i++){
    const [a,b]=project(main[i-1]),[e,f]=project(main[i]),u=e-a,v=f-b
    const t=Math.max(0,Math.min(1,((target[0]-a)*u+(target[1]-b)*v)/(u*u+v*v)))
    const q=[a+t*u,b+t*v],dist=Math.hypot(q[0]-target[0],q[1]-target[1])
    if(dist<best){best=dist;index=i;junction=q}
  }
  main.splice(index,0,geo(junction))
  return junction
}

export function connectHome(data){
  // The mapped road runs behind the property. The marked route instead
  // continues north from the gate, bending west of the old alignment.
  data.features=data.features.filter(f=>f.id!=='way/997068161')
  const south=joinRoad(data,'way/694292889',xy(housePoint(11.12,7.88)))
  const north=joinRoad(data,'way/996849135',[x+24.3,z-106.6])
  // Trace of the red centreline, in east/south metres relative to the pin.
  const bends=[[-11,-31],[-9.6,-39],[-5,-48],[-1.4,-56.5],[-1.9,-63],
    [1.3,-70],[4.4,-80.5],[6.4,-83.5],[12.4,-85],[15,-87.5],
    [18.7,-92.6],[21.2,-100.5]]
  // A single segment keeps the lane straight past both village lots.
  const line=[south,xy(housePoint(9.96,-28.5)),
    ...bends.map(([a,b])=>[x+a,z+b]),north]
  const id='local/home-lane'
  data.features.push({type:'Feature',id,properties:{'@id':id,highway:'service',surface:'compacted',generated:true},
    geometry:{type:'LineString',coordinates:line.map(geo)}})
  const areas=[corridor(xy(homePoint(front-1.2,0)),xy(homePoint(-front,0)),c.width/2+.04),
    ...line.slice(1).map((p,i)=>corridor(line[i],p,2.13,.24))]
  const overlaps=ring=>ring.some(([a,b])=>Math.abs(a-x)<50&&b>north[1]-10&&b<z+50)&&areas.some(test=>test(ring))
  const removed=new Set(data.homes.filter(h=>h.parts.some(([r])=>overlaps(r))).map(h=>h.id))
  // Superseded by the two adjoining village houses.
  removed.add('25690db1-6090-44a9-8585-2bdf3c1069b6')
  data.homes=data.homes.filter(h=>!removed.has(h.id))
  data.fixtures=data.fixtures.filter(([id])=>!removed.has(id))
  data.trees=data.trees.filter(p=>!overlaps([p]))
}

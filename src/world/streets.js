import {visitHome,homeSurface,apronHeight} from './homeSite.js'
import {visitHouse,houseSurface,streetHeight} from './villageHouse.js'
import {schoolSurface,visitSchool} from './schoolSite.js'
import {tailorSurface,visitTailor} from './tailorSite.js'
import {gx,gz,islandRadius,visitGaj,mandirSign} from './gajGrah.js'
import {grounds,sectors} from './melaDistrict.js'
import {melaGate,melaSurface} from './melaSite.js'
import {naulakhaFloor,visitN} from './naulakhaSite.js'
import {sanctuaryFloor} from './sanctum.js'
import {stationParking,stationSurface} from './station.js'
import {parts,roadWidth,X,Z} from '../data/map.js'
import {east,south,heading} from './mandir.js'

function inside(r,x,z){
  let hit=false
  for(let i=0,j=r.length-1;i<r.length;j=i++){
    const [a,b]=r[i],[c,d]=r[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit
  }
  return hit
}
function closest(x,z,{a,b,dx,dz,len}){
  const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(len*len)))
  const u=a+t*dx,v=b+t*dz
  return {x:u,z:v,d:Math.hypot(x-u,z-v)}
}
export function streets(data,field){
  const cells=new Map(), roads=[],rivers=[],water=[],rails=[]
  const key=(x,z)=>Math.floor(x/24)*1000+Math.floor(z/24)
  function put(obj,x,z,u,v,pad){
    for(let i=Math.floor((x-pad)/24);i<=Math.floor((u+pad)/24);i++)
      for(let j=Math.floor((z-pad)/24);j<=Math.floor((v+pad)/24);j++){
        const k=i*1000+j
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(obj)
      }
  }
  for(const {x,z,corners} of grounds)put({rings:[corners]},x-11,z-11,x+11,z+11,2)
  for(const h of data.homes)for(const rings of h.parts){
    const xs=rings[0].map(p=>p[0]),zs=rings[0].map(p=>p[1])
    put({rings},Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),1)
  }
  for(const [x,z] of data.trees)put({tree:true,x,z},x,z,x,z,1)
  put({tree:true,...mandirSign},mandirSign.x,mandirSign.z,mandirSign.x,mandirSign.z,2)
  for(const f of data.features){
    const p=f.properties
    for(const rings of parts(f.geometry)){
      if(p.natural==='water'){water.push(rings);continue}
      if(p.railway)rails.push(rings[0])
      if(!p.highway&&!p.waterway&&!p.railway)continue
      const line=rings[0]
      for(let i=1;i<line.length;i++){
        const [a,b]=line[i-1],[u,v]=line[i],dx=u-a,dz=v-b,len=Math.hypot(dx,dz)
        if(!len||Math.min(a,u)>X+8||Math.max(a,u)<-X-8||Math.min(b,v)>Z+8||Math.max(b,v)<-Z-8)continue
        const r={a,b,dx,dz,len,p,w:p.highway?roadWidth(p.highway):p.waterway==='river'?14:2}
        if(p.highway)roads.push(r)
        if(p.waterway)rivers.push(r)
        put(r,Math.min(a,u),Math.min(b,v),Math.max(a,u),Math.max(b,v),9)
      }
    }
  }
  function near(x,z,list=roads){
    let best={d:Infinity}
    for(const r of list){
      const q=closest(x,z,r)
      if(q.d<best.d&&Math.abs(q.x)<X-2&&Math.abs(q.z)<Z-2)best={...q,r,yaw:Math.atan2(-r.dx,-r.dz)}
    }
    return best
  }
  function sample(x,z,radius=.35,camera=false,bike=false){
    const bridge=field?.crossing(x,z,radius)
    if(bridge!==undefined)return bridge
    const tile=base(x,z,radius,camera,bike)
    if(tile&&field)tile.y+=field.ground(x,z)
    return tile
  }
  function base(x,z,radius,camera,bike){
    if(Math.abs(x)>X-1||Math.abs(z)>Z-1)return null
    const home=homeSurface(x,z,radius,bike)
    if(home!==undefined)return home
    const house=houseSurface(x,z,radius,camera)
    if(house!==undefined)return house
    const campus=schoolSurface(x,z,radius,bike)
    if(campus!==undefined)return campus
    const shop=tailorSurface(x,z,radius,bike)
    if(shop!==undefined)return shop
    const distance=Math.hypot(x-gx,z-gz)
    if(distance<islandRadius+radius)return null
    const label=distance<15?visitGaj.name:melaSurface(x,z,radius)
    if(label===null)return null
    const site=naulakhaFloor(x,z,radius,bike)
    if(site!==undefined)return site
    const station=stationSurface(x,z,radius,camera,bike)
    if(station)return station.blocked?null:station
    const u=(x-east)*Math.cos(heading)-(z-south)*Math.sin(heading)
    const v=(x-east)*Math.sin(heading)+(z-south)*Math.cos(heading)
    let y=0,wet=false,road=null,dist=Infinity
    // Raised shop plinths extend past the courtyard boundary.
    if(Math.abs(u)>4.7-radius && Math.abs(u)<17.27+radius && v>15 && v<16.94+radius)return null
    if(Math.abs(u)<17.94 && v>-31.8 && v<16.8){
      const a=Math.abs(u)
      if(v< -24.3 || (v< -13.06 && v> -16.8 && a>1.42-radius))return null
      if(v>=-16.8){
        y=sanctuaryFloor(u,v,radius,bike)
        if(y===null||
           (a>17.02-radius)||(v>12.92-radius&&a>4.36-radius)||
           (v>10.65-radius&&a>2.06-radius&&a<4.56+radius)||
           (v>7.3-radius&&v<9.39+radius&&a<.68+radius))return null
        for(const z of [-4,1,6])if(Math.abs(a-11)<.29+radius&&Math.abs(v-z)<1.34+radius)return null
        for(let j=-4;j<=4;j++)if(Math.abs(a-14.2)<radius+.2&&Math.abs(v-j*3.68)<radius+.21)return null
      }
    }
    for(const o of cells.get(key(x,z))||[]){
      if(o.tree){if(Math.hypot(o.x-x,o.z-z)<radius+.22)return null;continue}
      if(o.rings){
        if(o.rings.reduce((h,r)=>h!==inside(r,x,z),false))return null
        if(radius>0)for(const ring of o.rings)for(let i=1;i<ring.length;i++){
          const [a,b]=ring[i-1],dx=ring[i][0]-a,dz=ring[i][1]-b,len=Math.hypot(dx,dz)
          if(len&&closest(x,z,{a,b,dx,dz,len}).d<radius)return null
        }
        continue
      }
      if(camera)continue
      const d=closest(x,z,o).d
      if(o.p.highway&&d<o.w/2+.24){
        if(d<dist){road=o;dist=d}
        y=Math.max(y,(o.p.bridge&&o.p.bridge!=='no'&&o.p['@id']!==field?.config.bridge.road) ? .54 : .14)
      }else if(o.p.waterway&&d<o.w/2)wet=true
      else if(o.p.railway&&d<2)y=Math.max(y,.29)
    }
    if(!camera&&!road&&(wet||water.some(rings=>rings.reduce((h,r)=>h!==inside(r,x,z),false))))return null
    y=Math.max(y,streetHeight(x,z),apronHeight(x,z))
    const toMandir=road?.p['@id']==='way/461606578'&&z<visitN.z+8
    return {y,road,label:label??(toMandir?'Naulakha Mandir Road':undefined)}
  }
  const temple=(v)=>({x:east+v*Math.sin(heading),z:south+v*Math.cos(heading),yaw:heading})

  const named=name=>roads.find(r=>r.p.name===name)
  function mid(r){return {r,x:r.a+r.dx/2,z:r.b+r.dz/2,yaw:Math.atan2(-r.dx,-r.dz)}}
  // Leave a walkable approach through the middle of the gate, alongside the bike.
  const entrance=temple(20)
  const parking={x:entrance.x,z:entrance.z,yaw:heading-Math.PI/2}

  const places=[
    {name:'Main gate',...parking},
    {name:'Baba Hariharnath Mandir',onFoot:true,...temple(10.1)},
    {name:'Mandir courtyard',onFoot:true,...temple(12.8)},
    {name:'Sonepur Junction',...stationParking},
    {name:'Old Sonpur–Hajipur bridge',...mid(named('Old sonpur-hajipur bridge'))},
    {name:'New Sonpur–Hajipur bridge',...mid(named('new sonpur - hajipur bridge'))},
    visitN,melaGate,visitGaj,visitTailor,visitSchool,visitHouse,visitHome
  ]
  const fairStops=[melaGate,...sectors.map(({name,sites})=>{
    const [x,z]=sites[0],road=near(x,z)
    return {...road,name,yaw:Math.atan2(road.x-x,road.z-z)}
  })]
  return {field,fairStops,places,parking,entrance,roads,rivers,rails,water,sample,near}
}

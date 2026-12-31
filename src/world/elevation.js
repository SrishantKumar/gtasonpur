import {schoolX,schoolZ} from './schoolSite.js'
import {tx,tz} from './tailorSite.js'
import {gx,gz} from './gajGrah.js'
import {grounds} from './melaDistrict.js'
import {mx,mz} from './melaSite.js'
import {X,Z,parts,project} from '../data/map.js'
import {east,south} from './mandir.js'
import {nx,nz} from './naulakhaSite.js'
import {stationPoint} from './station.js'

const cols=1000,rows=736,dx=2*X/cols,dz=2*Z/rows,stride=cols+1
const smooth=t=>t*t*(3-2*t)
const clamp=t=>Math.min(1,Math.max(0,t))
const station=stationPoint(0,0)
const pads=[...grounds.map(({x,z})=>[x,z,18]),[schoolX,schoolZ,24],[tx,tz,20],[gx,gz,13],[mx,mz,91],[east,south,39],[nx,nz,48],[station.x,station.z,115]]
export function elevation(features,config){
  const size=stride*(rows+1)
  const terrain=new Float32Array(size),banks=new Float32Array(size),water=new Uint8Array(size)
  const ids=[config.bridge.road,...config.bridge.rail]
  const spans=ids.map((id,index)=>{
    const f=features.find(f=>f.id===id||f.properties['@id']===id)
    if(!f)return null
    const [[x,z],[u,v]]=parts(f.geometry)[0][0].sort((a,b)=>a[0]-b[0])
    const length=Math.hypot(u-x,v-z),c=(u-x)/length,s=(v-z)/length
    const width=index?config.bridge.railWidth:config.bridge.width
    const at=(t,l=0)=>[x+t*c-l*s,z+t*s+l*c]
    const local=(a,b)=>[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s]
    const ramp=()=>Math.min(length/2,Math.max(1,config.bridge.ramp))
    function deck(t){
      const y=index?config.bridge.railHeight:config.bridge.height
      const d=Math.min(t,length-t)
      let adjustment=0
      if(!index)for(const p of config.deckPoints||[]){
        const [u]=local(...project([p.lon,p.lat]))
        adjustment+=p.offset*smooth(clamp(1-Math.abs(t-u)/p.radius))
      }
      if(d>=ramp())return y+.04+adjustment
      const approach=ground(...at(t<length/2?0:length))+(index ? .29 : .14)
      return approach+(y+.04-approach)*smooth(clamp(d/ramp()))+adjustment*smooth(clamp(d/15))
    }
    return {id,index,at,local,deck,x,z,c,s,length,width,get ramp(){return ramp()}}
  }).filter(Boolean)
  // Scan-convert the shoreline with even/odd parity for islands and holes.
  for(const f of features){
    const p=f.properties
    if(p.natural!=='water'&&p.embankment!=='yes')continue
    for(const rings of parts(f.geometry)){
      if(p.natural==='water'){
        const cuts=new Map()
        for(const ring of rings)for(let i=1;i<ring.length;i++){
          const [x,z]=ring[i-1],[u,v]=ring[i]
          for(let j=Math.max(0,Math.ceil((Math.min(z,v)+Z)/dz));j<=rows&&j*dz-Z<Math.max(z,v);j++){
            if(v===z)continue
            if(!cuts.has(j))cuts.set(j,[])
            cuts.get(j).push(x+(u-x)*(j*dz-Z-z)/(v-z))
          }
        }
        for(const [j,line] of cuts){
          line.sort((a,b)=>a-b)
          for(let i=1;i<line.length;i+=2){
            const a=Math.max(0,Math.ceil((line[i-1]+X)/dx)),b=Math.min(stride,Math.ceil((line[i]+X)/dx))
            if(b>a)water.fill(1,j*stride+a,j*stride+b)
          }
        }
      }
      if(p.embankment==='yes')for(let i=1;i<rings[0].length;i++){
        const [x,z]=rings[0][i-1],[u,v]=rings[0][i],len=Math.hypot(u-x,v-z)
        for(let d=0;d<len;d+=3){
          const a=x+(u-x)*d/len,b=z+(v-z)*d/len
          visit(a,b,32,(k,r)=>{banks[k]=Math.max(banks[k],config.embankment*smooth(1-r/32))})
        }
      }
    }
  }
  function visit(x,z,r,fn){
    for(let j=Math.max(0,Math.ceil((z+Z-r)/dz));j<=rows&&j*dz<=z+Z+r;j++)
      for(let i=Math.max(0,Math.ceil((x+X-r)/dx));i<=cols&&i*dx<=x+X+r;i++){
        const d=Math.hypot(i*dx-X-x,j*dz-Z-z)
        if(d<r)fn(j*stride+i,d)
      }
  }
  // Reference frames 229 and 746. Shape the west bank in bridge-local
  // metres, blending back into the existing shoreline at both ends.
  const road=spans.find(s=>!s.index)
  if(road)visit(...road.at(70,62),88,(k)=>{
    const [t,l]=road.local(k%stride*dx-X,Math.floor(k/stride)*dz-Z)
    const fade=smooth(clamp((l-9)/24))*smooth(clamp((118-l)/23))
    banks[k]+=fade*2.35*smooth(clamp((t-34)/37))*smooth(clamp((90-t)/14))
  })
  function rebuild(){
    terrain.set(banks)
    const weights=new Map()
    for(const p of config.points){
      const [x,z]=project([p.lon,p.lat]),radius=p.radius||config.radius
      visit(x,z,radius,(i,d)=>{
        const w=smooth(1-d/radius)
        const weight=w/Math.max(.00001,1-w)
        const old=weights.get(i)||1
        terrain[i]+=(p.height-terrain[i])*weight/(weight+old)
        weights.set(i,old+weight)
      })
    }
    // Keep landmark interiors rigid and feather the surrounding apron.
    for(const [x,z,r] of pads){
      const floor=ground(x,z)
      visit(x,z,r+45,(i,d)=>{terrain[i]+=(floor-terrain[i])*smooth(clamp((r+45-d)/45))})
    }
  }
  // Use the same triangle diagonal as Three's plane so surfaces coincide.
  function ground(x,z){
    const a=clamp((x+X)/(2*X))*cols,b=clamp((z+Z)/(2*Z))*rows
    const i=Math.min(cols-1,Math.floor(a)),j=Math.min(rows-1,Math.floor(b))
    const t=a-i,v=b-j,k=j*stride+i
    return t+v<1?terrain[k]*(1-t-v)+terrain[k+1]*t+terrain[k+stride]*v:
      terrain[k+stride+1]*(t+v-1)+terrain[k+1]*(1-v)+terrain[k+stride]*(1-t)
  }
  function bank(t,l){
    const stair=Math.floor((t-76)/.8)
    const y=ground(...road.at(76,l))
    return .16+Math.max(0,1-stair/18)*y
  }
  function crossing(x,z,r){
    for(const span of spans){
      if(Math.abs(z-span.z)>115||x<span.x-2||x>span.x+span.length+2)continue
      const [t,l]=span.local(x,z)
      if(!span.index&&l>=34&&l<=88&&t>=76&&t<90.4)return {y:bank(t,l),label:'Gandak riverbank'}
      if(t<0||t>span.length||Math.abs(l)>span.width/2+1)continue
      if(span.index||Math.abs(l)+r>span.width/2-.32)return null
      return {y:span.deck(t),label:'Old Gandak Bridge',span,t}
    }
  }
  rebuild()
  return {config,ground,bank,rebuild,crossing,spans,cols,rows,terrain,water,ids}
}

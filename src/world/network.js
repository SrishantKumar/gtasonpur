import {Color} from 'three'
import {Batch,material} from './mesh.js'
import {parts,roadWidth,X,Z} from '../data/map.js'

function cap(batch,[x,z],radius,y,color){
  if(Math.abs(x)>X+radius||Math.abs(z)>Z+radius)return
  const points=Array.from({length:14},(_,i)=>{
    const angle=i*Math.PI/7
    return [x+Math.cos(angle)*radius,z+Math.sin(angle)*radius]
  })
  batch.fill([points],y,new Color(color))
}
// Fill the outside wedge at each bend. End caps also join separate OSM ways.
export function ribbon(batch,line,width,y,color,offset=0,dash=0){
  const c=new Color(color)
  let last,travel=0
  for(let i=1;i<line.length;i++){
    const [x,z]=line[i-1], [u,v]=line[i], len=Math.hypot(u-x,v-z)
    if(!len)continue
    if(Math.min(x,u)>X+20||Math.max(x,u)<-X-20||Math.min(z,v)>Z+20||Math.max(z,v)<-Z-20){last=null;continue}
    const dx=(u-x)/len,dz=(v-z)/len
    const pt=(d,w)=>[x+dx*d-dz*(offset+w),z+dz*d+dx*(offset+w),y]
    const half=width/2
    if(!dash){
      const a=pt(0,-half),b=pt(0,half),e=pt(len,-half),f=pt(len,half)
      batch.quad(a,b,f,e,c)
      if(last){
        const mid=pt(0,0)
        if(offset)batch.quad(last[0],last[1],b,a,c)
        else{
          batch.quad(last[0],a,mid,mid,c)
          batch.quad(last[1],b,mid,mid,c)
        }
      }
      last=[e,f]
    }else{
      for(let d=-(travel%dash);d<len;d+=dash){
        const start=Math.max(0,d),end=Math.min(len,d+dash*.37)
        if(end>start)batch.quad(pt(start,-half),pt(start,half),pt(end,half),pt(end,-half),c)
      }
      travel+=len
    }
  }
}
export function network(features){
  const batches={Water:new Batch(),Roads:new Batch(),Railway:new Batch()}
  for(const {properties:p,geometry} of features)for(const rings of parts(geometry)){
    let line=rings[0]
    const area=geometry.type.includes('Polygon')
    if(!area&&(p.highway||p.railway)){
      const dense=[line[0]]
      for(let i=1;i<line.length;i++){
        const [x,z]=line[i-1],[u,v]=line[i]
        const count=Math.ceil(Math.hypot(u-x,v-z)/5)
        if(Math.min(x,u)<X+20&&Math.max(x,u)>-X-20&&Math.min(z,v)<Z+20&&Math.max(z,v)>-Z-20){
          for(let j=1;j<count;j++)dense.push([x+(u-x)*j/count,z+(v-z)*j/count])
        }
        dense.push(line[i])
      }
      line=dense
    }
    if(p.natural==='water') {
      batches.Water.fill(rings,.04,new Color('#489da6'))
      for(const r of rings)ribbon(batches.Water,r,2,.06,'#81c8bd')
    }else if(p.waterway){
      ribbon(batches.Water,line,p.waterway==='ditch'?2:14,.035,'#489da6')
    }else if(p.highway){
      const w=roadWidth(p.highway),y=(p.bridge && p.bridge!=='no') ? .54 : .14
      const road=batches.Roads
      if(area){road.fill(rings,y,new Color('#646971'));continue}
      ribbon(road,line,w+.76,y-.04,'#d6c6a6')
      const asphalt=p['@id']==='local/home-lane'?'#a2907b':w>=8?'#4e5661':w<3?'#bc9d78':'#777878'
      ribbon(road,line,w,y,asphalt)
      for(const end of [line[0],line.at(-1)]){
        cap(road,end,w/2+.38,.10,'#d6c6a6')
        cap(road,end,w/2,y,asphalt)
      }
      if(w>=8){
        ribbon(road,line,.19,y+.022,'#ffe4a0',0,7)
        for(const side of [-1,1])ribbon(road,line,.15,y+.02,'#f1e7ca',side*(w/2-.35))
      }
    }else if(p.railway){
      const rail=batches.Railway
      if(area)rail.fill(rings,.36,new Color('#e3b983'))
      else if(p.railway==='platform_edge')ribbon(rail,line,.55,.39,'#fff1bb')
      else{
        ribbon(rail,line,4,.22,'#8b7768')
        ribbon(rail,line,2.8,.25,'#493f3c',0,1.2)
        for(const d of [-.84,.84])ribbon(rail,line,.23,.29,'#302f34',d)
      }
    }
  }
  const mat=material()
  return Object.fromEntries(Object.entries(batches).map(([name,b])=>[name,b.mesh(mat)]))
}

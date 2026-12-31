import * as T from 'three'
import {parts} from '../data/map.js'

// Gameplay timings, not a timetable. Positive chainage runs towards Hajipur.
export const services=[
  {to:'Hajipur',dir:1,speed:19,color:0xdb352d,start:319},
  {to:'Sonepur',dir:-1,speed:17,color:0x2268bc,start:426}
]
const approach=430,coaches=9,spacing=19,tail=spacing*(coaches+1)
export function chainage(service,length,time){
  const period=length+2*approach+tail
  const offset=service.dir>0?service.start:length-service.start
  const d=(offset+approach+time*service.speed)%period-approach
  return service.dir>0?d:length-d
}

// Continue along the connected railway ways, so the whole train clears the
// ramp before it loops. Only render the bridge services in this district.
export function railPath(field,span,features){
  const lines=features.filter(f=>f.properties.railway==='rail'&&!field.ids.includes(f.id))
    .map(f=>parts(f.geometry)[0][0])
  function extend(end){
    const points=[span.at(end)]
    let length=0
    const seen=new Set()
    const matches=q=>Math.hypot(q[0]-points.at(-1)[0],q[1]-points.at(-1)[1])<.01
    while(length<approach+tail+30){
      const line=lines.find(l=>!seen.has(l)&&(matches(l[0])||matches(l.at(-1))))
      if(!line)break
      seen.add(line)
      const path=matches(line[0])?line:[...line].reverse()
      for(const [x,z] of path.slice(1)){
        const [u,v]=points.at(-1)
        length+=Math.hypot(x-u,z-v)
        points.push([x,z,length])
      }
    }
    points[0][2]=0
    return points
  }
  const west=extend(0),east=extend(span.length)
  return d=>{
    if(d>=0&&d<=span.length){
      const [x,z]=span.at(d)
      return new T.Vector3(x,span.deck(d),z)
    }
    const line=d<0?west:east,t=d<0?-d:d-span.length
    const i=line.findIndex(q=>q[2]>=t)
    if(i<1)return null
    const [x,z,s]=line[i-1],[u,v,e]=line[i]
    const a=x+(u-x)*(t-s)/(e-s),b=z+(v-z)*(t-s)/(e-s)
    return new T.Vector3(a,field.ground(a,b)+.29,b)
  }
}

function carriage(loco,color){
  const group=new T.Group(),body=[],lights=[]
  const dark=0x1b2831,silver=0xbfc6c8,cream=0xffeed6
  const box=(c,x,y,z,w,h,d,lit=false)=>{
    const m=new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z)
    ;(lit?lights:body).push([m,new T.Color(c)])
  }
  const length=loco?16:18.5
  box(dark,0,.88,0,length,.65,2.92)
  box(loco?cream:color,0,2.48,0,length,2.77,3.16)
  box(silver,0,3.95,0,length,.18,3.2)
  box(0x868f9b,0,4.09,0,length-.23,.15,2.64)
  box(dark,-length/2-.34,1.95,0,.78,2,2.3)
  for(const s of [-1,1]){
    box(dark,s*5.65,.44,0,3.8,.85,2.84)
    box(silver,s*5.65,4.24,0,2.23,.24,1.96)
    box(loco?0xd73422:cream,0,1.56,s*1.59,length,.34,.05)
    if(loco){
      box(0xe35024,0,2.12,s*1.59,length,.21,.05)
      for(let j=0;j<6;j++)box(dark,0,2.65+j*.137,s*1.6,8,.077,.05)
      box(dark,6.62,3.05,s*1.59,1.84,1.18,.05)
      box(dark,8.02,3.04,s*.727,.084,1.14,1.32)
      box(0xfff2b2,8.08,2.085,s*.73,.11,.36,.41,true)
      box(dark,8.11,.98,s*.91,.44,.35,.42)
      box(dark,-2,4.58,s*.54,.12,.84,.11)
    }else{
      box(cream,0,2.9,s*1.59,15.1,1.27,.041)
      for(let j=-5;j<=5;j++){
        box(dark,j*1.34,2.9,s*1.63,1.16,1.04,.07)
        box(0x4d889e,j*1.34,3.22,s*1.675,1.03,.18,.03)
      }
      for(const end of [-1,1]){
        box(0x374559,end*8.33,2.41,s*1.6,1.17,2.52,.095)
        box(0x192530,end*8.33,3,s*1.66,.73,.82,.06)
        box(0xffce52,end*6.63,3.69,s*1.6,1.13,.29,.055)
      }
    }
  }
  if(loco)box(dark,-2,5,0,.14,.11,2.23)
  for(const items of [body,lights]){
    if(!items.length)continue
    const material=items===body?new T.MeshLambertMaterial():new T.MeshBasicMaterial()
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,items.length)
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    mesh.castShadow=mesh.receiveShadow=items===body
    group.add(mesh)
  }
  return group
}

export function bridgeTrains(scene,field,features){
  const road=field.spans[0]
  const trains=services.map((service,i)=>{
    const span=field.spans[i+1],path=railPath(field,span,features)
    const root=new T.Group(),coach=carriage(false,service.color)
    root.name='Gandak express · '+service.to
    root.add(carriage(true,service.color))
    for(let j=0;j<coaches;j++)root.add(coach.clone())
    scene.add(root)
    return {root,span,path,service}
  })
  let time=0
  return (dt,p,drone)=>{
    const [t,l]=road.local(p.x,p.z)
    const near=drone||(t> -220&&t<road.length+220&&Math.abs(l)<320)
    for(const {root,span,path,service} of trains){
      root.visible=near
      if(!near)continue
      const head=chainage(service,span.length,time)
      root.children.forEach((car,j)=>{
        const d=head-service.dir*(j?17.75+(j-1)*spacing:0)
        const front=path(d+service.dir*5.65),rear=path(d-service.dir*5.65)
        car.visible=!!(front&&rear)
        if(!car.visible)return
        car.position.lerpVectors(front,rear,.5)
        const delta=front.sub(rear)
        car.rotation.set(0,Math.atan2(-delta.z,delta.x),Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),'YXZ')
      })
    }
    if(near)time+=dt
    return near
  }
}

import {houseFinish} from './houseFinish.js'
import {villageLane,walls,laneHeight} from './villageLane.js'
import * as T from 'three'
import {project} from '../data/map.js'

// Supplied panorama position, not the centre of the building. Fit the
// frontage into the unmapped gap parallel to OSM way 694292889.
const [px,pz]=project([85.1646899,25.6953005])
const yaw=-Math.atan2(15.5,65.8),c=Math.cos(yaw),s=Math.sin(yaw)
export function housePoint(u,v,angle=yaw){
  return {x:px+(u-2.1)*c+(v-1.85)*s,z:pz-(u-2.1)*s+(v-1.85)*c,yaw:angle}
}
const origin=housePoint(0,0)
export const nearHouse=(x,z)=>Math.hypot(x-origin.x,z-origin.z)<28
export const visitHouse={name:'Village houses',...housePoint(1.7,7.85),onFoot:true,parking:housePoint(-3.15,7.4,yaw+Math.PI/2)}
const poles=[-1.64,2.04]
const planters=[-4.77,-3.42,-2.03,-.14]
// Separate rear limits from the black (cream) and red (striped) outlines.
const creamEnd=-25.2
const rear={end:-14.65,join:-4.86,left:2.43,face:9.22,projection:.94}
const {end,join,left,face}=rear
export const houseLots=[
  [[-5.08,.18],[2.43,.18],[left,creamEnd],[-5.08,creamEnd]],
  [[2.43,.88],[8.81,.88],[8.81,-.38],[face,-.38],[face,end],[left,end]]
]
export function streetHeight(x,z){
  if(!nearHouse(x,z))return 0
  const u=(x-origin.x)*c-(z-origin.z)*s,v=(x-origin.x)*s+(z-origin.z)*c
  if(u>=-18&&u<=16.5&&v>=2.06&&v<4.72)return v>4.42?.166:.088
  if(u>=-5.03&&u<=8.71&&v>=0&&v<2.06)return .093
  if(u>=-18&&u<=16.5&&v>11.04&&v<12.15)return .088
  if(u>=left&&u<=face&&v>=end-1.58&&v<=end)return .085
  return laneHeight(u,v)
}
export function houseSurface(x,z,r,camera=false){
  if(!nearHouse(x,z))return
  const u=(x-origin.x)*c-(z-origin.z)*s,v=(x-origin.x)*s+(z-origin.z)*c
  for(const [a,b,w,d] of walls)if(Math.abs(u-a)<w/2+r&&Math.abs(v-b)<d/2+r)return null
  if(Math.abs(u)<.12+r&&Math.abs(v-11.3)<.12+r)return null
  if(u>1.16-r&&u<7.87+r&&v>11.45-r&&v<14.29+r)return null
  if(u>left-r&&u<face+r&&v>end-r-(camera?rear.projection:0)&&v<-.38+r)return null
  if(u> -5.08-r&&u<left+r&&v>creamEnd-r&&v<.18+r)return null
  if(u>2.43-r&&u<8.81+r&&v>-.38-r&&v<.88+r)return null
  if(poles.some(a=>Math.hypot(u-a,v-1.19)<.11+r))return null
  if(planters.some(a=>Math.abs(u-a)<.22+r&&Math.abs(v-1.16)<.22+r))return null
  if(u>2.43&&u<8.81&&v>0&&v<2.81)return {y:v<2.04?.57:v<2.42?.41:.25,label:visitHouse.name}
  if(u> -5.09&&u<2.43&&v>0&&v<1.05)return {y:.235,label:visitHouse.name}
}

export function villageHouse(palette){
  const root=new T.Group()
  root.name=visitHouse.name
  root.userData.generated=true
  root.position.set(origin.x,0,origin.z)
  root.rotation.y=yaw
  const ivory=0xe6d6b1,cream=0xf1d89d,trim=0xffedcb,blue=0x4697c7,ink=0x243139,
    stone=0xb6a68a,iron=0xae935c,wood=0x664832,bamboo=0xb48959
  const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,10),
    pot=new T.CylinderGeometry(1,.69,1,14),leaf=new T.DodecahedronGeometry(.95)
  const obj=new T.Object3D()
  const groups=new Map()
  function section(name){
    const group=new T.Group()
    group.name=name
    group.userData.generated=true
    root.add(group)
    const batch=new Map()
    groups.set(group,batch)
    return batch
  }
  const lane=section('Lane and boundary walls')
  const creamHome=section('Cream house')
  const stripedHome=section('Blue-striped house')
  const light=new T.Vector3((face+left)/2,3.54,end-rear.projection/2)
  const finish=houseFinish(palette,'village',light)
  const lamp=finish('lamp',0xffedcc)
  const panes=finish('glass',ink),metal=finish('iron'),brass=finish('brass'),paint=finish('paint')
  const metals=new Set([ink,0x404a50,0x606565,0x817973])
  let batches=lane
  function part(g,color,x,y,z,w,h,d,rotation=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d)
    if(typeof rotation==='number')obj.rotation.set(0,0,rotation)
    else obj.quaternion.copy(rotation)
    obj.updateMatrix()
    const material=color.isMaterial?color:color===iron||color===0xb5a989?brass:metals.has(color)?metal:paint
    const key=g.id+':'+material.id
    if(!batches.has(key))batches.set(key,{geometry:g,material,items:[]})
    batches.get(key).items.push([obj.matrix.clone(),new T.Color(color.isMaterial?0xffffff:color)])
  }
  const box=(...args)=>part(cube,...args)
  const up=new T.Vector3(0,1,0)
  function rod(color,r,x,y,z,a,b,d){
    const delta=new T.Vector3(a-x,b-y,d-z)
    const len=delta.length()
    part(round,color,(x+a)/2,(y+b)/2,(z+d)/2,r,len,r,new T.Quaternion().setFromUnitVectors(up,delta.normalize()))
  }
  villageLane(root,palette,{box,rod,part,leaf})
  batches=creamHome
  // Cream house. Its stair tower and open balcony end at the party wall.
  box(ivory,-1.315,3.41,-2.98,7.49,6.82,3.76)
  box(stone,-1.315,.117,-1.9,7.49,.236,5.89)
  for(const [x,w] of [[-3.41,3.3],[.38,.39]])box(cream,x,1.85,-.55,w,3.34,1.1)
  box(cream,2.41,3.44,-.55,.14,6.82,1.18)
  function arch(x,r,door){
    const y=2.39
    const shape=new T.Shape()
    shape.moveTo(-r,0);shape.absarc(0,0,r,Math.PI,0,true)
    shape.lineTo(r,1.19);shape.lineTo(-r,1.19);shape.closePath()
    const cap=new T.ExtrudeGeometry(shape,{depth:.38,bevelEnabled:false,curveSegments:24})
    part(cap,cream,x,y,-.38,1,1,1)
    box(door?0x54849a:ink,x,1.86,door?-1.07:-.19,2*r,3.32,.064)
    if(door){
      box(0x1e2628,x-.48,1.42,-1.02,.77,2.44,.08)
      box(0x88b4cb,x+.39,1.6,-.97,.84,2.77,.1)
      box(stone,x,.217,.43,1.84,.083,.79)
    }else{
      box(ivory,x,.572,-.07,r*2,.73,.23)
      box(trim,x,.95,.035,r*2+.08,.097,.16)
      for(let j=-4;j<=4;j++){
        box(iron,x+j*.21,1.67,.008,.022,1.41,.038)
        for(const h of [1.24,1.64,2.04])box(iron,x+j*.21,h+(j%2)*.14,.008,.21,.019,.036)
      }
    }
    const arc=(a,radius)=>[x+radius*Math.cos(a),y+radius*Math.sin(a),.039]
    for(let i=0;i<28;i++){
      const a=i*Math.PI/28,b=(i+1)*Math.PI/28
      for(const [radius,col,width] of [[r+.026,trim,.045],[r*.19,iron,.016]])rod(col,width,...arc(a,radius),...arc(b,radius))
    }
    for(let j=0;j<=6;j++)rod(iron,.015,...arc(j*Math.PI/6,r*.19),...arc(j*Math.PI/6,r))
    for(const k of [-1,1])box(trim,x+k*r,1.31,.026,.072,2.16,.09)
  }
  arch(-.79,.975,false);arch(1.49,.915,true)
  // Stair tower, raised diamond, recessed timber windows and ventilation blocks.
  box(ivory,-3.63,3.72,.094,1.35,7.39,.31)
  for(const x of [-4.98,-4.25,-3.03,-1.86]){
    box(trim,x,3.73,.18,.149,7.37,.32)
    box(stone,x,5.55,.353,.029,3.65,.03)
  }
  box(stone,-3.63,5.55,.272,.76,.76,.089,.7854)
  box(ivory,-3.63,5.55,.33,.692,.692,.064,.7854)
  function windowBay(x,y,z,w){
    box(wood,x,y,z,w,1.59,.094)
    box(panes,x,y,z+.055,w-.105,1.45,.032)
    for(let i=-2;i<=2;i++)box(iron,x+i*w*.155,y,z+.087,.023,1.42,.032)
    for(const h of [-.46,0,.46])box(wood,x,y+h,z+.084,w,.049,.052)
    box(trim,x,y-.81,z+.05,w+.12,.105,.22)
  }
  for(const x of [-4.61,-2.423])for(const y of [1.69,5.23])windowBay(x,y,.07,.62)
  for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)box(wood,-2.42+.117*i,2.94+.111*j,.027,.073,.076,.055,.76)
  // Open balcony with soffit beams, slatted sunshade and moulded parapet.
  for(const y of [3.56,6.96]){
    box(ivory,-1.315,y,-1.99,7.49,.192,5.66)
    box(stone,.29,y-.11,.81,4.35,.072,.106)
    for(let i=-2;i<=2;i++)box(trim,.29+i*.94,y-.173,.17,.137,.22,1.29)
  }
  box(0x463b30,.22,5.16,-1.06,4.09,2.87,.18)
  for(const x of [-1.2,.26,1.72])windowBay(x,5.29,-.935,1.03)
  for(const x of [-1.79,-.12,2.37])box(ivory,x,5.18,.58,.12,3.21,.143)
  box(ivory,.29,4.06,.675,4.29,.79,.186)
  for(let i=0;i<25;i++)box(i%2?ivory:trim,-1.77+i*.171,4.095,.783,.142,.53,.069)
  for(const h of [3.75,4.41,7.17])box(trim,.29,h,.696,4.46,.103,.304)
  for(let i=0;i<25;i++)box(wood,-1.75+i*.168,6.25,.055,.057,.062,2.25)
  box(ivory,-1.315,7.13,-2.28,7.49,.32,4.55)
  box(stone,-1.315,7.32,-2.24,7.52,.08,4.65)
  for(const h of [3.56,6.96]){
    box(0x8c8272,.29,h+.057,.857,4.34,.067,.038)
    for(let j=0;j<32;j++){
      const drop=.04+.12*Math.sin(13*j)**2
      box(j%3?0x968775:0xa69781,-1.82+j*.135,h+.053-drop/2,.861,.097,drop,.017)
    }
  }
  // The cream house continues past the neighbour's balcony.
  const creamDepth=join-creamEnd,creamMid=(join+creamEnd)/2
  box(ivory,-1.315,3.41,creamMid,7.49,6.82,creamDepth)
  box(stone,-1.315,.12,creamMid,7.5,.24,creamDepth)
  for(const y of [3.56,6.96])box(trim,-1.315,y,creamMid,7.51,.192,creamDepth)
  box(stone,-1.315,7.07,creamMid,7.49,.05,creamDepth)
  for(const u of [-4.99,2.35]){
    box(ivory,u,7.36,creamMid,.15,.59,creamDepth)
    box(trim,u,7.67,creamMid,.17,.06,creamDepth)
  }
  box(ivory,-1.315,7.36,creamEnd+.08,7.49,.59,.16)
  box(trim,-1.315,7.67,creamEnd+.08,7.51,.06,.18)
  batches=stripedHome
  // The second home has a higher plinth, separate entrance and roof.
  const sky=0x3984b6,plaster=0xf3e5ca
  box(plaster,(face+left)/2,3.98,-2.62,face-left,7.96,4.48)
  box(plaster,5.62,4.04,-.178,6.38,8.08,.62)
  box(0x54483d,5.62,.272,.75,6.38,.544,2.58)
  for(const [y,v] of [[.57,2.04],[.41,2.42],[.25,2.81]]){
    box(stone,5.62,y/2,v-.19,6.38,y,.38)
    box(0xdfd3be,5.62,y-.018,v-.19,6.39,.036,.395)
  }
  for(const x of [2.54,4.98,8.65]){
    box(plaster,x,4.34,.56,.252,7.73,.87)
    box(sky,x,4.34,1.016,.096,7.79,.083)
  }
  // Ladder-like recesses either side of the vertical blue and white fins.
  for(const x of [2.98,4.54]){
    box(0xb3aa81,x,4.18,.23,.64,7.28,.15)
    for(const y of [1.95,3.71,5.67,7.66])box(sky,x,y,.612,.674,.11,.79)
  }
  box(plaster,3.75,4.5,.551,1.14,8.05,.93)
  for(let i=0;i<6;i++){
    const x=3.245+i*.2
    box(sky,x,4.54,1.05,.067,8.11,.135)
    box(trim,x+.094,4.54,1.047,.094,8.11,.099)
  }
  box(plaster,6.83,1.986,.35,3.49,2.92,.57)
  // Two-leaf iron entrance with an inset grille, handles and transom.
  box(ink,6.19,1.925,.664,1.82,2.7,.096)
  for(const side of [-1,1]){
    const x=6.19+side*.419
    box(0x404a50,x,1.87,.738,.805,2.46,.084)
    for(const y of [1.03,1.62])box(0x606565,x,y,.79,.669,.5,.035)
    box(ink,x,2.46,.79,.669,.995,.043)
    for(let i=-2;i<=2;i++)box(0xb5a989,x+i*.129,2.46,.823,.021,.983,.028)
    for(const a of [-.58,.58])box(iron,x,2.47,.837,.027,1.13,.027,a)
    box(iron,x-side*.301,1.76,.841,.046,.32,.041)
  }
  windowBay(7.84,2.02,.681,1.04)
  box(plaster,6.84,3.33,.93,3.76,.139,1.12)
  box(sky,6.84,3.34,1.505,3.76,.12,.074)
  for(const y of [3.92,7.59]){
    box(plaster,6.89,y,.813,3.86,.234,1.77)
    box(sky,6.89,y,1.706,3.92,.237,.109)
  }
  box(wood,6.03,5.4,.174,1.27,2.83,.163)
  windowBay(7.75,5.47,.191,1.23)
  for(let i=0;i<=25;i++){
    const x=5.17+i*.14
    box(i%2?0x817973:0xe0d8bd,x,4.534,1.563,.027,1.07,.037)
    box(i%2?sky:trim,x,8.021,1.56,.123,.71,.127)
  }
  for(const y of [4.13,4.51,5.06,8.39])box(y>8?sky:iron,6.92,y,1.56,3.62,.06,.081)
  for(const k of [-1,1])box(iron,6.92+k*1.74,5.78,1.56,.079,3.54,.083)
  box(plaster,5.62,7.94,-.39,6.42,.65,1.19)
  box(sky,5.62,8.312,-.39,6.49,.096,1.31)
  // The balcony runs across the rear (-Z), perpendicular to the pink
  // frontage. Keep the long side and original street entrance in place.
  const depth=join-end,length=face-left,centre=(left+face)/2
  const wall=(color,y,u,h,w,offset,d)=>box(color,u,y,end-offset,w,h,d)
  const pale=0xffedcd,azure=0x407eab,red=0xad4634,dark=0x382d2a
  // Leave two open passages from the balcony into a shaded upper room.
  const floorY=3.68+.09,headY=floorY+2.5,opening=1.2,thickness=.22
  const bay=length/3,outer=(bay-opening)/2
  box(pale,centre,1.84,(join+end)/2,length,3.68,depth)
  box(pale,centre,(headY+7.44)/2,(join+end)/2,length,7.44-headY,depth)
  const midY=(floorY+headY)/2
  wall(pale,midY,centre,headY-floorY,2*bay-opening,-thickness/2,thickness)
  for(const side of [-1,1]){
    wall(pale,midY,centre+side*(length-outer)/2,headY-floorY,outer,-thickness/2,thickness)
    box(pale,centre+side*(length-thickness)/2,midY,(join+end+thickness)/2,
      thickness,headY-floorY,depth-thickness)
    box(0x584842,centre+side*(length/2-thickness-.01),midY,end+thickness+1.5,
      .02,headY-floorY,3)
  }
  box(0x251f20,centre,midY,end+3.2,length-2*thickness,headY-floorY,.16)
  box(0x493e38,centre,headY-.01,end+1.7,length-2*thickness,.02,3)
  box(stone,centre,.125,(join+end)/2,length+.04,.25,depth+.04)
  const reach=rear.projection
  box(ink,light.x,light.y+.035,light.z,.52,.045,.18)
  box(lamp,light.x,light.y,light.z,.46,.035,.14)
  for(const y of [3.68,7.44]){
    box(plaster,centre,y,(join+end-reach)/2,length+.08,.18,depth+reach)
    wall(y>5?red:azure,y,centre,.18,length+.12,reach,.067)
    for(let i=0;i<4;i++)wall(plaster,y-.19,left+.4+i*(length-.8)/3,.25,.14,.39,.78)
  }
  for(let i=0;i<3;i++){
    const u=centre+(i-1)*length/3
    const door=i!==1
    for(const base of [0,3.76]){
      if(door&&base>0)continue
      const h=door?2.41:1.42,y=base+(door?1.35:1.67)
      wall(dark,y,u,h,1.2,.02,.075)
      wall(door?wood:panes,y,u,h-.15,1.04,.066,.033)
      if(!door){
        for(let i=-3;i<=3;i++)wall(iron,y,u+i*.14,h-.14,.021,.101,.032)
        for(const dy of [-.37,0,.37])wall(dark,y+dy,u,.037,1.07,.108,.045)
        wall(cream,y-h/2,u,.105,1.38,.08,.18)
      }else{
        wall(iron,y,u+.39,.24,.042,.102,.065)
      }
      for(let j=0;j<3;j++)wall(ink,base+2.91+.09*j,u,.053,.88,.022,.053)
    }
    wall(plaster,2.69,u,.1,length/3,.26,.54)
    wall(azure,2.7,u,.075,length/3,.54,.052)
  }
  // Blue concrete gallery with cream recessed panels and turned roof balusters.
  wall(azure,4.24,centre,.96,length,reach-.055,.13)
  const count=24
  for(let i=0;i<count;i++)wall(cream,4.24,left+(i+.5)*length/count,.76,.195,reach+.012,.026)
  for(const y of [7.59,8.41])wall(azure,y,centre,.124,length,reach-.06,.16)
  for(let i=0;i<=count;i++){
    const u=left+.08+i*(length-.16)/count
    if(i%8===0)wall(azure,8,u,.84,.16,reach-.06,.16)
    else{
      part(round,cream,u,8,end-reach+.06,.045,.79,.045)
      for(const y of [7.79,8.19])part(round,cream,u,y,end-reach+.06,.069,.145,.069)
    }
  }
  for(const u of [left+.06,face-.06]){
    wall(azure,4.24,u,.96,.12,reach/2,reach)
    box(plaster,u,7.91,(join+end)/2,.12,.86,depth)
    box(azure,u,8.36,(join+end)/2,.16,.09,depth)
  }
  box(plaster,centre,7.91,join,length,.88,.15)
  box(azure,centre,8.36,join,length,.09,.18)
  // Concrete strip under the balcony joins the dirt shoulder.
  wall(0xb8aa95,.035,centre,.1,length,.79,1.58)
  batches=creamHome
  // Tied bamboo scaffolding and planters.
  for(const x of poles){
    rod(bamboo,.059,x,.12,1.19,x+.135,7.58,.97)
    for(let j=0;j<15;j++)part(round,wood,x+.009*j,.43+j*.481,1.18-j*.014,.065,.021,.065)
  }
  for(const h of [1.27,3.66,5.5,7.1]){
    rod(bamboo,.046,-4.92,h,1.24,2.39,h+.085,1.07)
    for(const x of poles)for(let j=-1;j<=1;j++)rod(j?0x844933:0x486b65,.018,x-.081+h*.018,h+.035+j*.044,1.255,x+.092+h*.018,h+.085+j*.044,1.256)
  }
  for(const x of planters){
    box(stone,x,.385,1.16,.379,.77,.38)
    part(pot,ivory,x,.914,1.16,.178,.292,.178)
    part(round,stone,x,1.055,1.16,.19,.042,.19)
    for(let i=0;i<9;i++)part(leaf,i%2?0x73863e:0x476239,x+Math.sin(i*2.4)*.109,1.137+i*.012,1.16+Math.cos(i*2.4)*.1,.063,.14,.051,i*1.64)
  }
  batches=lane
  for(let j=0;j<6;j++)box(ink,0,5.25+j*.049,11.3,.242,.021,.245)
  rod(ink,.036,0,7.49,11.3,0,7.88,10.47)
  box(ink,0,7.85,10.34,.34,.092,.54)
  box(trim,0,7.79,10.34,.286,.023,.445)
  for(let j=0;j<3;j++)for(let k=0;k<12;k++){
    const wire=i=>[2.55*i/12+j*.08,7.56-.073*i-.52*Math.sin(i*Math.PI/12),11.3-i*.84]
    rod(ink,.012,...wire(k),...wire(k+1))
  }
  for(const [group,batch] of groups)for(const {geometry,material,items} of batch.values()){
    const mesh=new T.InstancedMesh(geometry,material,items.length)
    items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col)})
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return root
}

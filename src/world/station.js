import * as T from 'three'
import {project} from '../data/map.js'

// OSM station node 7629065061. Local X follows the rails, +Z faces the approach road.
// Dimensions, liveries, pedestrian links and interior are illustrative.
const [ox,oz]=project([85.1669651,25.6972618])
const yaw=Math.PI-.346,c=Math.cos(yaw),s=Math.sin(yaw)
export function stationPoint(x,z){return {x:ox+x*c+z*s,z:oz-x*s+z*c,yaw}}
export function localStation(x,z){return [(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c]}
export const stationParking=stationPoint(.94,60.7)
export function stationLot([x,z]){
  const [u,v]=localStation(x,z)
  return Math.abs(u)<79 && v>-36 && v<63.3
}
const trains=[{x:7,z:20.1,d:1,body:0xcc3737},{x:-9,z:-13.7,d:-1,body:0x2959a4}]
const platforms=[25.15,0,-29.6]
const ground=.4,top=7.6
export function stationSurface(x,z,r,camera,bike){
  if(Math.abs(x-ox)>130||Math.abs(z-oz)>130)return
  const [u,v]=localStation(x,z),a=Math.abs(u)
  if(a>78||v>63.3||v< -36)return
  const blocked={blocked:true}
  if(bike&&v<47.4&&a<75)return blocked
  if(a<44&&v>46.9&&v<=63.3){
    if((u-8)**2+(v-53)**2<(.1+r)**2)return blocked
    if(Math.abs(v-48.65)<.55+r&&a>2.9-r&&a<18.8+r)return blocked
    if((u+7)**2+(v-53)**2<(3.1+r)**2)return blocked
    if(a>3.6-r&&a<4.1+r&&Math.abs(v-53)<.3+r)return blocked
    return {y:.16,label:'Sonepur Junction · Parking'}
  }
  if(a<44&&v>27.6){
    if(v<39.3+r && a>9.9-r)return blocked
    if(v<38.9+r&&v>37.9-r&&Math.abs(a-3.6)<.39+r)return blocked
    if(v<32.5+r&&v>27.8-r&&a>4.1-r)return blocked
    if(v>32.5&&v<37.5&&a>6.1-r)return blocked
    if(v>39.4&&v<43.2&&Math.abs(a-14)<.42+r)return blocked
    return {y:v<43.9?ground:.31,label:v<39?'Sonepur Junction · Concourse':'Sonepur Junction'}
  }
  // Stairs lead to a shared elevated walkway. Rails prevent walking off its sides.
  const lane=platforms.findIndex(z=>Math.abs(v-z)<1.68)
  if(u>=38&&u<=42&&v>=-31.3&&v<=26.85){
    if(!camera&&(u>42-r||v< -31.3+r||v>26.85-r||lane<0&&u<38+r))return blocked
    return {y:top,label:'Station footbridge'}
  }
  if(lane>=0&&u>=22&&u<38){
    if(!camera&&Math.abs(v-platforms[lane])>1.68-r)return blocked
    return {y:ground+(u-22)*.45,label:'Station footbridge'}
  }
  if(lane<0&&u>22.3&&u<38.3&&platforms.some(z=>Math.abs(z-v)<2+r)&&!camera)return blocked
  for(const t of trains){
    const along=(t.x-u)*t.d
    if(along> -r&&along<71+r&&Math.abs(v-t.z)<1.66+r)return blocked
  }
  const i=v>=22.8&&v<35?0:Math.abs(v)<11.85?1:v< -25&&v> -34.1?2:-1
  if(i>=0&&a<75){
    if(bike)return blocked
    const mid=platforms[i]
    if(Math.abs(v-mid)<.2+r&&[-60,-48,-36,-24,-12,12,48,60].some(k=>Math.abs(k-u)<.18+r))return blocked
    if(Math.abs(v-mid)<.43+r&&[-31,-17,16].some(k=>Math.abs(k-u)<1.64+r))return blocked
    return {y:ground,label:'Sonepur Junction · Platform '+(i+1)}
  }
  if(a<75&&!camera&&v<22.8&&v> -35)return blocked
}

export function station(){
  const root=new T.Group()
  root.position.set(ox,0,oz);root.rotation.y=yaw;root.userData.generated=true
  const batches=new Map(),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,16)
  const orb=new T.SphereGeometry(1,14,10),ring=new T.TorusGeometry(1,.095,8,32)
  function part(g,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
    m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    if(!batches.has(g))batches.set(g,[])
    batches.get(g).push([m,new T.Color(color)])
  }
  const box=(...args)=>part(cube,...args)
  const post=(color,x,y,z,r,h)=>part(tube,color,x,y,z,r,h,r)
  const ball=(color,x,y,z,r,h=r,d=r)=>part(orb,color,x,y,z,r,h,d)
  const ink=0x202e3a,white=0xfff4de,steel=0x586777,amber=0xe69243,sand=0xe9c598,
        glass=0x347987,blue=0x235287,yellow=0xffca35,red=0xb73530,dark=0x20242b
  function sign(text,x,y,z,w,h,bg='#123965',fg='#fff7de',angle=0){
    const cv=document.createElement('canvas');cv.width=1024;cv.height=Math.round(1024*h/w)
    const ctx=cv.getContext('2d')
    if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,cv.width,cv.height)}
    ctx.font='bold '+Math.round(cv.height*.72)+'px Arial, "Devanagari Sangam MN",sans-serif'
    ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.fillText(text,512,cv.height*.54,983)
    const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:!bg}))
    m.position.set(x,y,z);m.rotation.y=angle;root.add(m)
  }
  // Forecourt, crossing over the yard spur, parking and formal garden.
  box(0x555c64,0,.08,55.12,88,.16,16.35)
  box(0xd5bb9f,0,.2,41.75,88,.4,4.5)
  box(0xb8ac9b,0,.155,45.45,8,.31,3.3)
  for(let i=-5;i<=5;i++)box(white,i*.65,.32,45.5,.36,.015,3.1)
  for(const side of [-1,1]){
    box(0x699446,side*11,.22,53,16,.12,10)
    for(const z of [48,58])box(white,side*11,.25,z,16,.22,.19)
    for(let j=0;j<13;j++){
      const x=side*(3.45+j*1.23)
      ball(j%2?0x477539:0x6c943b,x,.72,48.65,.59,.62)
      for(let k=0;k<4;k++)ball([red,0xf6ab23,white][(j+k)%3],x+.26*k,.47,57.52,.18)
    }
    for(const x of [side*3.85,side*18]){
      post(ink,x,2.41,53,.062,4.4)
      post(white,x,4.65,53,.245,.28);post(ink,x,4.85,53,.35,.11)
    }
    for(let j=0;j<10;j++){
      box(white,side*(2+j*2.6),.172,60.68,.084,.015,4.42)
      for(let k=0;k<4;k++)box(k%2?yellow:ink,side*(2+j*2.6+k*.65),.28,58.32,.65,.23,.34)
    }
    for(let j=0;j<4;j++){
      const x=side*(22+j*5.8)
      post(0x765337,x,2.3,51,.28,4.3)
      ball(0x437945,x,4.92,51,2.44,3)
    }
  }
  post(white,-7,.47,53,3,.45);post(0x45b1c1,-7,.7,53,2.8,.04)
  for(let i=0;i<3;i++)part(ring,[white,ink,white][i],-7+i*.55-.55,1.66,53,1,1,1,.24,i*.65,-.36)
  post(steel,8,8.1,53,.089,15.8)
  for(let k=0;k<3;k++)box([0xff8126,white,0x278645][k],10,15.36-k*.8,53,4,.8,.03)
  part(ring,blue,10,14.56,53.03,.36,.36,.36)
  for(let j=0;j<12;j++)box(blue,10,14.56,53.04,.69,.018,.018,0,0,j*Math.PI/12)
  sign('P   •   BIKE',-3.85,2.75,53.13,2.28,.64)
  // Palms beside the two wings and a broad pedestrian approach.
  box(0xd7c6ac,0,.174,53,5.8,.025,10.4)
  for(const side of [-1,1]){
    const x=side*14
    post(0x915838,x,2.52,41.3,.17,4.38)
    for(let j=0;j<11;j++){
      const a=j*Math.PI*2/11
      part(orb,j%2?0x58872f:0x467142,x+Math.sin(a)*.98,4.59,41.3+Math.cos(a)*.98,.37,.125,1.32,0,a,0)
      ball(0x497b34,x,4.84,41.3,.45,.62,.45)
    }
  }
  // Ochre portal with recessed glazing and two deep, finned wings.
  box(0xdcc4a5,0,.2,33.6,88,.4,11.95)
  for(const side of [-1,1]){
    box(sand,side*27,4.78,33.36,34,9,11.18)
    box(glass,side*27,7.16,39,34,4.36,.17)
    for(let i=0;i<=25;i++){
      const x=side*(10+i*1.35)
      box(i<7?white:0xc08451,x,7.13,39.52,.21,4.87,1.22)
      if(i%3===0)box(glass,x,2.53,38.99,1.73,1.73,.17)
    }
    for(const y of [4.78,9.62])box(white,side*27,y,33.75,34.5,.34,12.96)
    for(const x of [10,19.3,43.8])box(white,side*x,4.96,39.68,.51,9.56,1.12)
    for(const x of [3.6,10])box(amber,side*x,2.61,38.43,.78,4.57,1)
    box(amber,side*9.31,7.24,39.36,1.77,5.75,1.6)
    box(white,side*7.08,2.52,29.92,5.84,4.27,4.38)
    box(ink,side*7.08,2.39,32.17,5.66,1.95,.15)
    box(0xb97a41,side*7.08,1.39,32.5,5.84,.19,.77)
    for(let k=0;k<5;k++)box(steel,side*(4.65+k*1.21),2.37,32.3,.052,1.94,.052)
    sign(side<0?'टिकट   •   TICKETS':'पूछताछ   •   ENQUIRY',side*7.08,3.83,32.2,5.72,.69)
    // Café seating flanks the clear six-metre route to the platforms.
    for(const x of [7.15,9])for(const z of [34,36.6]){
      post(steel,side*x,.84,z,.078,.88);post(0xc38a51,side*x,1.3,z,.58,.1)
      for(const offset of [-.78,.78]){
        box(0x703c27,side*x,.68,z+offset,.49,.55,.48)
        box(0x985939,side*x,1.14,z+offset*1.24,.49,.47,.08)
      }
    }
  }
  box(0xa16d4a,0,7.3,33.1,20.3,5.4,11.4)
  box(amber,0,9.35,39.45,20.41,2.04,1.57)
  box(amber,0,5.04,39.45,20.41,1.11,1.57)
  box(glass,0,6.94,38.97,17.3,2.85,.23)
  for(let i=-8;i<=8;i++)box(ink,i,6.94,39.13,.058,2.8,.08)
  box(ink,0,7.59,39.15,17,.076,.075)
  sign('SONEPUR Jn.',0,9.34,40.26,11.9,1.53,null,'#172733')
  for(let i=-9;i<=9;i++){
    box(i%2?0x88552d:0xffdd99,i,4.54,33.6,.96,.16,11.38)
    for(const z of [29,32,35,38])post(white,i,4.43,z,.09,.04)
  }
  sign('प्लेटफार्म   •   PLATFORMS   ↑',0,3.71,32,6.1,.75)
  sign('निकास   •   EXIT   ↑',0,3.71,31.93,5,.75,'#186951','#ffffff',Math.PI)
  for(const x of [-2.25,2.25])box(yellow,x,.41,33.55,.18,.016,12)
  // Platforms, canopies and a stair connection spanning the track beds.
  for(const [index,z] of platforms.entries()){
    const width=[4.65,23.7,9.12][index]
    box(0xc7b4a3,0,.2,z,150,.4,width)
    for(const side of [-1,1]){
      if(index===0&&side===1)continue
      const edge=z+side*(width/2-.46)
      box(yellow,0,.415,edge,150,.028,.22)
      for(let i=0;i<75;i++)box(i%2?white:red,i*2-74,.26,edge+side*.37,2,.3,.19)
    }
    for(const x of [-60,-48,-36,-24,-12,12,48,60]){
      box(blue,x,2.67,z,.27,4.55,.27)
      for(const side of [-1,1])box(steel,x,4.37,z+side*1.09,.13,.15,2.52,-side*.46)
      sign(String(index+1),x,3.39,z+.17,.84,.89)
    }
    for(const x of [-36,56]){
      const length=x<0?57:24
      box(blue,x,5.14,z,length,.19,5.65)
      box(white,x,5,z,length,.15,5.55)
      for(let i=-length/2;i<length/2;i+=3)box(steel,x+i,4.87,z,.13,.19,5.5)
    }
    for(const x of [-31,-17,16]){
      box(0x995434,x,.93,z,3.21,.14,.76)
      box(0xb06339,x,1.27,z+.32,3.21,.63,.12)
      for(const side of [-1,1])box(steel,x+side*1.15,.67,z,.18,.58,.68)
    }
    sign('सोनपुर जं.   SONEPUR Jn.',-53,2.45,z,7.36,1.12,'#ffcc2a','#181711')
    for(const x of [-56.4,-49.6])post(ink,x,1.21,z,.06,2.08)
    for(let j=0;j<40;j++){
      const x=22.2+j*.4,y=ground+(j+1)*.18
      box(0xc3bbaf,x,y-.1,z, .401,.2,3.36)
      if(j%4===0)for(const d of [-1,1])post(blue,x,y+.53,z+d*1.64,.04,1.12)
    }
    for(const d of [-1,1]){
      box(steel,30,3.76,z+d*1.64,17.57,.35,.17,0,0,Math.atan(.45))
      box(blue,30,5.14,z+d*1.64,17.57,.09,.09,0,0,Math.atan(.45))
    }
  }
  box(steel,40,7.4,-2.22,4,.4,58.17)
  box(blue,40,10.51,-2.22,4.7,.18,58.7)
  for(const x of [38.07,41.93])for(let i=0;i<=58;i++){
    const z=i-31.2
    if(x<40&&platforms.some(v=>Math.abs(v-z)<1.7))continue
    box(blue,x,8.18,z,.08,1.17,.1)
    for(const y of [8,8.74])box(steel,x,y,z,.1,.1,1.03)
    if(i%6===0)box(blue,x,9,z,.14,2.91,.14)
  }
  for(const z of platforms)for(const x of [38.5,41.5])box(steel,x,3.71,z,.45,7.4,.5)
  for(const [i,z] of platforms.entries()){
    const label='PLATFORM '+(i+1)
    sign(label,-8,3.85,z,4,.69)
    for(const x of [-9.5,-6.5])post(steel,x,4.59,z,.027,.89)
    sign('↑  FOOTBRIDGE',21.7,3.25,z,3.35,.65,'#194e70','#ffffff',-Math.PI/2)
    for(const k of [-1,1])post(blue,21.7,1.85,z+k*1.65,.052,3.06)
    sign(label+'  →',41.74,9.63,z,3.12,.64,'#194e70','#ffffff',-Math.PI/2)
  }
  sign('FOOTBRIDGE   →',0,3.31,27.68,3.9,.55)
  for(const x of [-1.7,1.7])post(steel,x,4.05,27.68,.025,.98)
  // Electric locomotive and three passenger coaches per consist.
  for(const t of trains){
    const {d,z,body}=t
    const X=distance=>t.x-d*distance
    function car(start,len,loco,number){
      const x=X(start+len/2)
      box(dark,x,.96,z,len,.55,2.88)
      box(loco?white:body,x,2.66,z,len,2.96,3.15)
      box(steel,x,4.19,z,len,.19,3.22)
      box(loco?red:0xdbdade,x,1.69,z,len+.025,.32,3.18)
      for(const end of [-1,1]){
        const axle=x+end*(len/2-2.64)
        box(dark,axle,.83,z,3.86,.71,2.9)
        for(const offset of [-1.07,1.07]){
          part(tube,dark,axle+offset,.69,z,.41,2.99,.41,Math.PI/2)
          part(tube,steel,axle+offset,.69,z,.18,3.04,.18,Math.PI/2)
        }
        box(steel,axle,4.39,z,2.76,.32,1.96)
      }
      for(const side of [-1,1]){
        const face=z+side*1.59
        if(loco){
          box(red,x,2.14,face,len,.27,.05)
          for(const end of [-1,1])box(ink,x+end*5.51,3.25,face,1.52,1.1,.08)
          for(let j=0;j<6;j++)box(steel,x,2.85+j*.135,face,7.5,.069,.07)
          sign('INDIAN RAILWAYS',x,2.46,face+side*.05,6.38,.51,'#f7eadd','#302b2c',side===1?0:Math.PI)
        }else{
          box(0xe1dfd7,x,2.98,face,len-.02,1.21,.045)
          for(let j=-5;j<=5;j++){
            const wx=x+j*1.31
            box(ink,wx,2.98,face+side*.047,1.13,.96,.06)
            box(0x245067,wx,2.98,face+side*.085,1.01,.83,.03)
            box(0x6794a6,wx,3.27,face+side*.112,.98,.08,.02)
            box(steel,wx,2.98,face+side*.116,.04,.85,.02)
          }
          for(const end of [-1,1]){
            const door=x+end*8.3
            box(0x223548,door,2.46,face+side*.044,1.13,2.52,.08)
            box(body,door,2.46,face+side*.09,1.02,2.4,.042)
            box(ink,door,3.05,face+side*.12,.66,.84,.03)
            for(const k of [-1,1])post(white,door+k*.55,2.02,face+side*.15,.032,1.38)
          }
          sign('S'+number,x,3.81,face+side*.05,.69,.47,'#ffdb6a','#181712',side===1?0:Math.PI)
        }
      }
      box(ink,X(start+len+.2),2.48,z,.44,2.79,2.47)
    }
    car(0,14.5,true,0)
    for(let i=0;i<3;i++)car(14.9+i*18.7,18.3,false,i+1)
    for(const side of [-1,1]){
      box(ink,X(-.06),3.23,z+side*.72,.13,1.2,1.32)
      box(glass,X(-.14),3.25,z+side*.72,.05,1.04,1.18)
      box(dark,X(-.21),1.13,z+side*.92,.45,.42,.48)
      box(yellow,X(-.08),2.39,z+side*1.12,.17,.21,.36)
      box(ink,X(7)+side*.74,4.92,z,1.91,.089,.092,0,0,-side*.61)
    }
    box(ink,X(7),5.49,z,.14,.1,2.22)
    box(red,X(-.04),2.14,z,.08,.27,3.16)
    box(ink,X(-.11),2.37,z,.17,.43,.82)
    for(const k of [-1,1])ball(white,X(-.21),2.38,z+k*.17,.11)
    for(let i=0;i<5;i++)box(steel,X(-.15),.56+.119*i,z,.13,.057,2.76)
  }
  const material=new T.MeshLambertMaterial()
  for(const [geo,items] of batches){
    const mesh=new T.InstancedMesh(geo,material,items.length)
    items.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col)})
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}

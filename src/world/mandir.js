import {sanctuary,pillars} from './sanctum.js'
import {market} from './mandirMarket.js'
import * as T from 'three'
import {project} from '../data/map.js'

// OSM place_of_worship node 12595769736. Local +Z follows the footprint toward the road.
// Gate, architectural dimensions and courtyard details are photo-based estimates.
export const [east,south]=project([85.1877383,25.6843321])
export const heading=Math.atan2(9.5,1.2)
export const footprint='a73a5821-ed97-4519-a140-1a3e76197999'
export function inCourt([x,z]){
  const u=(x-east)*Math.cos(heading)-(z-south)*Math.sin(heading)
  const v=(x-east)*Math.sin(heading)+(z-south)*Math.cos(heading)
  return Math.abs(u)<18 && v>-32 && v<16.8
}
const gold=0xf3b344,light=0xffde85,ivory=0xfff0d5,brick=0x93392e,red=0xc94328,
      rust=0x682426,orange=0xff671c,bronze=0xab6523,dark=0x32191d,white=0xfffaf1
export const oppositeRoof='38e14b9d-88fa-4891-8c18-95b7d7d5526f'
export function mandir(oppositeHeight,palette){
  const root=new T.Group()
  root.position.set(east,0,south)
  root.rotation.y=heading
  root.userData={generated:true,source:'https://www.openstreetmap.org/node/12595769736'}
  const batches=new Map()
  const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,10)
  const cyl=new T.CylinderGeometry(1,1,1,32),cone=new T.ConeGeometry(1,1,24)
  const metals=new Set([gold,bronze,light,0xd4d2c4,0x85868a,0xe0bc85,0xa48c74,0x766b5b])
  const oxides=new Set([brick,rust,0x9f3821,0x742c28,0x723831,0xb53023])
  const concrete=new Set([0xb7aaa3,0x85878a,0xaaa9a8,0xbeb6aa,0xd9d2c6])
  let surface=null
  function add(g,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz))
    m.scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    const kind=surface??(metals.has(color)?'brass':oxides.has(color)?'oxide':
      concrete.has(color)?'roof':(y>6.5 && y<15 && Math.abs(z)<.2)?'enamel':'lime')
    if(!batches.has(kind))batches.set(kind,new Map())
    const batch=batches.get(kind)
    if(!batch.has(g))batch.set(g,[])
    batch.get(g).push([m,new T.Color(color)])
  }
  const box=(...a)=>add(cube,...a)
  const ball=(c,x,y,z,r,h=r,d=r)=>add(sphere,c,x,y,z,r,h,d)
  const drum=(c,x,y,z,r,h)=>add(cyl,c,x,y,z,r,h,r)
  function pole(c,a,b,r){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start)
    const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize())
    const rotation=new T.Euler().setFromQuaternion(q)
    add(cyl,c,...start.lerp(end,.5).toArray(),r,v.length(),r,rotation.x,rotation.y,rotation.z)
  }
  function sign(text,x,y,z,w,h,bg,fg){
    const canvas=document.createElement('canvas')
    canvas.width=1536;canvas.height=Math.round(canvas.width*h/w)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle'
    ctx.font='bold '+Math.round(canvas.height*.81)+'px "Devanagari Sangam MN", sans-serif'
    ctx.fillText(text,768,canvas.height*.57,1470)
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    mesh.position.set(x,y,z);root.add(mesh)
  }
  function flag(x,y,z,size){
    drum(bronze,x,y+size*.8,z,.028,size*1.8)
    ball(gold,x,y+size*1.7,z,.065)
    const shape=new T.Shape()
    shape.moveTo(0,0);shape.quadraticCurveTo(.32,.08,1,-.32)
    shape.lineTo(.52,-.32);shape.lineTo(.88,-.56);shape.lineTo(0,-.45)
    add(new T.ExtrudeGeometry(shape,{depth:.015,bevelEnabled:false}),orange,x,y+1.6*size,z,size,size,1)
  }
  function finial(x,y,z,r){
    drum(bronze,x,y,z,r,.12)
    ball(gold,x,y+r*.66,z,r*.72,r*.85,r*.72)
    for(let k=0;k<4;k++)drum(light,x,y+r*(1.48+k*.27),z,r*(.56-.1*k),r*.18)
    add(cone,gold,x,y+2.8*r,z,.26*r,r,.26*r)
  }
  // Negative space under each scalloped arch is open geometry.
  function arch(x,y,z,r,wall,depth=.32){
    const path=new T.Shape()
    path.moveTo(-r,0)
    for(let j=0;j<11;j++){
      const a=Math.PI*(1-j/11),b=a-Math.PI/11
      path.quadraticCurveTo(1.16*r*Math.cos((a+b)/2),1.16*r*Math.sin((a+b)/2),r*Math.cos(b),r*Math.sin(b))
    }
    path.lineTo(r,1.22*r);path.lineTo(-r,1.22*r);path.closePath()
    add(new T.ExtrudeGeometry(path,{depth,bevelSize:.018,bevelThickness:.018,bevelSegments:1}),wall,x,y,z-depth/2)
    for(const [rad,c] of [[1.09,bronze],[1.15,light]])
      add(new T.TorusGeometry(rad*r,.035,6,40,Math.PI),c,x,y,z+depth/2+.03)
  }
  // Perimeter seen in frames 25 and 169. The sanctum is freestanding.
  const plaster=0xf1e8de,stone=0xb7aaa3,terra=0xb45134,maroon=0x742c28
  surface='paving'
  box(0x995650,0,.066,0,35.8,.132,33.4)
  surface=null
  for(const side of [-1,1]){
    const x=side*15.98
    box(plaster,side*17.76,1.93,0,.26,3.64,33.4)
    box(stone,x,3.86,0,4.18,.26,33.55)
    box(plaster,x,3.68,0,4.31,.18,33.55)
    for(const dx of [-1.96,1.96]){
      box(plaster,x+dx,4.32,0,.17,.75,33.5)
      box(terra,x+dx,4.73,0,.2,.074,33.5)
    }
    for(let j=-4;j<=4;j++){
      const z=j*3.68
      box(plaster,side*14.2,1.92,z,.35,3.55,.38)
      box(maroon,side*14.2,.51,z,.39,.78,.42)
      box(terra,side*14.2,3.44,z,.44,.22,.52)
      box(side===1?0x563a32:0x553834,side*17.56,1.44,z, .17,2.69,2.62)
      box(plaster,side*14.04,4.35,z,.29,.94,.35)
      ball(0xe1ba75,side*14.04,4.9,z,.11)
      box(0xa64032,side*13.88,4.32,z+1.26,.06,.43,1.84)
      box(plaster,side*13.84,4.32,z+1.26,.04,.35,1.75)
    }
    box(plaster,side*11.15,1.94,14.16,13.32,3.64,2.2)
    box(stone,side*11.15,3.89,14.85,13.46,.28,3.89)
    for(const z of [12.96,16.68]){
      box(plaster,side*11.15,4.35,z,13.38,.68,.17)
      box(terra,side*11.15,4.69,z,13.42,.07,.2)
    }
    for(let j=0;j<4;j++){
      const px=side*(6.37+3.15*j)
      box(0x523331,px,1.54,13.02,2.63,2.78,.13)
    }
  }
  // Rear gallery, arched passage and tall arcaded building beyond the enclosure.
  for(const side of [-1,1]){
    box(plaster,side*8,1.92,-16.49,12.7,3.6,.35)
    box(stone,side*8,3.8,-14.89,12.8,.26,3.56)
    box(plaster,side*8,4.2,-13.15,12.8,.9,.24)
    for(let j=0;j<5;j++){
      const x=side*(1.67+3*j)
      box(plaster,x,1.98,-13.37,.32,3.65,.36)
      box(terra,x,.54,-13.37,.37,.83,.43)
      box(0x4d332e,x,1.52,-16.26,1.91,2.76,.16)
    }
  }
  arch(0,2.68,-13.35,1.53,plaster)
  box(plaster,0,4.66,-13.36,3.5,.5,.49)
  box(plaster,0,7.57,-28.4,34,15,6.5)
  for(let level=0;level<4;level++){
    const y=level*3.62
    box(0x383441,0,y+1.87,-25.05,28.6,3.1,.28)
    box(maroon,0,y+3.55,-24.74,29,.17,.55)
    for(let j=-4;j<=4;j++){
      const x=j*3.13
      box(plaster,x-1.56,y+1.92,-24.7,.24,3.57,.62)
      if(level>0){
        box(plaster,x,y+.41,-24.54,3.12,.83,.25)
        for(let k=0;k<9;k++)box(0x575967,x-1.44+.36*k,y+1,-24.4,.042,.37,.04)
        box(0x666870,x,y+1.19,-24.4,3.14,.055,.06)
        for(let k=0;k<8;k++){
          const a=k*Math.PI/8+Math.PI/16
          box(plaster,x+1.47*Math.cos(a),y+2.77+.65*Math.sin(a),-24.69,.62,.21,.33,0,0,Math.atan2(-.65*Math.cos(a),1.47*Math.sin(a)))
        }
      }
    }
  }
  for(let j=-9;j<=9;j++)box(0x99a8b6,j*1.57,7.54,-24.17,.046,14.9,.047)
  // Two drum courses with repeated white drops and alternating coloured roof panels.
  sanctuary({root,box,drum,add,ball,cone,finish:value=>surface=value,photo:palette.icon})
  for(const [y,w,c,h] of [[3.52,8.94,ivory,.087],[6.12,9.03,terra,.21],[6.34,9.54,orange,.18],[6.47,9.58,stone,.1]])
    box(c,0,y,0,w,h,w)
  for(let i=-19;i<=19;i++)for(const s of [-1,1]){
    box(gold,i*.24,6.26,s*4.75,.087,.27,.04)
    box(gold,s*4.75,6.26,i*.24,.04,.27,.087)
  }
  box(0xbeb6aa,-3.54,6.95,3.62,1.21,.89,.69)
  for(let j=0;j<8;j++)box(0x706d68,-3.54,6.63+j*.089,3.978,.95,.041,.025)
  drum(0xff7426,0,8.19,0,4.19,3.36)
  for(const [y,c,r,h] of [[7.35,light,4.21,.08],[7.53,gold,4.26,.23],[8.18,terra,4.24,.28],[8.54,ivory,4.3,.11],[8.7,gold,4.34,.18],[9.17,terra,4.24,.45],[9.72,gold,4.34,.18],[9.87,light,4.37,.1]])drum(c,0,y,0,r,h)
  const drop=new T.CylinderGeometry(.112,.039,.27,8)
  for(let i=0;i<52;i++){
    const a=i*Math.PI/26,dx=Math.sin(a),dz=Math.cos(a)
    for(const y of [8.26,9.39]){
      add(drop,ivory,4.22*dx,y,4.22*dz,1,1,1,0,a)
      ball(ivory,4.24*dx,y-.13,4.24*dz,.072)
      ball(ivory,4.22*dx,y+.13,4.22*dz,.174,.073,.087)
    }
  }
  const panels=[0xac5144,0xbb654c,0xd69a4a,0xca894b,0xae5042,0x996457,0x827470,0xad7760,0x845c52,0xb35646,0xd49553,0xe2ab5a]
  const slice=new T.CylinderGeometry(.34,4.39,4.88,3,1,true,0,Math.PI/12)
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,dx=Math.sin(a),dz=Math.cos(a)
    add(slice,panels[i%12],0,12.35,0,1,1,1,0,a)
    pole(0xe0bc85,[dx*4.43,9.88,dz*4.43],[dx*.33,14.83,dz*.33],.065)
    pole(0xa48c74,[dx*4.38,9.94,dz*4.38],[dx*3.99,10.46,dz*3.99],.107)
  }
  drum(bronze,0,14.81,0,.58,.18)
  ball(gold,0,15.13,0,.46,.41,.46)
  drum(0xf6d49b,0,15.48,0,.36,.16)
  drum(bronze,0,16.73,0,.063,2.76)
  for(let i=0;i<10;i++)ball(i%2?gold:light,0,15.69+i*.236,0,.235-i*.017,.121,.235-i*.017)
  flag(0,17.8,0,.86)
  // Carved three-bay entrance pavilion.
  box(rust,0,.26,5.68,8.38,.26,2.97)
  for(const x of pillars){
    for(const z of [4.56,6.87]){
      box(bronze,x,.57,z,.58,.36,.58)
      drum(gold,x,2.02,z,.16,2.74)
      for(const [y,r,h,c] of [[.79,.31,.13,light],[.96,.25,.19,gold],[1.13,.23,.08,bronze],[2.87,.22,.1,light],[3.02,.27,.19,gold],[3.18,.32,.13,bronze]])
        drum(c,x,y,z,r,h)
      for(let j=0;j<8;j++)drum(light,x+.16*Math.sin(j*Math.PI/4),2,z+.16*Math.cos(j*Math.PI/4),.018,1.62)
      box(gold,x,3.75,z,.36,1.06,.42)
    }
  }
  for(const x of [-2.58,0,2.58]){
    arch(x,2.96,6.87,1.12,gold,.44)
    pole(bronze,[x,4.13,5.96],[x,3.48,5.96],.02)
    add(cone,light,x,3.42,5.96,.17,.23,.17)
    ball(bronze,x,3.29,5.96,.045)
  }
  for(const [y,w,h,c] of [[4.35,8.55,.15,bronze],[4.48,8.9,.13,light],[4.58,9.08,.08,gold],[4.82,8.38,.44,bronze],[5.09,8.56,.12,light]])
    box(c,0,y,5.66,w,h,3.35)
  // Recessed gold panels above the three scalloped openings.
  for(let i=-4;i<=4;i++){
    const x=i*.92
    box(gold,x,4.82,7.35,.87,.387,.056)
    box(bronze,x,4.82,7.389,.785,.29,.025)
    box(gold,x,4.82,7.405,.737,.239,.022)
    for(const s of [-1,1]){
      ball(light,x+s*.18,4.82,7.423,.135,.037,.028)
      ball(light,x+s*.33,4.82,7.424,.036)
      for(const dy of [-.064,.064])add(sphere,bronze,x+s*.103,4.82+dy,7.427,.08,.021,.018,0,0,s*dy*6)
    }
    ball(light,x,4.82,7.434,.066,.094,.051)
  }
  for(const x of pillars){
    box(gold,x,5.13,7.21,.18,.29,.19)
    ball(light,x,5.315,7.21,.076)
  }
  sign('बाबा हरिहरनाथ मंदिर',0,5.69,4.465,5.2,.72,'#8a241d','#ffdf84')
  for(const s of [-1]){
    for(let k=0;k<2;k++){
      const x=s*(1.34+k*.32)
      pole(0x9e7860,[x,5.14,6.42],[x,9.92,4.39],.023)
      pole(0x9e7860,[x,9.92,4.39],[x,14.79,.33],.023)
    }
    for(let j=0;j<14;j++){
      pole(0xb1916c,[s*1.34,5.2+j*.33,6.393-j*.142],[s*1.66,5.2+j*.33,6.393-j*.142],.018)
    }
  }
  for(let j=0;j<15;j++){
    const y=10+j*.323,z=4.32-j*.269
    pole(0xa68862,[-1.66,y,z],[-1.34,y,z],.018)
  }
  // Sacred bull facing inward, with folded legs, hump, horns and collar.
  box(0x433735,0,.44,8.36,1.27,.61,2)
  box(ivory,0,.8,8.36,1.32,.13,2.06)
  ball(white,0,1.24,8.4,.49,.42,.79)
  ball(ivory,0,1.59,8.11,.38,.39,.4)
  ball(white,0,1.76,7.83,.32,.44,.32)
  ball(white,0,1.98,7.66,.31,.3,.36)
  ball(ivory,0,1.84,7.39,.26,.19,.21)
  drum(gold,0,1.72,7.83,.34,.08)
  for(const s of [-1,1]){
    ball(ivory,s*.34,1.03,8.43,.19,.19,.64)
    ball(white,s*.32,2,7.75,.21,.076,.1)
    ball(dark,s*.25,2,7.49,.034)
    add(cone,ivory,s*.21,2.32,7.72,.082,.38,.082,0,0,-s*.28)
  }
  ball(ivory,0,1.21,9.16,.055,.32,.044)
  // Square gateway with mirrored courtyard and street galleries (frames 1, 85, 205).
  const gate=13.54,cream=0xfff3e9,verm=0xd45032
  for(const side of [-1,1]){
    const x=3.28*side
    box(brick,x,2.26,gate,2.22,4.25,5.57)
    for(const [y,h,col,w] of [[.36,.42,rust,2.32],[.69,.11,terra,2.38],[3.45,.15,bronze,2.4],[3.67,.2,ivory,2.53]])
      box(col,x,y,gate,w,h,5.75)
    for(let i=0;i<15;i++)drum(bronze,side*2.09,2,11.02+i*.36,.027,3.64)
    for(const y of [.3,1.08,2.84,3.66])box(gold,side*2.09,y,gate,.05,.038,5.23)
    for(const z of [10.72,16.36]){
      box(rust,x,2,z,1.76,2.53,.12)
      box(brick,x,2,z,1.58,2.4,.15)
    }
  }
  box(brick,0,4.99,gate,8.82,2.48,5.65)
  for(const [y,w,h,col,d] of [[3.81,9.12,.17,rust,5.95],[5.87,8.97,.09,light,5.82],[6.04,9.23,.14,cream,5.95],[6.17,9.42,.12,verm,6.15],[6.32,9.67,.19,cream,6.34],[6.48,9.15,.13,bronze,6],[8.12,9.16,.19,cream,6.04],[8.27,9.44,.12,verm,6.26],[8.43,9.76,.19,ivory,6.46],[8.59,9.5,.13,stone,6.31]])
    box(col,0,y,gate,w,h,d)
  box(0x723831,0,7.3,gate,7.48,1.68,4.48)
  const arc=new T.TorusGeometry(1,.062,7,32,Math.PI)
  for(const side of [-1,1]){
    const face=gate+side*2.86
    for(const [x,r] of [[0,1.07],[-1.46,.39],[1.46,.39],[-2.83,.65],[2.83,.65]]){
      ball(rust,x,4.43,face,r,Math.min(.53,r),.073)
      add(arc,ivory,x,4.43,face+side*.08,r,r,1)
      for(let i=-4;i<=4;i++){
        const h=r*Math.sqrt(1-(i/4.6)**2)
        box(0x492626,x+i*r/4.52,4.43+h/2,face+side*.09,.018,h,.032)
      }
    }
    box(0xb53023,0,4.11,face+side*.11,9.2,.71,.33)
    if(side>0)sign('बाबा  हरिहरनाथ  मंदिर',0,4.11,face+.29,9.15,.7,'#cb3925','#fff9eb')
    else for(let i=-23;i<=23;i++)box(0xe85b2e,i*.19,4.1,face-.29,.075,.55,.037)
    for(const y of [3.73,4.49])box(gold,0,y,face+side*.28,9.26,.044,.052)
    for(const sx of [-1,1]){
      box(cream,4.04*sx,7.33,face,.52,1.72,.48)
      for(let j=0;j<12;j++)drum(cream,sx*(1.36+j*.21),7.07,face,.054,1.04)
      box(cream,sx*2.65,7.57,face,2.78,.136,.29)
      box(verm,sx*2.65,7.66,face,2.78,.055,.29)
      drum(cream,sx*1.08,6.97,face,.12,.91)
      // Corner elephant silhouettes, with raised trunks and ivory tusks.
      const ex=4.44*sx
      ball(0x39353a,ex,6.68,face,.29,.25,.33)
      ball(0x39353a,ex+sx*.19,6.81,face,.21)
      pole(0x39353a,[ex+sx*.27,6.77,face],[ex+sx*.46,7.15,face],.063)
      pole(white,[ex+sx*.27,6.72,face],[ex+sx*.47,6.81,face],.026)
    }
    box(brick,0,7.29,face-side*.19,2.22,1.57,.2)
    arch(0,7.16,face,.98,cream,.28)
    add(arc,verm,0,7.16,face+side*.17,1.14,1.14,.51)
    // Small relief in the centre of each alcove.
    ball(0xe6c199,0,6.68,face,.41,.1,.17)
    ball(0xe9c398,0,6.94,face,.21,.28,.12)
    ball(light,0,7.25,face,.145)
    for(const sx of [-1,1])pole(gold,[0,7.04,face],[sx*.33,6.9,face],.059)
    box(cream,0,8.87,face,9.23,.49,.17)
    box(verm,0,9.13,face,9.29,.066,.21)
    ball(cream,0,9.08,face,1.05,.67,.104)
    add(arc,verm,0,9.08,face+side*.096,1.04,.69,.66)
    for(const sx of [-1,1]){
      const x=sx*4.32,z=gate+side*2.73
      box(cream,x,8.86,z,.86,.5,.86)
      drum(verm,x,9.15,z,.48,.11)
      for(let i=0;i<6;i++)drum(cream,x+.331*Math.sin(i*Math.PI/3),9.51,z+.331*Math.cos(i*Math.PI/3),.055,.69)
      drum(verm,x,9.87,z,.51,.103)
      ball(cream,x,9.95,z,.5,.32,.5)
      finial(x,10.25,z,.142);flag(x,10.66,z,.62)
    }
    const x=side*4.49
    box(plaster,x,8.89,gate,.15,.5,5.7)
    box(verm,x,9.14,gate,.18,.075,5.7)
    for(let j=0;j<16;j++)drum(cream,x,7.04,11+j*.33,.05,1.02)
    box(cream,x,7.58,gate,.18,.14,5.63)
  }
  // The white gate shikhara is separate from the multicolour temple roof.
  drum(cream,0,9.02,gate,2.59,.79)
  const bell=new T.CylinderGeometry(.86,1,1,56)
  for(let i=0;i<8;i++){
    const y=9.37+i*.625,r=2.64-i*.276
    add(bell,cream,0,y+.282,gate,r,.66,r)
    drum(0xe55935,0,y,gate,r+.074,.19)
    drum(white,0,y+.108,gate,r+.1,.085)
    for(let k=0,n=Math.round(r*17);k<n;k++){
      const a=k*Math.PI*2/n
      add(drop,0xfffaf1,(r-.07)*Math.sin(a),y+.32,gate+(r-.07)*Math.cos(a),.91,.95,.91,0,a)
    }
  }
  drum(verm,0,14.35,gate,.57,.14)
  ball(cream,0,14.49,gate,.52,.19,.52)
  finial(0,14.66,gate,.31)
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2
    add(cone,0x717377,.36*Math.sin(a),15.45,gate+.36*Math.cos(a),.215,.59,.215,-Math.PI/2,0,a)
  }
  flag(0,15.52,gate,.89)
  // Recessed bays, cloth valances and courtyard hardware under the perimeter roof.
  for(const side of [-1,1]){
    for(let j=-3;j<=3;j++){
      const z=j*3.68,x=side*17.38
      box(0x291e20,x,1.55,z,.15,2.73,2.51)
      for(const k of [-1,1])box(0x753f2b,x-side*.087,1.58,z+k*1.18,.1,2.74,.14)
      for(let k=0;k<7;k++)box(0x815237,x-side*.107,2.59,z-.91+k*.31,.093,.56,.034)
      surface='tin'
      box(0x865e48,side*16.83,2.97,z,1.33,.067,2.81,0,0,side*.18)
      surface=null
      if((j+side)%3===0){
        for(let i=0;i<10;i++){
          const h=1.32+Math.sin(i*7)*.16
          box(i%3===0?0xb82f1d:0xd15e15,side*17.08,2.73-h/2,z-1+i*.215,.066,h,.199)
          box(0xe1a338,side*17.035,2.79-h,z-1+i*.215,.036,.052,.2)
        }
      }
    }
    // Weathered red door panels and diagonal lattice on the open gate leaves.
    for(let k=0;k<6;k++){
      const z=11.26+k*.91
      for(const dir of [-1,1]){
        for(const y of [1.18,2.06])pole(0xad7851,[side*2.074,y,z-dir*.44],[side*2.074,y+.86,z+dir*.44],.019)
      }
    }
    for(let k=0;k<5;k++){
      const z=11.32+k*1.085
      for(const y of [.64,3.29]){
        box(0x592119,side*2.084,y,z,.06,.65,1.02)
        ball(0xe0aa61,side*2.032,y,z,.045,.105,.105)
        ball(0xe0aa61,side*2.14,y,z,.045,.105,.105)
      }
    }
    for(const f of [-1,1]){
      const z=gate+f*2.96
      for(const y of [1.07,2.02,2.97]){
        box(0x873c2e,side*3.25,y,z,1.57,.027,.024)
        for(const dx of [-.68,.68])ball(bronze,side*3.25+dx,y,z+f*.023,.034)
      }
    }
    for(const x of [4.15,14.45]){
      pole(0x545053,[side*x,4.26,13.45],[side*x,5.09,13.45],.027)
      box(0x514f4c,side*x,5.03,13.4,.42,.25,.12,-.36)
      box(0xece5c7,side*x,5.015,13.337,.367,.19,.02,-.36)
    }
    // Sign surrounds, vents, wiring and moulded wall joints.
    for(let i=0;i<12;i++){
      const dx=-4.14+i*.75
      if(side<0||Math.abs(dx)>1.25)box(0x823729,dx,2.94,side*4.441,.014,5.05,.012)
      if(side>0||Math.abs(dx-1.3)>1.15)box(0x823729,side*4.44,2.94,dx,.012,5.05,.014)
    }
    for(let j=0;j<7;j++){
      const y=.65+j*.749
      if(side<0||y>3.4)box(0x843527,0,y,side*4.44,8.71,.013,.014)
      if(side>0||y>3.4)box(0x843527,side*4.44,y,0,.014,.013,8.71)
    }
    pole(0x59463d,[4.28*side,.26,-4.54],[4.28*side,6.21,-4.54],.04)
    for(let j=0;j<5;j++)box(0x887a65,4.28*side,1.1+j,-4.54,.12,.041,.14)
  }
  // Pierced repeating trim below the edges of the gateway shikhara.
  const scallop=new T.TorusGeometry(1,.176,5,9,Math.PI)
  for(let i=0;i<8;i++){
    const y=9.37+i*.625,r=2.64-i*.276,n=Math.round(r*17)
    for(let k=0;k<n;k++){
      const a=(k+.5)*Math.PI*2/n
      add(scallop,cream,(r-.037)*Math.sin(a),y+.239,gate+(r-.037)*Math.cos(a),.18,.16,.16,0,a)
    }
    drum(0xdd5633,0,y+.55,gate,r*.901,.052)
  }
  // The roof is patched and dusty. Keep the concrete slab visible under the ladder.
  surface='roof'
  box(0xa69586,0,5.02,5.68,8.12,.11,3.18)
  surface=null
  for(let i=0;i<5;i++)box(0x9c3522,-2.5+i*.28,5.12,6.36+.25*Math.sin(i),.29,.061,.21,0,i*.26)
  // Across the approach lane, the frames show a separate orange roof.
  // Its base is an existing Overture footprint. No independent landmark pin is inferred.
  if(oppositeHeight){
    const y=oppositeHeight+.18
    box(0xaf4828,1.6,y,30.1,8.97,.38,7.53)
    const spire=new T.LatheGeometry([[3.47,0],[3.21,1.57],[2.58,3.38],[1.42,5.47],[.37,7.14]].map(([x,y])=>new T.Vector2(x,y)),12)
    add(spire,0xf07941,1.6,y+.18,30.1)
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6
      const edge=(r,h)=>[1.6+Math.sin(a)*r,y+.18+h,30.1+Math.cos(a)*r]
      pole(0xb25032,edge(3.49,0),edge(2.6,3.38),.038)
      pole(0xe19157,edge(2.6,3.38),edge(.38,7.14),.038)
    }
    finial(1.6,y+7.3,30.1,.49)
    flag(1.6,y+8.76,30.1,1.25)
  }
  market({add,box,ball,pole,drum,sign,finish:kind=>{surface=kind}})
  for(const side of [-1,1]){
    for(let k=0;k<4;k++){
      const x=side*(6.7+k*2.68)
      box(stone,x,4.078,14.91,2.63,.12,3.41)
      box(0xd9d2c6,x,4.17,13.14,.23,.82,.28)
    }
    const tankX=side*15.95
    drum(0xd2cdba,tankX,4.88,-8.6,.83,1.71)
    for(let j=0;j<5;j++)drum(0xbcb8a9,tankX,4.2+j*.32,-8.6,.856,.063)
    drum(0x4b4b47,tankX,5.8,-8.6,.55,.12)
    pole(0x766b5b,[tankX,5.53,-8.6],[tankX+side*1.27,5.53,-8.6],.041)
    pole(0x766b5b,[tankX+side*1.27,5.53,-8.6],[tankX+side*1.27,4.02,-8.6],.041)
    for(let j=0;j<4;j++){
      box(0x85878a,tankX,4.16,3+j*1.26,3.52,.14,1.21)
      for(let k=0;k<7;k++)box(0xaaa9a8,tankX,4.26,2.5+j*1.26+.17*k,3.5,.05,.037)
    }
    for(let j=0;j<3;j++){
      box(0x833b26,side*11,.58,-4+j*5,.53,.12,2.67)
      box(0x904833,side*11.25,.91,-4+j*5,.078,.71,2.67)
      for(const k of [-1,1])box(0x423638,side*11,.33,-4+j*5+k,.49,.45,.086)
    }
    box(0xa29d92,side*3.48,1.07,-4.57,1.31,.94,.42)
    for(let j=0;j<6;j++)box(0x666866,side*3.48,.79+.11*j,-4.8,1.08,.04,.026)
    for(const h of [.36,1.12])box(rust,0,h,-4.47,8.78,.038,.024)
    for(const z of [-3.7,-.5,2.75])box(0x8f3825,side*4.45,3.21,z,.047,5.66,.064)
  }
  for(const [kind,groups] of batches)for(const [geometry,items] of groups){
    // Keep one mapping method across an entire primitive, including the cylinder seam.
    if(!geometry.hasAttribute('useUv')){
      const mode=new Uint8Array(geometry.attributes.position.count)
      if(geometry!==cube && geometry.hasAttribute('uv'))mode.fill(1)
      geometry.setAttribute('useUv',new T.BufferAttribute(mode,1))
    }
    const mesh=new T.InstancedMesh(geometry,palette[kind],items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}

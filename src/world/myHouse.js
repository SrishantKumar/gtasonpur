import {houseFinish} from './houseFinish.js'
import * as T from 'three'
import {houseConfig as c,homePoint,homeYaw,front,visitHome} from './homeSite.js'

// Small repeating ceramic, masonry and metalwork patterns drawn at load time.
function pattern(size,draw,repeat=1){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  draw(canvas.getContext('2d'),size)
  const t=new T.CanvasTexture(canvas)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.repeat.x=repeat
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=4
  return t
}
function ceramic(g){
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    g.save()
    g.translate(64+i*128,64+j*128)
    g.fillStyle='#796e60'
    g.fillRect(-64,-64,128,128)
    g.fillStyle='#d7cbb6'
    g.fillRect(-63,-63,126,126)
    g.fillStyle='#705345'
    g.fillRect(-63,-63,126,25)
    g.fillRect(-63,-38,25,101)
    g.fillStyle='#a88a72'
    g.fillRect(-38,-38,101,17)
    g.strokeStyle='#3e3026'
    g.lineWidth=3
    g.beginPath()
    g.moveTo(-58,63);g.quadraticCurveTo(-48,6,55,-55);g.stroke()
    for(let k=0;k<6;k++){
      g.fillStyle=k%2?'#69503a':'#443327'
      g.beginPath()
      g.ellipse(-48+k*17,23-k*14,18,6,k%2?-.12:1.2,0,7)
      g.fill()
    }
    g.restore()
  }
}
function inlay(g){
  g.fillStyle='#bf914d';g.fillRect(0,0,256,256)
  g.fillStyle='#564023'
  for(const y of [6,230])for(let j=0;j<6;j++)g.fillRect(43+j*33,y,4,20)
  g.strokeStyle='#624123';g.lineWidth=5
  for(const s of [-1,1]){
    g.beginPath();g.moveTo(128,207);g.bezierCurveTo(128+s*14,95,128+s*144,159,128+s*45,93);g.stroke()
    for(let k=0;k<4;k++){
      g.beginPath();g.ellipse(128+s*(22+k*13),172-k*22,17,5,s*.55,0,7);g.fill()
    }
  }
  g.fillRect(125,71,6,130)
  for(let i=-1;i<=1;i++){
    g.beginPath();g.ellipse(128+i*21,65,12,21,i*.58,0,7);g.fill()
  }
}
export function myHouse(palette){
  const root=new T.Group(),origin=homePoint(0,0)
  root.name=visitHome.name
  root.position.set(origin.x,0,origin.z)
  root.rotation.y=homeYaw
  root.userData.generated=true
  const mid=c.plinth+c.floor,roof=mid+c.floor,w=c.width/2
  const mat=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.83,...props})
  const light=new T.Vector3(front-c.lip/2,roof-c.slab-.025,c.bay)
  const finish=houseFinish(palette,'home',light,c.floor)
  const pink=finish('paint',0xf6b6bf),shadow=mat(0x995f67),steel=finish('steel',0xb9bfc1)
  const silver=finish('steel',0xe2ded7),blue=finish('paint',0x97b5c8),cream=finish('paint',0xffead7)
  const gold=finish('brass',0xffc365),black=finish('iron',0x25282a),inset=mat(0x090d15)
  const stone=finish('stone',0x29272b),concrete=finish('stone',0xb2a898)
  const ornament=finish('brass',0xffffff,pattern(256,inlay))
  const glass=finish('glass',0x223d5c),lamp=finish('lamp',0xffedcc)
  const brickMap=pattern(512,g=>{
    g.fillStyle='#908072';g.fillRect(0,0,512,512)
    for(let j=0;j<16;j++)for(let k=-1;k<6;k++){
      g.fillStyle=['#704739','#895a47','#785348','#795041','#976955'][((k+1)*17+j*j+j*k)%5]
      g.fillRect(k*85.33+j%2*43,32*j,82,29)
    }
  })
  brickMap.repeat.set(c.depth/1.56,c.floor*2/1.45)
  const brick=mat(0xffffff,{map:brickMap})
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,8)
  const batches=new Map(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0)
  function put(geo,m,x,y,z,d=1,h=1,b=1,rotation=0){
    dummy.position.set(x,y,z)
    dummy.scale.set(d,h,b)
    if(typeof rotation==='number')dummy.rotation.set(0,0,rotation)
    else dummy.quaternion.copy(rotation)
    dummy.updateMatrix()
    const key=geo.id+':'+m.id
    if(!batches.has(key))batches.set(key,{geo,m,items:[]})
    batches.get(key).items.push(dummy.matrix.clone())
  }
  const box=(m,...args)=>put(cube,m,...args)
  function rod(m,r,a,b){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)),length=v.length()
    put(cylinder,m,...a.map((t,i)=>(t+b[i])/2),r,length,r,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  }
  // Front elevation coordinates are measured rightwards from the centreline.
  function face(m,z,y,width,height,offset=0,depth=.025){
    box(m,front-offset,y,z,depth,height,width)
  }
  function panel(m,points,offset){
    const shape=new T.Shape(points.map(([a,b])=>new T.Vector2(a,b)))
    put(new T.ShapeGeometry(shape).rotateY(-Math.PI/2),m,front-offset,0,0)
  }
  box(stone,0,c.plinth/2,0,c.depth,c.plinth,c.width)
  box(brick,c.recess,mid-.06,0,c.depth-c.recess*2,c.floor*2-.12,c.width)
  box(inset,front+c.recess*.75,mid,0,c.recess*.5,c.floor*2,c.width)
  for(const [i,y] of [c.plinth,mid].entries()){
    const shape=new T.Shape()
    shape.moveTo(-w,0);shape.lineTo(w,0);shape.lineTo(w,c.floor);shape.lineTo(-w,c.floor);shape.closePath()
    for(const s of [-1,1]){
      const a=s*c.bay-c.opening/2,b=a+c.opening
      const low=i||s<0?c.sill:0, high=i?c.sill+c.upperOpening:c.gate
      const hole=new T.Path()
      hole.moveTo(a,low);hole.lineTo(a,high-(i?0:c.cut))
      if(!i){hole.lineTo(a+c.bevel,high);hole.lineTo(b-c.bevel,high)}
      hole.lineTo(b,high-(i?0:c.cut));hole.lineTo(b,low);hole.closePath()
      shape.holes.push(hole)
    }
    put(new T.ExtrudeGeometry(shape,{depth:c.recess,bevelEnabled:false}).rotateY(-Math.PI/2),pink,front+c.recess,y,0)
    box(i?cream:pink,front-c.lip/2,y+c.floor-c.slab/2,0,c.lip,c.slab,c.width+.16)
    for(let j=0;j<3;j++)face(i?cream:pink,0,y+c.floor-.014-j*.042,c.width+.2-j*.03,.032,c.lip-j*.026,.06)
  }
  // Plinth tilework uses the same tile size on the two gate jambs.
  const tileMap=pattern(512,ceramic)
  const half=c.opening/2
  for(const [a,b] of [[-w,c.bay-half],[c.bay+half,w]]){
    const tile=finish('tile',0xffffff,tileMap.clone())
    tile.map.repeat.x=(b-a)/c.sill
    face(tile,(a+b)/2,c.plinth+c.sill/2,b-a,c.sill,.014)
  }
  for(const s of [-1,1]){
    const z=s*c.bay,y=mid+c.sill,H=c.upperOpening
    for(const j of [-1,1]){
      face(glass,z+j*half/2,y+H/2,half,H,-.057+j*.011)
      face(silver,z+j*half,y+H/2,.055,H+.05,.008)
      face(steel,z,y+H/2+j*H/2,c.opening,.05,.014)
    }
    face(steel,z,y+H/2,.055,H,-.019)
    const top=y+H+.036,outline=[]
    for(let i=0;i<4;i++){
      const a=z-half+.245*i,b=top+.083*i
      outline.push([a,b],[a,b+.083])
    }
    outline.push(...outline.slice().reverse().map(([a,b])=>[2*z-a,b]))
    panel(blue,outline,.008)
    for(let j=1;j<outline.length;j++){
      const [a,b]=outline[j-1],[d,e]=outline[j]
      face(shadow,(a+d)/2,(b+e)/2,Math.abs(a-d)+.056,Math.abs(b-e)+.056,.028)
      face(silver,(a+d)/2,(b+e)/2,Math.abs(a-d)+.026,Math.abs(b-e)+.026,.045)
    }
    for(let j=0;j<2;j++)face(black,z,mid-.29-j*.055,.64,.032,.012)
    for(const y of [light.y,light.y-c.floor]){
      put(cylinder,concrete,light.x,y+.015,z,.19,.023,.19)
      put(cylinder,lamp,light.x,y,z,.115,.023,.115)
    }
  }
  for(let i=-4;i<=4;i++){
    const z=i*.887,y=mid+.535
    const path=[[z-.406,mid+.105],[z+.406,mid+.105]]
    for(let j=0;j<=16;j++)path.push([z+.406*Math.cos(j*Math.PI/16),y+.406*Math.sin(j*Math.PI/16)])
    panel(blue,path,.01)
  }
  // Left grille, paired slatted gate leaves and fixed sunburst transom.
  const lintel=c.plinth+c.gate-c.cut
  for(let j=-16;j<=16;j++){
    const z=j*half/17,top=lintel+c.cut*Math.min(1,(half-Math.abs(z))/c.bevel)
    const low=c.plinth+c.sill
    face(steel,-c.bay+z,(low+top)/2,.019,top-low,-.042)
    if(j%8===0)face(silver,-c.bay+z,(low+lintel)/2,.036,lintel-low,-.02)
    rod(black,.018,[front+.04,lintel,c.bay+z*.14],[front+.04,top,c.bay+z])
  }
  for(const y of [c.plinth+c.sill+.08,c.plinth+c.sill+.22,lintel-.08,lintel])
    face(steel,-c.bay,y,c.opening,.027,-.018)
  for(const s of [-1,1]){
    const z=c.bay+s*half/2
    face(black,z,(lintel+c.plinth)/2,half-.014,lintel-c.plinth,-.066,.046)
    face(ornament,z+s*.49,c.plinth+1.33,.418,1.52,-.028)
    for(let k=0;k<13;k++){
      const y=c.plinth+.63+k*.116
      face(inset,z-s*.21,y,1.11,.079,-.032)
      box(black,front+.024,y+.041,z-s*.21,.024,.014,1.11,-.48)
    }
    for(let k=0;k<12;k++)face(steel,z-s*.72+s*k*.092,c.plinth+.265,.037,.42,-.026)
    for(let k=0;k<5;k++)face(steel,z+s*.49,c.plinth+.09+k*.084,.418,.032,-.024)
    face(gold,c.bay+s*.055,c.plinth+1.57,.026,.49,.004)
  }
  face(black,0,lintel+.12,.35,.27,.018)
  for(let i=0;i<3;i++)face(concrete,0,lintel+.18-i*.06,.22,.012,.035)
  for(const [z,y,r] of [[0,0,.104],[-.1,0,.066],[.1,0,.066],[0,.115,.05],[0,-.105,.133]])
    put(new T.SphereGeometry(r,10,7),gold,front-.045,mid-.465+y,z,.53,1,1)
  for (let i=0;i<2;i++) {
    const rise = c.plinth*(1-i/2)
    for (const side of [-1,1]) {
      const edge = side*c.width/2, gap = c.bay+side*c.rampWidth/2
      box(stone,front-c.step*(i+.5),rise/2,(edge+gap)/2,c.step,rise,Math.abs(edge-gap))
    }
  }
  box(concrete,front-c.rampRun/2,(c.plinth+c.apron)/2,c.bay,Math.hypot(c.rampRun,c.plinth-c.apron),c.rail,c.rampWidth,Math.atan2(c.plinth-c.apron,c.rampRun))
  // Open terrace inside a low perimeter rim
  for (const side of [-1,1]) {
    const end = side*(c.depth-c.rail)/2, edge = side*(c.width-c.rail)/2
    box(steel,end,roof+c.railBase/2,0,c.rail,c.railBase,c.width)
    box(steel,0,roof+c.railBase/2,edge,c.depth,c.railBase,c.rail)
    for (let j=0;j<=6;j++) box(steel,end,roof+c.parapet/2,edge*j/3-edge,c.rail,c.parapet,c.rail)
    for (let j=1;j<18;j++) box(steel,end*j/9-end,roof+c.parapet/2,edge,c.rail,c.parapet,c.rail)
    for (let j=1;j<=4;j++) {
      const y = roof+c.railBase+(c.parapet-c.railBase)*j/4-c.rail/2
      box(steel,end,y,0,c.rail,c.rail,c.width)
      box(steel,0,y,edge,c.depth,c.rail,c.rail)
    }
  }
  box(concrete,c.recess,roof-.06,0,c.depth-c.recess*2,.12,c.width)
  // Unpaved shoulder, exposed boundary and the visible return of the
  // adjoining turquoise wall. No rooms are inferred behind these returns.
  const dirt=pattern(512,g=>{
    g.fillStyle='#ac9780';g.fillRect(0,0,512,512)
    let seed=17
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    for(let j=0;j<38000;j++){
      g.fillStyle=j%2?'#63453539':'#e6ddc335'
      g.fillRect(512*rand(),512*rand(),1+rand()*3,rand()*2)
    }
  })
  dirt.repeat.set(4,2)
  box(mat(0xffffff,{map:dirt}),front-c.apronWidth/2,c.apron-.245/2,0,c.apronWidth,.245,c.apronLength)
  const turquoise=mat(0x329f9b)
  const wallBrick=brickMap.clone()
  wallBrick.repeat.set(2.4,2.35)
  box(mat(0xffffff,{map:wallBrick}),front+1.84,1.64,w+.14,3.68,3.28,.28)
  box(turquoise,front+.09,1.58,-w-1.15,.18,3.16,2.3)
  for(const y of [.24,2.18,3.17])box(y<1?shadow:cream,front-.018,y,-w-1.15,.25,.135,2.3)
  const pole=front-c.poleOffset
  for(const offset of [-5,0,14]){
    const z=c.poleZ+.85*offset,h=4.62-.052*offset
    box(concrete,pole,h/2,z,.145,h,.145)
    box(black,pole-.14,h-.26,z,.46,.045,.055)
  }
  box(black,pole,4.59,c.poleZ,.2,.26,.19)
  for(let j=0;j<6;j++){
    const wire=i=>[pole-.06*j,4.36+j*.007-.052*i-.24*Math.sin(Math.PI*i/(i<0?-5:14))-.014*j*Math.sin(i*.44),c.poleZ+i*.85]
    for(let i=-5;i<14;i++)rod(black,.008,wire(i),wire(i+1))
  }
  for(const {geo,m,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,m,items.length)
    items.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}

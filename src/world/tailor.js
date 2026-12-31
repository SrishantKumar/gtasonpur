import * as T from 'three'
import {tx,tz,tailorYaw} from './tailorSite.js'

const cream=0xffedba,lemon=0xe4c58e,red=0x843f36,lilac=0xc8c6e5
const iron=0x473734,teal=0x28615b,white=0xf6f3e6,oak=0x9d5333,ink=0x21242c
const cloth=[0xffb927,0xb52355,0xe86631,0x009e91,0xf8d0bd,0x7d3885,0x244e8e,0xf95173]

export function tailor(){
  const root=new T.Group()
  root.position.set(tx,0,tz)
  root.rotation.y=tailorYaw
  root.name='Sinha Ladies Tailor'
  const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16)
  const ball=new T.SphereGeometry(1,12,8),leaf=new T.DodecahedronGeometry(1)
  const ring=new T.TorusGeometry(1,.084,6,24)
  const scaleTile=new T.CylinderGeometry(1,1,1,16,1,false,Math.PI/2,Math.PI)
  const buckets=new Map(),o=new T.Object3D()
  function part(g,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
    o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix()
    if(!buckets.has(g))buckets.set(g,[])
    const warmth=Math.max(0,1-Math.hypot(x,(y-1.6)*.65,z+2.5)/3.6)
    buckets.get(g).push([o.matrix.clone(),new T.Color(color).multiplyScalar(1+warmth*.72)])
  }
  const box=(...p)=>part(cube,...p)
  function rod(color,a,b,r){
    const end=new T.Vector3(...b),start=new T.Vector3(...a)
    const v=end.sub(start)
    const angle=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()))
    part(round,color,...start.addScaledVector(v,.5).toArray(),r,v.length(),r,angle.x,angle.y,angle.z)
  }
  function grille(x,y,z,w,h,n){
    box(iron,x,y,z,w,h,.06)
    box(0x354149,x,y,z+.045,w-.12,h-.14,.04)
    for(let i=0;i<n;i++){
      const a=x-w/2+(i+.5)*w/n
      box(0x916c58,a,y,z+.09,.024,h,.025)
      for(const s of [-1,1])part(ring,0xb19679,a,y+s*h*.235,z+.106,w/n*.48,h*.19,.18)
    }
    for(const s of [-1,0,1])box(iron,x,y+s*(h*.5-.04),z+.105,w,.053,.045)
  }
  // Recessed residential entrance, cream coursing and green lintel tiles.
  box(lemon,-4.28,1.58,-4.35,5.46,3.16,5.7)
  box(red,-4.28,.22,-1.475,5.46,.44,.065)
  box(0x978572,-4.29,.055,-.66,5.43,.11,1.7)
  for(let j=0;j<13;j++){
    box(0xb69b72,-4.28,.46+j*.2,-1.493,5.43,.012,.012)
    for(let i=0;i<11;i++)box(0xb69b72,-6.93+i*.48+(j%2)*.24,.56+j*.2,-1.49,.012,.2,.012)
  }
  grille(-5.47,1.63,-1.43,1.86,1.37,9)
  grille(-2.85,1.23,-1.43,1.6,2.27,10)
  for(const x of [-2.85,-5.47])grille(x,2.82,-1.43,.83,.39,6)
  for(let i=0;i<21;i++)box(i%2?teal:cream,-6.86+.258*i,2.54,-1.35,.258,.21,.29)
  for(let i=0;i<5;i++)box(0x776e60,-6.64+i*1.13,3.08,-1.2,.19,.21,.76)
  box(0xe8e7de,-2.76,4.65,-4.98,8.5,3,4.44)
  box(0x57504a,-3.26,4.32,-2.735,1.95,2.14,.07)
  for(const x of [-5.88,-.59]){
    grille(x,4.67,-2.71,1.24,1.35,8)
    box(0x9a5142,x,4.67,-2.634,1.16,1.24,.015)
    grille(x,5.76,-2.71,.64,.28,4)
  }
  box(white,-2.76,3.22,-2.02,8.5,.19,2.25)
  box(0xa8a497,-2.76,3.78,-.94,8.5,1.06,.16)
  // Overlapping scallops along the full street-facing parapet.
  for(let j=0;j<7;j++)for(let i=0;i<30-(j%2);i++){
    const x=-6.86+i*.282+(j%2)*.141
    part(scaleTile,(i+j)%3?0xe5e1d6:0xd1cfc8,x,3.41+j*.145,-.827+j*.009,.141,.066,.166,-Math.PI/2)
  }
  box(white,-2.76,4.33,-.92,8.58,.085,.27)
  function roof(x,y,z,w,d){
    box(0x736e65,x,y,z,w,.068,d)
    const n=Math.round(w/.154)
    for(let i=0;i<n;i++)part(round,0xa9a397,x-w/2+(i+.5)*w/n,y+.028,z,.066,d,.066,Math.PI/2)
  }
  roof(-2.76,6.19,-4.68,8.84,5.44)
  for(let i=0;i<4;i++){
    const x=1.15-i*.36
    part(round,red,x,4.4,-1.23,.14,.24,.14)
    for(let k=0;k<6;k++)part(leaf,k%2?0x568334:0x3e6229,x+.1*Math.cos(k),4.57+.06*k,-1.23+.1*Math.sin(k),.07,.15,.08,0,0,Math.sin(k))
  }
  // Low extension with partially folded lilac doors and a marigold toran.
  box(0x756857,0,.084,-2.62,3.1,.17,5.64)
  box(cream,0,1.54,-6.25,3.1,3.08,1.9)
  for(const s of [-1,1]){
    box(cream,s*1.47,1.54,-2.65,.16,3.08,5.3)
    box(cream,s*1.29,1.48,-.08,.52,2.96,.16)
    box(red,s*1.29,.23,.008,.52,.46,.025)
    box(red,s*1.55,.23,-2.65,.025,.46,5.3)
    box(lilac,s*.84,1.31,.011,.475,2.29,.062)
    box(0xa6a3be,s*.63,1.31,.05,.03,2.28,.023)
    box(iron,s*.71,1.22,.068,.032,.21,.042)
    for(const y of [.41,2.16])box(0x848091,s*1.035,y,.055,.12,.058,.03)
  }
  box(cream,0,2.74,-.08,3.1,.59,.16)
  box(cream,0,2.99,-2.65,3.1,.15,5.3)
  roof(0,3.09,-.9,3.22,2.64)
  for(let j=0;j<4;j++)for(let i=0;i<=12;i++)
    part(ball,i%3?0xbc521c:0xffad28,-1.04+j*.52+i*.043,2.45-.125*Math.sin(Math.PI*i/12),.105,.024,.026,.024)
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=152
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#592333';ctx.fillRect(0,0,1024,152)
  ctx.strokeStyle='#fac882';ctx.lineWidth=5;ctx.strokeRect(6,6,1012,140)
  ctx.fillStyle='#ffedc7';ctx.font='bold 93px Georgia,serif';ctx.textAlign='center'
  ctx.fillText('Sinha Ladies Tailor',512,107,945)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const sign=new T.Mesh(new T.PlaneGeometry(2.5,.37),new T.MeshBasicMaterial({map}))
  sign.position.set(0,2.733,.03)
  root.add(sign)

  // Fabric cubbies, cutting counter and hanging dresses.
  const dress=new T.LatheGeometry([
    [.01,1.19],[.226,1.19],[.26,1.22],[.185,1.65],[.146,1.87],
    [.181,2.07],[.221,2.17],[.21,2.2],[.071,2.26],[.012,2.26]
  ].map(([r,y])=>new T.Vector2(r,y)),24)
  const pos=dress.attributes.position
  for(let i=0;i<pos.count;i++){
    const a=Math.atan2(pos.getX(i),pos.getZ(i))
    const pleat=1+.088*Math.cos(8*a)
    pos.setXYZ(i,pos.getX(i)*pleat,pos.getY(i),pos.getZ(i)*pleat)
  }
  dress.computeVertexNormals()
  for(let i=0;i<10;i++)box(0x635849,0,.173,-.26-i*.51,2.76,.006,.012)
  for(let i=-2;i<=2;i++)box(0x635849,i*.56,.173,-2.55,.012,.006,5.1)
  rod(ink,[0,2.92,-3.2],[0,2.62,-3.2],.024)
  part(round,teal,0,2.61,-3.2,.13,.085,.13)
  for(let i=0;i<3;i++){
    const a=i*Math.PI*2/3
    box(teal,.36*Math.cos(a),2.59,-3.2-.36*Math.sin(a),.55,.028,.11,0,a)
  }
  for(const y of [.32,.84,1.36,1.88,2.4])box(0x966143,0,y,-4.96,2.8,.06,.63)
  for(let i=0;i<5;i++){
    box(oak,-1.37+i*.685,1.36,-4.96,.044,2.15,.61)
    if(i===4)break
    for(let j=0;j<4;j++)for(let k=0;k<4;k++)
      box(cloth[(i*3+j*5+k)%8],-1.03+i*.685+.025*Math.sin(k),.407+j*.52+k*.105,-4.91,.55,.097,.51)
  }
  box(0x603728,1.12,.64,-1.52,.55,.96,2.15)
  box(0xb22d43,1.12,1.15,-1.52,.61,.08,2.22)
  for(let i=0;i<4;i++)box(cloth[i],1.1,1.22+i*.065,-1.6,.46,.063,.59)
  for(const s of [-1,1]){
    rod(ink,[s*1.1,2.43,-2.6],[s*1.1,2.43,-4.3],.025)
    for(let i=0;i<7;i++){
      const z=-2.78-i*.224,c=cloth[(i+(s+1)*2)%8]
      rod(iron,[s*1.1,2.44,z],[s*1.1,2.28,z],.012)
      part(dress,c,s*1.12,0,z,1,1,.34)
      part(round,0xfcd581,s*1.12,1.24,z,.277,.032,.098)
      part(round,0xfcd581,s*1.12,1.88,z,.159,.022,.06)
      for(const side of [-1,1]){
        rod(c,[s*1.12+side*.16,2.14,z],[s*1.12+side*.23,1.99,z],.056)
        rod(0xfcd581,[s*1.12+side*.071,2.247,z+.034],[s*1.12,2.11,z+.078],.009)
      }
      for(let k=0;k<4;k++)part(ball,0xffd767,s*1.12,2.074-k*.046,z+.07,.011,.011,.011)
    }
  }
  // Treadle machine, hand wheel, spool and foot pedal.
  box(oak,-1.09,.95,-1.46,.63,.07,1.44)
  for(const z of [-2.07,-.85])for(const x of [-1.32,-.86])
    box(ink,x,.56,z,.035,.76,.05)
  box(iron,-1.06,.31,-1.45,.34,.04,.42)
  box(ink,-1.08,1,-1.42,.34,.038,.72)
  box(ink,-1.08,1.16,-1.2,.15,.34,.15)
  box(ink,-1.08,1.33,-1.427,.15,.135,.59)
  box(ink,-1.08,1.24,-1.68,.12,.23,.11)
  box(0xcccccc,-1.08,1.07,-1.68,.012,.13,.012)
  part(ring,ink,-1.08,1.3,-1.095,.153,.153,.18)
  for(let i=0;i<4;i++)box(0xa78351,-1.08,1.3,-1.095,.29,.008,.009,0,0,i*Math.PI/4)
  box(0xcd9b53,-1,1.32,-1.427,.008,.012,.51)
  box(0xb6b3a4,-1.08,1.027,-1.68,.18,.014,.15)
  rod(cream,[-1.08,1.51,-1.34],[-1.08,1.4,-1.68],.003)
  for(let i=0;i<5;i++){
    part(round,cloth[i],.96,1.29,-2.36+i*.115,.053,.2,.053)
    for(const y of [1.19,1.39])part(round,white,.96,y,-2.36+i*.115,.06,.014,.06)
  }
  for(const a of [-.14,.14]){
    part(ring,0xb02e26,1.08+a*.29,1.214,-.83,.037,.067,.042,Math.PI/2)
    box(0xb7babe,1.08,1.211,-.995,.019,.013,.27,0,a)
  }
  part(round,0xae215c,-1.08,1.456,-1.34,.04,.114,.04)
  part(ring,ink,-1.07,.58,-.93,.23,.23,.24)
  for(let i=0;i<6;i++)box(ink,-1.07,.58,-.93,.45,.012,.02,0,0,i*Math.PI/6)
  // The narrow brick return, roadside foliage and overhead service wires.
  box(0x9d7359,4,1.04,-.55,4.9,2.08,.22)
  for(let j=0;j<17;j++)for(let i=0;i<16;i++)
    box([0xaf5534,0xb86848,0x9b513c,0xc07a56][(j*5+i*3)%4],1.7+i*.296+(j%2)*.13,.06+j*.12,-.434,.282,.107,.027)
  rod(0x664b31,[-6.34,0,-.56],[-6.34,3.73,-.56],.117)
  for(let i=0;i<46;i++){
    const a=i*2.4
    part(leaf,[0x406431,0x588133,0x849347][i%3],-6.34+Math.sin(a)*1.06,3.4+Math.sin(i)*1.13,-.52+.79*Math.cos(a),.58,.49,.62)
    part(leaf,i%2?0x385f2d:0x689348,1.7+i*.101,2.05+.28*Math.sin(i),-.48,.23,.28,.28)
  }
  for(let i=0;i<3;i++)for(let j=-10;j<10;j++){
    const at=k=>[k*1.6,5.28+k*k*.009+i*.19,4.44+i*.27]
    rod(ink,at(j),at(j+1),.014)
  }
  for(const x of [-16,16]){
    part(round,0x887e6c,x,3.56,5.94,.093,7.12,.093)
    for(let i=0;i<3;i++)box(iron,x,6.18+i*.19,5.19,.07,.065,1.6)
  }
  const mat=new T.MeshLambertMaterial()
  for(const [geometry,items] of buckets){
    const mesh=new T.InstancedMesh(geometry,mat,items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=geometry!==leaf;mesh.receiveShadow=true
    root.add(mesh)
  }
  const bulb=new T.Mesh(new T.SphereGeometry(.083),new T.MeshBasicMaterial({color:0xfff3c8}))
  bulb.position.set(0,2.66,-1.65);root.add(bulb)
  mat.emissive.set(0x241b10)
  return root
}

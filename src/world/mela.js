import * as T from 'three'
import {mx,mz,scale,stalls,shoppers,booths} from './melaSite.js'

const tau=2*Math.PI,cream=0xffedbd,gold=0xffb322,red=0xe72c47,steel=0x50627a
const colors=[red,0x129fe6,gold,0x19b790,0xff689f,0x854ecc]
const bulbs=[0xff387d,0x55edff,0xffda58,0x5dff95,0xff8e36,0xd391ff]

export function mela(guide){
  const root=new T.Group()
  root.name='Sonepur Mela'
  root.position.set(mx,0,mz)
  root.scale.setScalar(scale)
  function group(x,y,z){
    const g=new T.Group()
    g.position.set(x,y,z)
    root.add(g)
    return g
  }
  const plain=new T.MeshLambertMaterial({flatShading:true})
  const glow=new T.MeshBasicMaterial()
  const cube=new T.BoxGeometry(),ball=new T.IcosahedronGeometry(1,0)
  const drum=new T.CylinderGeometry(1,1,1,32),cone=new T.CylinderGeometry(.09,1,1,32)
  const rod=new T.CylinderGeometry(1,1,1,6)
  // Batch by moving part, geometry and lighting so the bazaar costs only a few draws.
  const batches=new Map(),up=new T.Vector3(0,1,0)
  function add(parent,geo,color,x,y,z,w,h,d,lit=false,q=new T.Quaternion()){
    const mat=lit?glow:plain,key=[parent.id,geo.id,mat.id].join('/')
    if(!batches.has(key))batches.set(key,{parent,geo,mat,items:[]})
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),q,new T.Vector3(w,h,d))
    batches.get(key).items.push([matrix,new T.Color(color)])
  }
  const box=(...args)=>add(root,cube,...args)
  function beam(parent,a,b,r,c,lit=false){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a)),length=v.length()
    const mid=a.map((p,i)=>(p+b[i])/2)
    add(parent,rod,c,...mid,r,length,r,lit,new T.Quaternion().setFromUnitVectors(up,v.normalize()))
  }
  function bulb(parent,x,y,z,c,r=.115){add(parent,ball,c,x,y,z,r,r,r,true)}

  const signs=new Map()
  function sign(text,x,y,z,w,h,angle=Math.PI,bg='#991b36'){
    if(!signs.has(text)){
      const canvas=document.createElement('canvas')
      canvas.width=768;canvas.height=160
      const ctx=canvas.getContext('2d')
      ctx.fillStyle=bg;ctx.fillRect(0,0,768,160)
      ctx.strokeStyle='#ffc352';ctx.lineWidth=7;ctx.strokeRect(6,6,756,148)
      ctx.fillStyle='#fff7d8';ctx.font='bold 90px "Nirmala UI", sans-serif'
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,85,720)
      const map=new T.CanvasTexture(canvas)
      map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
      signs.set(text,new T.MeshBasicMaterial({map}))
    }
    const panel=new T.Mesh(new T.PlaneGeometry(w,h),signs.get(text))
    panel.position.set(x,y,z);panel.rotation.y=angle;root.add(panel)
  }

  box(0xc89e71,0,.01,0,116,.06,119)
  box(0xc89e71,82,.01,6,48,.06,83)
  // East gate at the pinned approach, with the original 2023 visitor map.
  for(const s of [-1,1]){
    box(0xe69b82,86,3,-20+s*6,2,6,2)
    box(cream,86,6.1,-20+s*6,2.4,.3,2.4)
    add(root,cone,red,86,7.2,-20+s*6,1.65,2,1.65)
    box(steel,90,2.2,-33+s*4,.2,4.4,.2)
  }
  box(red,86,6,-20,1.7,1.8,11)
  sign('सोनपुर मेला',86.9,6,-20,10.5,1.8,Math.PI/2)
  for(let i=-10;i<=10;i++)bulb(root,87,7,-20+i*.5,cream)
  box(steel,90,4,-33,.28,5.9,10)
  if(guide){
    guide.colorSpace=T.SRGBColorSpace
    guide.anisotropy=4
    const board=new T.Mesh(new T.PlaneGeometry(9.8,5.51),new T.MeshBasicMaterial({map:guide}))
    board.rotation.y=Math.PI/2
    board.position.set(90.16,4,-33)
    root.add(board)
  }
  // Pink gateway with stepped shoulders and a scalloped arch.
  for(const s of [-1,1]){
    box(0xe69b82,s*6,3.4,-54,2.8,6.8,2.8)
    for(const h of [.45,4.6,6.9])box(cream,s*6,h,-54,3,.42,3)
    for(let i=0;i<8;i++){
      const x=i*.56
      box(0xf5b594,s*(x+.28),6.6-x*x*.04,-54,.57,1.3+x*x*.08,2.4)
      bulb(root,s*(x+.28),5.94-x*x*.08,-55.25,cream,.14)
    }
    add(root,cone,red,s*6,8,-54,1.9,2,1.9)
    bulb(root,s*6,9.15,-54,gold,.24)
  }
  box(cream,0,7.65,-54,12,1.4,2.7)
  sign('सोनपुर मेला',0,7.55,-55.4,9.5,1.95)
  sign('SONEPUR MELA',0,7.55,-52.6,9.5,1.95,0)
  for(let i=-18;i<=18;i++)bulb(root,i*.26,8.65,-55.4,i%2?gold:cream)

  const names=['जलेबी','खिलौने','चूड़ी बाजार','चाट भंडार','मिठाई','गुब्बारे']
  function visitor(x,z,i){
    const skin=[0xa36041,0x743f2e,0xc88756][i%3]
    for(const s of [-1,1])box(steel,x+s*.1,.39,z,.15,.73,.2)
    const shirt=colors[i%6]
    box(shirt,x,1.03,z,.44,.7,.32)
    if(i%3===0)add(root,cone,colors[(i+1)%6],x,.58,z,.36,1.06,.36)
    for(const s of [-1,1]){
      box(shirt,x+s*.27,1.2,z,.125,.32,.18)
      beam(root,[x+s*.27,1.08,z],[x+s*.28,.78,z+.15],.075,skin)
    }
    add(root,ball,skin,x,1.58,z,.2,.25,.21)
    add(root,ball,0x2b2231,x,1.72,z,.21,.14,.22)
  }
  shoppers.forEach(([x,z],i)=>visitor(x,z,i))
  booths.forEach(([x,z],i)=>{
    const c=colors[i%6],dir=z===-28?1:-1
    box(c,x,.57,z,4,1.1,3)
    box(cream,x,1.15,z,4.1,.12,3.1)
    box(c,x,1.97,z-dir*1.4,4,1.78,.12)
    for(const s of [-1,1])box(steel,x+s*1.9,2,z+dir*1.38,.1,2,.1)
    visitor(x,z,i)
    add(root,cone,c,x,3.4,z,2.65,1.4,2.2)
    sign('टिकट घर',x,2.75,z+dir*1.59,3.8,.81,dir===1?0:Math.PI)
    for(let j=-5;j<=5;j++)bulb(root,x+j*.34,2.26,z+dir*1.54,cream,.075)
  })
  stalls.forEach(([x,z,s],i)=>{
    const k=(i*5+Math.floor(i/6))%6,c=colors[k],front=x-s*2.36
    box(0x965634,x,.2,z,4.8,.38,5.8)
    box(c,x+s*2.31,1.65,z,.12,2.8,5.75)
    for(const side of [-1,1]){
      box(steel,front,1.6,z+side*2.78,.09,3.2,.09)
      box(0xb47a51,x,1.66,z+side*2.82,4.6,2.7,.08)
    }
    for(let j=0;j<10;j++){
      const v=z-2.61+j*.58
      box(j%4===0?cream:c,x-s*.25,3.16,v,5.5,.14,.58)
      box(j%2?cream:c,x-s*2.96,2.98,v,.09,.4,.58)
      bulb(root,front,2.57,v,cream,.075)
      const piece=k===0?0xff831b:k===4?cream:colors[j%6]
      add(root,k===1||k===2?cube:ball,piece,front+s*.44,1.28,v,.24,.23,.24)
      if(k===5){
        beam(root,[front+s*.7,1.2,v],[front+s*.7,2.1,v],.012,cream)
        add(root,ball,piece,front+s*.7,2.1+(j%2)*.18,v,.23,.32,.23)
      }
    }
    box(c,front+s*.44,.7,z,.85,1,5.5)
    box(cream,front+s*.44,1.1,z,.94,.1,5.6)
    sign(names[k],x-s*3.04,3.21,z,4.6,.94,-s*Math.PI/2,k%2?'#115277':'#991b36')
    visitor(x,z-.55,i)
    visitor(x+s*.2,z+1.4,i+2)
  })
  // Festoon cables over the central drive, with alternating pennants.
  for(const z of [-45,-29,-11,5,21,31]){
    for(const s of [-1,1])box(steel,6*s,3.1,z,.09,6.2,.09)
    const sag=x=>5.1+x*x*.03
    for(let i=-12;i<12;i++){
      const x=i*.5
      beam(root,[x,sag(x),z],[x+.5,sag(x+.5),z],.025,steel)
      if(i%2)bulb(root,x,sag(x)-.09,z,bulbs[(i+12)%6])
      else add(root,cone,colors[(i+12)%6],x,sag(x)-.23,z,.21,.45,.04,false,new T.Quaternion(1,0,0,0))
    }
  }

  // Ferris wheel. Cabins translate around the hub without inheriting its roll.
  const wheel=group(-27,20,8),cabins=group(-27,20,8)
  const count=24,step=tau/count
  const rim=(a,r,z)=>[r*Math.cos(a),r*Math.sin(a),z]
  box(steel,-27,.33,8,36,.65,12)
  for(const s of [-1,1]){
    for(const t of [-1,1])beam(root,[-27+t*9,.5,8+s*5],[-27,20,8+s*2],.32,cream)
    for(let i=0;i<count;i++){
      const a=i*step,c=bulbs[i%6],z=s*1.6
      for(const r of [6,12,16])beam(wheel,rim(a,r,z),rim(a+step,r,z),.095,r===12?c:cream,true)
      beam(wheel,[0,0,z],rim(a,16,z),.08,cream)
      for(const t of [-1,1])beam(wheel,rim(a,16,z),rim(a+t*step*3,6,z),.065,c,true)
      bulb(wheel,...rim(a,16,z),cream,.21)
    }
  }
  beam(root,[-27,20,5],[-27,20,11],.9,red,true)
  for(let i=0;i<count;i++){
    const a=i*step,c=colors[i%6]
    beam(wheel,rim(a,16,-1.6),rim(a,16,1.6),.09,steel)
    add(cabins,cube,c,0,-1.6,0,2.3,.94,2.2)
    add(cabins,cube,c,0,-.15,0,2.5,.24,2.4)
    add(cabins,cube,cream,0,-1.09,0,2.34,.09,2.24,true)
    for(const s of [-1,1])for(const t of [-1,1])
      add(cabins,cube,steel,s,-.7,t,.07,1.3,.07)
  }
  sign('आकाश झूला',-27,2,1.9,7,1.4)

  // Pendulum boat on a pair of A-frames.
  const swing=group(-30,13,-38)
  box(steel,-30,.22,-38,25,.44,12)
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      beam(root,[-30+t*8,0,-38+s*5],[-30,13,-38+s*3],.22,gold)
      beam(swing,[0,0,s*2],[t*5,-10,s*2],.125,bulbs[t+1],true)
    }
    for(let i=-6;i<=6;i++){
      const h=-10+i*i*.045
      add(swing,cube,red,i,h,s*2,1.03,1.4,.22)
      bulb(swing,i,h+.72,s*2,cream,.16)
      if(s===1)add(swing,cube,gold,i,h-.5,0,1.02,.31,4)
    }
  }
  beam(root,[-30,13,-42],[-30,13,-34],.31,steel)

  // Spinning cups and the large red fabric pavilion.
  const cups=group(26,0,9)
  for(const [x,z,r,h] of [[26,9,12,7],[81,13,13,13]]){
    add(root,drum,0xb94434,x,.29,z,r,.56,r)
    add(root,cone,red,x,h+2,z,r,4,r)
    add(root,drum,gold,x,h,z,r,.56,r)
    add(root,rod,cream,x,h/2,z,.63,h,.63)
    for(let i=0;i<32;i++){
      const a=i*tau/32,u=x+r*Math.cos(a),v=z+r*Math.sin(a)
      beam(root,[u,h,v],[x,h+4.3,z],.072,i%2?gold:cream,true)
      bulb(root,u,h-.34,v,bulbs[i%6],.19)
      if(x===81||i%4===0)beam(root,[u,.4,v],[u,h,v],.12,gold)
    }
    if(x===81)add(root,drum,0xbf462a,x,5,z,11,10,11)
    else for(let i=0;i<10;i++){
      const a=i*tau/10,u=8*Math.cos(a),v=8*Math.sin(a)
      add(cups,drum,colors[i%6],u,1.24,v,1.65,1.36,1.65)
      add(cups,drum,cream,u,1.92,v,1.69,.12,1.69,true)
      add(cups,drum,steel,u,2,v,1.38,.06,1.38)
      add(cups,rod,gold,u,4,v,.09,4,.09)
    }
  }
  // Terraced illuminated facade at the end of the avenue.
  for(let i=-2;i<=2;i++){
    const h=[18,11,7][Math.abs(i)],x=i*6
    box(0xd85822,x,h/2,53,5.95,h,9)
    for(let j=0;j<5;j++){
      const w=6.4-j*.93
      box(red,x,h+j*.82,53,w,.82,w)
      box(gold,x,h+j*.82+.37,53,w+.16,.16,w+.16,true)
    }
    add(root,cone,gold,x,h+5.4,53,1.25,3.2,1.25,true)
    for(const s of [-1,1])box(gold,x+s*2.7,h/2,48.4,.14,h,.14,true)
    box(0x7b2031,x,2.7,48.28,3.5,5.4,.23)
    for(const s of [-1,1]){
      box(cream,x+s*1.86,2.85,48.06,.24,5.7,.34)
      beam(root,[x+s*1.86,5.7,48.06],[x,6.8,48.06],.14,gold,true)
    }
    for(let j=0;j<4;j++)box(cream,x,1+j*(h-2)/3,48.4,5.6,.12,.14,true)
  }
  sign('हरिहर क्षेत्र',0,8,47.95,9,1.9)

  wheel.name='Ferris wheel'
  cabins.name='Gondolas'
  cups.name='Cups'
  swing.name='Boat'
  const orbit=[]
  for(const {parent,geo,mat,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length)
    items.forEach(([matrix,color],i)=>{
      mesh.setMatrixAt(i,matrix)
      mesh.setColorAt(i,color)
    })
    mesh.castShadow=mesh.receiveShadow=mat===plain
    parent.add(mesh)
    if(parent===cabins){
      mesh.boundingSphere=new T.Sphere(new T.Vector3(),20)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      orbit.push({mesh,items})
    }
  }
  let time=0
  function update(camera,night,dt){
    const distance=Math.hypot(camera.x-mx,camera.z-mz)
    root.visible=distance<540
    if(!root.visible)return false
    glow.color.setScalar(night?2.7:.87)
    if(distance>210&&time>0)return false
    time+=dt
    wheel.rotation.z=time*.13
    swing.rotation.z=Math.sin(time*.93)*.87
    cups.rotation.y=time*.43
    for(const {mesh,items} of orbit){
      const m=mesh.instanceMatrix.array
      for(let i=0;i<items.length;i++){
        const a=wheel.rotation.z+Math.floor(i*count/items.length)*step
        m[i*16+12]=items[i][0].elements[12]+16*Math.cos(a)
        m[i*16+13]=items[i][0].elements[13]+16*Math.sin(a)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
    return distance<=210
  }
  return {root,update}
}

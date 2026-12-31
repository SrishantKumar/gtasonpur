import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {project} from '../data/map.js'

export const [gx,gz]=project([85.18720,25.69175])
export const islandRadius=3.65
export const visitGaj={name:'Gaj Grah',x:gx,z:gz-10,yaw:Math.PI}
export const nearGaj=(x,z)=>Math.hypot(x-gx,z-gz)<26
export const mandirSign={x:gx+10,z:gz+16}

function lettering(title,subtitle,background,ink,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=224
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=background;ctx.fillRect(0,0,768,224)
  ctx.strokeStyle=ink;ctx.lineWidth=6;ctx.strokeRect(5,5,758,214)
  ctx.fillStyle=ink;ctx.textAlign='center'
  ctx.font='bold 92px "Nirmala UI",sans-serif';ctx.fillText(title,384,110,718)
  ctx.font='bold 56px Arial';ctx.fillText(subtitle,384,188,718)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
}

// Sculpt in front elevation (local +Z toward the viewer), then turn north.
export function gajGrah(){
  const root=new T.Group()
  root.name='Gaj Grah'
  root.position.set(gx,0,gz)
  root.rotation.y=Math.PI
  const bronze=0x423e38,hide=0x514b41,edge=0x706250,dark=0x242523
  const gold=0xffba21,light=0xffdf75,blue=0x275d97,stone=0xf4e3c5
  const pieces=[],v=(...p)=>new T.Vector3(...p)
  let lift=0
  function put(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y+lift,z)
    const rgb=new T.Color(c),pos=g.attributes.position
    const colors=new T.BufferAttribute(new Float32Array(pos.count*3),3)
    for(let i=0;i<pos.count;i++){
      const grain=lift?.95+.12*Math.sin(pos.getX(i)*89+pos.getY(i)*111+pos.getZ(i)*47):1
      colors.setXYZ(i,rgb.r*grain,rgb.g*grain,rgb.b*grain)
    }
    g.setAttribute('color',colors)
    g.deleteAttribute('uv')
    pieces.push(g)
  }
  function oval(c,x,y,z,a,b,d,tilt=0,rx=0){
    const n=a+b+d>.6?24:12
    put(new T.SphereGeometry(1,n,n/2).scale(a,b,d),c,x,y,z,rx,0,tilt)
  }
  function disc(c,y,r,h,n=32,top=r){
    put(new T.CylinderGeometry(top,r,h,n),c,0,y,0)
  }
  function box(c,x,y,z,w,h,d,angle=0){
    put(new T.BoxGeometry(w,h,d),c,x,y,z,0,angle)
  }
  // A swept profile follows the curvature of a trunk, tail, limb or cloth fold.
  function sweep(c,points,depth=1,ribs=0){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>v(x,y,z)))
    const count=(points.length-1)*(ribs?16:5),sides=ribs?16:10
    const coords=[],idx=[]
    let normal=v(0,0,1)
    for(let i=0;i<=count;i++){
      const t=i/count,p=curve.getPoint(t),axis=curve.getTangent(t)
      if(Math.abs(normal.dot(axis))>.999)normal=v(1,0,0)
      const across=v().crossVectors(axis,normal).normalize()
      normal=v().crossVectors(across,axis).normalize()
      const f=t*(points.length-1),j=Math.min(points.length-2,Math.floor(f))
      const r=T.MathUtils.lerp(points[j][3],points[j+1][3],f-j)*(1+ribs*Math.sin(i*1.9))
      for(let k=0;k<sides;k++){
        const a=2*Math.PI*k/sides
        coords.push(...p.clone().addScaledVector(across,r*Math.cos(a)).addScaledVector(normal,r*depth*Math.sin(a)).toArray())
        const u=i*sides+k,w=i*sides+(k+1)%sides
        if(i)idx.push(u-sides,u,w-sides,u,w,w-sides)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
    g.setIndex(idx);g.computeVertexNormals()
    put(g,c)
  }

  // Cream masonry piers and painted iron panels around the traffic island.
  disc(stone,.14,3.62,.3,16)
  disc(0x897864,.3,3.5,.08,16)
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8+Math.PI/16,x=Math.sin(a),z=Math.cos(a),m=a+Math.PI/16
    box(stone,x*3.47,.83,z*3.47,.24,1.32,.24,a)
    box(stone,x*3.47,1.51,z*3.47,.33,.1,.33,a)
    oval(stone,x*3.47,1.64,z*3.47,.11,.12,.11)
    for(const h of [.44,1.17,1.34])box(blue,3.4*Math.sin(m),h,3.4*Math.cos(m),1.36,.055,.055,m)
    for(let k=-4;k<=4;k++)box(blue,3.4*Math.sin(m)+k*.12*Math.cos(m),.9,3.4*Math.cos(m)-k*.12*Math.sin(m),.028,.94,.028,m)
  }
  for(const [h,w,d,c] of [[.45,5.1,3.15,dark],[.62,4.86,3,edge],[.76,4.67,2.88,dark],[1.77,4.72,2.97,edge],[1.91,4.94,3.12,dark]])
    box(c,0,h,0,w,.16,d)
  box(0x564638,0,1.27,0,4.45,1.04,2.69)
  box(gold,0,1.3,1.36,2.54,.68,.045)
  box(dark,0,1.3,1.39,2.46,.61,.035)
  // Local -X and -Z correspond to the south-east road behind the island.
  box(0x5c6669,gx-mandirSign.x,1.48,gz-mandirSign.z,.12,3,.12)
  box(0x435254,-10,3,-16,3.8,1.18,.095,.42)
  lift=2
  oval(bronze,0,0,0,2.4,.19,1.46)
  // Breaking water, curled back under the winged figure.
  sweep(bronze,[[.38,.09,-.26,.52],[1.23,.55,-.25,.63],[1.45,1.36,-.24,.55],[1.09,1.88,-.25,.49],[.66,1.72,-.24,.36],[.69,1.32,-.2,.09]],1.12,.04)
  for(let i=0;i<9;i++){
    const z=.12+i*.036
    sweep(i%3?hide:edge,[[.58,.1,z,.035],[1.45+i*.047,.84,z,.055],[1.45+i*.045,1.55,z,.052],[1,1.89+i*.036,z,.048],[.62,1.73,z,.02]])
  }
  for(let i=0;i<38;i++)oval(i%2?edge:hide,2.12*Math.sin(i*2.4),.085,1.19*Math.cos(i*2.4),.19,.1+.06*Math.cos(i),.17)

  // Elephant straining forward, with fanned ears, curled trunk and raised foot.
  oval(hide,-1.24,1.04,-.28,1.03,.79,.71,.45)
  oval(hide,-.8,1.44,-.17,.65,.77,.68,.16)
  for(const s of [-1,1]){
    const z=-.3+s*.38
    sweep(hide,[[-1.65,1.04,z,.36],[-1.84,.61,z,.26],[-2.04+s*.13,.21,z,.175]],1,.035)
    oval(hide,-2.04+s*.13,.18,z,.21,.15,.2)
  }
  sweep(hide,[[-.88,1.52,.24,.32],[-.76,.84,.37,.235],[-.68,.26,.49,.18]],1,.035)
  oval(hide,-.65,.19,.49,.25,.15,.235)
  sweep(hide,[[-.61,1.52,-.53,.28],[-.4,.93,-.52,.2],[.05,1.02,-.38,.19]],1,.03)
  oval(hide,.06,1.02,-.37,.19,.2,.21)
  oval(hide,-.67,2.07,-.17,.62,.53,.53,.38)
  for(const s of [-1,1]){
    const z=-.17+s*.47
    oval(bronze,-1.04,2.05,z,.49,.44,.152,-.48)
    oval(bronze,-1.07,2.09,z+s*.08,.37,.33,.09,-.48)
    for(let j=0;j<5;j++){
      const a=2.35+j*.39
      sweep(hide,[[-.85,2.11,z+s*.16,.015],[-1.03+.17*Math.cos(a),2.08+.15*Math.sin(a),z+s*.171,.021],
        [-1.05+.36*Math.cos(a),2.05+.35*Math.sin(a),z+s*.114,.009]])
    }
    sweep(edge,[[-.68,2.23,z,.045],[-1.08,2.49,z,.067],[-1.49,2.35,z,.043],[-1.27,1.91,z,.014]])
    oval(dark,-.47,2.23,-.17+s*.49,.055,.04,.028)
    sweep(edge,[[-.32,2.03,-.17+s*.24,.081],[-.04,2.1,-.17+s*.28,.055],[.13,2.3,-.17+s*.31,.003]])
  }
  sweep(hide,[[-.49,2.28,-.17,.31],[-.07,2.53,-.15,.19],[.02,2.94,-.11,.146],[-.26,3.21,-.07,.124],[-.61,3.14,-.01,.092],[-.86,2.91,.05,.077],[-.95,3.02,.08,.057]],1,.055)

  // Crocodile with tapering upturned tail and rows of armoured scutes.
  sweep(bronze,[[.02,.75,.68,.17],[.25,.39,.87,.27],[.97,.31,1.03,.215],[1.78,.24,.96,.14],[2.13,.54,.62,.086],[2.26,1.1,.28,.012]],1.17,.07)
  oval(hide,.01,.79,.69,.19,.34,.18,.31)
  oval(edge,-.09,1.04,.62,.1,.29,.12,.42)
  oval(dark,.042,.93,.836,.041,.044,.035)
  for(let i=0;i<17;i++){
    const t=i/16
    for(const s of [-1,0,1])oval(edge,.26+1.56*t,.65-.23*t-.05*Math.abs(s),.92+s*.13,.058,.086-t*.045,.052)
  }
  for(const x of [.29,1.27])sweep(hide,[[x,.38,1,.13],[x-.09,.31,1.29,.1],[x+.15,.14,1.38,.058]])

  // Garuda supporting Vishnu above the crest of the wave.
  for(const s of [-1,1]){
    sweep(bronze,[[.82,2.95,-.19,.18],[.86+s*.18,2.62,-.22,.13],[.91+s*.25,2.25,-.18,.085]])
    oval(hide,.86+s*.25,2.23,-.14,.16,.08,.16)
    for(let i=0;i<13;i++){
      const spread=(1-i/20)*(s===1?1.37:.9)
      sweep(i%3?bronze:edge,[[.81,3.37,-.36,.11],[.81+s*.54,3.62-i*.025,-.36,.117],
        [.81+s*spread,3.33-i*.035,-.32,.009]],.62)
    }
  }
  oval(bronze,.78,3.13,-.19,.34,.5,.32,-.22)
  oval(hide,.55,3.39,.17,.18,.21,.18)
  sweep(edge,[[.46,3.4,.27,.084],[.32,3.35,.31,.07],[.32,3.26,.34,.004]])
  oval(bronze,.9,3.87,-.18,.31,.46,.23)
  oval(hide,.88,4.34,-.15,.19,.245,.19)
  for(const side of [-1,1]){
    oval(gold,.88+side*.19,4.27,-.12,.032,.07,.026)
    oval(dark,.88+side*.076,4.36,.031,.041,.012,.014)
    sweep(bronze,[[.9+side*.22,4.08,-.15,.103],[.9+side*.49,3.9,-.14,.077],[.9+side*.58,4.24,-.1,.055]])
    oval(hide,.9+side*.58,4.27,-.1,.067,.106,.065)
    sweep(bronze,[[.9+side*.25,4.01,-.08,.11],[.9+side*.4,3.68,.14,.077],[.9+side*.23,3.61,.31,.055]])
    oval(hide,.9+side*.23,3.6,.31,.073,.071,.09)
  }
  oval(edge,.88,4.303,.044,.03,.058,.032)
  for(let i=0;i<6;i++)oval(i%2?edge:bronze,.88,4.53+i*.043,-.14,.217-i*.029,.07,.207-i*.025)
  put(new T.TorusGeometry(.692,.061,10,64),bronze,.9,4.19,-.43)
  put(new T.TorusGeometry(.65,.014,8,56),edge,.9,4.19,-.43)
  for(let i=0;i<34;i++){
    const a=i*2*Math.PI/34
    put(new T.ConeGeometry(.066,.185,6),bronze,.9+.802*Math.sin(a),4.19+.802*Math.cos(a),-.43,0,0,-a+.24)
  }
  sweep(gold,[[1.1,4.13,-.09,.073],[.9,3.96,.061,.091],[.65,3.76,.01,.073]],.45)
  for(let i=0;i<13;i++){
    const a=Math.PI*i/12
    oval(light,.9+.16*Math.cos(a),4.103-.153*Math.sin(a),.069,.023,.026,.024)
  }
  for(const s of [-1,1]){
    sweep(bronze,[[.92,3.51,-.07,.164],[.88+s*.35,3.34,.02,.139],[.75+s*.49,3.04,.13,.078]])
    oval(hide,.7+s*.49,3.03,.15,.16,.091,.095)
    sweep(gold,[[.88,3.57,.05,.106],[.88+s*.26,3.49,.07,.16],[.85+s*.39,3.29,.09,.134]],.91)
  }
  for(let i=0;i<8;i++){
    const d=i*.044
    sweep(i%3?gold:light,[[.94+d*.44,3.55,.22,.045],[1.12+d,3.14,.27,.054],[.92+d,2.72,.22,.056],[.52+d*1.77,2.25+.11*Math.sin(i),.16,.064]],.54)
  }
  const geometry=mergeGeometries(pieces)
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.16})
  const mesh=new T.Mesh(geometry,material)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  // Warm pedestal uplight in night mode without changing the city's light count.
  const night=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,
    transparent:true,opacity:.54,depthWrite:false}))
  night.visible=false
  root.add(night)
  if(typeof document!=='undefined'){
    const plaque=lettering('गज ग्राह','GAJ GRAH','#241e1b','#ffd474',2.43,.59)
    plaque.position.set(0,1.3,1.412)
    const sign=lettering('नौलखा मंदिर','↑  NAULAKHA MANDIR','#07583e','#fffbea',3.76,1.14)
    sign.rotation.y=.42
    sign.position.set(-10,3,-16)
    sign.translateZ(.051)
    root.add(plaque,sign)
  }
  return {root,night}
}

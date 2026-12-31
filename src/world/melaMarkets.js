import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {grounds} from './melaDistrict.js'

const cream=0xffefc6,wood=0x955832,red=0xe53832,black=0x242336
const paint=[0xe84368,0xf9ae32,0x1175bd,0x2eab86,0xff693a,0x884ba9]

// Share one set of meshes per sector, even when its sites are far apart.
function pavilion({type,hindi,color}){
  const group=new T.Group(),solid=[],lit=[]
  function box(c,x,y,z,w,h,d,angle=0,light=false){
    const g=new T.BoxGeometry(w,h,d).rotateX(angle).translate(x,y,z)
    const rgb=new T.Color(c),attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<attr.count;i++)attr.setXYZ(i,rgb.r,rgb.g,rgb.b)
    g.setAttribute('color',attr)
    if(light)lit.push(g)
    else solid.push(g)
  }
  box(0xb89972,0,.04,0,18,.1,10)
  for(const s of [-1,1]){
    for(const z of [-4,4])box(wood,s*8.6,1.95,z,.16,3.9,.16)
    for(let i=0;i<12;i++)box(i%3===0?cream:color,i*1.5-8.25,4.35,s*2.37,1.5,.14,4.94,s*.24)
    box(color,0,3.65,s*4.74,18,.45,.15)
  }
  for(let i=-11;i<=11;i++)box(i%2?cream:0xffb238,i*.77,3.37,4.74,.15,.17,.15,0,true)
  if(type==='horse'||type==='cattle'){
    const horse=type==='horse'
    for(const z of [-3.8,3.8]){
      for(const y of [.56,1.12])box(wood,0,y,z,17.4,.13,.13)
      for(let x=-8;x<=8;x+=2)box(wood,x,.78,z,.14,1.56,.14)
    }
    for(let i=0;i<6;i++){
      const x=i*2.8-7,c=horse?[wood,0x402621,0xbb7448][i%3]:[cream,0xc0b7a5,0x8b7661][i%3]
      const z=i%2?1:-.8
      for(const s of [-1,1])for(const t of [-1,1]){
        box(c,x+s*.29,.64,z+t*.76,.16,1.12,.19)
        box(black,x+s*.29,.17,z+t*.76,.18,.18,.23)
      }
      box(c,x,1.27,z,.89,.79,2.1)
      box(c,x,1.75,z+.85,.52,horse?1.24:.77,.58,.46)
      box(c,x,horse?2.22:1.78,z+1.29,.56,.56,.85,.32)
      box(black,x,horse?2.1:1.66,z+1.7,.46,.22,.15)
      for(const s of [-1,1])box(horse?c:cream,x+s*.22,horse?2.58:2.17,z+1.12,.1,.33,.14)
      box(black,x,.92,z-1.09,.13,1.07,.14)
      if(horse)box(paint[i],x,1.68,z,1,.1,.84)
    }
  }else if(type==='parking'){
    for(let i=-2;i<=2;i++){
      const x=i*3.25
      box(cream,x-1.55,.11,0,.1,.04,7)
      if(i===0)continue
      box(paint[i+2],x,.7,0,2,.83,4.3)
      box(black,x,1.3,-.19,1.8,.7,2.65)
      box(paint[i+2],x,1.69,-.19,1.86,.12,2.73)
      for(const s of [-1,1]){
        box(cream,x+s*.71,.78,2.16,.42,.23,.06,0,true)
        for(const t of [-1,1])box(black,x+s*.97,.39,t*1.43,.25,.65,.66)
      }
    }
  }else{
    box(cream,0,1.8,-4,17,3.6,.15)
    for(let j=0;j<4;j++){
      const x=j*4.2-6.3
      box(paint[j],x,1.7,-3.83,3.92,2.85,.12)
      if(type==='camp'||type==='help'){
        box(wood,x,.47,0,2,.71,4.7)
        box(cream,x,.91,0,2,.2,4.7)
        box(color,x,1.07,1,2,.14,2.75)
        box(cream,x,1.13,-1.67,1.65,.25,.8)
        if(type==='help'){
          box(red,x,2.48,-3.7,1.6,.4,.1)
          box(red,x,2.48,-3.7,.4,1.6,.1)
        }
      }else{
        box(color,x,.65,3,4,1.18,1.35)
        box(cream,x,1.26,3,4.1,.13,1.42)
        for(let k=0;k<6;k++){
          const u=x-1.6+k*.62,h=type==='food'?.21:type==='expo'?1.28:.36
          box(paint[(j+k)%6],u,1.32+h/2,3,.49,h,.7)
          box(type==='craft'?0xffcd37:cream,u,2.45,-3.7,.4,.5+k*.15,.13)
        }
        box(paint[j+1],x,1.05,1,.57,1.26,.4)
        box(0x965e3a,x,1.88,1,.42,.47,.42)
        box(black,x,2.11,1,.45,.15,.45)
      }
    }
  }
  for(const [list,material] of [[solid,new T.MeshLambertMaterial({vertexColors:true})],[lit,new T.MeshBasicMaterial({vertexColors:true})]]){
    const mesh=new T.Mesh(mergeGeometries(list),material)
    mesh.castShadow=mesh.receiveShadow=list===solid
    group.add(mesh)
  }
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=144
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,768,144)
  ctx.fillStyle='white';ctx.font='bold 78px "Nirmala UI", sans-serif';ctx.textAlign='center'
  ctx.fillText(hindi,384,98,735)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const board=new T.Mesh(new T.PlaneGeometry(8,1.5),new T.MeshBasicMaterial({map}))
  board.position.set(0,4.39,4.9)
  group.add(board)
  return group
}

export function melaMarkets(){
  const markets=new T.Group(),models=new Map()
  for(const plot of grounds){
    if(!models.has(plot.type))models.set(plot.type,pavilion(plot))
    const stand=models.get(plot.type).clone()
    stand.name=plot.name
    stand.position.set(plot.x,0,plot.z)
    stand.rotation.y=plot.yaw
    markets.add(stand)
  }
  return markets
}

import * as T from 'three'
import {columns,schoolPoint,schoolYaw,visitSchool,roadV} from './schoolSite.js'

const yellow=0xf4d183,blue=0x5587a5,pink=0xd47c70,rust=0x98421f,edge=0x64321f
const schoolName='पहाड़ीचक बालिका उच्चतर माध्यमिक विद्यालय'

export function school(){
  const root=new T.Group()
  root.name=visitSchool.name
  const origin=schoolPoint(0,0)
  root.position.set(origin.x,0,origin.z)
  root.rotation.y=schoolYaw
  const cube=new T.BoxGeometry(),cylinder=new T.CylinderGeometry(1,1,1,16)
  const leaf=new T.DodecahedronGeometry(),batches=new Map(),obj=new T.Object3D()
  function part(geo,color,x,y,z,w,h,d,rz=0,rx=0){
    obj.position.set(x,y,z)
    obj.rotation.set(rx,0,rz)
    obj.scale.set(w,h,d)
    obj.updateMatrix()
    if(!batches.has(geo))batches.set(geo,[])
    batches.get(geo).push([obj.matrix.clone(),new T.Color(color)])
  }
  const box=(...args)=>part(cube,...args)
  function bar(color,x,y,a,b,z,r=.035){
    box(color,(x+a)/2,(y+b)/2,z,Math.hypot(a-x,b-y)+.015,r,r,Math.atan2(b-y,a-x))
  }
  // Bend the lettering with the arch as a single strip to preserve Hindi ligatures.
  function paint(x,y,z,w,h,lines,ink,curve=false){
    const canvas=document.createElement('canvas')
    canvas.width=1536
    canvas.height=Math.round(1536*h/w)
    const ctx=canvas.getContext('2d')
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    const step=canvas.height/lines.length
    ctx.font='bold '+Math.floor(step*.79)+'px "Nirmala UI", sans-serif'
    ctx.fillStyle=ink
    ctx.strokeStyle='#ffebc5'
    ctx.lineWidth=step*.045
    lines.forEach((line,i)=>{
      const args=[line,768,step*(i+.54),1480]
      if(!curve)ctx.strokeText(...args)
      ctx.fillText(...args)
    })
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const geo=new T.PlaneGeometry(w,h,curve?64:1)
    if(curve){
      const p=geo.attributes.position
      for(let i=0;i<p.count;i++){
        const a=p.getX(i)/2.6,r=2.6+p.getY(i)
        p.setXY(i,r*Math.sin(a),r*Math.cos(a))
      }
    }
    const sign=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    sign.position.set(x,y,z)
    root.add(sign)
  }

  // Two open galleries with recessed classroom doors and a stair tower.
  box(0xc3a383,0,.025,-3,21,.13,18)
  box(0xe4c5a4,0,.092,2.38,2.7,.008,7.2)
  const approach=roadV-2.5-6
  box(0xd1b797,0,.018,6+approach/2,2.7,.05,approach)
  box(yellow,0,3.54,-7.55,20.8,7.08,8.9)
  box(0x54717b,0,3.36,-3.08,19.7,6.7,.06)
  for(const y of [0,3.38]){
    for(const x of columns)box(yellow,x,y+1.7,-1.55,.32,3.4,.32)
    for(let i=0;i<6;i++){
      const x=-7.5+i*3
      box(0x283038,x,y+1.25,-3,1.35,2.5,.16)
      box(0x57362b,x,y+1.19,-2.9,1.13,2.3,.06)
      box(0x353333,x,6.28,-1.37,.44,.2,.08)
    }
    box(yellow,0,y+3,-1.55,20.8,.75,.35)
    box(blue,0,y+3.33,-2.25,21.1,.16,2.65)
    box(blue,0,y+2.62,-1.4,20.8,.085,.55)
  }
  box(yellow,0,3.89,-1.55,20.8,1,.36)
  paint(0,3.9,-1.35,11,.88,[schoolName],'#274669')
  box(yellow,0,7.04,-1.55,20.8,.59,.36)
  box(yellow,9.18,4.36,-4.3,2.44,8.72,5.92)
  box(blue,9.18,8.75,-4.3,2.6,.14,6.1)
  part(cylinder,0x23534b,9.1,9.56,-4,.83,1.52,.83)
  for(const y of [9,9.42,9.84,10.28])part(cylinder,0x193f3b,9.1,y,-4,.87,.08,.87)
  box(0x85827a,9.62,4.66,-1.26,.064,9.32,.064)
  const horn=new T.CylinderGeometry(.2,.06,.35,16)
  for(const s of [-1,1]){
    part(horn,0x837e73,s*3,6.25,-1.15,.95,1,.95,0,Math.PI/2)
    part(cylinder,0x302d2a,s*3,6.25,-.97,.165,.02,.165,0,Math.PI/2)
  }

  // Street wall and the two iron leaves, with a pedestrian gap.
  for(const s of [-1,1]){
    box(yellow,10.5*s,1.17,-3,.29,2.34,18)
    box(blue,10.5*s,2.34,-3,.33,.12,18)
    const h=s<0?3.08:2.36
    box(s<0?pink:yellow,6.72*s,h/2,6,7.84,h,.32)
    box(blue,6.72*s,h,6,7.94,.13,.42)
    box(0xa0785d,6.72*s,.18,6.16,7.84,.36,.05)
    box(yellow,2.87*s,1.24,6,.62,2.48,.46)
    part(cylinder,0xbc3d37,2.87*s,2.1,6.24,.27,.026,.27,0,Math.PI/2)
    paint(2.87*s,2.1,6.26,.46,.32,['बेटी बचाओ','बेटी पढ़ाओ'],'#fff1cb')
    const x=1.76*s
    box(rust,x,1.18,6,1.62,2.34,.1)
    for(const y of [.17,.68,1.89,2.33])box(edge,x,y,6.065,1.6,.044,.054)
    for(const k of [-.76,0,.76])box(edge,x+k,1.2,6.065,.045,2.32,.05)
    box(0xc29057,1.06*s,1.08,6.11,.06,.29,.1)
    for(const k of [-.37,.38]){
      box(0xfff3e7,x+k,1.62,6.066,.37,.31,.016)
      for(let i=0;i<5;i++)box(0x948480,x+k,1.72-i*.04,6.076,i===0?.14:.29,.008,.004)
    }
    for(let i=0;i<=8;i++){
      const u=.98+i*.195
      bar(rust,.97*s,2.34,u*s,2.34+Math.sqrt(2.56**2-u*u),6,.026)
    }
  }
  paint(-6.7,1.68,6.18,6.9,1.85,['पहाड़ीचक बालिका उच्चतर माध्यमिक','विद्यालय','पहाड़ीचक, सोनपुर (सारण)'],'#23517e')
  const arch=(r,i)=>[r*Math.sin(i*Math.PI/48),2.34+r*Math.cos(i*Math.PI/48)]
  for(let i=-24;i<24;i++){
    for(const r of [2.4,2.8])bar(r===2.4?0x184b3a:rust,...arch(r,i),...arch(r,i+1),6.1,.066)
    if(i%3===0)bar(edge,...arch(2.4,i),...arch(2.8,i),6.08,.018)
  }
  paint(0,2.34,6.15,7.45,.39,[schoolName+' • सोनपुर'],'#fff0cc',true)

  for(const s of [-1,1]){
    const x=4.75*s
    part(cylinder,0x64442e,x,2.2,3.9,.24,4.4,.24)
    part(cylinder,0xad6953,x,.26,3.9,.56,.4,.56)
    for(let i=0;i<42;i++){
      const a=i*2.4,r=2.05*Math.sqrt(i/42)
      const u=x+r*Math.cos(a),v=3.9+r*Math.sin(a)
      part(leaf,[0x486526,0x355725,0x648032,0x789140][i%4],u,
        6.45-r*1.28+.57*Math.sin(i*13),v,.72,1.43,.87,-.32*Math.cos(a))
    }
    part(cylinder,0x994429,s*2,.32,-.6,.31,.48,.31)
    for(let i=-2;i<=2;i++)part(leaf,0x577536,2*s+i*.12,.84,-.6,.13,.42,.16,-i*.35)
  }
  const mat=new T.MeshLambertMaterial({emissive:0x19130e})
  for(const [geometry,items] of batches){
    const mesh=new T.InstancedMesh(geometry,mat,items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=mesh.receiveShadow=true
    root.add(mesh)
  }
  return root
}

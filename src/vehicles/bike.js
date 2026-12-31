import * as T from 'three'
const black=0x151721,metal=0x8693a2,red=0xec3038,cream=0xffefcf,jeans=0x273952,leather=0x31242a
const materials=new Map()
function piece(parent,g,c,x,y,z){
  if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:c===metal?.3:.62,metalness:c===metal?.52:0}))
  const m=new T.Mesh(g,materials.get(c));m.position.set(x,y,z);m.castShadow=true
  parent.add(m);return m
}
function box(p,c,x,y,z,w,h,d){return piece(p,new T.BoxGeometry(w,h,d),c,x,y,z)}
function oval(p,c,x,y,z,w,h,d){
  const m=piece(p,new T.SphereGeometry(1,20,14),c,x,y,z)
  m.scale.set(w,h,d);return m
}
function rod(p,c,a,b,r,r2=r){
  const v=new T.Vector3(...a),u=new T.Vector3(...b),d=u.clone().sub(v)
  const m=piece(p,new T.CylinderGeometry(r2,r,d.length(),12),c,...v.lerp(u,.5).toArray())
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m
}
function group(p,x=0,y=0,z=0){const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
function decal(p,text,y,z,w,h,bg,fg){
  const canvas=document.createElement('canvas');canvas.width=384;canvas.height=192
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,384,192)
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.font='bold 134px Arial';ctx.fillText(text,192,144,360)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
  m.position.set(0,y,z);p.add(m)
}
export function motorcycle(scene){
  const bike=group(scene),wheels=[]
  for(const z of [-.71,.71]){
    const wheel=group(bike,0,.334,z);wheels.push(wheel)
    for(const [r,t,c] of [[.25,.084,black],[.209,.024,metal],[.182,.014,red]]){
      piece(wheel,new T.TorusGeometry(r,t,12,40),c,0,0,0).rotation.y=Math.PI/2
    }
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3
      rod(wheel,metal,[0,0,0],[0,.2*Math.cos(a),.2*Math.sin(a)],.016)
    }
    rod(wheel,metal,[-.12,0,0],[.12,0,0],.066)
  }
  box(bike,black,0,.48,0,.41,.4,.64)
  for(let i=0;i<6;i++)box(bike,metal,0,.41+i*.036,-.12,.433,.016,.24)
  oval(bike,red,0,.794,-.269,.269,.206,.365)
  oval(bike,black,0,.816,.293,.245,.09,.473)
  box(bike,red,0,.76,.61,.393,.125,.47)
  box(bike,black,0,.675,.79,.32,.19,.16)
  const lamp=box(bike,0xff182c,0,.78,.86,.308,.076,.058)
  lamp.material.emissive.set(0xff0011)
  decal(bike,'SK 07',.643,.877,.283,.121,'#fffbed','#101820')
  oval(bike,red,0,.69,-.71,.117,.044,.241)
  oval(bike,black,0,.94,-.65,.19,.16,.148)
  oval(bike,cream,0,.94,-.724,.152,.128,.093)
  for(const s of [-1,1]){
    rod(bike,metal,[s*.108,.334,-.71],[s*.108,1.06,-.47],.038)
    rod(bike,black,[s*.113,.334,.71],[s*.17,.43,.01],.038)
    rod(bike,metal,[s*.135,.334,.71],[s*.17,.76,.46],.032)
    rod(bike,metal,[0,1,-.49],[s*.439,1.098,-.37],.023)
    rod(bike,black,[s*.32,1.09,-.4],[s*.48,1.11,-.354],.032)
    rod(bike,black,[s*.32,1.09,-.41],[s*.51,1.31,-.485],.014)
    oval(bike,black,s*.51,1.31,-.485,.104,.064,.039)
    oval(bike,metal,s*.51,1.31,-.466,.09,.05,.027)
    oval(bike,0xff941e,s*.219,.72,.789,.045,.034,.051)
    rod(bike,metal,[s*.23,.294,.1],[s*.253,.48,.91],.059,.084)
    rod(bike,black,[s*.253,.48,.91],[s*.254,.487,.938],.055)
  }
  const rider=group(scene),body=group(rider,0,.93,0)
  oval(body,jeans,0,0,0,.211,.123,.16)
  rod(body,red,[0,.04,0],[0,.48,0],.189,.26).scale.z=.72
  oval(body,red,0,.465,0,.296,.121,.177)
  rod(body,black,[0,.485,0],[0,.624,0],.121)
  rod(body,black,[0,.01,0],[0,.086,0],.202).scale.z=.78
  box(body,cream,0,.408,.168,.407,.052,.019)
  box(body,black,0,.36,.168,.396,.022,.02)
  decal(body,'07',.233,.176,.225,.143,'#cb202b','#fff2dc')
  oval(body,black,0,.745,-.017,.179,.193,.195)
  oval(body,0x405164,0,.747,-.102,.18,.102,.145)
  oval(body,cream,0,.758,-.017,.039,.188,.201)
  const limbs=[]
  for(const s of [-1,1]){
    oval(body,red,s*.251,.443,0,.097,.103,.095)
    const leg=group(rider,s*.132,.94,0),arm=group(rider,s*.244,1.38,0)
    limbs.push({s,leg,arm})
  }
  function pose(mounted){
    body.rotation.x=mounted?-.29:0
    body.position.z=mounted?.18:0
    for(const {leg,arm,s} of limbs){
      for(const g of [leg,arm]){
        for(const m of g.children)m.geometry.dispose()
        g.clear()
      }
      leg.position.z=mounted?.18:0;arm.position.z=mounted?.055:0
      const knee=mounted?[s*.14,-.303,-.35]:[0,-.435,0],ankle=mounted?[s*.156,-.623,-.04]:[0,-.838,0]
      rod(leg,jeans,[0,0,0],knee,.129,.095)
      oval(leg,jeans,...knee,.096,.096,.096)
      rod(leg,jeans,knee,ankle,.092,.069)
      oval(leg,leather,ankle[0],ankle[1]-.03,ankle[2]-.042,.092,.088,.168)
      const elbow=mounted?[s*.157,-.214,-.13]:[s*.067,-.288,0],hand=mounted?[s*.157,-.28,-.445]:[s*.066,-.58,-.052]
      rod(arm,red,[0,0,0],elbow,.101,.077)
      oval(arm,cream,...elbow,.084,.085,.084)
      rod(arm,black,elbow,hand,.078,.056)
      oval(arm,black,...hand,.065,.064,.081)
    }
  }
  pose(true)
  function draw(p,dt){
    bike.position.set(p.bx,p.by,p.bz);bike.rotation.set(0,p.ba,p.lean,'YXZ')
    rider.position.set(p.x,p.y,p.z);rider.rotation.set(0,p.yaw,p.lean,'YXZ')
    if(p.mounted)for(const w of wheels)w.rotation.x-=p.speed*dt/.334
    for(const {leg,arm,s} of limbs){
      const swing=p.mounted?0:Math.sin(p.stride)*Math.min(.59,Math.abs(p.speed)*.19)*s
      leg.rotation.x=swing;arm.rotation.x=-swing*.72
    }
    lamp.material.emissiveIntensity=p.brake?3:.62
  }
  return {pose,draw,rider}
}

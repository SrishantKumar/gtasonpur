import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

export const people={man:'Man in T-shirt',woman:'Woman in sweater',child:'Child'}
export const rides={arif:'Arif X Ten',vespa:'Vespa',enzo:'Ferrari Enzo',alfa:'Alfa Romeo Stradale'}
export const isCar=id=>id==='alfa'||id==='enzo'
const files={man:'man-in-t-shirt-rigged',woman:'woman-in-sweater-rigged',child:'child-rigged',arif:'arif'}
const cache=new Map()
const V=T.Vector3

function fitRearPlate(root){
  // Replace the entire side mount, including its blank insert and lamp.
  for(const part of ['Arm','Frame','Blank','Light']){
    root.getObjectByName('LicensePlate_'+part)?.removeFromParent()
  }
  const black=new T.MeshStandardMaterial({color:0x191c22,roughness:.54})
  const bracket=new T.Mesh(new T.BoxGeometry(.112,.072,.105),black)
  bracket.position.set(0,0,-.0575)

  // The imported bike faces +Z. Tilt the plate toward the chase camera.
  const mount=new T.Group()
  mount.name='BR04 SS8888'
  mount.position.set(0,.49,-1.11)
  mount.rotation.set(-.32,Math.PI,0,'YXZ')
  mount.add(bracket)
  mount.add(new T.Mesh(new T.BoxGeometry(.218,.155,.016),black))
  const canvas=document.createElement('canvas')
  canvas.width=720;canvas.height=500
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#f7f7ef'
  ctx.fillRect(0,0,720,500)
  ctx.fillStyle='#0a0d12'
  ctx.textAlign='center'
  ctx.font='900 246px Arial, sans-serif'
  ctx.fillText('BR04',360,218,575)
  ctx.fillText('SS8888',360,461,675)
  for(const x of [34,686]){
    ctx.beginPath();ctx.arc(x,111,12,0,Math.PI*2);ctx.fill()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const face=new T.Mesh(new T.PlaneGeometry(.204,.142),new T.MeshStandardMaterial({
    map,roughness:.65,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.42
  }))
  face.position.z=.0085
  mount.add(face)
  root.add(mount)
}

async function load(id){
  let root,clips=[]
  if(files[id]){
    const gltf=await new GLTFLoader().loadAsync('/models/'+files[id]+'.glb')
    root=gltf.scene;clips=gltf.animations
    // Use a single gameplay headlamp. The ARIF asset has seven studio lights.
    const lamps=[]
    root.traverse(o=>{
      if(o.isLight)lamps.push(o)
      if(o.material?.emissiveIntensity>1)o.material.emissiveIntensity=1.35
    })
    for(const lamp of lamps)lamp.removeFromParent()
    if(id==='arif')fitRearPlate(root)
  }else{
    const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js')
    const manager=new T.LoadingManager()
    // The Enzo archive omits the secondary paint map. Use its main paint sheet.
    if(id==='enzo')manager.setURLModifier(url=>url.replace('0FF9DA74.png','0FFA06F4.png'))
    const ready=new Promise((resolve,reject)=>{
      manager.onLoad=resolve
      manager.onError=url=>reject(new Error('Missing '+url))
    })
    const path='/models/'+id+'/'
    const [asset]=await Promise.all([new FBXLoader(manager).loadAsync(path+'model.fbx'),ready])
    root=asset
    const textures={}
    if(id==='vespa')await Promise.all(['Vespa','Wheel'].map(async part=>{
      const map=await new T.TextureLoader().loadAsync(path+part+'.jpg')
      map.colorSpace=T.SRGBColorSpace
      textures[part]=map
    }))
    const seen=new Set()
    root.traverse(o=>{
      if(!o.isMesh)return
      for(const m of [].concat(o.material)){
        if(seen.has(m))continue
        seen.add(m)
        if(m.name==='VRayMtl1')m.visible=false
        if(id==='vespa'){
          m.map=textures[m.name==='Main'?'Vespa':m.name]
          m.color.set(m.map?0xffffff:m.name==='Glass'?0x9ab5bc:0xffe2a9)
        }
        if(id==='alfa'){
          if(/lambert16|blinn10|lambert15/.test(m.name))m.color.set(0x17212c)
          if(/lambert17|mi_car_paint/.test(m.name))m.color.set(0xb81817)
        }
        if(m.name.endsWith('phong2'))m.color.set(0x4a4949)
        m.side=T.DoubleSide
        m.shininess=45
      }
    })
  }
  if(id==='alfa')for(const name of ['polySurface326','polySurface327'])root.getObjectByName(name)?.removeFromParent()
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})
  if(people[id])return human(root,clips)
  root.rotation.y=id==='vespa'?Math.PI/2:id==='enzo'?0:Math.PI
  root.scale.setScalar({alfa:11.9,enzo:.01,vespa:.00156,arif:1}[id])
  const bounds=new T.Box3().setFromObject(root,true)
  root.position.y-=bounds.min.y
  const wheels=[]
  if(id==='enzo'){
    for(const name of ['FL','FR','RL','RR']){
      const wheel=root.getObjectByName(name)
      if(!wheel)continue
      const hub=new T.Group()
      hub.position.copy(root.worldToLocal(new T.Box3().setFromObject(wheel).getCenter(new V())))
      root.add(hub);hub.attach(wheel);wheels.push(hub)
    }
  }
  const mixer=new T.AnimationMixer(root)
  const actions=clips.filter(c=>c.name.endsWith('Wheel_Rotation')).map(c=>mixer.clipAction(c).play())
  return {root,move(distance){
    for(const wheel of wheels)wheel.rotation.x+=distance/.34
    if(actions.length)mixer.update(distance/2)
  }}
}

export function model(id){
  if(!cache.has(id))cache.set(id,load(id).catch(e=>{cache.delete(id);throw e}))
  return cache.get(id)
}

function human(root,clips){
  const mixer=new T.AnimationMixer(root)
  const gait=Object.fromEntries(clips.map(c=>[c.name,mixer.clipAction(c)]))
  const bone=name=>root.getObjectByName(name)
  const rest=[]
  root.traverse(o=>{if(o.isBone)rest.push([o,o.quaternion.clone(),o.position.clone()])})
  let pose=''
  function aim(name,next,dir){
    const joint=bone(name)
    const target=new V(...dir).normalize().applyQuaternion(joint.parent.getWorldQuaternion(new T.Quaternion()).invert())
    joint.quaternion.setFromUnitVectors(bone(next).position.clone().normalize(),target)
  }
  function draw(p,dt){
    const mode=p.mounted?p.vehicle:Math.abs(p.speed)<.12?'idle':Math.abs(p.speed)>3.4?'run':'walk'
    if(pose!==mode){
      pose=mode
      mixer.stopAllAction()
      for(const [o,q,v] of rest){o.quaternion.copy(q);o.position.copy(v)}
      // Solve joint directions and seat offsets in model space, independent of
      // the vehicle heading and its position on the map.
      const parent=root.parent
      root.removeFromParent()
      root.rotation.y=0;root.position.set(0,0,0)
      if(gait[mode])gait[mode].reset().play()
      else{
        const seated=p.mounted
        const scooter=mode==='vespa'||p.car
        if(seated)bone('Spine02').rotateX(scooter?.12:.33)
        for(const [prefix,s] of [['Left',1],['Right',-1]]){
          if(seated){
            aim(prefix+'UpLeg',prefix+'Leg',[s*.28,scooter?-.45:-.36,1])
            aim(prefix+'Leg',prefix+'Foot',[s*.08,-1,scooter?.08:-.53])
            aim(prefix+'Foot',prefix+'ToeBase',[0,-.62,1])
          }
          aim(prefix+'Arm',prefix+'ForeArm',seated?[s*.45,-.85,.65]:[s*.14,-1,-.05])
          aim(prefix+'ForeArm',prefix+'Hand',seated?[s*.07,-.13,1]:[s*.06,-1,.27])
        }
        if(seated){
          const hip=bone('LeftUpLeg').getWorldPosition(new V())
          if(p.car)root.position.set(-.37,.34-hip.y,.21+hip.z)
          else root.position.set(0,(scooter?.855:.79)-hip.y,(scooter?.11:.30)+hip.z)
        }
      }
      root.rotation.y=Math.PI
      parent.add(root)
    }
    if(gait[mode])mixer.update(dt*T.MathUtils.clamp(Math.abs(p.speed)/(mode==='walk'?2.1:5),.3,1.5))
  }
  return {root,draw}
}

export function fleet(scene){
  const rider=new T.Group(),vehicle=new T.Group()
  scene.add(rider,vehicle)
  const lamp=new T.SpotLight(0xffedd0,0,26,.48,.65,1.45)
  const fill=new T.PointLight(0xffcf9a,0,6)
  lamp.target.position.set(0,0,-10)
  vehicle.add(lamp,lamp.target)
  scene.add(fill)
  let person,ride
  async function select(p,character,id){
    const [next,car]=await Promise.all([model(character),model(id)])
    person=next;ride=car
    rider.clear().add(person.root);vehicle.clear().add(ride.root)
    Object.assign(p,{character,vehicle:id,car:isCar(id),speed:0,lean:0,stopping:false})
    draw(p,0)
  }
  function draw(p,dt){
    lamp.position.set(0,.87,p.car?-2.3:-1.05)
    lamp.intensity=p.night&&p.mounted?118:0
    fill.position.set(p.x+1.35,p.y+2.8,p.z+1)
    fill.intensity=p.night?4:0
    vehicle.position.set(p.bx,p.by,p.bz)
    vehicle.rotation.set(p.slope||0,p.ba,p.car?0:p.lean,'YXZ')
    rider.position.set(p.x,p.y,p.z)
    rider.rotation.set(p.mounted?p.slope||0:0,p.yaw,p.lean,'YXZ')
    if(p.mounted)ride?.move(p.speed*dt)
    if(person){
      person.root.visible=!(p.mounted&&p.vehicle==='alfa')
      person.draw(p,dt)
    }
  }
  return {rider,draw,select}
}

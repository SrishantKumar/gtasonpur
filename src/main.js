import {connectHome,visitHome} from './world/homeSite.js'
import {myHouse} from './world/myHouse.js'
import {villageHouse,visitHouse} from './world/villageHouse.js'
import {school} from './world/school.js'
import {visitSchool,schoolLot} from './world/schoolSite.js'
import {tailor} from './world/tailor.js'
import {visitTailor,tailorLot} from './world/tailorSite.js'
import {gajGrah,visitGaj,gx,gz} from './world/gajGrah.js'
import {melaMarkets} from './world/melaMarkets.js'
import {clearOfFair} from './world/melaDistrict.js'
import {mela} from './world/mela.js'
import {inMela,melaGate,connectMela} from './world/melaSite.js'
import {bridgeTrains} from './world/bridgeTrains.js'
import {elevation} from './world/elevation.js'
import {relief} from './world/relief.js'
import {heightEditor} from './ui/heightEditor.js'
import {naulakha} from './world/naulakha.js'
import {naulakhaLot} from './world/naulakhaSite.js'
import {garage,preload} from './ui/garage.js'
import {festival} from './world/night.js'
import {dressDistrict} from './world/mandirDistrict.js'
import {finishes} from './world/finishes.js'
import {templeLight} from './world/templeLight.js'
import {templeView} from './player/templeView.js'
import {station,stationLot} from './world/station.js'
import {streets} from './world/streets.js'
import {mandir,footprint,inCourt,oppositeRoof} from './world/mandir.js'
import {terrain} from './world/surface.js'
import * as T from 'three'
import {load,X,Z,hash} from './data/map.js'
import {network} from './world/network.js'
import {city} from './world/city.js'
import {navigation} from './player/camera.js'
import {hud} from './ui/hud.js'
import './ui/style.css'

async function start(){
  const [data,palette,config]=await Promise.all([load(),finishes(),fetch('/elevation.json').then(r=>r.json()),preload()])
  connectHome(data)
  connectMela(data.features)
  const field=elevation(data.features,config)
  const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),X),new T.Plane(new T.Vector3(-1,0,0),X),
    new T.Plane(new T.Vector3(0,0,1),Z),new T.Plane(new T.Vector3(0,0,-1),Z)]
  const camera=new T.PerspectiveCamera(57,1,.08,680)
  const scene=new T.Scene()
  scene.background=new T.Color('#8ad2f3')
  scene.fog=new T.FogExp2('#ffe9d3',.0038)
  const sky=new T.Mesh(new T.SphereGeometry(620,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{night:palette.night},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;uniform float night;
      void main(){
        vec3 d=normalize(dir);
        float t=pow(clamp(d.y*1.75,0.,1.),.58);
        vec3 blue=mix(vec3(1.,.82,.66),vec3(.14,.5,.92),t);
        float glare=max(0.,dot(d,normalize(vec3(.8,.44,-.55))));
        gl_FragColor=vec4(blue+vec3(.9,.72,.46)*pow(glare,22.),1.);
        if(night>.5){
          vec2 cell=floor(d.xz/max(.15,d.y)*520.);
          float star=step(.9992,fract(sin(dot(cell,vec2(12.47,67.27)))*41238.))*t;
          gl_FragColor=vec4(mix(vec3(.023,.028,.085),vec3(.002,.004,.018),t)+star*.43,1.);
        }
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-1
  scene.add(sky)
  const sun=new T.DirectionalLight('#fff2e0',2.45)
  sun.position.set(-270,340,200)
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:1100})
  sun.shadow.bias=-.00009
  const fill=new T.HemisphereLight('#fff9f1','#d8e2f2',1.32)
  scene.add(sun,sun.target,fill)
  const render=templeLight(renderer,scene,camera,sun,fill)
  const ground=new T.Mesh(new T.PlaneGeometry(2*X,2*Z,field.cols,field.rows),terrain())
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true
  const replaced=new Set(data.homes.filter(h=>h.id===footprint||h.parts.some(r=>r[0].some(schoolLot)||r[0].some(stationLot)||r[0].some(inCourt)||r[0].some(naulakhaLot))).map(h=>h.id))
  data.homes=data.homes.filter(h=>!replaced.has(h.id))
  const secondTemple=naulakha(palette,data.homes)
  data.trees=data.trees.filter(p=>!schoolLot(p)&&!tailorLot(p)&&!inCourt(p)&&!naulakhaLot(p)&&!stationLot(p)&&!inMela(p)&&clearOfFair(p)&&Math.hypot(p[0]-gx,p[1]-gz)>6)
  // Approximate the tree cover from the west-bank sequence. Check the
  // same footprints and journeys that the player will collide with.
  const bank=field.spans[0]
  const open=streets(data,field)
  const planted=[]
  for(let i=0;i<320;i++){
    const [x,z]=bank.at(5+hash('bankX'+i)*65,hash('bankZ'+i)*192-97)
    const tile=open.sample(x,z,2.1)
    if(!tile||tile.road||tile.span||tile.y>field.ground(x,z)+.1)continue
    if(planted.some(([a,b])=>Math.hypot(x-a,z-b)<3.8))continue
    planted.push([x,z])
  }
  data.trees.push(...planted)
  const layers={...network(data.features.filter(f=>!field.ids.includes(f.id))),...city(
    data.homes,data.trees,
    data.fixtures.filter(([id])=>!replaced.has(id)&&id!==oppositeRoof)),Mandir:mandir(data.homes.find(h=>h.id===oppositeRoof)?.height,palette),Station:station()}
  dressDistrict(layers,ground,palette)
  const fair=mela(new T.TextureLoader().load('/mela-2023.png'))
  layers.Mela=fair.root
  layers.Markets=melaMarkets()
  const monument=gajGrah()
  layers.GajGrah=monument.root
  layers.Tailor=tailor()
  layers.School=school()
  layers.Home=myHouse(palette)
  layers.VillageHouse=villageHouse(palette)
  scene.add(ground,...Object.values(layers))
  const site=await secondTemple
  scene.add(site.root)
  const apply=relief(scene,field,ground,layers,site,palette)
  apply()
  const world=streets(data,field)
  const traffic=bridgeTrains(scene,field,data.features)
  const nav=navigation(camera,renderer.domElement,scene,world)
  if(!['naulakha','mela','gaj','tailor','school','house','gandak'].some(k=>new URLSearchParams(location.search).has(k)))nav.jump(visitHome)
  const showHeight=heightEditor(nav,world,field,apply)
  if(location.search.includes('gandak')){
    const span=field.spans[0],t=T.MathUtils.clamp(Number(new URLSearchParams(location.search).get('gandak'))||-18,-28,span.length+15)
    const [x,z]=span.at(t)
    nav.jump({name:'Old Gandak Bridge',x,z,yaw:Math.atan2(-span.c,-span.s)})
  }
  if(new URLSearchParams(location.search).has('mela'))nav.jump(melaGate)
  if(new URLSearchParams(location.search).has('gaj'))nav.jump(visitGaj)
  if(new URLSearchParams(location.search).has('tailor'))nav.jump(visitTailor)
  if(new URLSearchParams(location.search).has('school'))nav.jump(visitSchool)
  if(new URLSearchParams(location.search).has('house'))nav.jump(visitHouse)
  const lights=festival(layers.Mandir)
  await garage(nav)
  const refresh=hud(nav,world,data.homes)
  function resize(){
    renderer.setSize(innerWidth,innerHeight)
    camera.aspect=innerWidth/innerHeight
    camera.updateProjectionMatrix()
  }
  resize();window.addEventListener('resize',resize)
  const timer=new T.Timer()
  timer.connect(document)
  const {p}=nav
  const aerial=templeView(camera,p,field.spans[0])
  let last=''
  const loading=document.querySelector('#loading')
  renderer.setAnimationLoop(()=>{
    timer.update()
    if(p.paused)return
    const target=aerial()
    if(!target)nav.update(Math.min(.07,timer.getDelta()))
    if(target&&!target.userData.drone){
      const lift=field.ground(target.x,target.z)
      camera.position.y+=lift;target.y+=lift
    }
    showHeight()
    sky.scale.setScalar(target?.userData.drone?2.6:1)
    sky.position.copy(camera.position)
    const frame=[p.reliefVersion,p.character,p.vehicle,p.night,p.x,p.z,p.yaw,p.view,p.speed,p.mounted,p.stopping,p.bx,p.bz,p.lean,p.brake,camera.fov.toFixed(2),camera.quaternion.x,camera.quaternion.y,camera.quaternion.z,camera.position.y,camera.position.x,camera.position.z,innerWidth,innerHeight].join(',')
    const moving=traffic(Math.min(.15,timer.getDelta()),p,target?.userData.drone)
    const spinning=fair.update(camera.position,p.night,Math.min(.07,timer.getDelta()))
    if(!spinning&&!moving&&frame===last)return
    last=frame
    if(target)sun.target.position.copy(target)
    else sun.target.position.set(p.x,0,p.z)
    refresh()
    site.night.visible=lights.visible=p.night
    monument.root.visible=Math.hypot(camera.position.x-gx,camera.position.z-gz)<350
    monument.night.visible=p.night
    palette.night.value=p.night?1:0
    render(sun.target.position,p.night,!!target?.userData.drone)
    loading.hidden=true
  })
}
start().catch(e=>{document.querySelector('#loading').textContent=e.message;console.error(e)})

import {connectHome,visitHome,homePoint,front,houseConfig} from '../src/world/homeSite.js'
import {schoolLot,schoolPoint,schoolX,schoolZ,visitSchool,roadV} from '../src/world/schoolSite.js'
import {tailorLot,visitTailor,tailorPoint,tx,tz} from '../src/world/tailorSite.js'
import {naulakhaLot,pointN,parkingN,visitN} from '../src/world/naulakhaSite.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load,X,Z,project} from '../src/data/map.js'
import {gajGrah,gx,gz,islandRadius,visitGaj} from '../src/world/gajGrah.js'
import {clearOfFair,grounds} from '../src/world/melaDistrict.js'
import {inMela,melaGate,connectMela,melaPoint,plots} from '../src/world/melaSite.js'
import {streets} from '../src/world/streets.js'
import {footprint,inCourt} from '../src/world/mandir.js'
const original=global.fetch
global.fetch=async url=>({ok:true,json:()=>JSON.parse(readFileSync('public'+url))})
const data=await load()
global.fetch=original
data.homes=data.homes.filter(h=>h.id!==footprint&&!h.parts.some(r=>r[0].some(schoolLot)||r[0].some(inCourt)||r[0].some(naulakhaLot)))
data.trees=data.trees.filter(t=>!schoolLot(t)&&!tailorLot(t)&&!inCourt(t)&&!naulakhaLot(t)&&!stationLot(t)&&!inMela(t)&&clearOfFair(t))
connectHome(data)
connectMela(data.features)
const world=streets(data)
test('Girls High School opens onto the side road off the tailor lane',()=>{
  assert.deepEqual([schoolX,schoolZ],project([85.162778,25.695833]))
  assert.equal(world.places[10],visitSchool)
  assert.ok(networkFor(world.roads,true)(visitSchool)(visitTailor))
  const sample=(u,v,bike=false)=>{
    const {x,z}=schoolPoint(u,v)
    return world.sample(x,z,.35,false,bike)
  }
  assert.ok(visitSchool.x>schoolX+15)
  assert.ok(sample(-2.15,roadV-.55,true)?.road)
  for(const u of [-8,0,8])assert.ok(sample(u,roadV,true)?.road)
  for(let v=roadV;v>=0;v-=.1)assert.ok(sample(0,v))
  assert.equal(sample(0,0).label,visitSchool.name)
  assert.equal(sample(0,6,true),null)
  for(const [u,v] of [[2,6],[-8,6],[0,-4],[10.5,2],[8.3,-2]])assert.equal(sample(u,v),null)
})
test('Sinha Ladies Tailor opens onto the mapped lane with a pedestrian-only aisle',()=>{
  assert.deepEqual([tx,tz],project([85.1632345,25.695601]))
  assert.ok(networkFor(world.roads,true)(visitTailor)(world.parking))
  const {parking}=visitTailor
  assert.ok(world.sample(parking.x,parking.z,1,false,true)?.road)
  const sample=(u,v,bike=false)=>{
    const {x,z}=tailorPoint(u,v)
    return world.sample(x,z,.35,false,bike)
  }
  for(let v=3.15;v>=-4;v-=.1)assert.ok(sample(0,v))
  assert.equal(sample(0,0,true),null)
  assert.equal(sample(0,-2).label,visitTailor.name)
  for(const u of [-1,1,-4])assert.equal(sample(u,-2),null)
})
test('Gaj Grah faces north and leaves the bridge roundabout clear',()=>{
  const ctx={fillRect(){},strokeRect(){},fillText(){}}
  global.document={createElement:()=>({getContext:()=>ctx})}
  let root
  try{
    root=gajGrah().root
    assert.equal(root.children.length,4)
  }finally{delete global.document}
  assert.deepEqual([root.position.x,root.position.z],project([85.18720,25.69175]))
  assert.ok(root.getWorldDirection(new T.Vector3()).z<-.999)
  assert.equal(world.sample(gx,gz),null)
  assert.equal(world.sample(gx+islandRadius,gz,.5,false,true),null)
  assert.equal(world.sample(visitGaj.x,visitGaj.z).label,'Gaj Grah')
  const circle=world.roads.filter(r=>r.p['@id']==='way/461606580')
  assert.ok(circle.length>0)
  for(const r of circle)for(let i=0;i<=10;i++)
    assert.ok(world.sample(r.a+r.dx*i/10,r.b+r.dz*i/10,1,false,true)?.road)
  const fromStatue=networkFor(world.roads,true)(visitGaj)
  assert.ok(fromStatue(world.places[4]))
  const route=fromStatue(visitN)
  assert.ok(route.points.some(p=>p.z>gz+10&&p.z<gz+11&&Math.abs(p.x-gx)<2))
  assert.equal(world.sample(gx+5,gz+20).label,'Naulakha Mandir Road')
})
test('Mela connects to the city, has clear driving lanes and solid stalls and rides',()=>{
  assert.deepEqual([melaGate.x,melaGate.z],project([85.18318,25.69318]))
  for(const mounted of [false,true])
    assert.ok(networkFor(world.roads,mounted)(melaGate)(world.parking))
  for(const road of world.roads.filter(r=>r.p.name===melaGate.name)){
    for(let i=0;i<=road.len;i+=.5){
      const tile=world.sample(road.a+road.dx*i/road.len,road.b+road.dz*i/road.len,1,false,true)
      assert.ok(tile?.road)
    }
  }
  for(const [u,v] of plots){
    const {x,z}=melaPoint(u,v)
    assert.equal(world.sample(x,z),null)
  }
})
test('every fair sector has a clear route, solid pavilions and accessible parking',()=>{
  for(const {x,z} of grounds)assert.equal(world.sample(x,z),null)
  for(const mounted of [true,false]){
    const route=networkFor(world.roads,mounted)(melaGate)
    for(const stop of world.fairStops){
      assert.ok(world.sample(stop.x,stop.z,1),stop.name)
      assert.ok(route(stop),stop.name)
    }
  }
})
test('all travel points and the ride out of the gate are clear',()=>{
  for(const p of world.places)assert.ok(world.sample(p.x,p.z,.46),p.name)
  const {x,z}=world.places[0]
  for(let i=0;i<18;i+=.15)assert.ok(world.sample(x,z-i,.46))
})
test('bridges cross the river, adjacent open water blocks travel',()=>{
  for(const p of world.places.filter(place=>place.r)){
    const r=p.r
    for(let i=0;i<=r.len;i+=.15)assert.ok(world.sample(r.a+r.dx*i/r.len,r.b+r.dz*i/r.len,.46),p.name+' '+i)
    assert.equal(world.sample(p.x,p.z-30),null)
  }
})
test('map bounds and temple walls block travel',()=>{
  assert.equal(world.sample(X+1,Z+1),null)
  const p=world.places[1]
  assert.equal(world.sample(p.x-10,p.z-1),null)
})
test('pedestrians can enter the main gate and reach both courtyard sides',()=>{
  const {x,z,yaw}=world.entrance
  const tile=(forward,side)=>world.sample(
    x-forward*Math.sin(yaw)+side*Math.cos(yaw),
    z-forward*Math.cos(yaw)-side*Math.sin(yaw),.24)
  for(let m=.94;m<10;m+=.05)assert.ok(tile(m,0))
  for(let side=-5;side<=5;side+=.05)assert.ok(tile(9.82,side))
  for(const side of [-4,4])for(let m=9.82;m<12;m+=.05)assert.ok(tile(m,side))
  assert.ok(tile(11,1.25))
  for(const side of [-6,6])for(let m=9.82;m<28;m+=.05)assert.ok(tile(m,side))
  for(let side=-6;side<=6;side+=.05)assert.ok(tile(28,side))
  // Clear the old queue lane, step between pillars, enter and leave on the left.
  for(let m=10;m<=14.3;m+=.05)assert.ok(tile(m,-2.53))
  for(let side=-2.53;side<=0;side+=.05)assert.ok(tile(14.3,side))
  for(let m=14.3;m<=18.7;m+=.05)assert.ok(tile(m,0))
  for(let side=0;side>=-6;side-=.05)assert.ok(tile(18.7,side))
  assert.equal(tile(13.13,-1.29),null)
  assert.equal(tile(18.7,4.25),null)
  assert.equal(tile(20,0),null)
  assert.equal(tile(6,3),null)
})

import {stationPoint,stationParking,stationLot} from '../src/world/station.js'
const stationWorld=streets({...data,homes:data.homes.filter(h=>!h.parts.some(r=>r[0].some(stationLot))),trees:data.trees.filter(t=>!stationLot(t))})
function walkStation(points){
  let prev
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i]
    const n=Math.ceil(Math.hypot(x-u,z-v)/.12)
    for(let j=0;j<=n;j++){
      const pos=stationPoint(x+(u-x)*j/n,z+(v-z)*j/n)
      const tile=stationWorld.sample(pos.x,pos.z,.24)
      assert.ok(tile,'Blocked at segment '+i+' step '+j)
      if(prev)assert.ok(Math.abs(tile.y-prev.y)<.62)
      prev=tile
    }
  }
  return prev.label
}
test('station parking to concourse and across footbridge to each platform',()=>{
  assert.ok(stationWorld.sample(stationParking.x,stationParking.z,.46,false,true))
  const gate=stationPoint(0,38)
  assert.equal(stationWorld.sample(gate.x,gate.z,.46,false,true),null)
  const route=[[0,60.7],[0,26.2],[20,26.2],[20,25.15],[40,25.15]]
  for(const [i,z] of [0,-29.6].entries()){
    const path=[...route,[40,z],[20,z],[20,z+1],[0,z+1]]
    assert.match(walkStation(path),new RegExp('Platform '+(i+2)))
    assert.match(walkStation(path.reverse()),/Parking/)
  }
  for(const z of [20.1,-13.7]){
    const track=stationPoint(-2,z)
    assert.equal(stationWorld.sample(track.x,track.z),null)
  }
})
test('Naulakha street, gate, both aisles, marble steps and closed shrines',()=>{
  const at=(u,v,bike=false)=>{
    const {x,z}=pointN(u,v)
    return world.sample(x,z,.24,false,bike)
  }
  assert.equal(visitN.parking,parkingN)
  assert.ok(world.sample(parkingN.x,parkingN.z,1,false,true)?.road)
  for(let v=3;v>=-8.6;v-=.05)assert.ok(at(0,v),'entry '+v)
  assert.equal(at(0,-4,true),null)
  assert.equal(at(3,-4),null)
  assert.equal(at(0,-10.3),null)
  for(const s of [-1,1]){
    for(let u=0;u<=2;u+=.05)assert.ok(at(s*u,-8.6))
    let y=.16
    for(let v=-8.6;v>=-26;v-=.05){
      const tile=at(s*2,v)
      assert.ok(tile&&Math.abs(y-tile.y)<.17,'steps '+v)
      y=tile.y
    }
    assert.equal(y,.76)
    for(let u=0;u<=5.35;u+=.05)assert.ok(at(s*u,-26))
    for(let v=-26;v>=-30.9;v-=.05)assert.ok(at(s*5.3,v))
    assert.equal(at(s*5.3,-32),null)
  }
  for(let v=-26;v>=-30.9;v-=.05)assert.ok(at(0,v))
  assert.equal(at(0,-32),null)
})

import * as T from 'three'
import {navigation} from '../src/player/camera.js'

function setupNavigation(t,search){
  const events={},label={}
  const button={setAttribute(){},querySelector:()=>label}
  const listen=(k,f)=>{events[k]=f}
  const canvas={addEventListener:listen,setPointerCapture(){}}
  const mocks={
    location:{search},
    window:{addEventListener:listen},
    document:{getElementById:()=>button,createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})}
  }
  for(const [k,v] of Object.entries(mocks)){
    const old=globalThis[k]
    t.after(()=>{if(old===undefined)delete globalThis[k];else globalThis[k]=old})
    globalThis[k]=v
  }
  const cam=new T.PerspectiveCamera(57,16/9,.08,680)
  const nav=navigation(cam,canvas,new T.Scene(),world)
  return {nav,cam,canvas,events,button,label}
}

test('normal game allows quick travel to stop 10 and walking into the tailor shop',t=>{
  const {nav,cam,events}=setupNavigation(t,'')
  assert.equal(nav.p.place,world.places[0].name)
  assert.equal(world.places[9],visitTailor)
  assert.ok(nav.jump(world.places[9]))
  assert.equal(nav.p.mounted,false)
  events.keydown({code:'KeyW'})
  for(let i=0;i<120;i++)nav.update(1/60)
  events.keyup({code:'KeyW'})
  assert.equal(nav.p.label,visitTailor.name)
  assert.equal(cam.fov,69)
  assert.equal(cam.position.x,nav.p.x)
  assert.equal(cam.position.z,nav.p.z)
})

test('Naulakha wide view frames the player and finial, tilts and resets',t=>{
  const {nav,cam,canvas,events,button,label}=setupNavigation(t,'?naulakha=0&wide=1')
  const settle=()=>{for(let i=0;i<120;i++)nav.update(1/60);cam.updateMatrixWorld()}
  settle()
  const {p}=nav
  assert.equal(p.mounted,false)
  const ndc=({x,z},y)=>new T.Vector3(x,y,z).project(cam)
  const top=pointN(0,-4.65)
  for(const point of [ndc(p,p.y),ndc(top,23.9)]){
    assert.ok(Math.abs(point.y)<1&&Math.abs(point.x)<1&&point.z<1)
  }
  const start=ndc(top,23.9).y
  canvas.onpointerdown({pointerId:1})
  canvas.onpointermove({movementX:0,movementY:-40})
  canvas.onlostpointercapture()
  settle()
  assert.ok(ndc(top,23.9).y<start)
  events.keydown({code:'KeyC'})
  settle()
  assert.equal(label.textContent,'Wide view')
  assert.ok(Math.abs(cam.fov-57)<.01)
})

import {networkFor} from '../src/world/routes.js'

test('waypoints follow connected roads from the main gate and recalculate after a turn',()=>{
  for(const mounted of [true,false]){
    const plan=networkFor(world.roads,mounted)
    for(const target of world.places.slice(3)){
      const solve=plan(target),route=solve(world.places[0])
      assert.ok(route?.length>0,target.name)
      const mid=route.points[Math.floor(route.points.length/2)]
      assert.ok(solve(mid).length<route.length)
      for(let i=2;i<route.points.length-1;i++){
        assert.ok(route.points[i-1].links.some(([node])=>node===route.points[i]))
      }
    }
  }
})

test('route uses partial segments and avoids disconnected crossings and pedestrian shortcuts on a bike',()=>{
  const road=(a,b,dx,dz,highway='service')=>({a,b,dx,dz,len:Math.hypot(dx,dz),p:{highway}})
  const roads=[road(0,0,50,0),road(25,-20,0,40),road(50,0,0,50,'steps')]
  const ride=networkFor(roads,true)
  assert.equal(ride({x:20,z:0})({x:5,z:0}).length,15)
  assert.equal(ride({x:25,z:19})({x:5,z:0}),null)
  const target={x:50,z:20}
  assert.equal(networkFor(roads,false)(target)({x:5,z:0}).points.at(-1).z,20)
  assert.equal(ride(target)({x:5,z:0}).points.at(-1).z,0)
})

import {elevation} from '../src/world/elevation.js'
test('Old Gandak has continuous road approaches, barriers and two independent rail spans',()=>{
  const config=JSON.parse(readFileSync('public/elevation.json'))
  const field=elevation(data.features,config)
  const terrainWorld=streets(data,field)
  const [road,...rail]=field.spans
  assert.equal(road.id,'way/44692422')
  assert.equal(rail.length,2)
  const sample=(t,l=0,r=1.01)=>terrainWorld.sample(...road.at(t,l),r,false,true)
  for(const s of rail)assert.equal(terrainWorld.sample(...s.at(300)),null)
  assert.equal(sample(300).y,10.04)
  for(const side of [-1,1]){
    assert.equal(sample(275,side*3.45,.24),null)
    assert.ok(sample(275,side*2.25))
    let prev
    for(let t=-12;t<=road.length+12;t+=.18){
      const q=sample(side===1?t:road.length-t)
      assert.ok(q)
      if(prev)assert.ok(Math.abs(q.y-prev.y)<.04,'step '+t)
      prev=q
    }
  }
  const before=sample(65).y
  config.bridge.ramp+=20
  assert.ok(sample(65).y<before)
  config.bridge.height+=1
  assert.equal(sample(340).y,11.04)
  const [x,z]=road.at(0),original=field.ground(x,z)
  config.points[0].height+=1
  field.rebuild()
  assert.ok(field.ground(x,z)>original+.9)
  assert.ok(Math.abs(field.ground(x,z)+.14-road.deck(0))<.001)
})

test('local bridge height edits stay local and keep the approach anchored',()=>{
  const config=JSON.parse(readFileSync('public/elevation.json'))
  const {spans:[bridge]}=elevation(data.features,config)
  const a=bridge.deck(0),b=bridge.deck(91),c=bridge.deck(300)
  const [x,z]=bridge.at(91)
  config.deckPoints.push({lon:85.18+x*.03/X,lat:25.7-z/110540,offset:.5,radius:55})
  assert.equal(bridge.deck(0),a)
  assert.ok(Math.abs(bridge.deck(91)-b-.5)<.001)
  assert.equal(bridge.deck(300),c)
})

import {bridgeTrains,chainage,railPath,services} from '../src/world/bridgeTrains.js'

test('Gandak trains run in opposite directions on separate mapped tracks and follow the ramps',()=>{
  const field=elevation(data.features,JSON.parse(readFileSync('public/elevation.json')))
  const scene=new T.Scene()
  const update=bridgeTrains(scene,field,data.features)
  const p=world.places[4]
  assert.ok(update(1,p,false))
  const starts=scene.children.map(train=>train.children[0].position.clone())
  update(0,p,false)
  assert.ok(starts[0].z>starts[1].z+30)
  for(const [i,service] of services.entries()){
    const span=field.spans[i+1],path=railPath(field,span,data.features)
    const train=scene.children[i]
    assert.equal(train.children.length,10)
    assert.ok(train.children.every(car=>car.visible))
    const direction=i===0?1:-1
    assert.ok((train.children[0].position.x-starts[i].x)*direction>15)
    assert.ok((starts[i].x-train.children.at(-1).position.x)*direction>140)
    for(const t of [-420,0,39,span.length/2,span.length-40,span.length,span.length+420]){
      const q=path(t)
      assert.ok(q&&Number.isFinite(q.y))
      if(t>=0&&t<=span.length){
        assert.ok(Math.abs(span.local(q.x,q.z)[1])<.001)
        assert.equal(q.y,span.deck(t))
      }
    }
    assert.ok(Math.abs(chainage(service,span.length,1)-service.start-direction*service.speed)<.001)
  }
  assert.equal(update(.1,{x:0,z:0},false),false)
  assert.ok(scene.children.every(train=>!train.visible))
})

import {visitHouse,housePoint} from '../src/world/villageHouse.js'

test('village house fronts the supplied panorama and leaves the lane clear',()=>{
  const pin=housePoint(2.1,1.85)
  const [x,z]=project([85.1646899,25.6953005])
  assert.ok(Math.hypot(pin.x-x,pin.z-z)<.001)
  assert.equal(world.places[11],visitHouse)
  assert.ok(world.sample(visitHouse.parking.x,visitHouse.parking.z,1,false,true)?.road)
  assert.ok(networkFor(world.roads,true)(visitHouse)(visitTailor))
  const sample=(u,v,r=.24)=>{
    const q=housePoint(u,v)
    return world.sample(q.x,q.z,r,false,r>1)
  }
  for(let u=-7;u<7;u+=.15)assert.ok(sample(u,7.85,1.01)?.road)
  for(let v=7.85;v>.46;v-=.1)assert.ok(sample(1.25,v))
  assert.equal(sample(1.25,-.1),null)
  assert.equal(sample(2.04,1.19),null)
  assert.equal(sample(-.14,1.16),null)
  // Check that every nearby footprint is outside at least one lot edge.
  const origin=housePoint(0,0),c=Math.cos(origin.yaw),s=Math.sin(origin.yaw)
  for(const home of data.homes)for(const [ring] of home.parts){
    if(Math.hypot(ring[0][0]-x,ring[0][1]-z)>30)continue
    const local=ring.map(([a,b])=>[(a-origin.x)*c-(b-origin.z)*s,(a-origin.x)*s+(b-origin.z)*c])
    assert.ok(local.every(([u])=>u< -5.08)||local.every(([u])=>u>5.08)||
      local.every(([,v])=>v< -4.88)||local.every(([,v])=>v>.18),home.id)
  }
})

test('joined houses have distinct thresholds, a crowned lane and an open path between solid walls',()=>{
  const at=(u,v,r=.24)=>{
    const q=housePoint(u,v)
    return world.sample(q.x,q.z,r,false,r>1)
  }
  assert.equal(at(1.39,.73).y,.235)
  assert.equal(at(6.2,1.6).y,.57)
  assert.equal(at(6.2,.82),null)
  assert.equal(at(6.2,2.2).y,.41)
  assert.equal(at(6.2,2.66).y,.25)
  for(let u=-17;u<16;u+=.25){
    for(const v of [6.5,7.88,9.25])assert.ok(at(u,v,1.01)?.road)
  }
  assert.ok(at(0,7.88).y>at(0,5.61).y)
  for(const u of [-6,4,10])assert.equal(at(u,11.55),null)
  for(let v=8;v<=16;v+=.1)assert.ok(at(-1.13,v))
})

test('home gate, parking, access lane and through-road form a connected route',()=>{
  const map=world
  const {x,z,parking}=visitHome
  assert.ok(map.sample(x,z,.35)?.road)
  assert.ok(map.sample(parking.x,parking.z,1.01,false,true))
  assert.ok(Math.hypot(x-parking.x,z-parking.z)<2.5)
  const at=(u,v)=>{
    const q=homePoint(u,v)
    return map.sample(q.x,q.z,.24)
  }
  assert.equal(at(front,houseConfig.bay),null)
  assert.equal(at(0,0),null)
  assert.ok(at(front-.4,houseConfig.bay).y>at(front-1,houseConfig.bay).y)
  const lane=map.roads.filter(r=>r.p['@id']==='local/home-lane')
  assert.ok(lane.length)
  for(const r of lane)for(let t=0;t<=1;t+=.025){
    assert.ok(map.sample(r.a+t*r.dx,r.b+t*r.dz,1.01,false,true)?.road)
  }
  for(const mounted of [false,true])assert.ok(networkFor(map.roads,mounted)(visitHome)(map.parking))
})

test('the lane in front of home replaces the rear road and joins the northern road',()=>{
  const lane=world.roads.filter(r=>r.p['@id']==='local/home-lane')
  assert.ok(!world.roads.some(r=>r.p['@id']==='way/997068161'))
  const last=lane.at(-1),end={x:last.a+last.dx,z:last.b+last.dz}
  const centre=homePoint(0,0)
  assert.ok(Math.abs(end.x-centre.x-24.3)<1)
  assert.ok(Math.abs(end.z-centre.z+106.6)<1)
  const north=world.roads.find(r=>r.p['@id']==='way/996849135'&&Math.hypot(r.a-end.x,r.b-end.z)<.001)
  assert.ok(north)
  const target={x:north.a+north.dx*.25,z:north.b+north.dz*.25}
  for(const mounted of [false,true]){
    const route=networkFor(world.roads,mounted)(target)(visitHome)
    assert.ok(route.length<135)
    assert.ok(route.points.some(p=>Math.hypot(p.x-end.x,p.z-end.z)<.001))
  }
})

test('adjoining village houses have staggered backs and a straight lane to the junction',()=>{
  const sample=(u,v,r=.24)=>{
    const q=housePoint(u,v)
    return world.sample(q.x,q.z,r,false,r>1)
  }
  assert.ok(!data.homes.some(h=>h.id==='25690db1-6090-44a9-8585-2bdf3c1069b6'))
  for(const [u,v] of [[9.41,2.12],[15.19,2.12],[16.3,.93]])assert.ok(sample(u,v))
  const lane=world.roads.find(r=>r.p['@id']==='local/home-lane')
  assert.ok(Math.hypot(lane.dx,lane.dz)>36)
  assert.ok(sample(-3,-25.6))
  assert.equal(sample(-3,-24.9),null)
  for(let v=-24;v<=-6;v++){
    assert.equal(sample(-3,v),null)
    if(v>=-14.65)assert.equal(sample(9,v),null)
    else assert.ok(sample(6,v))
    assert.ok(sample(9.55,v))
    assert.ok(sample(10.45,v,1.01)?.road)
  }
})

test('balcony overhang blocks the camera at the rear, leaving the long lane side clear',()=>{
  const sample=(u,v,camera)=>{
    const {x,z}=housePoint(u,v)
    return world.sample(x,z,.19,camera)
  }
  assert.ok(sample(9.55,-12,true))
  assert.ok(sample(3,-15.15,false))
  assert.equal(sample(3,-15.15,true),null)
  assert.ok(sample(3,-15.95,true))
})

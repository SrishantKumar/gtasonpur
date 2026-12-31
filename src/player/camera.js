import {visitHome} from '../world/homeSite.js'
import {inWorkshop} from '../world/tailorSite.js'
import {pointN,na,parkingN,localN,visitN} from '../world/naulakhaSite.js'
import {east,south,heading} from '../world/mandir.js'
import * as T from 'three'
import {fleet} from '../vehicles/fleet.js'
const clamp=T.MathUtils.clamp
const smooth=(x,y,k,dt)=>T.MathUtils.lerp(x,y,1-Math.exp(-k*dt))
export function navigation(camera,canvas,scene,world){
  const actor=fleet(scene), keys=new Set()
  const p={mounted:true,paused:false,stride:0,lean:0,brake:false}
  let yaw=0,orbit=0,pitch=0,drag=false,arm=4.4,steer=0,home
  const params=new URLSearchParams(location.search)
  let expanded=params.get('wide')==='1',distance=5.25,tilt=0
  const button=document.getElementById('wide')
  function wide(value){
    expanded=value
    tilt=pitch=orbit=0
    button.setAttribute('aria-pressed',String(value))
    button.querySelector('span').textContent=value?'Normal view':'Wide view'
  }
  wide(expanded)
  button.onclick=()=>{button.blur();if(!p.paused&&!p.aerial)wide(!expanded)}
  canvas.addEventListener('wheel',e=>{
    if(p.paused||p.aerial||e.ctrlKey)return
    e.preventDefault()
    if(!expanded)wide(true)
    distance=clamp(distance*Math.exp(.0014*e.deltaY*(e.deltaMode===1?16:1)),3,15)
  },{passive:false})
  function jump(dest){
    const tile=world.sample(dest.x,dest.z,.35,false,p.mounted&&!dest.onFoot)
    if(!tile)return false
    home=dest
    const mounted=p.mounted&&!dest.onFoot
    if(!mounted){
      const spot=dest.onFoot?(dest.parking??world.parking):dest
      const parked=world.sample(spot.x,spot.z,.46)
      if(!parked)return false
      Object.assign(p,{bx:spot.x,by:parked.y,bz:spot.z,ba:spot.yaw})
    }
    Object.assign(p,{x:dest.x,z:dest.z,y:tile.y,yaw:dest.yaw,speed:0,lean:0,mounted,stopping:false,road:tile.road,label:tile.label,place:dest.name})
    if(!mounted&&!dest.onFoot)stepOff()
    yaw=p.yaw;orbit=pitch=steer=tilt=0;arm=expanded?distance:4.4
    keys.clear()
    update(0)
    return true
  }
  function stepOff(){
    for(const angle of [Math.PI/2,-Math.PI/2,Math.PI,0]){
      const distance=Math.abs(angle)===Math.PI/2?(p.car?1.61:.94):(p.car?2.78:1.48)
      const x=p.bx-distance*Math.sin(p.ba+angle),z=p.bz-distance*Math.cos(p.ba+angle)
      const tile=world.sample(x,z,.24)
      if(!tile)continue
      const facing=Math.hypot(x-parkingN.x,z-parkingN.z)<3?na:Math.hypot(x-world.entrance.x,z-world.entrance.z)<2?world.entrance.yaw:p.ba
      Object.assign(p,{x,z,y:tile.y,yaw:facing,road:tile.road,mounted:false,lean:0,speed:0})
      return true
    }
    return false
  }
  function mount(){
    if(p.paused)return
    if(p.mounted){
      if(Math.abs(p.speed)>.2){p.stopping=true;return}
      p.stopping=false
      if(!stepOff())return
    }else if(Math.hypot(p.x-p.bx,p.z-p.bz)<2.5){
      Object.assign(p,{x:p.bx,z:p.bz,y:p.by,yaw:p.ba,mounted:true,speed:0})
    }else return
    keys.clear()
    orbit=pitch=steer=0
  }
  window.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||p.paused||p.aerial)return
    if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
    keys.add(e.code)
    if(e.repeat)return
    if(e.code==='KeyE')mount()
    if(e.code==='KeyC')wide(!expanded)
    if(e.code==='KeyR')jump(home)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',()=>{keys.clear();drag=false})
  canvas.onpointerdown=e=>{drag=true;canvas.setPointerCapture(e.pointerId)}
  canvas.onlostpointercapture=()=>drag=false
  canvas.onpointermove=e=>{
    if(!drag||p.paused)return
    orbit-=e.movementX*.006
    if(expanded)tilt=clamp(tilt-e.movementY*.004,-1.04,1.13)
    else pitch=clamp(pitch+e.movementY*.006,-.28,.83)
  }
  const held=(...codes)=>codes.some(k=>keys.has(k))
  function update(dt){
    if(p.paused){keys.clear();return}
    const turn=+held('KeyA','ArrowLeft')-held('KeyD','ArrowRight')
    const gas=+held('KeyW','ArrowUp')-held('KeyS','ArrowDown')
    steer=smooth(steer,turn,11,dt)
    p.brake=p.stopping||held('Space')||gas*p.speed<0
    if(p.mounted){
      const accel=p.stopping||held('Space')?24:p.brake?16:gas?8.5:3.6
      const target=p.stopping||held('Space')?0:gas>0?31:gas<0?-6:0
      p.speed+=clamp(target-p.speed,-accel*dt,accel*dt)
      p.yaw+=steer*dt*(p.speed<-.2?-1:1)*clamp(2.68-Math.abs(p.speed)*.061,.9,2.28)
      p.lean=p.car?0:smooth(p.lean,steer*clamp(p.speed/33,-.18,.36),9,dt)
    }else{
      p.speed=smooth(p.speed,gas*(held('ShiftLeft','ShiftRight')?5.6:2.6),15,dt)
      p.yaw+=steer*dt*2.65
      p.stride+=p.speed*dt*3.5
    }
    const steps=Math.max(1,Math.ceil(Math.abs(dt*p.speed)/.18))
    for(let i=0;i<steps;i++){
      const dx=-Math.sin(p.yaw)*p.speed*dt/steps,dz=-Math.cos(p.yaw)*p.speed*dt/steps
      const radius=p.mounted?(p.car?1.01:.46):.24
      // Reject side entries onto high stairs or the elevated span.
      const floor=(x,z)=>{
        const next=world.sample(x,z,radius,false,p.mounted)
        if(p.car&&p.mounted){
          for(const end of [-1.23,1.23]){
            if(!world.sample(x+Math.sin(p.yaw)*end,z+Math.cos(p.yaw)*end,.95,false,true))return null
          }
        }
        return next&&Math.abs(next.y-p.y)<.62?next:null
      }
      let tile=floor(p.x+dx,p.z+dz)
      if(tile){p.x+=dx;p.z+=dz}
      else if(!p.mounted&&(tile=floor(p.x+dx,p.z)))p.x+=dx
      else if(!p.mounted&&(tile=floor(p.x,p.z+dz)))p.z+=dz
      else{p.speed=0;break}
      p.y=tile.y;p.road=tile.road;p.label=tile.label
    }
    if(p.mounted)Object.assign(p,{bx:p.x,by:p.y,bz:p.z,ba:p.yaw})
    if(p.stopping&&Math.abs(p.speed)<=.2)mount()
    if(world.field){
      const y=d=>{
        const x=p.bx-d*Math.sin(p.ba),z=p.bz-d*Math.cos(p.ba)
        return world.field.crossing(x,z,0)?.y??world.field.ground(x,z)+.14
      }
      p.slope=clamp(Math.atan2(y(1)-y(-1),2),-.28,.28)
    }
    actor.draw(p,dt)
    if(!expanded&&!drag&&Math.abs(p.speed)>.2){orbit=smooth(orbit,0,4,dt);pitch=smooth(pitch,0,4,dt)}
    yaw=smooth(yaw,p.yaw,9,dt)
    // Look across the river without changing the bike's steering.
    const span=world.field?.spans[0]
    if(span&&held('KeyQ')){
      const [t,l]=span.local(p.x,p.z)
      if(t>=0&&t<=span.length&&Math.abs(l)<span.width/2){
        const back=Math.max(.2,Math.min(2.75,span.width/2-l-.54))
        const [x,z]=span.at(t,l+back)
        const [tx,tz]=span.at(t,l-20)
        camera.position.set(x,p.y+1.73,z)
        camera.lookAt(tx,p.y+2.01,tz)
        camera.fov=67
        camera.updateProjectionMatrix()
        actor.rider.visible=true
        p.view=Math.atan2(-span.s,span.c)
        return
      }
    }
    const a=p.view=yaw+orbit,dx=Math.sin(a),dz=Math.cos(a)
    // Eye level inside so the player and door lintels never obscure the altar.
    const u=(p.x-east)*Math.cos(heading)-(p.z-south)*Math.sin(heading)
    const v=(p.x-east)*Math.sin(heading)+(p.z-south)*Math.cos(heading)
    const [nu,nv]=localN(p.x,p.z)
    const hall=Math.abs(nu)<8.78&&nv<-16.05&&nv> -41.97
    const inside=!p.mounted&&(inWorkshop(p.x,p.z)||hall||(Math.abs(u)<4.7&&v> -4.45&&v<5.05))
    actor.rider.visible=expanded||!inside
    if(inside&&!expanded){
      camera.position.set(p.x,p.y+(p.character==="child"?1.17:1.59),p.z)
      camera.lookAt(p.x-dx,camera.position.y-.06-pitch*1.75,p.z-dz)
      camera.fov=69
      camera.updateProjectionMatrix()
      return
    }
    const approach=p.label==='Sonepur Junction · Parking'
    const range=expanded?distance:(p.mounted?(p.car?6.5:4.45):3.65)+Math.abs(p.speed)*.043
    let clear=range
    for(let d=.25;d<=range;d+=.18){
      if(!world.sample(p.x+d*dx,p.z+d*dz,.19,true)){clear=Math.max(.5,d-.22);break}
    }
    arm=Math.min(clear,smooth(arm,clear,9,dt))
    if(expanded){
      // The view tilts independently of the boom. Keep the feet and finials
      // inside the vertical field of view when looking toward the entrance.
      const height=Math.min(p.mounted?2.6:1.92,.88+arm*.35)
      camera.position.set(p.x+dx*arm,p.y+height,p.z+dz*arm)
      const [cx,cz]=localN(camera.position.x,camera.position.z)
      const facing=(dx*Math.sin(na)+dz*Math.cos(na))
      const frame=T.MathUtils.smoothstep(facing,.65,.97)*
        (1-T.MathUtils.smoothstep(Math.abs(nu),5,14))*
        (1-T.MathUtils.smoothstep(nv,16,32))*T.MathUtils.smoothstep(nv,-2,0)
      const low=-Math.atan2(height,arm)
      const high=Math.atan2(23.9-camera.position.y,Math.hypot(cx,cz+4.65))
      const aim=T.MathUtils.lerp(Math.atan2(1.1-height,arm),(high+low)*.5,frame)
      const angle=clamp(aim+tilt,-1.33,1.38)
      camera.lookAt(camera.position.x-dx,camera.position.y+Math.tan(angle),camera.position.z-dz)
      const fov=clamp(T.MathUtils.radToDeg(high-low)+11,69,100)
      camera.fov=smooth(camera.fov,T.MathUtils.lerp(70,fov,frame),10,dt)
      camera.updateProjectionMatrix()
      return
    }
    // Fit both storeys at the gate without changing the riding camera.
    const frameHome=p.mounted?0:(1-T.MathUtils.smoothstep(Math.hypot(p.x-visitHome.x,p.z-visitHome.z),1,5))*
      T.MathUtils.smoothstep(Math.cos(a-visitHome.yaw),.7,.99)
    const rise=p.mounted&&p.car?1.78+pitch*3.5:Math.abs(u)<9&&Math.abs(v)<10?Math.min(1.37,1.14+pitch*3.5):1.14+pitch*3.5+Math.max(0,3-arm)*.52
    camera.position.set(p.x+dx*arm,p.y+1.25+rise,p.z+dz*arm)
    camera.lookAt(p.x-dx*1.9,p.y+1.35-pitch*1.1+frameHome*1.25,p.z-dz*1.9)
    camera.fov=smooth(camera.fov, (approach?70:57)+frameHome*33+Math.abs(p.speed)*.25,7,dt)
    camera.updateProjectionMatrix()
  }
  const approach=expanded?{...visitN,...pointN(0,6.85)}:visitN
  jump(params.has('naulakha')?approach:world.places[0])
  return {update,jump,p,mount,select:(character,id)=>actor.select(p,character,id)}
}

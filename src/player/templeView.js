import {homePoint,visitHome} from '../world/homeSite.js'
import {nearHouse,housePoint} from '../world/villageHouse.js'
import {nearSchool,schoolPoint} from '../world/schoolSite.js'
import {nearTailor,tailorPoint} from '../world/tailorSite.js'
import {gx,gz,nearGaj} from '../world/gajGrah.js'
import {nx,nz,pointN} from '../world/naulakhaSite.js'
import {inMela,melaPoint,scale as fairScale} from '../world/melaSite.js'
import * as T from 'three'
import {east,south,heading} from '../world/mandir.js'

// Reference angles: courtyard rear, rear three-quarter, street balcony, sanctum.
const hariharnath=[
  [-.63, .61, 64, 5.6, 5.2, 33],
  [.84, .74, 65, 5.9, 4.6, 36],
  [Math.PI-.55,.49,48,8,6,36],
  [Math.PI+.35,.48,35,3,7.8,37],
  [Math.PI,-.32,10.15,15.25,5.65,77],
  [Math.PI+.9,-.07,12,15.1,3.46,65],
  [Math.PI+.39,-.25,6.95,4.1,3.76,83],
  [Math.PI,.072,4.24,-1.22,1.80,49],
  [Math.PI/2,.08,9,1.3,1.88,55],
  [Math.PI,-.335,9.7,1.18,8.54,82]
]
export function templeView(camera,p,bridge){
  // Local camera and target points. Select the nearest temple on entering V.
  const views=[
    [0,4.25,13.3,0,9.6,-4.6,74],
    [14,24,24,0,9,-6,52],
    [2,36,8,0,5,-19,59],
    [0,2.04,-7.44,0,2.94,-10.24,87],
    [-4.45,2.34,-10.75,0,4.05,-17.1,71],
    [0,2.5,-20.3,0,2.99,-32,65],
    [0,2.39,-27.34,0,2.86,-32,61],
    [2.1,2.56,-20.72,0,2.9,-9,72]
  ]
  const query=new URLSearchParams(location.search)
  const drone=[
    [170,37,157,162,12,-18,43],
    [108,92,247,275,4,-29,49],
    [25,39,103,142,8,-4,56],
    [392,107,195,370,3,-41,48]
  ]
  const fair=[[48,64,-90,0,4,0,60],[-9,22,-27,-27,17,8,57],[0,6,-46,0,9,50,63]]
  let flying=query.has('drone')
  let second=query.has('naulakha')
  const statue=[[0,3.3,-10,0,3.46,0,48],[3.6,5,-6,0,4.45,0,48],[-15,19,-16,6,2,9,60]]
  const shop=[[-7,2.3,5.3,-1.6,2.74,-.4,62],[-2,2.7,7.9,-2.3,3,-1.3,52],[.18,1.76,-.27,-.34,1.29,-2.52,82]]
  const campus=[
    [0,1.7,11.8,0,2.55,5.9,58],[-9,2,11.2,-3,2.4,5,62],
    [0,1.8,5.55,0,3.7,-3,75],[12,14,20,0,2,0,54]
  ]
  const house=[
    [1.89,3.55,10.74,1.89,4.07,0,55],
    [-6.5,1.92,6.66,2.21,3.81,.35,67],
    [8.5,2.31,8.92,4.21,4.12,.51,68],
    [12.1,2.1,8.32,0,2.9,5.44,65],
    [-2,2.06,6.24,1.56,2.51,12,68]
  ]
  const home=[
    [-16.15,2.2,-.6,-12.25,3.48,0,96],
    [-18.45,1.7,-6.5,-15,3.45,.3,80],
    [-20,21,-23,-12,2,1,54],
    [-6,52,4,-6,0,3.99,54]
  ]
  const locations={home,house,school:campus,tailor:shop,gaj:statue,mela:fair,drone,naulakha:views,mandir:hariharnath}
  const selected=Object.keys(locations).find(key=>query.has(key))||'mandir'
  let shots=locations[selected]
  let mode=Number(query.get(selected))||(shots===drone?1:0)
  if(!shots[mode-1])mode=0
  const toggle=()=>{
    if(p.paused)return
    if(!mode){
      second=Math.hypot(p.x-nx,p.z-nz)<Math.hypot(p.x-east,p.z-south)
      const [x,z]=bridge.local(p.x,p.z)
      flying=x> -90&&x<bridge.length+90&&Math.abs(z)<140
      shots=Math.hypot(p.x-visitHome.x,p.z-visitHome.z)<12?home:nearHouse(p.x,p.z)?house:nearSchool(p.x,p.z)?campus:nearTailor(p.x,p.z)?shop:nearGaj(p.x,p.z)?statue:inMela([p.x,p.z])?fair:flying?drone:second?views:hariharnath
    }
    mode=(mode+1)%(shots.length+1)
    document.body.classList.toggle('aerial',!!mode)
    p.aerial=!!mode
    if(!mode)camera.fov=57
  }
  if(mode){p.aerial=true;document.body.classList.add('aerial')}
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.ctrlKey||p.paused)return
    if(e.code==='KeyV')toggle()
    if(mode&&(e.code==='Escape'||e.code==='KeyM')){mode=shots.length;toggle()}
  },true)
  const target=new T.Vector3()
  target.userData={}
  return ()=>{
    if(!mode)return null
    if(shots===drone){
      const [a,h,b,c,y,d,fov]=drone[mode-1]
      const [x,z]=bridge.at(a,b),[tx,tz]=bridge.at(c,d)
      camera.position.set(x,h,z)
      target.set(tx,y,tz)
      camera.lookAt(target);camera.fov=fov;camera.updateProjectionMatrix()
      target.userData.drone=true
      return target
    }
    target.userData.drone=false
    if(shots!==hariharnath){
      const [u,h,v,tx,ty,tz,fov]=shots[mode-1]
      const point=shots===home?homePoint:shots===house?housePoint:shots===campus?schoolPoint:shots===shop?tailorPoint:shots===statue?(x,z)=>({x:gx+x,z:gz+z}):shots===fair?melaPoint:pointN
      const eye=point(u,v),aim=point(tx,tz)
      const scale=shots===fair?fairScale:1
      target.set(aim.x,ty*scale,aim.z)
      camera.position.set(eye.x,h*scale,eye.z)
      camera.lookAt(target);camera.fov=fov;camera.updateProjectionMatrix()
      return target
    }
    const [angle,pitch,d,z,y,fov]=shots[mode-1]
    target.set(east+z*Math.sin(heading),y,south+z*Math.cos(heading))
    camera.position.setFromSphericalCoords(d,Math.PI/2-pitch,heading+Math.PI+angle).add(target)
    camera.lookAt(target)
    camera.fov=fov;camera.updateProjectionMatrix()
    return target
  }
}

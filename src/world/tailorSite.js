import {project} from '../data/map.js'

// Shop threshold at the confirmed business pin. Local +Z faces the lane,
// perpendicular to the adjacent segment of OSM way 694292889.
export const [tx,tz]=project([85.1632345,25.695601])
export const tailorYaw=Math.PI-Math.atan2(32.0566,98.77318)
const c=Math.cos(tailorYaw),s=Math.sin(tailorYaw)
export const tailorPoint=(u,v,yaw=tailorYaw)=>({x:tx+c*u+s*v,z:tz-s*u+c*v,yaw})
export const localTailor=(x,z)=>[(x-tx)*c-(z-tz)*s,(x-tx)*s+(z-tz)*c]
export const visitTailor={name:'Sinha Ladies Tailor',...tailorPoint(0,3.15),onFoot:true,
  parking:tailorPoint(-2.15,2.4,tailorYaw+Math.PI/2)}
export const nearTailor=(x,z)=>Math.hypot(x-tx,z-tz)<22
export const tailorLot=([x,z])=>{
  const [u,v]=localTailor(x,z)
  return u>-8&&u<7&&v>-7.6&&v<1.1
}
export const tailorWalls=[
  [-4.28,-4.35,5.46,5.7],[0,-6.25,3.1,1.9],
  [-1.47,-2.65,.16,5.3],[1.47,-2.65,.16,5.3],
  [-1.08,-.08,.94,.16],[1.08,-.08,.94,.16],
  [-1.13,-2.36,.54,4.06],[1.13,-2.36,.54,4.06],
  [0,-4.95,2.9,.72],[4,-.55,4.9,.24],[-6.34,-.56,.48,.48]
]
export function tailorSurface(x,z,r,bike){
  if(!nearTailor(x,z))return
  const [u,v]=localTailor(x,z)
  for(const [a,b,w,d] of tailorWalls)
    if(Math.abs(a-u)<w/2+r&&Math.abs(b-v)<d/2+r)return null
  if(Math.abs(u)<1.55&&v<=.2&&v>=-5.3){
    if(bike)return null
    return {label:visitTailor.name,y:.17}
  }
}
export function inWorkshop(x,z){
  if(!nearTailor(x,z))return false
  const [u,v]=localTailor(x,z)
  return Math.abs(u)<1.43&&v<.5&&v> -5.3
}

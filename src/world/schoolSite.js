import {project} from '../data/map.js'

// Face the side road (way 998712819). Keep the pin in the courtyard
// and set the southwest corner back from the tailor lane.
export const [schoolX,schoolZ]=project([85.162778,25.695833])
export const schoolYaw=Math.atan2(44.172,15.006)
const c=Math.cos(schoolYaw),s=Math.sin(schoolYaw)
const ox=schoolX+5.9*c+2.5*s,oz=schoolZ-5.9*s+2.5*c
export const schoolPoint=(u,v,yaw=schoolYaw)=>({x:ox+c*u+s*v,z:oz-s*u+c*v,yaw})
const local=(x,z)=>[(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c]
export const nearSchool=(x,z)=>Math.hypot(x-schoolX,z-schoolZ)<23
export const roadV=13.562*s+12.270*c-2.5
export const visitSchool={name:'Girls High School',...schoolPoint(0,roadV),onFoot:true,
  parking:schoolPoint(-2.15,roadV-.55,schoolYaw+Math.PI/2)}
export function schoolLot([x,z]){
  const [u,v]=local(x,z)
  return Math.abs(u)<10.8&&v>=-12.2&&v<roadV-2.5
}
export const columns=[-9,-6,-3,0,3,6,9]
export function schoolSurface(x,z,r,bike){
  if(!nearSchool(x,z))return
  const [u,v]=local(x,z),a=Math.abs(u)
  if(a>10.65+r||v< -12.15-r||v>6.23+r)return
  if(bike||a>10.35-r||v< -3.1+r||(v>5.8-r&&a>.95-r))return null
  if(u>7.96-r&&v< -1.34+r)return null
  if(Math.abs(v+1.55)<.16+r&&columns.some(k=>Math.abs(k-u)<.16+r))return null
  if(Math.hypot(a-4.75,v-3.9)<.56+r||Math.abs(v+.6)<.31+r&&Math.abs(a-2)<.34+r)return null
  return {label:visitSchool.name,y:.09}
}

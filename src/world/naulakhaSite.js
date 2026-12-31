import {project} from '../data/map.js'

// User's entrance pin. Positive local Z faces the road. Bounds and offsets
// are estimates from the gate, hall footprint and aerial sequence A.
export const [nx,nz]=project([85.189315,25.688486])
export const na=Math.PI+.09
const c=Math.cos(na),s=Math.sin(na)
export const localN=(x,z)=>[(x-nx)*c-(z-nz)*s,(x-nx)*s+(z-nz)*c]
export const pointN=(u,v,yaw=na)=>({x:nx+u*c+v*s,z:nz-u*s+v*c,yaw})
export const naulakhaLot=([x,z])=>{
  const [u,v]=localN(x,z)
  return Math.abs(u)<11.7 && v<-.05 && v> -43
}
export const nameN='Naulakha Mandir'
export const parkingN=pointN(0,3.03,na-Math.PI/2-.33)
export const visitN={name:nameN,...pointN(0,1.35),onFoot:true,parking:parkingN}
export const columns=[-7.8,-3.1,3.1,7.8]
export const rows=[-17.65,-22.35,-27.05,-31.75]
export const shrines=[-5.3,0,5.3]
export const sides=[-1,1]
export const wallsN=[
  ...sides.flatMap(k=>[
    [k*3.04,-4.65,3.38,5.6],[k*8.04,k<0?-5.665:-4.65,6.62,k<0?3.57:5.6],
    [k*11.22,-25,.32,35.1],[k*10.07,-13.24,2.25,11.58],
    [k*8.4,-9.15,.62,.62],[k*8.5,-15.75,.64,.64]
  ]),
  [10.22,-23.28,1.51,7.54],[0,-42.2,22.5,.36],[0,-37.16,15.96,9.9]
]
export function naulakhaFloor(x,z,r,bike){
  if(Math.abs(x-nx)>19||Math.abs(z-nz)>45)return
  const [u,v]=localN(x,z)
  if(Math.abs(u)>11.5+r||v>-.3||v< -42.5-r)return
  const hit=(a,b,w,d)=>Math.abs(u-a)<w/2+r&&Math.abs(v-b)<d/2+r
  if(v> -3.85&&u< -4.75-r)return
  if(bike||wallsN.some(w=>hit(...w))||hit(0,-11.87,2.14,4.84)||hit(0,-18.27,1.51,1.63))return null
  for(const a of columns)for(const b of rows)if(hit(a,b,1.03,1.03))return null
  for(const a of shrines){
    if(hit(a,-31.97,3.67,1.03))return null
    for(const k of sides)if(hit(a+k*1.78,-30.4,.09,2.48)||hit(a+k*1.22,-29.16,1.19,.09))return null
  }
  let y=.16
  if(Math.abs(u)<8.45&&v<=-16.15&&v>=-41.9)y+=.15*Math.min(4,1+Math.floor((-16.15-v)/.33))
  return {y,label:nameN,road:null}
}

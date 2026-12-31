// Approximate the 2023 plan on the game's actual streets. Each row is a
// separate roadside plot [east, south, facing in degrees] in map metres.
export const sectors=[
  ['North parking','पार्किंग','parking',0x2b689d,[[423,723,169],[489,705,-10],[529,713,-10]]],
  ['Horse market','घोड़ा बाजार','horse',0x995a32,[[234,930,-3],[168,956,-177],[139,933,3],[99,939,9]]],
  ['Exhibition grounds','प्रदर्शनी','expo',0xe45531,[[548,873,-90],[520,761,90],[520,801,90],[547,913,-90],[542,957,-99],[429,942,175]]],
  ['Nakhas bazaar','नखास बाजार','market',0xc32d66,[[606,965,88],[605,856,92],[607,908,92],[632,938,-92],[629,996,-93],[603,1023,87],[627,1054,-91]]],
  ['Meena bazaar','मीना बाजार','craft',0x7730ac,[[500,1142,81],[540,995,-93],[537,1036,-93],[506,1085,87],[487,1228,82],[452,1360,72]]],
  ['Gandak visitor camp','यात्री शिविर','camp',0x107d8e,[[758,1034,114],[747,942,-66],[764,979,-66],[795,1048,-66],[678,1138,-28],[713,1157,-29]]],
  ['Cattle market','गाय बाजार','cattle',0x438348,[[326,1565,-19],[126,1487,-20],[144,1520,160],[180,1532,162],[214,1516,-14],[237,1548,159],[277,1541,-31],[289,1577,151],[346,1598,163],[381,1582,-17],[398,1615,156],[434,1631,156],[471,1647,156]]],
  ['Hariharnath food lane','भोजन बाजार','food',0xde7826,[[712,1591,154],[506,1440,-28],[546,1467,-37],[749,1606,160],[836,1518,122],[872,1528,-58],[866,1565,122],[887,1599,122]]],
  ['First aid & help','सहायता केन्द्र','help',0xb42030,[[809,1349,-78],[817,1388,-78],[773,1299,102],[792,1267,-78],[761,1245,102]]]
].map(([name,hindi,type,color,sites])=>({name,hindi,type,color,sites}))

export const grounds=sectors.flatMap(({name,hindi,type,color,sites})=>sites.map(([x,z,degrees])=>{
  const yaw=degrees*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw)
  const corners=[[-9,-5],[9,-5],[9,5],[-9,5],[-9,-5]].map(([u,v])=>[x+c*u+s*v,z-s*u+c*v])
  return {name,hindi,type,color,x,z,yaw,corners}
}))

export function clearOfFair([x,z]){
  return !grounds.some(g=>Math.abs(g.x-x)<12&&Math.abs(g.z-z)<12)
}

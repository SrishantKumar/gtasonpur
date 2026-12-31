import * as T from 'three'

// Local metres, looking from the gate. The left exit opens along negative X.
const walls=[
  [0,-4.24,8.86,.38],[4.24,0,.38,8.1],[-4.24,-1.95,.38,4.2],
  [-4.24,3.25,.38,1.6],[-2.84,4.24,3.18,.38],[2.84,4.24,3.18,.38]
]
export const pillars=[-3.87,-1.29,1.29,3.87]
export function sanctuaryFloor(x,z,r,bike){
  const near=(cx,cz,w,d)=>Math.abs(x-cx)<w/2+r&&Math.abs(z-cz)<d/2+r
  if(!near(0,1.37,9.2,11.65))return .14
  if(bike || walls.some(w=>near(...w)) || near(0,-1.87,2.94,4.52) ||
     pillars.some(px=>near(px,6.87,.59,.59)||near(px,4.56,.59,.59)))return null
  return Math.abs(x)<4.42&&z<7.16?.39:.14
}

export function sanctuary({root,box,drum,add,ball,cone,finish,photo}){
  const gold=0xf3b344,light=0xffde85,bronze=0xab6523,silver=0xd4d2c4
  finish('oxide')
  for(const [x,z,w,d] of walls){
    box(0x9f3821,x,1.77,z,w,3.28,d)
    box(0x562321,x,.32,z,w+.05,.36,d+.05)
  }
  box(0x9f3821,0,4.97,0,8.86,3.14,8.86)
  finish('roof')
  box(0x8e594f,0,.26,0,8.82,.26,8.82)
  box(0xd4baa2,0,3.36,0,8.1,.09,8.1)
  finish('brass')
  for(const s of [-1,1]){
    for(const dx of [-4.45,-4.03])box(gold,dx,1.84,1.3+1.15*s,.14,2.98,.15)
    box(gold,1.23*s,1.87,4.03,.16,3,.15)
    for(const h of [.54,.68,2.86,3.04,3.18]){
      box(bronze,-4.24,h,1.3+s*1.15,.62,.075,.22)
      box(light,s*1.23,h,4.04,.22,.075,.19)
    }
    for(const h of [.61,3.09]){
      box(bronze,0,h,-4.04,8.07,.074,.05)
      box(gold,4.04,h,0,.055,.058,8.1)
    }
  }
  for(const [y,c] of [[3.25,bronze],[3.32,gold],[3.39,light]]){
    box(c,-4.24,y,1.3,.62,.08,2.66)
    box(c,0,y,4.07,2.84,.08,.26)
  }
  box(0x795042,-4.58,.26,1.3,.34,.25,2.3)
  // Turned pillar bases, capitals, rosettes and embossed bands.
  for(const x of pillars)for(const z of [4.56,6.87]){
    for(const y of [.93,1.24,2.79,3.05]){
      ball(gold,x,y,z,.266,.154,.266)
      for(const dy of [-.117,.117])drum(light,x,y+dy,z,.237,.041)
    }
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6
      ball(light,x+.2*Math.cos(a),1.38,z+.2*Math.sin(a),.03,.123,.03)
    }
  }
  for(const x of [-2.58,0,2.58]){
    for(const s of [-1,1]){
      const cx=x+s*.919
      drum(light,x+1.23*s,3.68,7.111,.055,1.09)
      for(let k=0;k<10;k++){
        const a=k*Math.PI/5
        ball(bronze,cx+.099*Math.cos(a),3.996+.099*Math.sin(a),7.118,.05,.046,.03)
      }
      ball(light,cx,3.996,7.14,.084,.084,.044)
    }
    for(let k=0;k<=12;k++){
      const a=k*Math.PI/12
      ball(gold,x+1.16*Math.cos(a),2.96+1.16*Math.sin(a),7.125,.043)
    }
  }
  // Silver surround and recessed altar. The photo supplies the iconography.
  finish('roof')
  box(0x56332c,0,.65,-2.16,2.86,.53,2.8)
  box(0x603e35,0,1.61,-2.57,2.22,1.53,.76)
  box(0x392428,0,.56,-.6,2.82,.35,1.94)
  finish('brass')
  for(const s of [-1,1]){
    box(silver,1.26*s,.753,-.54,.32,.16,1.83)
    box(silver,0,.753,-.54+s*.83,2.22,.16,.23)
    for(const f of [-1,1]){
      drum(silver,1.1*s,.842,-.54+f*.81,.09,.19)
      ball(silver,1.1*s,.969,-.54+f*.81,.082)
    }
    for(let i=-12;i<=12;i++)ball(light,i*.084,.77,-.54+s*.945,.032,.041,.019)
  }
  photo.colorSpace=T.SRGBColorSpace
  photo.anisotropy=8
  const icon=new T.MeshStandardMaterial({map:photo,emissiveMap:photo,emissive:0xffffff,emissiveIntensity:.48,roughness:.64})
  // Pixel contours from the supplied 1080 × 1100 photograph. Build curved
  // surfaces with independent depths for the canopy, figures and lingam.
  function relief(rows,x,y,z,width,height,depth){
    const g=new T.PlaneGeometry(1,1,44,rows.length-1)
    const {position,uv}=g.attributes
    for(let j=0;j<rows.length;j++){
      const [v,left,right]=rows[j]
      for(let i=0;i<=44;i++){
        const u=left+(right-left)*i/44,k=j*45+i
        const t=(u-540)/1080
        uv.setXY(k,u/1080,1-v/1100)
        position.setXYZ(k,x+t*width,y+(rows.at(-1)[0]-v)*height,z+depth*Math.sin(Math.PI*i/44))
      }
    }
    g.computeVertexNormals()
    root.add(new T.Mesh(g,icon))
  }
  relief([[0,431,758],[47,447,745],[168,502,653],[195,420,718],[258,344,799],[312,308,829],[325,335,801]],0,2.29,-2.17,3.32,.003,.23)
  relief([[260,525,611],[285,476,680],[346,435,712],[431,422,728],[648,410,732],[685,403,737],[806,409,733]],0,.9,-2.01,3.36,.00269,.225)
  relief([[578,304,357],[617,265,390],[787,220,405],[810,245,405]],-.09,.9,-1.94,3.38,.003,.126)
  finish('enamel')
  drum(0x201915,0,1.07,-.63,.293,.72)
  ball(0x241914,0,1.42,-.63,.275,.152,.263)
  relief([[686,523,563],[763,436,635],[827,403,675],[900,385,685],[1023,377,691]],0,.75,-.55,3.63,.00289,.389)
  finish('fabric')
  const bloom=new T.IcosahedronGeometry(1,1)
  function flower(x,y,z,i,r=.041){
    add(bloom,[0xff9209,0xffbc10,0xff7103,0xffd522][i%4],x,y,z,r,r*.91,r,i,i*.6)
  }
  for(let i=0;i<32;i++){
    const a=i*2.4,r=.224*Math.sqrt(i/32)
    flower(r*Math.sin(a),1.67-.49*r,-.57+r*Math.cos(a),i,.058)
  }
  for(const s of [-1,1]){
    for(let i=0;i<34;i++)flower(s*.58,3.28-i*.07,-1.62,i)
    for(let i=0;i<19;i++){
      const a=i*.76
      flower(s*(.34+.034*i),.78+.05*Math.abs(Math.sin(a)),-.45+.32*Math.cos(a),i,.073)
      ball([0xb4bb36,0xddd554,0xa93e26][i%3],s*(.55+.043*i),1.01+.033*Math.sin(a),-1.52+.31*Math.cos(a),.093)
    }
    for(const [x,y,z] of [[1,2.39,-2.23],[.98,.94,-.92]]){
      finish('brass')
      drum(bronze,s*x,y-.045,z,.048,.083)
      ball(gold,s*x,y,z,.104,.044,.104)
      add(cone,light,s*x,y+.09,z,.029,.113,.029)
      finish('fabric')
    }
  }
  finish(null)
  const lamp=new T.PointLight(0xffddaf,5.6,5.2,2)
  lamp.position.set(0,2.86,-.34)
  root.add(lamp)
}

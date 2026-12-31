import * as T from 'three'

// Small details below the drone footage's resolution are interpretations of
// the earlier street references. No source photographs are projected on the walls.
export function market({add,box,ball,pole,drum,sign,finish}){
  let seed=5219
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const pick=items=>items[Math.floor(random()*items.length)]
  const spice=[0x9e211b,0xc52b15,0xe86416,0xf18c11,0xecaf18,0xf5cc54,0xf4debd]
  const wood=[0x52352e,0x854229,0x764134,0x493834,0x804827]
  const fabrics=[0xa72922,0xc63e24,0xd87715,0x8f2335,0xe1a641,0xb31322,0x784851]
  const tin=[0xa39d9e,0x8b8994,0x999da4,0xb7ada1]
  const brass=0xc28b38
  const flower=new T.IcosahedronGeometry(1,0)
  const fruit=new T.IcosahedronGeometry(1,1)
  function petal(x,y,z,r,color){
    add(flower,color,x,y,z,r,r*(.77+random()*.48),r,random(),random(),random())
  }
  function cable(a,b,sag,color=0x2b2423,r=.012){
    let prev=a
    for(let i=1;i<=14;i++){
      const u=i/14
      const t=a.map((n,j)=>n+(b[j]-n)*u-(j===1?sag*4*u*(1-u):0))
      pole(color,prev,t,r);prev=t
    }
  }
  function tarp(x,y,z,width,depth,color,phase){
    const g=new T.PlaneGeometry(width,depth,32,10)
    const pos=g.attributes.position
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i),v=pos.getY(i),t=.5-v/depth
      const crease=.046*Math.sin(u*15+phase+t)+.025*Math.sin(27*u-t*2)
      pos.setXYZ(i,u,-t*.48+crease*t-.18*Math.cos(Math.PI*u/width)*t-.11*Math.sin(t*3.14),-v)
    }
    g.computeVertexNormals()
    finish('fabric');add(g,color,x,y,z)
    cable([x-width/2,y-.48,z+depth/2],[x+width/2,y-.48,z+depth/2],.18,0xad9676,.019)
  }
  for(const side of [-1,1]){
    for(let i=0;i<4;i++){
      const x=side*(6.26+i*3.15),shut=(i===3&&side===1)||(i===2&&side===-1)
      const wall=pick(wood),roof=pick(tin)
      finish('roof')
      box(0xafa098,x,.24,16.06,3.12,.46,1.75)
      box(0x332826,x,1.54,15.31,2.96,2.94,.14)
      for(const dx of [-1.47,1.47]){
        box(0xc9a797,x+dx,1.54,16.03,.18,2.98,1.48)
        box(0x753329,x+dx,.42,16.09,.19,.71,1.49)
      }
      finish('tin')
      box(roof,x,3.24,17.03,3.17,.058,2.18,.134)
      for(let j=0;j<3;j++)box(0x514b4b,x-1.43+1.43*j,3.16,17.03,.052,.08,2.18,.134)
      if(shut){
        box(0x826e60,x,1.67,16.41,2.83,2.52,.08)
        for(let j=0;j<30;j++)box(0x625548,x,.49+j*.083,16.46,2.79,.016,.018)
        continue
      }
      const fabric=side===-1?[0x345580,0x7b8890,0x45609a,0x213d70][i]:[0x88848b,0x344e85,0x7a726b][i]
      tarp(x,3.22,17.45,3.14,1.85,fabric,i)
      finish('oxide')
      // Display case and uneven shelves. The public road stays unobstructed.
      box(wall,x,.73,16.46,2.73,.65,.72)
      box(0x9a5135,x,1.08,16.45,2.84,.09,.81)
      for(let j=0;j<3;j++){
        const y=1.19+j*.46
        box(wall,x,y,15.59,2.68,.054,.44)
        for(let k=0;k<12;k++){
          const h=.12+random()*.21,px=x-1.22+k*.22
          box(pick(fabrics),px,y+h*.5+.03,15.63,.183,h,.24)
          box(0xf1c474,px,y+h*.62,15.755,.14,.041,.012)
        }
      }
      // Pyramids of flowers, fruit, brass vessels and folded offerings.
      for(let j=0;j<5;j++){
        const px=x-1.057+j*.528
        finish('brass')
        drum(brass,px,1.16,16.57,.244,.08)
        if((i+j)%5===0){
          ball(brass,px,1.32,16.57,.153,.136,.153)
          drum(0xddac58,px,1.47,16.57,.097,.093)
          drum(brass,px,1.53,16.57,.125,.037)
        }else{
          finish('fabric')
          const col=pick(spice)
          for(let layer=0;layer<3;layer++){
            const n=4-layer
            for(let k=0;k<n*n;k++){
              const dx=(k%n-(n-1)*.5)*.092,dz=(Math.floor(k/n)-(n-1)*.5)*.092
              add(fruit,random()<.9?col:pick(spice),px+dx,1.23+layer*.078+random()*.023,16.57+dz,.058,.058,.059)
            }
          }
        }
      }
      for(let j=0;j<9;j++){
        const px=x+(j<5?-1.28:1.25)+(j<5?j:4-j)*.14
        const length=8+Math.floor(random()*8)
        finish('fabric')
        const col=pick(spice)
        if((i+j)%3===0){
          const shade=pick(fabrics)
          box(shade,px,2.12,16.94,.133,1.14,.046,0,random()*.32,.04)
          for(let k=0;k<6;k++)box(0xe5af53,px,1.63+k*.18,16.971,.132,.021,.018)
        }else{
          for(let k=0;k<length;k++)petal(px+.032*Math.sin(k*.45),2.78-k*.08,16.9+j*.025,.065,k%4?col:0xe5b54d)
        }
      }
      for(const dx of [-1.36,1.36]){
        pole(0x715744,[x+dx,.23,16.89],[x+dx,3.18,17.01],.03)
        pole(0x715744,[x+dx,2.1,16.93],[x+dx,2.86,18.28],.023)
      }
      for(let k=0;k<30;k++)petal(x-1.4+k*.095,2.84-.19*Math.abs(Math.sin(k*Math.PI/15)),17.15,.077,k%6<3?0xce4821:0xf8ab2b)
    }
    // Rear courtyard portals are recessed and shaded.
    finish('oxide')
    for(let j=0;j<4;j++){
      const x=side*(6.37+j*3.15)
      box(0x271e1a,x,1.52,12.94,2.45,2.73,.08)
      for(const dx of [-1.17,1.17])box(0x684239,x+dx,1.52,12.86,.131,2.8,.13)
      for(let k=0;k<11;k++)box(0x754538,x-1.05+k*.21,2.68,12.86,.058,.32,.052)
      box(0x696053,x,.19,12.68,2.64,.17,.52)
    }
    finish('tin')
    for(let k=0;k<5;k++){
      const dx=side*(4.6+k*3.13)
      pole(0x51473e,[dx,3.18,17.08],[dx,4.44,17.15],.032)
      cable([dx,4.3,17.15],[dx+side*3.13,4.28,17.15],.21)
    }
    for(let k=0;k<3;k++)cable([side*4.6,4.07+k*.17,17.15],[side*14,5.45+k*.37,27.72],.75+k*.16)
  }
  // Small cloth parasol beside the entrance, as seen in frame 85.
  const shade=new T.CylinderGeometry(.023,.84,.38,10,1,true,0,Math.PI/5)
  for(let i=0;i<10;i++){
    finish('fabric')
    add(shade,i%2?0xa45646:0xd7ae8a,5.29,2.48,17.65,1,1,1,0,i*Math.PI/5)
  }
  pole(0x51433b,[5.29,.12,16.85],[5.29,2.61,17.65],.032)
  finish(null)
}

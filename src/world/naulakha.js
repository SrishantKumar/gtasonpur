import {sculptures} from './naulakhaCarvings.js'
import * as T from 'three'
import {nx,nz,na,localN,columns,rows,shrines,sides,wallsN} from './naulakhaSite.js'

const pink=0xef5289,cyan=0x0ac8bb,berry=0x982553,blue=0x255093,green=0x6cb52b,
  yellow=0xfca823,orange=0xf76c2a,red=0xad302d,white=0xfff1df,gold=0xffca66,
  bronze=0xb67b36,cream=0xffdeb3,black=0x281d28,stone=0xbcae99,silver=0xafb7c4

// Reuse local material scans, with lighting in this site's own coordinate system.
function paint(palette,kind){
  const source=kind==='metal'?palette.brass:palette.lime
  const mat=new T.MeshStandardMaterial({envMap:source.envMap,envMapIntensity:.38,
    metalness:kind==='metal'?.49:.02,roughness:kind==='tile'?.42:source.roughness,side:T.DoubleSide})
  mat.customProgramCacheKey=()=>'naulakha-'+kind
  mat.onBeforeCompile=shader=>{
    shader.uniforms.dust={value:palette.roof.map}
    shader.uniforms.night=palette.night
    shader.vertexShader='varying vec3 site;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      site=(instanceMatrix*vec4(position,1.)).xyz;`)
    shader.fragmentShader='varying vec3 site;uniform sampler2D dust;uniform float night;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uvD=vec2(site.x+.53*site.z,site.z+site.y);
        float dirt=texture2D(dust,uvD*.26).g;
        float grain=texture2D(dust,uvD*2.45).g;
        float patina=texture2D(dust,uvD*vec2(.71,.064)).r;
        diffuseColor.rgb*=clamp(.68+.65*dirt+.4*grain+.23*patina,.66,1.18);
        diffuseColor.rgb*=.76+.24*smoothstep(.16,.73,site.y);
        ${kind==='tile'?`
          vec2 grid=site.xz/vec2(.68,.51);
          vec2 d=abs(fract(grid)-.5);
          float seam=smoothstep(.481,.5,max(d.x,d.y));
          float variation=fract(sin(dot(floor(grid),vec2(173.13,39.19)))*4381.);
          vec2 slab=site.xz+variation*7.;
          float vein=abs(sin(slab.x*2.+slab.y*3.+texture2D(dust,slab*.32).g*7.+grain*.86));
          float post=min(abs(abs(site.x)-3.1),abs(abs(site.x)-7.8));
          float row=abs(mod(site.z+20.,4.7)-2.35);
          if(site.z < -16. && site.z > -33.)diffuseColor.rgb*=.6+.4*smoothstep(.38,1.21,length(vec2(post,row)));
          diffuseColor.rgb*=.74+.26*smoothstep(0.,1.1,abs(site.z+32.));
          diffuseColor.rgb*=.91-.21*variation-.31*seam-.24*(1.-smoothstep(.0,.13,vein));
        `:''}
      `).replace('#include <opaque_fragment>',`
        float hall=smoothstep(15.,18.,-site.z);
        float inside=hall*(1.-smoothstep(5.4,6.1,site.y));
        outgoingLight+=diffuseColor.rgb*(.26*inside+(1.-night)*.22*(1.-hall));
        if(night>.5){
          float b=abs(site.x);
          float gate=(1.-smoothstep(3.5,6.5,abs(site.z+4.65)))*(1.-.72*smoothstep(4.5,6.,b));
          vec3 amber=vec3(1.,.57,.23);
          vec3 wash=mix(amber,vec3(1.,.09,.39),.5+.43*cos(site.y*2.65));
          vec3 illumination=gate*wash*(.63+.18*cos(3.1*site.y));
          illumination+=amber*hall*(.41+inside*.36+.17*cos(site.x*1.2));
          illumination+=vec3(.59,.44,.55)*exp(-.24*length(vec2(site.x,site.z+11.)));
          illumination+=amber*.52*exp(-.8*abs(b-9.));
          outgoingLight+=diffuseColor.rgb*illumination*mix(1.,.53,inside);
        }
        #include <opaque_fragment>
      `)
  }
  return mat
}

export async function naulakha(palette,homes){
  const root=new T.Group()
  root.name='Naulakha Mandir'
  root.userData.generated=true
  root.position.set(nx,0,nz);root.rotation.y=na
  const loader=new T.TextureLoader(),images={}
  await Promise.all(['gate','garuda',200,235,346,435,487,570].map(async n=>{
    const tex=await loader.loadAsync(n==='garuda'?'/materials/naulakha/garuda.png':n==='gate'?'/materials/naulakha/guardians.png':'/materials/naulakha/b'+String(n).padStart(4,'0')+'.jpg')
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
    images[n]=new T.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.36,roughness:.86})
  }))
  images.gate.userData.traceSize=[415,739]
  images.gate.emissiveIntensity=.55
  images.garuda.emissiveIntensity=.65
  images.garuda.userData.traceSize=[399,501]
  const geo={sector:new T.PlaneGeometry(1,1),box:new T.BoxGeometry(),ball:new T.SphereGeometry(1,10,7),drum:new T.CylinderGeometry(1,1,1,16),
    cone:new T.CylinderGeometry(.2,1,1,12),roof:new T.CylinderGeometry(.12,1,1,8),bead:new T.IcosahedronGeometry(1,1)}
  const face=geo.sector.attributes.position
  for(let i=0;i<face.count;i++){
    const r=face.getY(i)>0?.09:1
    face.setXYZ(i,face.getX(i)*.7654*r,face.getY(i),r*.92388)
  }
  geo.sector.computeVertexNormals()
  const mats={wall:paint(palette,'wall'),metal:paint(palette,'metal'),tile:paint(palette,'tile'),
    light:new T.MeshBasicMaterial()}
  const groups=new Map(),night=new T.Group()
  root.add(night)
  function put(type,col,x,y,z,w,h,d,rx=0,ry=0,rz=0,kind){
    kind??=(col===gold||col===bronze||col===silver)?'metal':'wall'
    const key=type+' '+kind
    if(!groups.has(key))groups.set(key,[])
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
    groups.get(key).push([m,new T.Color(col)])
  }
  const box=(...a)=>put('box',...a)
  const ball=(c,x,y,z,r,h=r,d=r,rz=0)=>put('ball',c,x,y,z,r,h,d,0,0,rz)
  const drum=(c,x,y,z,r,h)=>put('drum',c,x,y,z,r,h,r)
  const cone=(c,x,y,z,r,h)=>put('cone',c,x,y,z,r,h,r)
  const lamp=(x,y,z,p=false,r=.044)=>put('bead',new T.Color(p?0xff439b:0xffc95c).multiplyScalar(4),x,y,z,r,r,r,0,0,0,'light')
  function string(x,y,z,dx,dz,n,sag=.18){
    for(let i=0;i<=n;i++){
      const t=i/n
      lamp(x+t*dx,y-4*sag*t*(1-t),z+t*dz,i%4===0)
    }
  }
  // Project individual painted details from the supplied footage onto the reliefs.
  function panel(frame,rect,x,y,z,w,h,curve=0){
    const [u,v,a,b]=rect,g=new T.PlaneGeometry(w,h,14,6)
    const {uv,position}=g.attributes
    for(let i=0;i<uv.count;i++){
      const t=uv.getX(i)
      position.setZ(i,curve*Math.sin(Math.PI*t))
      uv.setXY(i,(u+t*(a-u))/360,1-(b-uv.getY(i)*(b-v))/640)
    }
    const mesh=new T.Mesh(g,images[frame])
    mesh.position.set(x,y,z);root.add(mesh)
  }
  function pot(x,y,z,r){
    drum(bronze,x,y,z,r,.31*r)
    ball(gold,x,y+r,z,r,r,r)
    drum(gold,x,y+1.84*r,z,.67*r,.27*r)
    cone(gold,x,y+2.36*r,z,.51*r,.94*r)
  }
  // A 49, 110 and B 15. Paired guardians flank five receding openings.
  const {guardian,garuda}=sculptures({root,images,ball,drum,box,cone,put})
  const gate=-4.65
  for(const s of sides){
    const x=s*3.04
    box(pink,x,2.56,gate,3.38,4.93,5.6)
    for(const [y,h,c] of [[.48,.62,berry],[.97,.27,gold],[1.25,.19,blue],[1.49,.17,pink],[4.84,.2,berry]]){
      box(c,x,y,gate,3.51,h,5.85)
    }
    for(const f of sides){
      const z=gate+f*2.86
      for(const [u,w,c] of [[1.5,.42,gold],[1.86,.29,berry],[2.36,.71,cyan],[2.78,.15,yellow],[3.12,.53,0x832d48],[3.7,.62,0x64253b],[4.35,.68,cyan]]){
        box(c,s*u,3.14,z,w,3.06,.28)
        box(berry,s*(u+w/2),3.14,z+f*.15,.068,3.11,.11)
        box(c===cyan?blue:pink,s*u,4.53,z+f*.18,.23,.19,.12)
      }
      box(gold,s*1.49,2.54,z,.37,4.75,.46)
      for(const y of [.92,1.04])put('drum',gold,s*3.13,y,z+f*.16,.13,3.1,.13,0,0,Math.PI/2)
      box(red,s*1.33,1.99,gate+f*1.12,.07,3.68,2.05)
    }
    for(let k=-4;k<=4;k++)box([cyan,berry,pink,blue,green][(k+5)%5],4.76*s,3.12,gate+k*.6,.17,3,.55)
  }
  for(const side of sides){
    for(const y of [1.18,2.04,2.91,3.66]){
      box(bronze,side*1.282,y,gate,.033,.061,4.28)
      for(let j=-3;j<=3;j++)ball(gold,side*1.25,y,gate+.51*j,.04)
    }
  }
  box(berry,0,4.57,gate,2.72,1.34,5.6)
  box(black,0,4.27,-1.825,2.62,.83,.08)
  for(const s of sides)box(bronze,.5*s,4.28,-1.755,.053,1.26,.05,0,0,-s*.89)
  for(const [y,c,w,h] of [[4.83,orange,9.8,.16],[4.99,berry,9.96,.14],[5.17,gold,10.26,.23],[5.49,white,10,.38],[5.72,blue,10.14,.1],[5.88,pink,9.95,.22]])box(c,0,y,gate,w,h,6.02)
  box(gold,0,4.73,-1.56,3.58,.17,.23)
  box(0x68263e,0,6.36,-1.49,3.76,.92,.32)
  for(let i=-17;i<=17;i++){
    const c=[red,green,yellow,blue,berry,cyan][(i+18)%6]
    box(c,i*.28,5.56,-1.59,.274,.155,.07)
    put('cone',c,i*.28,5.405,-1.59,.15,.18,.041,Math.PI)
  }
  function crest(x,y,z,k){
    // Nested cusps and twin inward scrolls on each raised pediment.
    for(const side of sides){
      for(let j=0;j<=12;j++){
        const a=j*.36,r=.237-.015*j
        const u=x+side*k*(.27+r*Math.cos(a-1.42))
        const v=y+k*(.12+r*Math.sin(a-1.42))
        ball(berry,u,v,z,.118*k,.116*k,.082*k)
        ball(cyan,u,v,z+.066*k,.084*k,.082*k,.054*k)
        ball(gold,u,v,z+.11*k,.03*k,.032*k,.034*k)
      }
      ball(pink,x+side*.133*k,y+.264*k,z+.04*k,.09*k,.262*k,.07*k,side*.69)
    }
    ball(berry,x,y+.088*k,z+.075*k,.185*k,.22*k,.085*k)
    ball(green,x,y+.088*k,z+.134*k,.135*k,.165*k,.065*k)
    ball(pink,x,y+.088*k,z+.186*k,.079*k,.111*k,.04*k)
    pot(x,y+.385*k,z,.079*k)
  }
  let base=5.98
  for(let tier=0;tier<5;tier++){
    const k=1-tier*.1,w=9.3*k,d=5.56*k,h=3.19-tier*.29,z=gate+d/2
    box(berry,0,base+h*.48,gate,w,h*.96,d)
    for(const side of sides){
      for(let j=0;j<6;j++){
        const x=side*(1.35+j*.55)*k
        box([pink,cyan,green,berry,cyan,pink][j],x,base+h*.5,z,.53*k,h,.17)
        box([pink,cyan,green,blue][j%4],side*w/2,base+h*.5,gate+(j-2.5)*.83*k,.2,h,.72*k)
      }
      for(let j=-2;j<=2;j++){
        const zz=gate+j*.96*k
        box(berry,side*(w/2+.12),base+h*.5,zz,.18,.94*k,.115*k)
        for(let i=0;i<3;i++)box([orange,blue,cyan][i],side*(w/2+.17),base+h*.61+i*.079*k,zz,.27,.081*k,(.34+.16*i)*k)
        ball(pink,side*(w/2+.24),base+h*.855,zz,.12*k,.28*k,.31*k)
        ball(gold,side*(w/2+.34),base+h*.855,zz,.068*k,.17*k,.17*k)
      }
      if(side===1)for(const [dy,size,col] of [[.04,1,pink],[.11,1.02,blue],[.22,1,berry],[.31,1.025,gold],[.7,1.02,berry],[.78,1.065,pink],[.86,1.03,cyan],[.96,1.09,orange]]){
        box(col,0,base+h*dy,gate,w*size,.085*h,d*size+.31)
      }
      for(const x of [2.49,4.04]){
        const xx=side*x*k
        box(berry,xx,base+.8*h,z+.17,.98*k,.49*k,.39*k)
        crest(xx,base+.835*h,z+.41,k)
        for(const dir of sides){
          box(berry,xx+dir*.5*k,base+.53*h,z+.15,.132*k,.98*k,.24)
          for(let i=0;i<3;i++)box([gold,cyan,pink][i],xx+dir*.5*k,base+.62*h+i*.07*k,z+.19,(.19+i*.06)*k,.068*k,.26)
        }
        for(const dir of sides)box(orange,xx+dir*.49*k,base+h*.51,z+.138,.062*k,h*.28,.066)
        box(berry,xx,base+h*.31,z+.226,1.22*k,.098,.18)
        ball(pink,xx,base+h*.96,z+.169,.15*k,.22*k,.15*k)
      }
    }
    box(black,0,base+h*.47,z+.235,1.27*k,1.85*k,.18)
    box(bronze,0,base+.151*h,z+.42,3.16*k,.12,.74)
    box(cream,0,base+.173*h,z+.49,3.02*k,.078,.65)
    for(const side of sides){
      const x=side*1.04*k,y=base+h*.47
      box(0x612747,x,y,z+.46,.76*k,1.98*k,.35)
      for(const dy of [-1,1])box(cream,x,y+dy*.99*k,z+.5,.844*k,.095,.51)
      for(const f of sides)drum(gold,x+f*.388*k,y,z+.663,.036*k,1.96*k)
      guardian(side,x,y,z+.68,k)
      for(let j=0;j<5;j++)lamp(x+side*.39*k,y+(j-2)*.41*k,z+.66,true)
    }
    for(const [dy,col] of [[.82,gold],[.89,berry],[.96,cyan]])box(col,0,base+h*dy,z+.39,3.18*k,h*.07,.84)
    crest(0,base+h*.936,z+.84,k*.86)
    for(let j=-6;j<=6;j++)box(j%2?berry:blue,j*.226*k,base+h*.847,z+.828,.162*k,.077*k,.08)
    for(const f of sides)string(-w*.54,base+h*.95,gate+f*d*.558,w*1.08,0,30,.12)
    for(const s of sides)string(s*w*.557,base+h*.95,gate-d*.55,0,d*1.1,16,.12)
    base+=h
  }
  // The barrel ridge has two fan-shaped end panels and five kalash.
  put('drum',blue,0,base+.49,gate,.96,5.2,1.11,0,0,Math.PI/2)
  for(let i=0;i<15;i++){
    const a=i*Math.PI/14
    const y=base+.49+.966*Math.sin(a),z=gate+1.113*Math.cos(a)
    box([cyan,berry,blue,pink][i%4],0,y,z,5.12,.081,.089,a)
    for(let j=-9;j<=9;j++)ball(i%2?pink:cyan,j*.253,y,z,.059,.059,.059)
  }
  for(let j=-2;j<=2;j++)pot(j*.927,base+1.5,gate,.31)
  for(const side of sides){
    for(const [i,c] of [cyan,blue,yellow,red,cream,gold].entries()){
      put('drum',c,side*(2.56+.046*i),base+.59,gate,.99-i*.151,.11,.99-i*.151,0,0,Math.PI/2)
    }
    for(let j=-7;j<=7;j++){
      const a=j*.236
      put('ball',side<0?0xea492b:cyan,side*2.62,base+.59+1.084*Math.cos(a),gate+1.084*Math.sin(a),.099,.235,.116,a)
    }
    box(green,side*2.58,base-.11,gate,.67,.16,2.17)
  }
  drum(bronze,-1.86,base+2.67,gate-.42,.034,3.98)
  for(let i=0;i<5;i++){
    const c=[white,0x167849,red,yellow,0x25202e][i]
    for(let j=0;j<9;j++){
      const t=j/8
      box(c,-1.93-t*.94,base+4.39-.32*i-.57*t+.075*Math.sin(6*t),gate-.42+.16*Math.sin(5*t),.137,.368,.023,0,.52*Math.cos(5*t),.05)
    }
  }
  // Open court and perimeter lodging, with a palm and narrow trees by the tower.
  box(0xd1b6a3,0,.08,-23.21,22.56,.16,38.66,0,0,0,'tile')
  box(0xd1b6a3,3.44,.08,-2.12,15.68,.16,3.52,0,0,0,'tile')
  for(const [x,z,w,d] of wallsN.slice(0,-1)){
    if(w===3.38||w===1.51)continue
    if(w<1&&d<1){
      drum(0x704125,x,3.86,z,.19,7.46)
      if(x<0&&z>-11){
        for(let j=0;j<15;j++){
          const a=j*2.4
          for(let t=0;t<=12;t++){
            const r=t*.331
            put('ball',j%2?0x568633:0x346b39,x+r*Math.sin(a),7.7+r*(1.05+j%3*.18)-.36*r*r,z+r*Math.cos(a),.32,.13,.59,Math.atan(.72*r-1.16),a)
          }
        }
      }else for(let i=0;i<18;i++)ball(i%2?0x305636:0x54803a,x+.53*Math.cos(i*2.4),3.7+i*.38,z+.57*Math.sin(i*2.4),.8,1.64,.76)
      continue
    }
    const tall=d<15,h=tall?5.94:3.42
    box(tall?(x<0?0xd78787:0xe592a0):0xec702e,x,h/2,z,w,h,d)
    box(berry,x,.44,z,w+.04,.55,d+.04)
    box(white,x,h,z,w+.18,.17,d+.18)
    if(tall)box(stone,x,h+.119,z,w,.12,d)
  }
  for(const s of sides){
    const face=s<0?-3.88:-1.85
    box(cream,s*8.03,6.21,face-.16,6.54,.44,.15)
    box(red,s*8.03,6.48,face-.16,6.65,.105,.22)
    box(0xba6557,s*8.03,3.18,face+.21,6.62,.128,.72)
    for(let i=0;i<5;i++){
      const x=s*(4.93+i*1.55)
      box(white,x,6.28,face-.16,.22,.66,.26)
      box(cream,x,6.63,face-.16,.28,.07,.33)
    }
    // The long wall behind the hall is divided by painted piers.
    for(let j=0;j<7;j++){
      const z=-19.42-j*3.65
      box(0xe67b8e,s*11.01,1.9,z,.24,3.44,.3)
      box(cream,s*11.01,3.61,z,.34,.13,.39)
      box(berry,s*11,2.87,z-1.8,.13,.12,3.63)
    }
    box(cream,s*9.99,3.51,-13.15,2.55,.14,11.67)
    box(red,s*9.02,3.74,-13.15,.21,.37,11.67)
    box(cream,s*9.02,3.96,-13.15,.26,.1,11.67)
    for(let j=0;j<9;j++){
      const z=-7.86-j*1.34
      box(0xd55730,s*8.92,2.93,z,.24,.75,.14)
      box(cream,s*8.87,2.58,z,.34,.103,.26)
    }
    for(const y of [.56,3.08,5.8])box(berry,8.04*s,y,face-.03,6.61,.16,.14)
    for(let i=0;i<3;i++){
      const x=s*(5.98+i*2.08)
      for(const y of [1.86,4.48]){
        box(white,x,y,face+.02,1.44,1.61,.17)
        box(0x3c2429,x,y,face+.13,1.27,1.41,.09)
        for(let j=-3;j<=3;j++)box(0x898181,x+j*.167,y,face+.196,.031,1.39,.055)
        box(0x9c8886,x,y,face+.195,1.31,.045,.056)
        box(berry,x,y+.86,face+.18,1.66,.091,.56)
      }
      string(x-.97,3.12,face+.19,1.94,0,10,.31)
    }
    for(let j=0;j<3;j++){
      const z=-9.1-j*3.34
      box(red,s*8.93,1.6,z,.17,2.81,1.76)
      box(black,s*8.82,1.58,z,.1,2.55,1.55)
      for(let k=-3;k<=3;k++)box(bronze,s*8.74,1.58,z+k*.19,.055,2.55,.032)
      box(orange,s*8.66,3.11,z,.98,.145,2.32)
      string(s*8.29,3.07,z-1.1,0,2.2,12)
    }
    for(let j=0;j<5;j++)string(10.93*s,3.34,-19-4.48*j,0,-4.48,17,.47)
  }
  // Keep the mapped silhouettes. Attach slab edges and balcony rails along
  // existing long facades near the gate, leaving the public lane clear.
  for(const {parts,height} of homes){
    const ring=parts[0][0]
    if(Math.hypot(ring[0][0]-nx,ring[0][1]-nz)>45)continue
    for(let i=1;i<ring.length;i++){
      const [x,z]=localN(...ring[i-1]),[u,v]=localN(...ring[i])
      const len=Math.hypot(u-x,v-z),a=Math.atan2(z-v,u-x)
      if(len<3||Math.abs(x)>24||z< -32||z>19)continue
      const floors=Math.max(1,Math.round(height/3))
      for(let j=1;j<=floors;j++){
        const y=j*height/floors
        box(0xc6ab8f,(x+u)/2,y-.08,(v+z)/2,len+.19,.16,.51,0,a)
        box(0x913e38,(x+u)/2,y-.19,(v+z)/2,len+.13,.083,.37,0,a)
        if(j===floors||len>10)continue
        for(const side of sides){
          const ox=.225*side*Math.sin(a),oz=.225*side*Math.cos(a)
          for(const h of [.48,.96])box(0x4f4740,(x+u)/2+ox,y+h,(v+z)/2+oz,len,.042,.043,0,a)
          for(let k=0;k<len;k+=.28){
            box(0x504039,x+(u-x)*k/len+ox,y+.47,z+(v-z)*k/len+oz,.033,.97,.036,0,a)
          }
        }
      }
    }
  }
  // The narrow stair against the side wall in B 271–325.
  for(let j=0;j<22;j++){
    const y=.26+j*.193,z=-19.68-j*.34
    box(orange,10.22,(y+.17)/2,z,1.51,y-.13,.34)
    box(cream,10.22,y,z,1.56,.06,.35)
    if(j%2===0)drum(silver,9.51,y+.42,z,.027,.84)
  }
  box(silver,9.51,3.11,-23.25,.065,.06,8.61,.516)
  // Frontal photograph and walkthrough B 105 and 530. Model the folded hands, feathered wings, crown and cloth
  // around the painted face. Keep the two aisles beside the enclosure open.
  const gz=-10.24
  box(orange,0,.46,gz,1.1,.58,1.12)
  box(gold,0,.82,gz,1.19,.15,1.2)
  box(green,0,.92,gz,1.2,.06,1.2)
  garuda(gz)
  for(const s of sides){
    for(let i=0;i<=15;i++)drum(blue,s*1.01,.92,-10.01-.272*i,.021,1.46)
    for(let i=0;i<6;i++)box(blue,s*1.01,.25+i*.28,-12.05,.032,.029,4.11)
  }
  box(yellow,0,.42,-12.78,1.11,.53,1.12)
  drum(bronze,0,5.51,-12.78,.138,9.95)
  for(let j=0;j<24;j++)drum(gold,0,.72+j*.405,-12.78,.16,.054)
  put('roof',bronze,0,10.55,-12.78,.83,.38,.83)
  drum(bronze,.04,4.875,gz,.037,.53)

  for(let i=0;i<32;i++)lamp(.929*Math.cos(i*.19635),5,gz+.929*Math.sin(i*.19635))
  // Marble steps, column grid and red beams of the prayer hall.
  for(let i=0;i<4;i++)box(0xe3d6bd,0,.235+i*.15,-16.315-i*.33,16.9,.15,.33,0,0,0,'tile')
  box(0xf2e5d4,0,.46,-29.69,16.9,.6,24.44,0,0,0,'tile')
  box(orange,0,3.54,-37.16,15.96,5.55,9.9)
  box(white,0,6.36,-29.26,17,.34,25.47)
  box(stone,0,6.58,-29.26,17.19,.139,25.65)
  for(const x of columns){
    box(red,x,6.12,-25,.23,.28,16.41)
    for(const z of rows){
      for(let j=0;j<4;j++)box(cream,x,.844+j*.16,z,1.06-j*.139,.16,1.06-j*.139)
      box(yellow,x,3.22,z,.52,3.78,.52)
      // Stepped mouldings and nested petals on all four faces.
      for(let i=0;i<4;i++)box(0xa69179,x,.777+i*.16,z,1.076-i*.139,.023,1.076-i*.139)
      for(const [dy,w,h,c] of [[4.71,.55,.4,cream],[4.94,.59,.074,red],[5.02,.63,.086,cyan],[5.12,.68,.12,cream],[5.22,.78,.075,gold],[5.28,.82,.06,berry],[5.48,.81,.36,white],[5.71,1.03,.11,cream],[5.81,1.11,.097,white],[5.91,1.21,.10,cream],[6.005,1.3,.09,white]])box(c,x,dy,z,w,h,w)
      for(let side=0;side<4;side++){
        const a=side*Math.PI/2,dx=Math.sin(a),dz=Math.cos(a)
        function motif(type,c,u,y,d,w,h,t,roll=0){
          put(type,c,x+u*dz+dx*d,y,z-u*dx+dz*d,w,h,t,0,a,roll)
        }
        for(let i=-2;i<=2;i++){
          motif('ball',0x913c35,i*.177,5.48,.421,.108,.216,.09,-i*.27)
          motif('ball',0xffefd4,i*.177,5.475,.442,.086,.198,.094,-i*.27)
          motif('ball',0xe99b85,i*.177,5.47,.463,.043,.156,.079,-i*.27)
          motif('ball',blue,i*.114,5.1,.336,.041,.087,.026,-i*.18)
          motif('box',bronze,i*.11,4.71,.275,.021,.342,.015)
        }
        for(const [y,c] of [[1.62,red],[3.23,blue],[4.29,0x417556]]){
          motif('box',cream,0,y,.266,.485,.493,.024)
          for(let i=0;i<8;i++){
            const b=i*Math.PI/4
            motif('ball',c,.132*Math.sin(b),y+.132*Math.cos(b),.285,.045,.091,.012,-b)
          }
          motif('ball',gold,0,y,.29,.074,.074,.025)
        }
      }
    }
  }
  for(const z of rows){
    box(red,0,6.06,z,16.72,.29,.23)
    string(-8,5.94,z,16,0,40,.32)
    if(z===rows.at(-1))continue
    for(const x of [-5.42,0,5.42]){
      drum(black,x,5.84,z-2.24,.025,.73)
      drum(black,x,5.49,z-2.24,.14,.156)
      for(let i=0;i<3;i++){
        const a=i*2.094+z
        box(0x43372e,x+.54*Math.sin(a),5.49,z-2.24+.54*Math.cos(a),.155,.041,1.04,0,a)
      }
    }
  }
  // Three shrines as recorded, including the closed folding grilles.
  for(const x of shrines){
    const w=x?1.44:2.05
    box(yellow,x,3.53,-32.16,4.79,5.55,.24)
    box(black,x,2.49,-31.99,w,3.07,.12)
    panel(x?346:200,x?[139,272,194,405]:[129,273,225,437],x,2.5,-31.912,w,2.97)
    panel(x?346:200,x?[111,161,225,272]:[99,150,265,269],x,4.73,-31.86,w+1,1.55,.064)
    for(const s of sides){
      box(cream,x+s*(w/2+.116),2.53,-31.835,.21,3.12,.32)
      for(let i=0;i<4;i++)box([bronze,cyan,cream,red][i],x+s*(w/2+.114),3.58+i*.109,-31.84,.24+i*.061,.109,.38)
      const fx=x+s*1.78
      for(let j=0;j<=3;j++)drum(silver,fx,1.31,-29.18-j*.8,.029,1.1)
      for(const y of [1.18,1.84]){
        box(silver,fx,y,-30.38,.052,.051,2.44)
        box(silver,x+1.22*s,y,-29.18,1.16,.051,.05)
      }
      drum(silver,x+.64*s,1.3,-29.18,.029,1.1)
      if(!x){
        box(0x673722,1.57*s,1.99,-31.82,.69,2.41,.52)
        panel(200,s<0?[48,310,93,428]:[265,310,309,428],s*1.57,1.99,-31.548,.58,2.2)
      }
    }
    for(let i=0;i<=11;i++)box(x?silver:orange,x-w/2+i*w/11,2.49,-31.827,.016,3.07,.019)
    for(let i=0;i<3;i++)box(cream,x,.813+i*.106,-31.54-i*.144,w,.106,.32)
    for(let j=-10;j<=10;j++)lamp(x+(w/2+.38)*Math.sin(j*.154),4.13+1.31*Math.cos(j*.154),-31.67,j%3===0)
  }
  // Small painted shrine near the steps and the relief band above the hall.
  box(yellow,0,1.68,-18.27,1.48,1.84,1.56)
  panel(235,[60,170,272,489],0,1.73,-17.47,1.47,1.84)
  put('roof',orange,0,2.99,-18.27,1.14,.79,1.14)
  pot(0,3.39,-18.27,.145)
  box(orange,0,5.9,-17.08,17.02,2.21,1.04)
  for(const y of [4.83,6.92])box(cream,0,y,-17.015,17.59,.13,1.43)
  for(const [i,x] of [-6.64,-3.32,0,3.32,6.64].entries()){
    if(i%2)panel(570,[65,367,250,450],x,5.96,-16.54,3.29,1.59)
    else panel(435,[3,318,354,461],x,5.96,-16.54,3.29,1.59)
    string(x-1.66,4.87,-16.28,3.32,0,15,.22)
    for(const side of sides){
      const u=x+side*.805
      box(0xb84229,u,7.86,-16.405,.19,1.79,.24)
      for(const y of [7.14,8.38,8.53])box(yellow,u,y,-16.348,.27,.102,.34)
      for(let j=0;j<7;j++){
        const a=j*.236
        ball(0xcd562b,x+side*.781*Math.cos(a),8.035+.671*Math.sin(a),-16.258,.151,.176,.123)
      }
    }
    box(orange,x,7.84,-17.1,1.88,1.93,1.31)
    for(let j=0;j<4;j++)box(j%2?orange:yellow,x,8.7+j*.119,-17.1,2.11-.15*j,.12,1.54-j*.092)
    panel(i===2?487:435,i===2?[117,164,216,296]:[76,144,169,240],x,7.8,-16.415,1.49,1.71,.21)
    for(let j=-2;j<=2;j++)pot(x+j*.311,9.137,-17.11,.099)
  }
  for(const x of shrines){
    let y=6.65
    for(let i=0;i<(x?3:6);i++){
      const w=(x?2.92:4.58)-i*.575
      box(yellow,x,y+.29,-36.58,w,.62,w)
      box(gold,x,y+.59,-36.58,w+.17,.13,w+.17)
      string(x-w/2,y+.598,-36.44+w/2,w,0,14,.025)
      y+=.673
    }
    put('roof',gold,x,y+.62,-36.58,1.16,1.25,1.16)
    pot(x,y+1.28,-36.58,.21)
  }
  for(const [key,items] of groups){
    const [type,kind]=key.split(' ')
    const mesh=new T.InstancedMesh(geo[type],mats[kind],items.length)
    items.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
    mesh.castShadow=mesh.receiveShadow=kind!=='light'
    const parent=kind==='light'?night:root
    parent.add(mesh)
  }
  return {root,night}
}

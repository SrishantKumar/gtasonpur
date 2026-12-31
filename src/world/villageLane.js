import * as T from 'three'

// In the houses' local frame, the centreline of way 694292889 runs at
// v=7.88. Preserve the full five metres and taper into the stock road.
const centre=7.88
export const walls=[
  // centre X, centre Z, width, depth, height, whitewash
  [-10.35,11.53,15.3,.29,2.33,false],
  [8.86,11.55,15.32,.29,1.86,true],
  [1.32,15.5,.28,7.9,1.85,true],
  [-2.85,15.12,.27,7.2,2.25,false],
]
export const laneHeight=(u,v)=>{
  const edge=Math.abs(v-centre)
  if(u< -18||u>16.5||edge>3.16)return 0
  const fade=Math.min(1,(u+18)/3,(16.5-u)/3)
  return .152+fade*(.074*Math.max(0,1-edge/2.5)+.013*Math.sin(u*.72))
}

export function villageLane(root,palette,{box,rod,part,leaf}){
  const pos=[],uv=[],indices=[]
  const bands=[-3.16,-2.51,-2.28,-1.3,0,1.3,2.28,2.51,3.16]
  for(let i=0;i<=69;i++){
    const u=-18+i*.5
    for(const [j,l] of bands.entries()){
      const k=pos.length/3,n=bands.length
      pos.push(u,laneHeight(u,centre+l),centre+l)
      uv.push(u/5,l/5)
      if(i&&j)indices.push(k-n-1,k-n,k,k-n-1,k,k-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const asphalt=new T.MeshStandardMaterial({map:palette.alley,roughness:.96})
  asphalt.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float verge=smoothstep(2.23,2.89,abs(vMapUv.y*5.)+diffuseColor.g*.67);
      diffuseColor.rgb=mix(diffuseColor.rgb*1.37+vec3(.049,.043,.036),
        vec3(.36,.255,.169)*(.67+diffuseColor.g*2.),verge);`)
  }
  const road=new T.Mesh(g,asphalt)
  road.receiveShadow=true
  root.add(road)
  // Paved forecourts, slab-covered drains and occasional open grates.
  box(0xad9881,-.75,.018,3.55,34.5,.14,2.98)
  box(0x9b876e,-.75,.018,11.41,34.5,.14,1.48)
  box(0xbca992,1.84,.016,1.41,13.73,.154,2.81)
  for(const v of [4.65,11.09]){
    box(0x39332c,-.75,.087,v,34.5,.042,.49)
    for(let i=0;i<46;i++){
      const x=-17.625+i*.75
      if(i%9===3){
        for(let j=-3;j<=3;j++)box(0x695c4c,x+.1*j,.14,v,.061,.058,.44)
      }else box(i%3?0x998d7f:0xafa190,x,.13,v,.732,.072,.452)
    }
  }
  // Paint over the bottom courses wears through in uneven patches.
  for(const [x,z,w,d,h,washed] of walls){
    const along=w>d,length=along?w:d
    const wall=new T.BoxGeometry(w,h,d)
    const mat=new T.MeshStandardMaterial({roughness:.97})
    mat.customProgramCacheKey=()=> 'brick-lane'
    mat.onBeforeCompile=shader=>{
      shader.uniforms.plaster={value:palette.roof.map}
      shader.uniforms.washed={value:washed?1:0}
      shader.vertexShader='varying vec3 masonry;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        masonry=(modelMatrix*vec4(position,1.)).xyz;`)
      shader.fragmentShader='varying vec3 masonry; uniform sampler2D plaster; uniform float washed;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 q=vec2(masonry.x+masonry.z,masonry.y);
        float noise=texture2D(plaster,q*.39).g;
        float grit=texture2D(plaster,q*2.13).g;
        vec2 tile=q/vec2(.27,.096)+grit*.055;
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 joint=abs(fract(tile)-.5);
        float seam=smoothstep(.435,.5,max(joint.x,joint.y));
        float seed=fract(sin(dot(floor(tile),vec2(73.61,83.124)))*3145.);
        vec3 brick=mix(vec3(.24,.087,.044),vec3(.49,.217,.122),seed);
        brick=mix(brick,vec3(.36,.281,.225),seam);
        float lime=washed*smoothstep(.29,.84,noise+q.y*.45+grit*.37);
        diffuseColor.rgb=mix(brick,vec3(.73,.715,.646),lime)*(.53+.75*noise+.58*grit);
        diffuseColor.rgb*=.48+.52*smoothstep(.04,.61,q.y);`)
    }
    const mesh=new T.Mesh(wall,mat)
    mesh.position.set(x,h/2,z);mesh.receiveShadow=mesh.castShadow=true
    root.add(mesh)
    box(0x776455,x,h+.044,z,w+.061,.1,d+.061)
    for(let j=.17;j<length;j+=3.7){
      box(washed?0xcac2ad:0x905845,along?x-length/2+j:x,h/2,along?z:z-length/2+j,.395,h+.15,.4)
    }
  }
  // Opposite vented outbuilding, dirt passage, trees and power lines.
  box(0x92755c,-.75,.013,15.09,3.59,.082,7.9)
  box(0x61594d,4.48,2.73,12.84,6.83,.18,3.04)
  box(0xafa48c,4.52,1.28,14.1,6.36,2.61,.24)
  for(const end of [1.42,7.62]){
    box(0xb7ad98,end,1.29,12.88,.23,2.68,2.53)
    box(0x766b5a,end,2.58,12.88,.24,.145,2.53)
  }
  box(0x272723,4.54,2.235,11.72,6.18,.72,.17)
  for(let j=0;j<=6;j++)box(0xc3bba4,1.43+j*1.03,2.24,11.57,.22,.91,.31)
  for(let i=0;i<16;i++){
    const x=-16+i*1.21,z=13.82+Math.sin(i)*.45
    if(x> -3)continue
    rod(0x5f4931,.156,x,0,z,x+.33,4.52,z)
    for(let j=0;j<7;j++){
      const a=i*17+j*2.4
      part(leaf,[0x425d29,0x64823b,0x35532d,0x7a9043][j%4],x+Math.cos(a),3.62+j*.43+Math.sin(i),z+Math.sin(a),1.41,1.55,1.39,a)
    }
  }
  for(let i=0;i<6;i++){
    const x=2.14+i*2.68
    rod(0x544735,.12,x,.02,13.8,x,3.68,13.8)
    part(leaf,i%2?0x3e5d33:0x61773a,x,4.22+Math.sin(i),13.8,1.69,2.25,1.49,i)
  }
  for(let j=0;j<6;j++)for(let i=-9;i<9;i++){
    const wire=k=>[k*1.91,6.97+.104*j-.85*Math.sin(Math.abs(k)*Math.PI/9),11.13+.061*j]
    rod(0x2c2826,.011,...wire(i),...wire(i+1))
  }
  box(0x847c70,0,3.84,11.3,.214,7.68,.224)
}

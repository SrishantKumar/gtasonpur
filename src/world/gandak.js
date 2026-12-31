import * as T from 'three'

// Local X runs west to east. Each rail alignment gets its own steelwork.
export function gandak(field,palette){
  const group=new T.Group()
  group.name='Gandak crossings'
  const cfg=field.config.bridge
  const steel=0xc5cbcf,edge=0x6b7882,dark=0x374047,stone=0xb9a58b,paint=0xca433b
  const metal=new T.MeshStandardMaterial({roughness:.74,metalness:.13})
  const masonry=new T.MeshStandardMaterial({color:paint,roughness:.95})
  // Local plaster and asphalt grain at metre scale across all instances.
  for(const mat of [metal,masonry]){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.grit={value:palette.roof.map}
      shader.vertexShader='varying vec3 bridgePos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          bridgePos=(instanceMatrix*vec4(position,1.)).xyz;
        #else
          bridgePos=position;
        #endif`)
      shader.fragmentShader='varying vec3 bridgePos;uniform sampler2D grit;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uvG=vec2(bridgePos.x+bridgePos.z*.53,bridgePos.z+bridgePos.y);
        float grain=texture2D(grit,uvG*.56).r;
        float stain=texture2D(grit,uvG*vec2(.13,.08)).g;
        diffuseColor.rgb*=clamp(.72+.54*grain+.42*stain,.65,1.31);`)
    }
  }
  const cube=new T.BoxGeometry(),column=new T.CylinderGeometry(1,1,1,20)
  for(const span of field.spans){
    const {length:L,width,deck,ramp,index}=span
    const west=cfg.westPortal,east=L-cfg.eastPortal
    const half=width/2,H=cfg.trussHeight,rail=index!==0
    const root=new T.Group(),boxes=[],piers=[]
    root.name=rail?'Gandak rail '+index:'Old Sonpur–Hajipur road'
    root.position.set(span.x,0,span.z)
    root.rotation.y=-Math.atan2(span.s,span.c)
    group.add(root)
    const obj=new T.Object3D()
    function add(list,color,x,y,z,w,h,d,a=0,b=0,c=0){
      obj.position.set(x,y,z);obj.scale.set(w,h,d)
      obj.rotation.set(a,b,c,'YXZ');obj.updateMatrix()
      list.push([obj.matrix.clone(),new T.Color(color)])
    }
    const box=(...args)=>add(boxes,...args)
    function beam(color,x,y,u,v,z,h,d=h){
      box(color,(x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y)+.018,h,d,0,0,Math.atan2(v-y,u-x))
    }
    if(!rail){
      // Sandstone river steps and painted divisions seen from the drone.
      for(let j=0;j<18;j++){
        const x=76.4+j*.8
        for(let q=0;q<27;q++){
          const z=35+2*q,y=field.bank(x,z)
          box(j%2?0x934837:0xa95845,x,(y-1)/2,z,.801,y+1,2.001)
          box(0xe1a087,x+.37,y+.005,z,.062,.016,2)
          if(q%6===0)box(0xe7c498,x,y+.022,z,.8,.04,.23)
        }
      }
      // Mooring boat is scenery outside the walkable area.
      const bx=155,bz=56
      box(0x43291e,bx,.32,bz,7.1,.59,1.9)
      for(const s of [-1,1]){
        box(0x153939,bx,.72,bz+s*.94,7.45,.44,.11)
        box(0x6a3827,bx+3.74*s,.61,bz,1.28,.4,1.66,0,0,.34*s)
        for(const k of [-1,1])box(dark,bx+1.43*s,1.51,bz+k*.84,.048,1.98,.048)
      }
      box(0x94372c,bx,2.53,bz,3.28,.15,2.2)
      for(let i=-3;i<=3;i++)box(0xb0864c,bx+i,.76,bz,.33,.122,1.85)
    }
    const n=Math.ceil(L/3)
    for(let i=0;i<n;i++){
      const x=L*i/n,u=L*(i+1)/n,y=deck(x),v=deck(u)
      beam(0x66676a,x,y-.24,u,v-.24,0,.48,width)
      for(const side of [-1,1]){
        const z=side*(half-.14)
        beam(edge,x,y-.66,u,v-.66,z,.5,.28)
        beam(i%2?0xede0c3:dark,x,y+.105,u,v+.105,z,.21,.35)
        box(dark,x,y+.67,z,.084,1.27,.085)
        for(const h of [.53,.95,1.26])beam(dark,x,y+h,u,v+h,z,.059)
        if(rail)beam(0x39383c,x,y-.07,u,v-.07,side*.838,.15,.117)
        else beam(0xe9dfc3,x,y+.014,u,v+.014,z-side*.45,.017,.097)
      }
      if(rail)for(let j=0;j<4;j++){
        const t=x+(u-x)*j/4
        box(0x443b37,t,deck(t)-.158,0,.23,.136,2.7)
      }
    }
    const spacing=Math.max(5,cfg.pierSpacing)
    for(let x=spacing;x<L-2;x+=spacing){
      const y=deck(x),top=y-1.29
      if(top<.8)continue
      box(stone,x,-.65,0,3.6,2.23,width+1.05)
      box(0x807665,x,.42,0,3.78,.24,width+1.22)
      if(rail){
        for(const s of [-1,1])add(piers,stone,x,(top-.7)/2,s*half*.55,1.02,top+.7,1.02)
      }else{
        box(0xa7785a,x,(top-.7)/2,0,2.91,top+.7,5.46)
        for(const s of [-1,1])add(piers,0xad8062,x,(top-.7)/2,s*2.73,1.455,top+.7,1.455)
        for(const h of [.77,top-.27])box(0x76513f,x,h,0,3.2,.3,8.44)
      }
      box(0x988d7c,x,top+.16,0,2.42,.46,width+.33)
    }
    if(rail){
      // The drone shows separate pitched spans above each railway line.
      const pitch=spacing*3
      for(let start=ramp;start<L-ramp-1;start+=pitch){
        const end=Math.min(start+pitch,L-ramp),y=deck(start)
        const bays=Math.max(3,Math.round((end-start)/8)),run=(end-start)/bays
        const top=i=>y+(i===0||i===bays ? .6 : 10.8)
        for(let i=0;i<bays;i++){
          const x=start+i*run,u=x+run
          for(const s of [-1,1]){
            const z=half*s
            beam(steel,x,top(i),u,top(i+1),z,.56,.43)
            beam(edge,x,y+.22,u,y+.22,z,.51,.47)
            if(i>0){
              box(steel,x,y+5.47,z,.31,10.56,.39)
              beam(steel,x,y+.38,u,top(i+1),z,.31,.28)
            }
            if(i>0&&i<bays-1)beam(steel,x,top(i),u,y+.38,z,.27,.21)
          }
          if(i>0)box(steel,x,top(i),0,.34,.34,width)
          if(i>0&&i<bays-1)box(edge,x+run/2,top(i),0,Math.hypot(width,run),.2,.22,0,(i%2?1:-1)*Math.atan2(width,run))
        }
      }
    }else{
    const count=Math.ceil((east-west)/5.9)
    for(let i=0;i<=count;i++){
      const x=west+(east-west)*i/count,y=deck(x)
      const u=west+(east-west)*(i+1)/count,v=deck(u)
      box(steel,x,y+H,0,.38,.29,width+.52)
      for(const s of [-1,1]){
        const z=s*half
        box(steel,x,y+H/2,z,.32,H,.34)
        box(edge,x,y+H/2,z+s*.176,.4,H,.047)
        for(const h of [.42,H-.43]){
          box(edge,x,y+h,z-s*.2,.57,.81,.068)
          for(const j of [-1,1])for(const k of [-1,1])box(steel,x+j*.189,y+h+k*.24,z-s*.246,.061,.067,.045)
        }
        box(steel,x,y+H-.59,z-s*.67,.21,.178,1.88,-s*.73)
        if(i===count)continue
        beam(steel,x,y+H,u,v+H,z,.36,.48)
        beam(steel,x,y+.28,u,v+H-.19,z,.235,.19)
        beam(steel,x,y+H-.19,u,v+.28,z+s*.1,.204,.16)
        box(steel,(x+u)/2,(y+v)/2+H+.11,0,Math.hypot(u-x,width,v-y),.121,.145,0,s*Math.atan2(width,u-x),Math.atan2(v-y,Math.hypot(u-x,width)))
      }
    }
    }
    if(rail){
      for(let i=0;i<=2;i++)box(0x393734,L/2,deck(L/2)+4.89+i*.24,0,L-2*ramp,.029,.026)
    }else{
      // Through arch with a clear bore matching the collision envelope.
      for(const x of [west,east]){
        const y=deck(x)
        box(0x8d4135,x,(y-2)/2,0,3.79,y+1.14,13.37)
        const shape=new T.Shape(),r=half-.18
        shape.moveTo(-6.7,0);shape.lineTo(-r,0);shape.lineTo(-r,3.3)
        shape.absarc(0,3.3,r,Math.PI,0,true)
        shape.lineTo(r,0);shape.lineTo(6.7,0);shape.lineTo(6.7,8.95);shape.lineTo(-6.7,8.95)
        shape.closePath()
        const arch=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:2,bevelThickness:.055,bevelSize:.065,bevelSegments:2}),masonry)
        arch.rotation.y=Math.PI/2;arch.position.set(x-1,y,0);arch.castShadow=arch.receiveShadow=true
        root.add(arch)
        for(const [h,w,c] of [[8.48,2.19,0x862428],[8.77,2.38,paint],[9.04,2.58,0xe4caa1],[9.22,2.36,paint]])box(c,x,y+h,0,w,.18,13.88)
        for(const s of [-1,1]){
          box(0xb43930,x,y+4.24,s*4.02,2.25,8.45,.36)
          box(0x802326,x,y+1.23,s*4.13,2.33,2.44,.63)
          box(stone,x,y-.44,s*5.1,3.26,.89,3.55)
          box(0x702624,x,y+1.63,s*5.45,2.031,2.95,1.51)
          box(0x321e1b,x,y+1.58,s*5.45,2.05,2.43,1.19)
          box(0xe2b48b,x,y+2.95,s*5.45,2.31,.124,1.56)
        }
        for(const s of [-1,1]){
          box(0x8f2c24,x,y+8.13,s*4.08,2.31,.19,1.1)
          box(0xd8543e,x,y+8.29,s*4.08,2.49,.13,1.18)
          for(let j=0;j<5;j++)box(j%2?0xffe4be:0x8d2923,x,y+.28+j*.38,s*4.07,2.37,.118,.6)
        }
        for(let i=0;i<36;i++){
          const a=Math.PI*(i+.5)/36
          box(i%2?0xb84137:0xae382f,x,y+3.3+(r+.146)*Math.sin(a),(r+.146)*Math.cos(a),2.16,.335,.21,-a)
        }
      }
    }
    for(const [geometry,items] of [[cube,boxes],[column,piers]]){
      const mesh=new T.InstancedMesh(geometry,metal,items.length)
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
      mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
    }
  }
  return group
}

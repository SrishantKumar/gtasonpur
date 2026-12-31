import * as T from 'three'

// Share the mandir's HDR panorama and scans. Project the grain in building
// metres so it stays continuous across adjacent instanced wall sections.
export function houseFinish(palette,site,lightPosition,floorHeight){
  const profiles={
    paint:[.76,0,.23], stone:[.48,0,.37], steel:[.27,.8,1.12],
    brass:[.29,.76,1.18], iron:[.34,.56,.77], tile:[.28,.04,.62],
    glass:[.13,.36,.78], lamp:[.45,0,.25]
  }
  return (kind,color=0xffffff,map=null)=>{
    const [roughness,metalness,envMapIntensity]=profiles[kind]
    const scan=kind==='paint'?palette.lime:kind==='stone'?palette.roof:null
    const mat=new T.MeshStandardMaterial({color,metalness,roughness,envMapIntensity,
      envMap:palette.brass.envMap,map:map??scan?.map??null,side:T.DoubleSide})
    if(scan){
      mat.normalMap=scan.normalMap
      mat.normalScale.setScalar(kind==='paint'?.38:.55)
      mat.roughnessMap=scan.roughnessMap
    }
    mat.customProgramCacheKey=()=>site+'-'+kind
    mat.onBeforeCompile=s=>{
      s.uniforms.evening=palette.night
      s.uniforms.houseLight={value:lightPosition}
      if(site==='home')s.uniforms.storey={value:floorHeight}
      s.vertexShader='varying vec3 houseP;\n'+s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        houseP=(instanceMatrix*vec4(position,1.)).xyz;
        ${scan?`
          vec3 axis=abs(normalize(mat3(instanceMatrix)*normal));
          vMapUv=(axis.y>.66?houseP.xz:axis.x>axis.z?houseP.zy:houseP.xy)/3.4;
          vNormalMapUv=vMapUv;
          vRoughnessMapUv=vMapUv;
        `:''}`)
      if(scan)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        float grain=texture2D(map,vMapUv).g/${kind==='paint'?'.26':'.25'};
        float streak=texture2D(map,vMapUv*vec2(2.4,.24)).g;
        diffuseColor.rgb*=clamp(.54+.34*grain+.46*streak,.62,1.24);
        diffuseColor.rgb*=.72+.28*smoothstep(.05,.84,houseP.y);`)
      s.fragmentShader='varying vec3 houseP;uniform float evening;uniform vec3 houseLight;uniform float storey;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
          if(evening>.5){
            vec3 p=houseP;
            vec3 warm=vec3(1.,.52,.19);
            ${site==='home'?`
              vec3 delta=vec3(p.xy,abs(p.z))-houseLight;
              vec3 lower=delta+vec3(0.,storey,0.);
              vec3 spill=warm*1.25/(.18+dot(delta,delta))+
                vec3(.41,.47,1.)*.82/(.28+dot(lower,lower));
            `:`
              vec3 delta=p-houseLight;
              vec3 spill=warm*(1.65/(.68+dot(delta,delta))+
                exp(-.58*distance(p,vec3(1.46,2.7,.24)))+
                exp(-.64*distance(p,vec3(6.32,3.21,1.1))));
            `}
            outgoingLight+=diffuseColor.rgb*spill;
            ${kind==='glass'?`
              float edge=min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y));
              outgoingLight+=warm*(.38+.72*smoothstep(0.,.18,edge))*(.6+.4*vUv.y);
            `:kind==='lamp'?'outgoingLight+=warm*6.;':''}
          }
          #include <opaque_fragment>`)
    }
    if(kind==='glass')mat.defines={USE_UV:''}
    return mat
  }
}

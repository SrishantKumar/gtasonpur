import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

// Poly Haven scans. Distances in metres per texture repeat, not per mesh.
const scans={
  lime:['white_plaster_02',3.8,.26,.36,.82,.0],
  oxide:['red_plaster_weathered',4.7,.19,.59,.74,.0],
  roof:['grey_plaster_03',3.25,.25,.71,.91,.0],
  paving:['terracotta_floor_tiles',4.35,.033,.74,.57,.0],
  tin:['worn_corrugated_iron',2.5,.19,.77,.72,.35],
  brass:['grey_plaster_03',1.35,.25,.28,.53,.61],
  enamel:['red_plaster_weathered',2.7,.19,.43,.75,.04],
  fabric:['white_plaster_02',1.75,.26,.43,.94,.0]
}
export async function finishes(){
  const loader=new T.TextureLoader(),cache=new Map()
  function texture(name,kind){
    const key=name+'_'+kind
    if(!cache.has(key))cache.set(key,loader.loadAsync('/materials/'+key+'.jpg').then(t=>{
      t.wrapS=t.wrapT=T.RepeatWrapping
      t.anisotropy=4
      if(kind==='diff')t.colorSpace=T.SRGBColorSpace
      return t
    }))
    return cache.get(key)
  }
  const icon=loader.loadAsync('/materials/sanctum.png')
  const env=new HDRLoader().loadAsync('/materials/venice_sunset.hdr').then(t=>{
    t.mapping=T.EquirectangularReflectionMapping;return t
  })
  const result={night:{value:0}}
  await Promise.all(Object.entries(scans).map(async ([kind,[name,repeat,level,contrast,roughness,metalness]])=>{
    const [map,normalMap,roughnessMap,envMap]=await Promise.all([texture(name,'diff'),texture(name,'nor_gl'),texture(name,'rough'),env])
    const mat=new T.MeshStandardMaterial({map,normalMap,roughnessMap,envMap,envMapIntensity:kind==='brass'?.83:.26,
      roughness,metalness,side:T.DoubleSide})
    mat.normalScale.setScalar(({brass:.13,lime:.44,paving:.53,roof:.69,enamel:.29})[kind]??.62)
    mat.customProgramCacheKey=()=>kind
    mat.onBeforeCompile=s=>{
      s.uniforms.evening=result.night
      s.uniforms.grime={value:result.oxide.map}
      s.vertexShader='attribute float useUv;varying vec3 localP;\n'+s.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        localP=(instanceMatrix*vec4(position,1.)).xyz;
        vec3 axis=abs(normalize(mat3(instanceMatrix)*normal));
        vec2 projected=axis.y>.66?localP.xz:axis.x>axis.z?localP.zy:localP.xy;
        // Curved surfaces use cylindrical or radial UVs to avoid projection seams.
        if (useUv>.5) projected=uv*vec2(3.,4.);
        vMapUv=projected/${repeat.toFixed(3)};
        vNormalMapUv=vMapUv;vRoughnessMapUv=vMapUv;`)
      s.fragmentShader='uniform float evening;uniform sampler2D grime;varying vec3 localP;\n'+s.fragmentShader
        .replace('#include <map_fragment>',`
          vec3 scan=texture2D(map,vMapUv).rgb;
          float lum=dot(scan,vec3(.25,.62,.13))/${level};
          vec2 dirtUV=vec2(localP.x+localP.z*.72,localP.z-localP.y*.81)/11.;
          float patina=texture2D(grime,dirtUV).g;
          float marks=smoothstep(.065,.235,patina);
          float wear=1.-smoothstep(.06,.45+marks*.35,localP.y);
          diffuseColor.rgb*=mix(1.,clamp(lum,.12,2.1),${contrast})*(.83+.24*marks);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.056,.038,.031),wear*.37);
          ${kind==='paving'?`
            float wet=1.-smoothstep(.087,.155,patina+.024*(lum-1.));
            diffuseColor.rgb*=mix(vec3(1.),vec3(.49,.45,.49),wet);
            vec2 edge=max(abs(localP.xz)-vec2(4.48,4.46),vec2(0.));
            float ao=smoothstep(0.,1.35,length(edge));
            diffuseColor.rgb*=mix(.36,1.,ao)*mix(.45,1.,smoothstep(0.,2.4,17.8-abs(localP.x)));
          `:''}
          ${kind==='enamel'?`
            float runoff=texture2D(grime,vec2(localP.x+localP.z,localP.y*.12)/2.25).g;
            diffuseColor.rgb*=.84+.16*smoothstep(.075,.155,runoff);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.28,.2),.31*(1.-smoothstep(.045,.105,patina)));
          `:''}
        `).replace('#include <opaque_fragment>',`
          if(evening>.5){
            vec3 q=localP;
            vec3 amber=vec3(1.,.51,.17),pink=vec3(1.,.05,.34);
            vec3 spill=vec3(0.);
            float radius=length(q.xz);
            if(q.y>6.25 && radius<5.0){
              float a=atan(q.x,q.z)*12.;
              float f=pow(abs(cos(a)),5.);
              spill+=mix(pink,amber,.5+.5*cos(a))*(.65+2.7*f);
            }
            float side=abs(q.x);
            float alley=length(vec2(side-13.7, q.y-3.1));
            float store=length(vec2(q.z-16.81,q.y-2.43));
            spill+=amber*(3.6/(1.+alley*alley))*(.62+.38*cos(q.z*1.707));
            spill+=mix(amber,pink,.12)*5./(1.+store*store)*(.7+.3*cos((side-6.26)*1.995));
            float gate=length(vec2(q.z-13.54,max(side-4.5,0.)));
            spill+=mix(amber,pink,.14+.11*cos(q.y*4.))*(1.-smoothstep(3.,6.,gate))*(.75+.55*smoothstep(3.,8.,q.y));
            float portico=length(vec3(max(side-3.3,0.),q.y-3.81,q.z-7.35));
            spill+=amber*3.1/(1.+portico*portico);
            spill+=vec3(.94,.19,.35)*exp(-.49*abs(radius-5.))*step(q.y,.5);
            outgoingLight+=diffuseColor.rgb*spill*.45;
          }
          #include <opaque_fragment>
        `).replace('#include <roughnessmap_fragment>',`
          float roughnessFactor=clamp(roughness*(.56+.56*texture2D(roughnessMap,vRoughnessMapUv).g),.24,1.);
          ${kind==='paving'?'roughnessFactor=mix(roughnessFactor,.19,wet);':''}
        `)
    }
    result[kind]=mat
  }))
  result.alley=await texture('aerial_asphalt_01','diff')
  result.icon=await icon
  return result
}

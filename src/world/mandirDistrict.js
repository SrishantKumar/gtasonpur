import {nx,nz} from './naulakhaSite.js'
import * as T from 'three'
import {east,south} from './mandir.js'

// Fade the detailed road and building finishes back to the base city outside the neighbourhood.
export function dressDistrict(layers,ground,palette){
  const cache=new Set()
  function detail(material,kind){
    if(cache.has(material))return
    cache.add(material)
    const previous=material.onBeforeCompile
    material.customProgramCacheKey=()=>kind+'-district'
    material.onBeforeCompile=(shader,renderer)=>{
      previous.call(material,shader,renderer)
      Object.assign(shader.uniforms,{
        second:{value:new T.Vector2(nx,nz)},compound:{value:new T.Vector2(east,south)},weather:{value:palette.oxide.map},
        street:{value:palette.alley},slab:{value:palette.roof.map}
      })
      shader.vertexShader='varying vec3 districtPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        districtPos=(modelMatrix*vec4(position,1.)).xyz;
      `)
      shader.fragmentShader=`
        varying vec3 districtPos;
        uniform vec2 compound,second;
        uniform sampler2D weather,street,slab;
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 offset=districtPos.xz-compound;
        float radius=min(length(offset),length(districtPos.xz-second));
        float fade=1.-smoothstep(42.,98.,radius);
        if(fade>.001){
          vec2 uvD=offset/7.;
          vec3 albedo=texture2D(street,uvD).rgb;
          float grit=clamp(dot(albedo,vec3(2.5)),.31,1.65);
          float grit2=texture2D(slab,uvD*.46).g;
          ${kind==='road'?`
            float market=1.-smoothstep(17.,35.,length(offset-vec2(21.,2.6)));
            vec3 dirt=vec3(.204,.14,.11)*grit*(.73+grit2);
            outgoingLight=mix(outgoingLight,outgoingLight*grit,mix(.68,.94,market)*fade);
            outgoingLight=mix(outgoingLight,dirt,fade*market*.84);
          `:kind==='soil'?`
            outgoingLight=mix(outgoingLight,outgoingLight*vec3(.79,.46,.74)*grit*(.62+grit2),fade);
          `:`
            bool wall=bay.x>=0.;
            vec2 plane=wall?vec2(offset.x+offset.y,districtPos.y):offset;
            float chalk=texture2D(slab,plane/4.).g;
            float stain=texture2D(weather,plane*vec2(.23,.065)).r;
            float wear=smoothstep(.16,.4,stain);
            vec3 faded=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.3,.55,.15))),wall?.19:.54);
            faded*=clamp(.32+chalk*2.12,.34,1.39)*(.57+.59*wear);
            if(!wall)faded*=.83*grit;
            else if(fract(bay.y)>.86)faded*=.64;
            outgoingLight=mix(outgoingLight,faded,fade);
          `}
        }
        #include <opaque_fragment>
      `)
    }
  }
  layers.Roads.material=layers.Roads.material.clone()
  // The network shares the base Lambert shader. Preserve its custom normals.
  layers.Roads.material.onBeforeCompile=layers.Water.material.onBeforeCompile
  // Wind ripples and subdued silty greens in the drone footage.
  const river=layers.Water.material=layers.Water.material.clone()
  const prepare=layers.Railway.material.onBeforeCompile
  river.customProgramCacheKey=()=>'river-ripples'
  river.onBeforeCompile=shader=>{
    prepare(shader)
    shader.uniforms.ripple={value:palette.roof.map}
    shader.vertexShader='varying vec2 riverXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      riverXZ=position.xz;`)
    shader.fragmentShader='varying vec2 riverXZ;uniform sampler2D ripple;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float broad=texture2D(ripple,riverXZ/110.).r;
      float wave=texture2D(ripple,riverXZ*vec2(.081,.52)+broad*.34).g;
      float streak=texture2D(ripple,riverXZ*vec2(.012,.073)).r;
      diffuseColor.rgb=mix(vec3(.075,.156,.119),vec3(.32,.431,.318),clamp(.69*broad+.59*streak,0.,1.))*(.72+.77*wave);`)
  }
  detail(layers.Roads.material,'road')
  detail(ground.material,'soil')
  for(const tile of layers.Buildings.children)if(!tile.isInstancedMesh)detail(tile.material,'building')
}

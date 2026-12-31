import * as T from 'three'
// Blend multiple noise scales to break up the flat ground without changing elevations.
export function terrain(){
  const m=new T.MeshLambertMaterial({color:'#a4ba7f'})
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec2 groundXY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n groundXY=position.xy;')
    s.fragmentShader=`
    varying vec2 groundXY;
    float random2(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float field(vec2 p){
      vec2 q=floor(p),t=smoothstep(vec2(0.),vec2(1.),fract(p));
      return mix(mix(random2(q),random2(q+vec2(1,0)),t.x),
                 mix(random2(q+vec2(0,1)),random2(q+vec2(1)),t.x),t.y);
    }
    `+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float n=.48*field(groundXY*.017)+.30*field(groundXY*.067)+.16*field(groundXY*.26)+.06*field(groundXY*1.6);
    diffuseColor.rgb*=mix(vec3(.46,.69,.54),vec3(1.47,1.16,1.15),smoothstep(.20,.81,n));`)
  }
  return m
}

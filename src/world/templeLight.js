import {visitHome} from './homeSite.js'
import {nx,nz} from './naulakhaSite.js'
import * as T from 'three'
import {east,south} from './mandir.js'

// Single render of the scene. Compare nearby view-space samples for contact shadows.
export function templeLight(renderer,scene,camera,sun,fill){
  const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1)})
  rt.texture.generateMipmaps=true
  rt.texture.minFilter=T.LinearMipmapLinearFilter
  const quadScene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const size=new T.Vector2()
  const uniforms={night:{value:0},colorTex:{value:rt.texture},depthTex:{value:rt.depthTexture},size:{value:size},
    focal:{value:1},amount:{value:1},nearFar:{value:new T.Vector2(camera.near,camera.far)}}
  const mat=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;
    void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;
    uniform sampler2D colorTex,depthTex;
    uniform vec2 size,nearFar;
    uniform float focal,amount,night;
    float linearZ(vec2 q){
      float z=texture2D(depthTex,q).r;
      return nearFar.x*nearFar.y/(nearFar.y-z*(nearFar.y-nearFar.x));
    }
    vec3 pos(vec2 q){return vec3((q-.5)*size/focal,-1.)*linearZ(q);}
    void main(){
      vec3 rgb=texture2D(colorTex,v).rgb;
      vec3 p=pos(v);
      vec3 N=normalize(cross(dFdx(p),dFdy(p)));
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      float occ=0.;
      if(p.z> -115.){
        float rad=clamp(1.55*focal/-p.z,4.,62.);
        vec2 dir=vec2(cos(noise*6.283),sin(noise*6.283));
        for(int i=0;i<16;i++){
          float f=(float(i)+.6)/16.;
          vec3 d=pos(v+dir*(1.+rad*f*f)/size)-p;
          float len=max(.001,length(d));
          occ+=max(0.,dot(d,N)/len-.09)*(1.-smoothstep(.12,1.85,len));
          dir=mat2(-.737,.676,-.676,-.737)*dir;
        }
      }
      vec3 lit=rgb*exp(-occ*.18);
      if(night>.5){
        vec3 glow=vec3(0.);
        for(int i=1;i<=5;i++){
          vec3 light=textureLod(colorTex,v,float(i)).rgb;
          glow+=max(light-.52/float(i),vec3(0.))*.24;
        }
        lit=lit/(1.+lit*.61)+glow;
      }
      // Shoulder rolloff keeps detail in the white gate and pale cornices.
      lit=lit*(1.14+lit*.24)/(1.+lit*.62);
      lit=mix(lit,vec3(dot(lit,vec3(.21,.72,.07))),.065);
      lit*=1.0-.34*dot(v-.5,v-.5);
      lit+=vec3(.004,.004,.009)+.016*(noise-.5)*sqrt(max(lit,vec3(.01)));
      gl_FragColor=vec4(mix(rgb,lit,amount),1.);
      #include <colorspace_fragment>
    }`})
  quadScene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  const warm=new T.Color('#ffdfba'),day=new T.Color('#fff2e0')
  const ambient=new T.Color('#cedbff'),sky=new T.Color('#fff9f1')
  let distant=false
  return (target,night,drone)=>{
    if(distant!==drone){
      distant=drone
      const r=drone?420:38
      Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r})
      sun.shadow.camera.updateProjectionMatrix()
      camera.far=drone?1700:680
      camera.updateProjectionMatrix()
    }
    const second=1-T.MathUtils.smoothstep(Math.hypot(target.x-nx,target.z-nz-17),37,84)
    const houses=1-T.MathUtils.smoothstep(Math.hypot(target.x-visitHome.x,target.z-visitHome.z),40,85)
    const t=Math.max(houses,second,1-T.MathUtils.smoothstep(Math.hypot(target.x-east,target.z-south),37,84))
    sun.position.set(target.x+270-570*houses,target.y+340-t*134+second*149,target.z+200+t*89-second*503-422*houses)
    sun.color.lerpColors(day,warm,t);sun.intensity=2.45+t*.95
    fill.color.lerpColors(sky,ambient,t);fill.intensity=1.32-.36*t
    sun.shadow.radius=1+1.6*t
    scene.fog.density=.0038-.00145*t
    uniforms.night.value=night?1:0
    scene.fog.color.set(night?'#111732':'#ffe9d3')
    if(night){
      sun.color.set('#a2b7ff');sun.intensity=.48
      fill.color.set('#849dff');fill.intensity=.47
      scene.fog.density=.006
    }
    if(drone)scene.fog.density=night?.003:.00155
    if(!t){renderer.render(scene,camera);return}
    renderer.getDrawingBufferSize(size)
    rt.setSize(size.x,size.y)
    uniforms.focal.value=camera.projectionMatrix.elements[5]*size.y*.5
    uniforms.amount.value=t
    renderer.setRenderTarget(rt);renderer.render(scene,camera)
    renderer.setRenderTarget(null);renderer.render(quadScene,cam)
  }
}

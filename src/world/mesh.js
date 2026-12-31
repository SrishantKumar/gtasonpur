import * as T from 'three'

// One indexed mesh per material and tile. UVs on walls count window bays and floors.
export class Batch {
  positions=[]; colors=[]; indices=[]; uvs=[]
  vertex([x,z],y,c,u=-1,v=-1){
    this.positions.push(x,y,z)
    this.colors.push(c.r,c.g,c.b)
    this.uvs.push(u,v)
  }
  quad(a,b,c,d,color,w=-1,h=-1){
    const i=this.positions.length/3
    this.vertex(a,a[2]??0,color,w<0?-1:0,0)
    this.vertex(b,b[2]??0,color,w,0)
    this.vertex(c,c[2]??0,color,w,h)
    this.vertex(d,d[2]??0,color,w<0?-1:0,h)
    this.indices.push(i,i+1,i+2,i,i+2,i+3)
  }
  fill(rings,y,color){
    const vectors=rings.map(r=>r.map(([x,z])=>new T.Vector2(x,z)))
    const triangles=T.ShapeUtils.triangulateShape(vectors[0],vectors.slice(1))
    const i=this.positions.length/3
    for(const ring of vectors)for(const v of ring)this.vertex([v.x,v.y],y,color)
    for(const [a,b,c] of triangles)this.indices.push(i+a,i+b,i+c)
  }
  mesh(material){
    const g=new T.BufferGeometry()
    for(const [key,arr,n] of [['position',this.positions,3],['color',this.colors,3],['uv',this.uvs,2]])
      g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
    g.setIndex(this.indices)
    const up=new Float32Array(this.positions.length)
    for(let i=1;i<up.length;i+=3)up[i]=1
    g.setAttribute('normal',new T.BufferAttribute(up,3))
    const mesh=new T.Mesh(g,material)
    mesh.receiveShadow=true
    return mesh
  }
}
export function material(facade=false){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  // Directional shading is baked into wall colors. Use upward normals for sunlight.
  mat.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;')
    if(facade){
      s.vertexShader='varying vec2 bay;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bay=uv;')
      s.fragmentShader='varying vec2 bay;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        if(bay.x>=0.){
          vec2 p=fract(bay);
          bool door=bay.y<1. && bay.x<1.;
          float dx=abs(p.x-.5);
          if(p.y>.91) diffuseColor.rgb*=.78;
          if(dx<.245 && p.y<.78 && (door||p.y>.28)){
            diffuseColor.rgb*=.60;
            if(dx<.206 && p.y<.73 && (door||p.y>.33)){
              diffuseColor.rgb=door?vec3(.17,.083,.046):vec3(.046,.116,.15);
              if(!door && (dx<.018||abs(p.y-.58)<.02)) diffuseColor.rgb+=.21;
            }
          }
          diffuseColor.rgb*=.72+.28*min(1.,bay.y);
        }`)
    }
  }
  mat.customProgramCacheKey=()=>String(facade)
  return mat
}

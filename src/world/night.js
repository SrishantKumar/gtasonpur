import * as T from 'three'

// All fixtures use the mandir's local coordinates. Batch by shape, not by lamp.
export function festival(root){
  const group=new T.Group()
  root.add(group)
  const cords=[],bulbs=[],up=new T.Vector3(0,1,0)
  const rose=new T.Color('#ff32a0').multiplyScalar(5),gold=new T.Color('#ffb438').multiplyScalar(4)
  const warm=new T.Color('#ffdb91').multiplyScalar(4)
  function line(a,b,c,r=.027){
    const v=new T.Vector3(...b).sub(new T.Vector3(...a))
    cords.push([new T.Matrix4().compose(new T.Vector3(...a).addScaledVector(v,.5),
      new T.Quaternion().setFromUnitVectors(up,v.clone().normalize()),new T.Vector3(r,v.length()+.018,r)),c])
  }
  function bulb(x,y,z,c,r=.045){
    bulbs.push([new T.Matrix4().makeScale(r,r,r).setPosition(x,y,z),c])
  }
  function swag(x,y,z,dx,dz,n,sag){
    for(let i=0;i<=n;i++){
      const t=i/n
      bulb(x+t*dx,y-sag*4*t*(1-t),z+t*dz,i%4===0?rose:warm)
    }
  }
  for(let j=0;j<24;j++){
    const a=Math.PI*j/12
    const pt=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)]
    const c=j%2?rose:gold
    line(pt(.44,14.91),pt(4.61,9.97),c,.036)
    line(pt(4.61,9.97),pt(4.46,6.55),c,.035)
    for(let k=0;k<10;k++)bulb(...pt(4.59-.013*k,9.94-.343*k),c,.043)
  }
  for(let j=0;j<6;j++)swag(-13.8+4.6*j,3.52,-12.95,4.6,0,16,.5)
  for(let j=-2;j<=2;j++)swag(j*1.65-.825,5.03,7.51,1.65,0,12,.3)
  for(const z of [10.59,16.48]){
    line([-4.5,6.29,z],[4.5,6.29,z],warm)
    for(let i=-2;i<=2;i++)swag(i*1.68-.84,5.94,z,1.68,0,10,.42)
  }
  for(const s of [-1,1]){
    for(const z of [10.59,16.48]){
      line([4.26*s,.2,z],[4.26*s,6.27,z],gold)
    }
    for(let i=-4;i<4;i++){
      swag(s*13.93,3.56,i*3.68,0,3.68,17,.49)
      bulb(s*13.93,3.15,i*3.68,warm,.117)
    }
    for(let j=0;j<4;j++){
      const x=s*(6.26+3.15*j)
      swag(x-1.56,2.94,17.53,3.12,0,18,.34)
      bulb(x,2.49,16.68,warm,.107)
      swag(x-1.56,3.42,12.76,3.12,0,12,.49)
    }
    for(let j=0;j<3;j++){
      const x=s*(1.24+j*1.37)
      for(let k=0;k<8;k++)bulb(x,6.29-.146*k,4.84,k%2?rose:warm,.03)
    }
  }
  for(let j=0;j<8;j++){
    const y=9.37+j*.625,r=2.77-j*.276
    for(let i=0;i<52;i++){
      const a=i*Math.PI/26
      bulb(r*Math.cos(a),y,13.54+r*Math.sin(a),j%3?gold:rose,.053)
    }
  }
  for(const x of [-2.58,0,2.58])bulb(x,4.14,7.28,warm,.096)
  for(const [geometry,parts] of [[new T.CylinderGeometry(1,1,1,7),cords],[new T.IcosahedronGeometry(1,1),bulbs]]){
    const mesh=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),parts.length)
    parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    group.add(mesh)
  }
  return group
}

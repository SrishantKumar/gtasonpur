import {gandak} from './gandak.js'

// Keep the original heights so repeated edits never accumulate displacement.
export function relief(scene,field,ground,layers,site,palette){
  const updates=[]
  for(const layer of ['Roads','Railway','Buildings','Placeholders','Trees']){
    layers[layer].traverse(obj=>{
      if(!obj.isMesh)return
      const inst=obj.isInstancedMesh
      const attr=inst?obj.instanceMatrix:obj.geometry.attributes.position
      const stride=attr.itemSize,offset=inst?12:0,a=attr.array
      const base=new Float32Array(attr.count)
      for(let i=0;i<base.length;i++)base[i]=a[i*stride+offset+1]
      updates.push(()=>{
        for(let i=0;i<base.length;i++){
          const k=i*stride+offset
          a[k+1]=base[i]+field.ground(a[k],a[k+2])
        }
        attr.needsUpdate=true
        if(inst)obj.computeBoundingSphere()
        else obj.geometry.computeBoundingSphere()
      })
    })
  }
  let bridge
  return ()=>{
    const pos=ground.geometry.attributes.position
    for(let i=0;i<pos.count;i++)pos.setZ(i,field.water[i]?-field.config.bedDepth:field.terrain[i])
    // Collapse uniform 16-cell tiles to two triangles, retaining the
    // full grid near elevation edits, embankments and shoreline changes.
    const indices=[],stride=field.cols+1
    function quad(k,n){
      const b=k+stride*n
      indices.push(k,b,k+n,b,b+n,k+n)
    }
    for(let j=0;j<field.rows;j+=16)for(let i=0;i<field.cols;i+=16){
      const start=j*stride+i,n=Math.min(16,field.cols-i,field.rows-j)
      const y=pos.getZ(start)
      let flat=true
      for(let v=0;v<=n&&flat;v++)for(let u=0;u<=n;u++){
        if(pos.getZ(start+v*stride+u)!==y){flat=false;break}
      }
      if(flat&&n===16)quad(start,n)
      else for(let v=0;v<Math.min(16,field.rows-j);v++)for(let u=0;u<Math.min(16,field.cols-i);u++)quad(start+v*stride+u,1)
    }
    const index=ground.geometry.index
    index.array.set(indices)
    index.needsUpdate=true
    ground.geometry.setDrawRange(0,indices.length)
    pos.needsUpdate=true
    index.count=indices.length
    ground.geometry.computeVertexNormals()
    ground.geometry.computeBoundingSphere()
    for(const apply of updates)apply()
    for(const obj of [site.root,layers.Mandir,layers.Station,layers.Mela,layers.GajGrah,layers.Tailor,layers.School,layers.VillageHouse,layers.Home])obj.position.y=field.ground(obj.position.x,obj.position.z)
    for(const stand of layers.Markets.children)stand.position.y=field.ground(stand.position.x,stand.position.z)
    if(bridge){
      scene.remove(bridge)
      const resources=new Set()
      bridge.traverse(o=>{
        if(o.isMesh){resources.add(o.geometry);resources.add(o.material)}
        if(o.isInstancedMesh)o.dispose()
      })
      resources.forEach(r=>r.dispose())
    }
    bridge=gandak(field,palette)
    scene.add(bridge)
  }
}

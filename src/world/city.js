import * as T from 'three'
import {Batch,material} from './mesh.js'
import {hash} from '../data/map.js'
const walls=['#edc89b','#fce5bc','#f6d4be','#b8d4d0','#efb198','#f3ecd5','#f9d884','#ddd1b9','#efd9c9']
const roofs=['#cf8a65','#e8ceb0','#d6c1a7','#e3b995','#aab9be','#e6dad0','#cb7862','#f5e2c2','#94b4b6']
function draw(batch,home){
  const {height:h,id,parts}=home
  const wall=new T.Color(walls[Math.floor(hash(id+'w')*walls.length)])
  // Estimated paint from the Naulakha aerial, keyed to mapped neighbours.
  if(id.startsWith('d986e921'))wall.set(0xffc52f)
  if(id.startsWith('1b50dab5'))wall.set(0xe9a580)
  const roof=new T.Color(roofs[Math.floor(hash('r'+id)*roofs.length)])
  const trim=roof.clone().lerp(new T.Color('#fff1d3'),.45)
  for(const rings of parts){
    batch.fill(rings,h,roof)
    for(const ring of rings){
      const sign=T.ShapeUtils.isClockWise(ring.map(([x,z])=>new T.Vector2(x,z)))?1:-1
      for(let i=1;i<ring.length;i++){
        const [x,z]=ring[i-1],[u,v]=ring[i]
        const dx=u-x,dz=v-z,d=Math.hypot(dx,dz)
        if(d<.001)continue
        const shade=.72+sign*(dz*.23+dx*.13)/d
        const face=wall.clone().multiplyScalar(shade)
        batch.quad([x,z],[u,v],[u,v,h-.19],[x,z,h-.19],face,
          d<1.65?-1:Math.max(1,Math.round(d/3)),Math.max(1,Math.round(h/3)))
        batch.quad([x,z,h-.19],[u,v,h-.19],[u,v,h+.24],[x,z,h+.24],trim)
      }
    }
  }
}
// Keep instances in spatial batches so a street-level view can cull distant districts.
function tileInstances(group,source){
  const byTile=new Map(),matrix=new T.Matrix4(),color=new T.Color()
  for(let i=0;i<source.count;i++){
    source.getMatrixAt(i,matrix)
    const key=1000*Math.floor(matrix.elements[12]/250)+Math.floor(matrix.elements[14]/250)
    if(!byTile.has(key))byTile.set(key,[])
    byTile.get(key).push(i)
  }
  for(const indices of byTile.values()){
    const tile=new T.InstancedMesh(source.geometry,source.material,indices.length)
    indices.forEach((i,k)=>{
      source.getMatrixAt(i,matrix);tile.setMatrixAt(k,matrix)
      if(source.instanceColor){source.getColorAt(i,color);tile.setColorAt(k,color)}
    })
    tile.castShadow=source.castShadow;tile.receiveShadow=source.receiveShadow
    tile.computeBoundingSphere()
    group.add(tile)
  }
}
export function city(homes,trees,fixtures){
  const layers={Buildings:new T.Group(),Placeholders:new T.Group(),Trees:new T.Group()}
  const tiles=new Map(),mat=material(true)
  for(const home of homes){
    const [x,z]=home.parts[0][0][0]
    const key=home.generated?'generated':[Math.floor(x/250),Math.floor(z/250)].join(',')
    if(!tiles.has(key))tiles.set(key,[])
    tiles.get(key).push(home)
  }
  for(const [key,list] of tiles){
    const b=new Batch()
    for(const home of list)draw(b,home)
    const mesh=b.mesh(mat)
    mesh.castShadow=true
    layers[key==='generated'?'Placeholders':'Buildings'].add(mesh)
  }
  // Decorative instances are independent of mapped features.
  const leaves=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshLambertMaterial({flatShading:true}),trees.length)
  const stems=new T.InstancedMesh(new T.CylinderGeometry(.17,.27,4,5),new T.MeshLambertMaterial({color:0x77583e}),trees.length)
  const o=new T.Object3D()
  trees.forEach(([x,z],i)=>{
    const r=hash('tree'+i)
    o.position.set(x,2,z);o.scale.setScalar(1);o.updateMatrix();stems.setMatrixAt(i,o.matrix)
    o.position.y=3.4+2*r;o.rotation.y=6*r;o.scale.set(1.6+r,2+2*r,1.6+r);o.updateMatrix()
    leaves.setMatrixAt(i,o.matrix)
    leaves.setColorAt(i,new T.Color(['#57804d','#779447','#43755a','#96ac52'][i%4]))
  })
  leaves.castShadow=true
  tileInstances(layers.Trees,leaves);tileInstances(layers.Trees,stems)
  // The generated tank and stair enclosure positions fit within eroded roof polygons.
  const heights=new Map(homes.map(h=>[h.id,h.height]))
  for(const [geometry,color,height] of [
    [new T.BoxGeometry(2.3,1.65,2.3),0xe0c5a0,0.82],
    [new T.BoxGeometry(2.46,.16,2.46),0xffebcd,1.7],
    [new T.CylinderGeometry(.59,.64,1.05,12),0x374553,2.27],
    [new T.CylinderGeometry(.46,.46,.12,12),0x242d36,2.84]
  ]){
    const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial({color}),fixtures.length)
    fixtures.forEach(([id,x,z],i)=>mesh.setMatrixAt(i,new T.Matrix4().makeTranslation(x,heights.get(id)+height,z)))
    mesh.castShadow=true;mesh.receiveShadow=true
    tileInstances(layers.Buildings,mesh)
  }
  return layers
}

import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {X,Z,parts,project,roadWidth,height} from '../src/data/map.js'
import {Batch} from '../src/world/mesh.js'
import {ribbon} from '../src/world/network.js'
const data=JSON.parse(readFileSync('public/sonepur.geojson'))
test('projection and all supplied road centerlines match the export',()=>{
  assert.deepEqual(project([85.18,25.7]),[0,0])
  const roads=data.features.filter(f=>f.properties.highway)
  assert.equal(roads.length,1046)
  let segments=0
  for(const f of roads){
    const line=parts(f.geometry)[0][0],w=roadWidth(f.properties.highway)
    for(let i=1;i<line.length;i++){
      const pair=line.slice(i-1,i+1), b=new Batch()
      ribbon(b,pair,w,.14,'#555')
      const p=b.positions
      if(!p.length){
        assert.ok(pair.every(([x,z])=>Math.abs(x)>X||Math.abs(z)>Z)||pair[0].every((v,k)=>v===pair[1][k]))
        continue
      }
      for(const [a,c,j] of [[0,3,i-1],[6,9,i]]){
        const [lon,lat]=f.geometry.coordinates[j]
        assert.ok(Math.abs((p[a]+p[c])/2-(lon-85.18)*111320*Math.cos(25.7*Math.PI/180))<1e-6)
        assert.ok(Math.abs((p[a+2]+p[c+2])/2-(25.7-lat)*110540)<1e-6)
        assert.ok(Math.abs(Math.hypot(p[a]-p[c],p[a+2]-p[c+2])-w)<1e-6)
      }
      segments++
    }
  }
  console.log('Checked road segments',segments)
})
test('triangulation excludes holes and handles multipolygons',()=>{
  const ring=(x,d)=>[[x,x],[x+d,x],[x+d,x+d],[x,x+d],[x,x]]
  const b=new Batch()
  b.fill([ring(0,10),ring(2,3)],1,{r:1,g:1,b:1})
  let area=0
  for(let i=0;i<b.indices.length;i+=3){
    const [[a,c],[d,e],[f,g]]=b.indices.slice(i,i+3).map(k=>[b.positions[3*k],b.positions[3*k+2]])
    area+=Math.abs((d-a)*(g-c)-(e-c)*(f-a))/2
  }
  assert.equal(area,91)
  assert.deepEqual(parts({type:'MultiPolygon',coordinates:[[ring(0,10),ring(2,3)],[ring(12,1)]]}).map(p=>p.length),[2,1])
})
test('heights use meters, floors then deterministic estimates',()=>{
  assert.equal(height({height:11,num_floors:2},'x'),11)
  assert.equal(height({num_floors:2},'x'),6)
  const a=height({},'x')
  assert.ok(a>=3&&a<=9)
  assert.equal(a,height({},'x'))
})

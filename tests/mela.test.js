import test from 'node:test'
import assert from 'node:assert/strict'
import {mela} from '../src/world/mela.js'
import {melaGate} from '../src/world/melaSite.js'

test('Mela rides move near the player, keep gondolas upright and stop at distance',()=>{
  const ctx={fillRect(){},strokeRect(){},fillText(){}}
  global.document={createElement:()=>({getContext:()=>ctx})}
  try{
    const {root,update}=mela()
    const wheel=root.getObjectByName('Ferris wheel')
    const cabins=root.getObjectByName('Gondolas').children[0]
    const cups=root.getObjectByName('Cups'),boat=root.getObjectByName('Boat')
    assert.ok(update(melaGate,true,.05))
    const first=cabins.instanceMatrix.array.slice(0,16)
    assert.ok(update(melaGate,false,.05))
    const next=cabins.instanceMatrix.array.slice(0,16)
    assert.deepEqual(first.slice(0,12),next.slice(0,12))
    assert.notEqual(first[13],next[13])
    assert.ok(cups.rotation.y&&boat.rotation.z&&wheel.rotation.z)
    const angle=wheel.rotation.z
    assert.equal(update({x:0,z:0},false,.05),false)
    assert.equal(wheel.rotation.z,angle)
    assert.equal(root.visible,false)
  }finally{delete global.document}
})

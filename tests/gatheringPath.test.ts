import test from 'node:test'
import assert from 'node:assert/strict'
import {gatheringGroup,gatheringPath} from '../src/gatheringPath'
import type {MapMarker} from '../src/mapData'

const pin:MapMarker={id:'a',kind:'resource',title:'Mint #001',x:0,y:0,note:'',found:false}
test('Collection respects map aspect, origin, progress and overlapping markers',()=>{
  const pins=[pin,{...pin,id:'b',x:.4},{...pin,id:'c',y:.7},{...pin,id:'d',found:true}]
  const size={width:200,height:100}
  assert.deepEqual(gatheringPath(pins,size,pin).map(p=>p.id),['a','c','b'])
  assert.equal(gatheringPath(pins,size,{x:.5,y:0})[0].id,'b')
  const duplicate={...pin,id:'other'}
  assert.equal(gatheringPath([...pins,duplicate],size,duplicate)[0].id,'other')
  assert.equal(pins.length,4)
})
test('Only numbered instances of the same resource share the same route',()=>{
  assert.equal(gatheringGroup(pin),gatheringGroup({...pin,title:'Mint #002'}))
  assert.notEqual(gatheringGroup(pin),gatheringGroup({...pin,title:'Mint II'}))
  assert.equal(gatheringGroup({...pin,kind:'teleport'}),'')
})

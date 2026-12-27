import test from 'node:test'
import assert from 'node:assert/strict'
import {worldMapSchema,importMapData,exportMap,exportMapProgress,mapPosition,type WorldMap} from '../src/mapData'
import {empty,backup} from '../src/model'

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aun0AAAAASUVORK5CYII='
const fixture=():WorldMap=>({id:'map-one',name:'My map',width:1000,height:700,image,markers:[
  {id:'a',kind:'chest',x:.2,y:.3,title:'Chest A',note:'',found:true},
  {id:'b',kind:'resource',x:.8,y:.7,title:'Resource B',note:'Upstairs',found:false},
]})

test('Old backups still load; map and found markers survive new backups',()=>{
  assert.ok(backup.safeParse({version:1,game:'silver',profile:empty()}).success)
  const profile={...empty(),worldMap:fixture()}
  assert.deepEqual(backup.parse(JSON.parse(JSON.stringify({version:1,game:'silver',profile}))).profile.worldMap,profile.worldMap)
})
test('Map export imports without changing identities, positions or notes',()=>{
  const map=fixture(),result=importMapData(JSON.parse(JSON.stringify(exportMap('nte',map))),'nte')
  assert.deepEqual(result.map,map);assert.equal(result.mode,'map')
  assert.throws(()=>importMapData(exportMap('nte',map),'silver'))
})
test('Found markers merge without clearing previous discoveries',()=>{
  const map=fixture(),data={kind:'guidehub-map-progress',version:1,game:'silver',mapId:map.id,found:['b','unknown','b']}
  const result=importMapData(data,'silver',map)
  assert.ok(result.map.markers.every(p=>p.found));assert.equal(result.unknown,1)
  assert.equal(map.markers[1].found,false)
  assert.deepEqual(exportMapProgress('silver',result.map).found,['a','b'])
})
test('Other games and map identities cannot overwrite current progress',()=>{
  const map=fixture(),data=exportMapProgress('silver',map)
  assert.throws(()=>importMapData(data,'nte',map))
  assert.throws(()=>importMapData({...data,mapId:'other'},'silver',map))
  assert.throws(()=>importMapData(data,'silver'))
})
test('Untrusted imports reject remote images, SVG, duplicate IDs and invalid positions',()=>{
  const map=fixture()
  for(const image of ['https://example.com/map.png','javascript:alert(1)','data:image/svg+xml;base64,PHN2Zz4='])
    assert.equal(worldMapSchema.safeParse({...map,image}).success,false)
  assert.equal(worldMapSchema.safeParse({...map,markers:[map.markers[0],map.markers[0]]}).success,false)
  assert.equal(worldMapSchema.safeParse({...map,markers:[{...map.markers[0],x:1.1}]}).success,false)
  assert.equal(worldMapSchema.safeParse({...map,width:20000,height:20000}).success,false)
  assert.throws(()=>importMapData({kind:'other'},'silver',map))
})
test('Clicks are normalized only within image bounds',()=>{
  assert.deepEqual(mapPosition(250,350,1000,700),{x:.25,y:.5})
  assert.equal(mapPosition(-1,0,1000,700),undefined)
  assert.equal(mapPosition(1001,0,1000,700),undefined)
  assert.equal(mapPosition(NaN,0,1000,700),undefined)
})

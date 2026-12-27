import test from 'node:test'
import assert from 'node:assert/strict'
import data from '../src/silverMapData.json'
import {buildSilverMap,silverMapId,hasSilverBackdrop,silverBackdropForLayer} from '../src/silverMap'
import {worldMapSchema,exportMap,exportMapProgress,importMapData,mapRegionStats,mapLayerMarkers,nearestUnfoundMarkers} from '../src/mapData'
import {markerSymbol} from '../src/MapIcons'

test('Silver Palace schematic contains attributed surface data and exact district geometry',()=>{
  const map=buildSilverMap(data)
  assert.equal(map.base,silverMapId);assert.equal(map.markers.length,1561);assert.equal(map.areas?.length,12)
  assert.equal(data.sourceCount-data.excludedCount,1561)
  assert.equal(new Set(map.markers.map(p=>p.id)).size,1561)
  const surface=mapLayerMarkers(map.markers);assert.equal(surface.length,1440)
  for(const [kind,count] of Object.entries({chest:447,collectible:270,challenge:222,boss:12,quest:168,resource:321}))assert.equal(surface.filter(p=>p.kind===kind).length,count)
  const point=map.markers.find(p=>p.id==='gucia:SF0403')!
  assert.ok(Math.abs(point.x-3432/6144)<1e-8);assert.ok(Math.abs(point.y-(1-3409/4096))<1e-8)
  assert.equal(point.region,'Прибрежный квартал');assert.equal(markerSymbol(point),'safe')
  assert.equal(mapRegionStats(map.markers).length,12);assert.equal(map.credits?.license,'Source attribution notice')
  assert.ok(map.credits?.text.includes('转载请保留署名与出处'))
  assert.equal(hasSilverBackdrop(map),false)
})

test('Silver refresh and portable backups preserve discoveries, edits, personal points and local backdrop',()=>{
  const current=buildSilverMap(data);current.markers[0]={...current.markers[0],found:true,title:'My own name',note:'My note'}
  current.markers.push({...current.markers[0],id:'personal',x:.2,y:.4})
  const before=structuredClone(current),updated=buildSilverMap(data,current)
  assert.deepEqual(current,before);assert.deepEqual(updated.markers[0],current.markers[0]);assert.deepEqual(updated.markers.at(-1),current.markers.at(-1))
  assert.deepEqual(importMapData(JSON.parse(JSON.stringify(exportMap('silver',updated))),'silver').map,JSON.parse(JSON.stringify(updated)))
  const restored=importMapData(exportMapProgress('silver',updated),'silver',buildSilverMap(data)).map
  assert.ok(restored.markers[0].found)
  assert.equal(restored.markers.length,1561)
  current.localBackdrop=true;current.image=current.image.replace('AAwMCAO+aun0','AAwMCAO+aun1')
  assert.equal(hasSilverBackdrop(current),true);assert.equal(buildSilverMap(data,current).image,current.image)
  assert.equal(buildSilverMap(data,current).localBackdrop,true)
})

test('Silver floors have independent coordinates, progress and local backdrops',()=>{
  const map=buildSilverMap(data),floors=map.floors!
  assert.equal(floors.length,7)
  assert.deepEqual(floors.map(f=>mapLayerMarkers(map.markers,f.id).length),[35,9,1,37,12,10,17])
  const pin=map.markers.find(p=>p.id==='gucia:SF1205')!
  assert.equal(pin.layer,'floor_11601');assert.ok(Math.abs(pin.x-204.15/3072)<1e-8);assert.ok(Math.abs(pin.y-1355.05/3072)<1e-8)
  assert.ok(!mapLayerMarkers(map.markers).some(p=>p.id===pin.id))
  assert.ok(nearestUnfoundMarkers(map.markers,pin,floors[0]).every(p=>p.layer===pin.layer))
  pin.found=true;pin.note='Floor discovery';floors[0].image=map.image;floors[0].localBackdrop=false
  const refreshed=buildSilverMap(data,map),restored=importMapData(exportMap('silver',refreshed),'silver').map
  assert.equal(restored.markers.find(p=>p.id===pin.id)?.note,pin.note)
  assert.equal(mapRegionStats(mapLayerMarkers(restored.markers,pin.layer))[0].found,1)
  assert.equal(mapRegionStats(mapLayerMarkers(restored.markers)).reduce((sum,r)=>sum+r.found,0),0)
  assert.equal(restored.floors![0].image,floors[0].image);assert.equal(restored.floors![0].localBackdrop,false)
  assert.equal(hasSilverBackdrop(restored,pin.layer),true);assert.equal(hasSilverBackdrop(restored),false)
  assert.ok(silverBackdropForLayer(pin.layer)?.endsWith('/assets/floors/floor_11601.webp'))
  assert.equal(silverBackdropForLayer('../map'),undefined)
})

test('Legacy surface maps gain floor data without losing discoveries or private images',()=>{
  const current=buildSilverMap(data);current.markers=mapLayerMarkers(current.markers);delete current.floors
  current.markers[0].found=true;current.markers[0].note='Keep me';current.localBackdrop=true
  current.markers.push({...current.markers[0],id:'personal'})
  const updated=buildSilverMap(data,current)
  assert.equal(updated.floors?.length,7);assert.equal(updated.markers.length,1562)
  assert.deepEqual(updated.markers[0],current.markers[0]);assert.deepEqual(updated.markers.at(-1),current.markers.at(-1))
  assert.equal(updated.image,current.image);assert.equal(updated.localBackdrop,true)
  const map=buildSilverMap(data),first=map.floors![0]
  for(const changes of [{floors:[]},{floors:[first,first]},{floors:[{...first,width:20000,height:20000}]},{floors:map.floors!.map(f=>({...f,image:'https://example.com/map.webp'}))},{markers:[{...map.markers[0],layer:'unknown'}]}])assert.equal(worldMapSchema.safeParse({...map,...changes}).success,false)
})

test('Silver imports reject mismatched game, invalid areas, duplicates and unrecognized source records',()=>{
  const map=buildSilverMap(data)
  assert.throws(()=>importMapData(exportMap('silver',map),'nte'))
  assert.throws(()=>importMapData({...exportMap('silver',map),game:'nte'},'nte'))
  for(const changes of [{width:5632},{areas:undefined},{areas:[{id:'a',name:'bad',points:[[0,0],[1,1]]}]},{areas:[map.areas![0],map.areas![0]]},{markers:[map.markers[0],map.markers[0]]}])assert.equal(worldMapSchema.safeParse({...map,...changes}).success,false)
  assert.throws(()=>buildSilverMap({...data,revision:'unknown'}))
  assert.throws(()=>buildSilverMap({...data,markers:[{...data.markers[0],type:'__proto__'}]}))
  assert.throws(()=>buildSilverMap({...data,markers:[{...data.markers[0],region:'unknown'}]}))
})

test('Nearest uncollected markers use map aspect ratio and do not mutate stored discoveries',()=>{
  const map=buildSilverMap(data),origin={...map.markers[0],id:'origin',x:.5,y:.5}
  const right={...origin,id:'right',x:.6},above={...origin,id:'above',y:.7},done={...origin,id:'done',x:.51,found:true}
  const candidates=[right,done,origin,above],before=structuredClone(candidates)
  assert.deepEqual(nearestUnfoundMarkers(candidates,origin,{width:1000,height:100}).map(p=>p.id),['above','right'])
  assert.deepEqual(nearestUnfoundMarkers(candidates,origin,{width:1000,height:100},1).map(p=>p.id),['above'])
  assert.deepEqual(candidates,before)
  assert.deepEqual(nearestUnfoundMarkers(candidates,origin,{width:0,height:100}),[])
  assert.deepEqual(nearestUnfoundMarkers(candidates,origin,map,0),[])
  assert.deepEqual(nearestUnfoundMarkers([origin,done],origin,map),[])
  assert.deepEqual(nearestUnfoundMarkers([{...right,id:'z'},{...right,id:'a'}],origin,map).map(p=>p.id),['a','z'])
  const chests=map.markers.filter(p=>p.kind==='chest'&&p.region===map.markers[0].region),near=nearestUnfoundMarkers(chests,map.markers[0],map)
  assert.equal(near.length,5);assert.ok(near.every(p=>p.kind==='chest'&&p.region===map.markers[0].region&&!p.found&&p.id!==map.markers[0].id))
})

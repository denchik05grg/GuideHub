import test from 'node:test'
import assert from 'node:assert/strict'
import {worldMapSchema,importMapData,exportMap,exportMapProgress,mapPosition,markerRegion,mapRegionStats,type WorldMap} from '../src/mapData'
import {empty,backup} from '../src/model'
import {readFileSync} from 'node:fs'
import {buildNteMap,mapCoordinates,nteMapRevision,reprojectNteMarkers} from '../src/nteMap'
import {markerSymbol} from '../src/MapIcons'
import {chestGuides,hasChestGuide} from '../src/MapPointGuide'
import {createHash} from 'node:crypto'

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

const source=JSON.parse(readFileSync(new URL('../public/maps/nte/locations.json',import.meta.url),'utf8'))
const calibration=JSON.parse(readFileSync(new URL('../public/maps/nte/calibration.json',import.meta.url),'utf8'))
test('Licensed NTE snapshot uses the older base anchors and stable location identities',()=>{
  const frame=calibration.previousFrames[0]
  for(const p of frame.points){
    const actual=mapCoordinates(p.raw[0],p.raw[1],frame.points,11264)
    assert.ok(Math.abs(actual.x-p.map[0]/11264)<1e-10)
    assert.ok(Math.abs(actual.y-p.map[1]/11264)<1e-10)
  }
  const {map,skipped}=buildNteMap(source,calibration)
  assert.equal(skipped,4);assert.equal(map.markers.length,375)
  assert.equal(map.markers.filter(p=>p.kind==='chest').length,88)
  assert.equal(map.markers.filter(p=>p.kind==='teleport').length,24)
  assert.equal(map.markers.filter(p=>p.kind==='collectible').length,263)
  assert.equal(map.markers.filter(p=>markerSymbol(p)==='gift').length,88)
  assert.equal(map.markers.filter(p=>markerSymbol(p)==='phone').length,18)
  assert.equal(map.markers.filter(p=>markerSymbol(p)==='tower').length,6)
  assert.equal(new Set(map.markers.map(p=>p.id)).size,375)
  assert.deepEqual(importMapData(exportMap('nte',map),'nte').map,map)
  assert.ok(exportMap('nte',map).map.credits?.text.includes('GNU AFFERO GENERAL PUBLIC LICENSE'))
  assert.throws(()=>importMapData({...exportMap('nte',map),game:'silver'},'silver'))
  assert.equal(worldMapSchema.safeParse({...map,width:1024}).success,false)
})
test('Refreshing NTE source preserves found progress, personal edits and personal markers',()=>{
  const map=buildNteMap(source,calibration).map
  map.markers[0]={...map.markers[0],found:true,note:'Personal route',title:'Custom name'}
  map.markers.push({...fixture().markers[0],id:'personal-marker'})
  const refreshed=buildNteMap(source,calibration,map).map
  assert.deepEqual(refreshed.markers[0],map.markers[0])
  assert.deepEqual(refreshed.markers.at(-1),map.markers.at(-1))
  assert.throws(()=>buildNteMap({...source,revision:'other'},calibration))
  assert.throws(()=>buildNteMap(source,{previousFrames:[]}))
  assert.equal(source.revision,nteMapRevision)
})

test('Marker icons distinguish object types and support existing saved maps',()=>{
  const pin=fixture().markers[0]
  for(const kind of ['chest','teleport','resource','boss','note','collectible'] as const)assert.equal(markerSymbol({...pin,kind}),kind)
  assert.equal(markerSymbol({...pin,kind:'teleport',title:'Телефонная будка #001'}),'phone')
  assert.equal(markerSymbol({...pin,kind:'teleport',title:'Tower #001'}),'tower')
  assert.equal(markerSymbol({...pin,kind:'boss',symbol:'phone'}),'boss')
  const map=buildNteMap(source,calibration).map
  delete map.markers[0].symbol;map.markers[0].title='Personal name'
  const updated=buildNteMap(source,calibration,map).map.markers[0]
  assert.equal(updated.title,'Personal name');assert.equal(updated.symbol,'gift')
})

test('Chest photos have distinct licensed files and unambiguous coordinate matches',()=>{
  const evidence=JSON.parse(readFileSync(new URL('../public/maps/nte/guide-photos/sources.json',import.meta.url),'utf8'))
  const chests=buildNteMap(source,calibration).map.markers.filter(p=>p.kind==='chest'),hashes=new Set<string>()
  assert.equal(evidence.license,'AGPL-3.0');assert.ok(evidence.licenseText.includes('GNU AFFERO GENERAL PUBLIC LICENSE'))
  assert.equal(evidence.entries.length,4);assert.equal(Object.keys(chestGuides).length,4)
  assert.equal(hasChestGuide('__proto__'),false)
  for(const entry of evidence.entries){
    assert.ok(hasChestGuide(entry.markerId));assert.equal(chestGuides[entry.markerId].photo,entry.photo)
    assert.ok(entry.original.types.includes('gift21')&&entry.original.types.includes('bp'))
    const neighbours=chests.map(p=>({id:p.id,distance:Math.hypot(p.x-entry.original.lng,p.y-(1-entry.original.lat))*11264})).sort((a,b)=>a.distance-b.distance)
    assert.equal(neighbours[0].id,entry.markerId);assert.ok(neighbours[0].distance<50)
    assert.ok(neighbours[1].distance>neighbours[0].distance*3)
    assert.match(entry.photo,/^gift21_\d+\.webp$/)
    const bytes=readFileSync(new URL('../public/maps/nte/guide-photos/'+entry.photo,import.meta.url))
    assert.equal(bytes.toString('ascii',8,12),'WEBP');hashes.add(createHash('sha256').update(bytes).digest('hex'))
  }
  assert.equal(hashes.size,4)
})

test('District progress groups missing regions safely and counts every stored marker',()=>{
  const pins=fixture().markers
  const markers=[{...pins[0],region:' A '},{...pins[1],region:'A'}, {...pins[0],id:'c',region:' '},{...pins[1],id:'d',region:'__proto__'}]
  const groups=mapRegionStats(markers),a=groups.find(p=>p.region==='A')!
  assert.equal(a.total,2);assert.equal(a.found,1);assert.equal(a.percent,50)
  assert.equal(markerRegion(markers[2]),'Район не уточнён')
  assert.equal(groups.find(p=>p.region==='__proto__')?.total,1)
  assert.equal(groups.reduce((n,p)=>n+p.total,0),4)
  assert.equal(markers[0].region,' A ');assert.deepEqual(mapRegionStats([]),[])
  const map=buildNteMap(source,calibration).map
  assert.equal(mapRegionStats(map.markers).reduce((n,p)=>n+p.total,0),375)
  map.markers[0].found=true
  const data=JSON.parse(JSON.stringify(exportMapProgress('nte',map))),fresh=buildNteMap(source,calibration).map
  assert.equal(mapRegionStats(importMapData(data,'nte',fresh).map.markers).reduce((n,p)=>n+p.found,0),1)
})

test('Expanded-frame preparation preserves discoveries and personal data without changing the active map',()=>{
  const current=buildNteMap(source,calibration).map
  current.markers[0]={...current.markers[0],found:true,note:'Keep my note',title:'Personal title'}
  current.markers.push({...fixture().markers[0],id:'personal',x:.5,y:.5})
  const before=structuredClone(current),migrated=reprojectNteMarkers(current,calibration)
  assert.deepEqual(current,before);assert.equal(migrated.length,current.markers.length)
  for(let i=0;i<migrated.length;i++){
    const {x:oldX,y:oldY,...oldData}=current.markers[i],{x,y,...data}=migrated[i]
    assert.deepEqual(data,oldData);assert.ok(x>=0&&x<=1&&y>=0&&y<=1)
    assert.ok(Math.abs(x-oldX)+Math.abs(y-oldY)>1e-4)
  }
  for(const points of Object.values(source.groups) as Array<Array<{id:string;x:number;y:number}>>)for(const p of points){
    const pin=migrated.find(pin=>pin.id==='maante:'+p.id)
    if(!pin)continue
    assert.ok(Math.abs(pin.x-(.5+(p.x-calibration.worldBounds.center.x)/calibration.worldBounds.size.x))<1e-10)
    assert.ok(Math.abs(pin.y-(.5+(p.y-calibration.worldBounds.center.y)/calibration.worldBounds.size.y))<1e-10)
  }
  assert.throws(()=>reprojectNteMarkers(fixture(),calibration))
  assert.throws(()=>reprojectNteMarkers(current,{...calibration,coordinateFrame:'unknown'}))
  assert.throws(()=>reprojectNteMarkers(current,{...calibration,worldBounds:{...calibration.worldBounds,size:{x:1,y:1}}}))
  assert.deepEqual(current,before)
})

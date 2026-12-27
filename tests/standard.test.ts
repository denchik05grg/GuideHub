import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../src/catalog'
import {compareStandard,standardDefaults,weaponStats,fixedSetStats,implementStats} from '../src/standard'

const nte=catalog.nte.find(c=>c.esper?.slug==='nanally')!
const silver=catalog.silver.find(c=>c.detective?.slug==='cinderella')!
const options={...standardDefaults,passives:false,snapshot:undefined}

test('weapon base attack and secondary stats use separate components; motive is R1',()=>{
  assert.equal(weaponStats('Blushing Mirage').atkFlat,570)
  assert.equal(weaponStats('Blushing Mirage').chance,24)
  assert.equal(weaponStats('Blow up the Crowd').attack,27.5)
  assert.equal(weaponStats('The Doppelganger Mystery').atkFlat,551)
  assert.equal(weaponStats('The Doppelganger Mystery').hpFlat,4987)
  assert.equal(weaponStats('The Doppelganger Mystery').attack,16)
})

test('every Silver Palace set has fixed stat data, enhancement and element restrictions',()=>{
  for(const item of catalog.silver.filter(c=>c.item?.kind==='implements'))assert.ok(implementStats[item.title],item.title)
  const fire=fixedSetStats('silver','Embers and Flame','Ignis',5)
  assert.equal(fire.attack,30);assert.equal(fire.atkFlat,649)
  assert.equal(fire.bonus,30);assert.equal(fire.chance,24)
  assert.equal(fixedSetStats('silver','Embers and Flame','Fulmen',5).bonus,0)
  assert.equal(fixedSetStats('silver','Embers and Flame','Ignis',0).chance,12)
  assert.equal(fixedSetStats('nte','Quiet Manor','Psyche',0).bonus,0)
})

test('Silver optimization keeps a fixed budget with at most four unique capped lines',()=>{
  const a=compareStandard('silver',silver,'The Doppelganger Mystery',['Embers and Flame',"Queen's Divine Right"],options)
  for(const result of a){
    assert.equal(result.allocation.reduce((sum,line)=>sum+line.count,0),12)
    assert.ok(result.allocation.filter(line=>line.count>0).length<=4)
    assert.ok(result.allocation.every(line=>line.count<=5))
    assert.ok(Number.isFinite(result.damage)&&result.damage>0)
    assert.ok(result.gear.chance<=100)
    assert.equal(result.budget,12)
  }
  assert.deepEqual(a,compareStandard('silver',silver,'The Doppelganger Mystery',["Queen's Divine Right",'Embers and Flame'],options))
})

test('conditional effects, charge thresholds, and other-allies buffs do not become free damage',()=>{
  const compare=(set:string,trigger:boolean,charge=100)=>compareStandard('silver',silver,'The Doppelganger Mystery',[set],{...options,trigger,charge})[0].damage
  assert.equal(compare('Flora and Fate',true),compare('Flora and Fate',false))
  assert.equal(compare('The Hunter and the Hunted',true),compare('The Hunter and the Hunted',false)) // 100 + 45 < 150
  assert.ok(compare('The Hunter and the Hunted',true,105)>compare('The Hunter and the Hunted',false,105))
  assert.ok(compare('Embers and Flame',true)>compare('Embers and Flame',false))
})

test('NTE reoptimizes the cartridge main stat for a crit weapon, preserving equal quality',()=>{
  const results=compareStandard('nte',nte,'Blushing Mirage',['Shadow Creed','Lost Radiance'],options)
  for(const row of results){
    assert.equal(row.allocation.reduce((sum,line)=>sum+line.count,0),15)
    assert.equal(row.allocation.reduce((sum,line)=>sum+line.cartridge,0),3)
    assert.ok(row.allocation.every(line=>line.count<=5))
    assert.equal(row.budget,18)
    assert.ok(row.gear.chance<=100)
  }
  const noCrit=compareStandard('nte',nte,'',['Shadow Creed'],options)[0]
  assert.ok(results.find(row=>row.set==='Shadow Creed')!.damage>noCrit.damage)
})

test('full Silver budget matches an independently calculated direct-hit example',()=>{
  const row=compareStandard('silver',silver,'The Doppelganger Mystery',['Embers and Flame'],{...options,budget:20})[0]
  // Passives disabled: only weapon base ATK, set 30%, addendum 34%, flat 325+324.
  const atk=1551*1.64+649
  assert.ok(Math.abs(row.gear.atk-atk)<1e-8)
  assert.ok(Math.abs(row.rawChance-69.8)<1e-8)
  assert.ok(Math.abs(row.gear.crit-131.6)<1e-8)
  const normal=atk*.5*.9*1.776
  const expected=Math.ceil(normal)*(1-.698)+Math.ceil(normal*2.316)*.698
  assert.ok(Math.abs(row.damage-expected)<1e-8)
})

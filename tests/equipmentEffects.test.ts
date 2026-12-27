import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveWeapon,resolveSet,preparation,snapshotDefaults,type EffectContext} from '../src/equipmentEffects'
import {compareStandard,standardDefaults} from '../src/standard'
import {catalog} from '../src/catalog'
import {backup,empty} from '../src/model'

const c:EffectContext={...snapshotDefaults,events:[],time:0,element:'Cosmos',kind:'skill'}
test('arc permanent ATK is separate from its main stat; ranks use sourced values',()=>{
  assert.equal(resolveWeapon('Ready-Ready',c,1).stats.attack,15)
  assert.equal(resolveWeapon('Ready-Ready',c,2).stats.attack,18.8)
  assert.equal(resolveWeapon('Ready-Ready',c,5).stats.attack,30)
  assert.equal(resolveWeapon('Ready-Ready',c).stats.bonus,0)
})
test('Ready-Ready uses action type, two stacks and an expiring boss window',()=>{
  const context={...c,time:3,events:preparation('burst'),kind:'basic',boss:true}
  assert.equal(resolveWeapon('Ready-Ready',context).stats.bonus,40)
  assert.equal(resolveWeapon('Ready-Ready',{...context,boss:false}).stats.bonus,30)
  assert.equal(resolveWeapon('Ready-Ready',{...context,kind:'skill'}).stats.bonus,10)
  assert.equal(resolveWeapon('Ready-Ready',{...context,time:12}).stats.bonus,30) // boss window ends at 2+10
  assert.equal(resolveWeapon('Ready-Ready',{...context,time:17}).stats.bonus,0)
})
test('Burning Stone has refreshed stacks, an ultimate shortcut and a real expiry',()=>{
  const context={...c,element:'Ignis',time:3,events:[{kind:'ultimate' as const,time:2}]}
  const full=resolveWeapon('The Burning Stone Mystery',context,1,'Outlaw')
  assert.equal(full.stats.chance,24);assert.equal(full.stats.bonus,24);assert.equal(full.stats.crit,33.6)
  const expired=resolveWeapon('The Burning Stone Mystery',{...context,time:8},1,'Outlaw')
  assert.equal(expired.stats.chance,24);assert.equal(expired.stats.bonus,0);assert.equal(expired.stats.crit,0)
  const refreshed=resolveWeapon('The Burning Stone Mystery',{...context,time:8,events:[...context.events,{kind:'basic',time:7}]},1,'Outlaw')
  assert.equal(refreshed.stats.crit,33.6)
})
test('identity and attribute restrictions cannot give a foreign motive passive',()=>{
  assert.equal(resolveWeapon('The Burning Stone Mystery',c,1,'Hero').compatible,false)
  assert.deepEqual(resolveWeapon('The Burning Stone Mystery',c,1,'Hero').stats,{})
  assert.equal(resolveWeapon('The Burning Stone Mystery',{...c,time:3,events:preparation('burst')},1,'Outlaw').stats.bonus,0)
})
test('Little Red Riding Hood counts only damage after its ultimate and before expiry',()=>{
  const context={...c,time:5,events:preparation('burst')}
  assert.equal(resolveWeapon('The Little Red Riding Hood Mystery',context,1,'Outlaw').stats.attack,20)
  assert.equal(resolveWeapon('The Little Red Riding Hood Mystery',{...context,time:18},1,'Outlaw').stats.attack,14)
})
test('Peter Pan loses one stack each four seconds, including the boundary',()=>{
  const context={...c,events:[{kind:'tactical' as const,time:0}]}
  assert.equal(resolveWeapon('The Peter Pan Mystery',context,1,'Hero').stats.bonus,24)
  assert.equal(resolveWeapon('The Peter Pan Mystery',{...context,time:4},1,'Hero').stats.bonus,18)
  assert.equal(resolveWeapon('The Peter Pan Mystery',{...context,time:16},1,'Hero').stats.bonus,0)
})
test('ICD and future events do not create extra stacks',()=>{
  const context={...c,element:'Psyche',time:1,events:[0,.05,.1,2].map(time=>({kind:'damage' as const,time}))}
  assert.equal(resolveWeapon('Stellar Veil',context).stats.crit,4)
  assert.equal(resolveWeapon('Stellar Veil',{...context,time:8}).stats.crit,0)
})
test('HP thresholds are strict; a shield is a separate condition',()=>{
  assert.equal(resolveWeapon('The Forgotten',{...c,hp:50}).stats.attack,0)
  assert.equal(resolveWeapon('The Forgotten',{...c,hp:51}).stats.attack,20)
  assert.equal(resolveWeapon('The Cinderella Mystery',{...c,enemyHp:50},1,'Guardian').stats.bonus,0)
  assert.equal(resolveWeapon('The Cinderella Mystery',{...c,enemyHp:49},1,'Guardian').stats.bonus,20)
  assert.equal(resolveWeapon("The Fools' Spring",{...c,shielded:true}).stats.attack,18)
})
test('set triggers, critical thresholds, and shield giver/receiver stay separate',()=>{
  const context={...c,time:2,events:[{kind:'skill' as const,time:1},{kind:'tactical' as const,time:0}]}
  assert.equal(resolveSet('Shadow Creed',context).stats.attack,25)
  assert.equal(resolveSet('Shadow Creed',{...context,time:21}).stats.attack,0)
  assert.equal(resolveSet("Queen's Divine Right",{...context,chance:50}).stats.bonus,15)
  assert.equal(resolveSet("Queen's Divine Right",{...context,chance:50.1}).stats.bonus,27)
  assert.equal(resolveSet("Retainer's Code",{...context,events:[...context.events,{kind:'shield',time:1}]}).stats.attack,0)
  assert.equal(resolveSet("Retainer's Code",{...context,events:[...context.events,{kind:'receiveShield',time:1}]}).stats.attack,7)
})
test('a verified motive replaces its old percentage description without double counting',()=>{
  const hero=catalog.silver.find(card=>card.detective?.slug==='detective')!
  const after=compareStandard('silver',hero,'The Doppelganger Mystery',['Flora and Fate'],{...standardDefaults,budget:20,snapshot:{...snapshotDefaults,events:[]}})[0]
  // Motive 16% + set 50% + addendum 34%, applied exactly once to 1551 base ATK.
  assert.ok(Math.abs(after.gear.atk-3751)<1e-8)
  assert.equal(after.passiveKnown,true)
})
test('disabling Silver passives also removes the percentage described as a secondary stat',()=>{
  const hero=catalog.silver.find(card=>card.detective?.slug==='cinderella')!
  const on=compareStandard('silver',hero,'The Burning Stone Mystery',['Flora and Fate'],{...standardDefaults,budget:20,snapshot:{...snapshotDefaults,events:[]}})[0]
  const off=compareStandard('silver',hero,'The Burning Stone Mystery',['Flora and Fate'],{...standardDefaults,budget:20,passives:false,snapshot:{...snapshotDefaults,events:[]}})[0]
  assert.ok(Math.abs(on.rawChance-off.rawChance-24)<1e-8)
})
test('unknown passives are explicitly incomplete',()=>{
  const unknown=resolveWeapon('Unknown weapon',c)
  assert.equal(unknown.known,false)
  assert.deepEqual(unknown.stats,{})
})
test('draft weapon rank survives backup while old profiles remain valid',()=>{
  const profile={...empty(),loadouts:{hero:{weapon:'A',set:'B',weaponRank:5}}}
  assert.equal(backup.parse({version:1,game:'nte',profile}).profile.loadouts!.hero.weaponRank,5)
  assert.ok(backup.safeParse({version:1,game:'nte',profile:empty()}).success)
})

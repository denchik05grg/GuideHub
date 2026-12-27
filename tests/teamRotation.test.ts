import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,backup,type Config,type Gear} from '../src/model'
import {combatDefaults} from '../src/combat'
import {roster,type Game} from '../src/catalog'
import {simulateSquad,optimizeSquad} from '../src/teamRotation'

const silver=['Золушка','Корделия','Синтия II','Грация']
const nte=['Наналли','Цзююань','Зеро','Аурелия']
const action=(time:number,ratio=100,extra:Partial<Config['actions'][number]>={}):Config['actions'][number]=>({label:'Действие '+time,time,cd:0,ratio,hits:1,buff:0,kind:'direct',scale:'atk',...extra})
function fixture(game:Game,names=game==='silver'?silver:nte){
  const p=empty()
  p.heroes=names.map(name=>({name,role:roster[game][name],level:80,copies:0}))
  p.gear=names.map((hero,i):Gear=>({id:String(i),hero,weapon:'custom'+i,set:'set'+i,atk:1000,baseAtk:1000,hp:5000,baseHp:1000,def:1000,baseDef:500,chance:0,crit:100,bonus:0,locked:false,weaponRank:1}))
  p.rotations=Object.fromEntries(names.map(name=>[name,{seconds:60,defense:0,resist:0,combat:{...combatDefaults(game),enemyDef:0,defRate:0,resonanceResist:0},actions:[action(0,0)]}]))
  p.teamSimulation={equipmentEffects:true,unbuffedStats:true,boss:false,affected:false}
  return p
}
test('a teammate ultimate buffs only later actions and expires at its boundary',()=>{
  const p=fixture('silver')
  p.gear[2].weapon='The Daydream Mystery'
  p.rotations![silver[2]].actions=[action(1.5,0,{trigger:'ultimate'})]
  p.rotations![silver[0]].actions=[action(1),action(2),action(51.5)]
  const result=simulateSquad(p,p.gear)
  const hits=result.members[0].events
  assert.equal(result.valid,true)
  assert.deepEqual(hits.map(hit=>hit.average),[1000,1100,1000])
  assert.ok(hits[1].effects.some(effect=>effect.source===silver[2]&&effect.stats.attack===10))
  p.gear[2].weaponRank=5
  assert.equal(simulateSquad(p,p.gear).members[0].events[1].average,1200)
})
test('duplicate Speedy Hedgehog copies do not stack with the owner copy',()=>{
  const p=fixture('nte')
  p.gear[0].set='Speedy Hedgehog'
  p.gear[1].set='Speedy Hedgehog #2'
  p.rotations![nte[0]].actions=[action(0,0,{trigger:'ultimate'}),action(1)]
  p.rotations![nte[1]].actions=[action(.5,0,{trigger:'ultimate'})]
  const hit=simulateSquad(p,p.gear).members[0].events[1]
  assert.equal(hit.average,1150)
  assert.equal(hit.effects.filter(effect=>effect.label==='Speedy Hedgehog'&&effect.stats.attack).length,1)
})
test('Flora and Fate buffs only other allies of the matching attribute',()=>{
  const names=['Золушка','Алая Роза','Синтия II','Фирто']
  const p=fixture('silver',names)
  p.gear[1].set='Flora and Fate'
  p.rotations![names[1]].actions=[action(0),action(2)]
  p.rotations![names[0]].actions=[action(1)]
  p.rotations![names[2]].actions=[action(1.1)]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.members[0].total,1120)
  assert.equal(result.members[1].total,2000)
  assert.equal(result.members[2].total,1000)
})
test('a damage-triggered stack does not strengthen the hit that creates it',()=>{
  const p=fixture('nte')
  p.gear[3].weapon='Stellar Veil';p.gear[3].chance=100
  p.rotations![nte[3]].actions=[action(1),action(2)]
  assert.deepEqual(simulateSquad(p,p.gear).members[3].events.map(hit=>hit.average),[2000,2020])
})
test('Seance gives a resonance bonus rather than ordinary critical damage',()=>{
  const p=fixture('silver')
  p.gear[2].set='Séance Whispers';p.gear[2].charge=125
  p.rotations![silver[2]].actions=[action(0,0,{trigger:'tactical'})]
  p.rotations![silver[0]].combat!.resonanceChance=100
  p.rotations![silver[0]].combat!.resonanceCrit=50
  p.rotations![silver[0]].actions=[action(1,100,{kind:'resonance'}),action(2)]
  const withBuff=simulateSquad(p,p.gear)
  p.gear[2].charge=124
  const withoutBuff=simulateSquad(p,p.gear)
  assert.ok(withBuff.damageByKind.resonance>withoutBuff.damageByKind.resonance)
  assert.equal(withBuff.members[0].events[1].average,withoutBuff.members[0].events[1].average)
})
test('explicit NTE reactions use their own formulas and are reported separately',()=>{
  const p=fixture('nte')
  p.rotations![nte[0]].actions=[action(1,100,{kind:'nova'}),action(2,100,{kind:'scorch'})]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.damageByKind.nova,45000)
  assert.equal(result.damageByKind.scorch,4050)
  assert.equal(result.total,49050)
  assert.equal(result.damageByKind.direct,0)
})
test('an action blocked by cooldown cannot refresh a team buff',()=>{
  const p=fixture('silver');p.gear[2].weapon='The Daydream Mystery'
  p.rotations![silver[2]].actions=[action(0,0,{trigger:'ultimate',label:'Ульта',cd:10}),action(5,0,{trigger:'ultimate',label:'Ульта',cd:10})]
  p.rotations![silver[0]].actions=[action(53)]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.members[2].events[1].reason,'Откат')
  assert.equal(result.members[0].total,1000)
})
test('missing base attack makes a dependent calculation invalid instead of estimating it',()=>{
  const p=fixture('silver');p.gear[2].weapon='The Daydream Mystery';delete p.gear[0].baseAtk
  p.rotations![silver[2]].actions=[action(0,0,{trigger:'ultimate'})]
  p.rotations![silver[0]].actions=[action(1)]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.valid,false)
  assert.match(result.members[0].events[0].reason,/базовая АТК/)
})
test('joint equipment search chooses a teammate buff over a higher personal hit',()=>{
  const p=fixture('silver')
  p.gear[0].atk=5000;p.gear[0].baseAtk=5000
  p.gear[2].atk=3000
  p.gear.push({...p.gear[2],id:'support',weapon:'The Daydream Mystery',atk:1000})
  p.rotations![silver[2]].actions=[action(0,1,{trigger:'ultimate'})]
  p.rotations![silver[0]].actions=[action(1,1000)]
  const result=optimizeSquad(p,silver,()=>true)!
  assert.equal(result.members[2].build.id,'support')
  assert.equal(result.combinations,2)
  assert.equal(result.searchComplete,true)
  p.gear[2].locked=true
  assert.equal(optimizeSquad(p,silver,()=>true)!.members[2].build.id,'2')
  p.gear[2].locked=false
  assert.equal(optimizeSquad(p,silver,()=>true,1)!.searchComplete,false)
})
test('automatic item effects require an explicit baseline confirmation',()=>{
  const p=fixture('silver');p.teamSimulation!.unbuffedStats=false
  assert.equal(simulateSquad(p,p.gear).valid,false)
})
test('an untyped reaction cannot pretend to deal the caster element for a passive',()=>{
  const p=fixture('nte');p.gear[3].weapon='Stellar Veil';p.gear[3].chance=100
  p.rotations![nte[3]].actions=[action(1,100,{kind:'nova'}),action(2)]
  assert.equal(simulateSquad(p,p.gear).members[3].events[1].average,2000)
})
test('an explicitly timed shield activates a shield-dependent passive until expiry',()=>{
  const p=fixture('nte');p.gear[0].weapon="The Fools' Spring"
  p.rotations![nte[1]].actions=[action(1,100,{kind:'shield',recipient:nte[0],statusSeconds:5})]
  p.rotations![nte[0]].actions=[action(2),action(6)]
  const hits=simulateSquad(p,p.gear).members[0].events
  assert.deepEqual(hits.map(hit=>hit.average),[1180,1000])
})
test('a reaction never requires HP or DEF bases that its formula does not use',()=>{
  const p=fixture('nte');p.gear[0].set='Tiny Big Adventure';delete p.gear[0].hp;delete p.gear[0].baseHp
  p.rotations![nte[0]].actions=[action(0,0,{trigger:'ultimate'}),action(1,100,{kind:'nova',scale:'hp'})]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.valid,true)
  assert.equal(result.damageByKind.nova,45000)
})
test('new rotation metadata survives backup; older profiles remain readable',()=>{
  const p=fixture('silver')
  p.rotations![silver[0]].actions=[action(1,0,{kind:'shield',trigger:'skill',recipient:silver[2]})]
  const restored=backup.parse({version:1,game:'silver',profile:p}).profile
  assert.equal(restored.rotations![silver[0]].actions[0].recipient,silver[2])
  assert.equal(restored.teamSimulation!.unbuffedStats,true)
  assert.ok(backup.safeParse({version:1,game:'silver',profile:empty()}).success)
})
test('explicit hit intervals advance per-hit stacks without repeating cast triggers',()=>{
  const p=fixture('nte');p.gear[3].weapon='Stellar Veil';p.gear[3].chance=100
  p.rotations![nte[3]].actions=[action(1,100,{hits:3,hitInterval:1,trigger:'skill',cd:10})]
  const hits=simulateSquad(p,p.gear).members[3].events
  assert.deepEqual(hits.map(hit=>hit.time),[1,2,3])
  assert.deepEqual(hits.map(hit=>hit.average),[2000,2020,2040])
  assert.equal(hits.filter(hit=>hit.trigger==='skill').length,1)
})
test('a blocked multi-hit cast remains blocked even if cooldown expires before its last hit',()=>{
  const p=fixture('nte')
  p.rotations![nte[0]].actions=[action(0,0,{label:'Навык',trigger:'skill',cd:2}),action(1,100,{label:'Навык',trigger:'skill',cd:2,hits:3,hitInterval:2})]
  const hits=simulateSquad(p,p.gear).members[0].events
  assert.ok(hits.slice(1).every(hit=>hit.reason==='Откат'))
})
test('large explicit hit counts are rejected before timeline expansion',()=>{
  const p=fixture('nte');p.rotations![nte[0]].actions=[action(1,100,{hits:100000,hitInterval:0})]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.valid,false)
  assert.ok(result.timeline.length<200)
})
test('foreign-game item names cannot activate their passives in a team',()=>{
  const p=fixture('silver');p.gear[0].weapon='Ready-Ready';p.gear[0].set='Speedy Hedgehog'
  p.rotations![silver[0]].actions=[action(0,0,{trigger:'ultimate'}),action(1,100,{trigger:'basic'})]
  assert.equal(simulateSquad(p,p.gear).members[0].total,1000)
})
test('an exact duplicate manual effect is not counted twice',()=>{
  const p=fixture('silver')
  p.rotations![silver[0]].actions=[action(1)]
  const effect={label:'Одно усиление',source:silver[2],target:silver[0],start:0,end:10,bonus:20,crit:0,chance:0,ignore:0,penetration:0}
  p.teamEffects=[effect,{...effect}]
  assert.equal(simulateSquad(p,p.gear).members[0].total,1200)
})
test('unfilled time at the end remains in DPS and is explicitly reported',()=>{
  const p=fixture('silver');p.rotations![silver[0]].actions=[action(1)]
  const result=simulateSquad(p,p.gear)
  assert.equal(result.dps,1000/60)
  assert.ok(result.warnings.some(warning=>warning.includes('DPS делится на всю длительность 60 с')))
})

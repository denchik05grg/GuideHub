import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateSeasonHit,seasonState} from '../src/seasonDamage'
import {calculateHit,combatDefaults} from '../src/combat'
import {empty,profileSchema,type Config,type Gear} from '../src/model'
import {simulateSquad} from '../src/teamRotation'
import {rankSquads} from '../src/engine'
import {endgameHeroes} from '../src/endgameData'
import {endgameBuild} from '../src/endgameBuilds'

const gear:Gear={id:'test',hero:'Золушка',weapon:'custom',set:'custom',atk:1000,chance:0,crit:100,bonus:0,locked:false}
const action=(time=0,extra:Partial<Config['actions'][number]>={}):Config['actions'][number]=>({label:'Hit',time,cd:0,ratio:100,hits:1,buff:0,kind:'direct',trigger:'skill',...extra})
const config=(game:'nte'|'silver'):Config=>({seconds:60,defense:0,resist:0,combat:{...combatDefaults(game),enemyDef:0,defRate:0},actions:[action()]})
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`)
test('Heartforge adds only the matching damage bonus, without multiplying total DPS',()=>{
  const c=config('nte'),g={...gear,bonus:100}
  const hit=(element:string,kind:'direct'|'mental'='direct')=>calculateSeasonHit('heartforge',g,action(0,{kind}),c,element,[],seasonState())
  close(hit('Chaos').average,2300)
  close(hit('Psyche').average,2300)
  close(hit('Cosmos').average,2000)
  close(hit('Psyche','mental').average,2150)
  assert.equal(hit('Chaos').seasonEffect.bonus,30)
})
test('Tactical Assault windows are owner-specific and expire at exactly 20 seconds',()=>{
  const c=config('silver'),g={...gear,bonus:100},events=[{kind:'tactical' as const,time:2}]
  const hit=(time:number,own=events)=>calculateSeasonHit('brainstorm-first',g,action(time),c,'Ignis',own,seasonState())
  assert.equal(hit(1).average,2000)
  assert.equal(hit(2).average,3000)
  assert.equal(hit(21.999).average,3000)
  assert.equal(hit(22).average,2000)
  assert.equal(hit(3,[]).average,2000)
})
test('Ignis debuff follows the triggering hit, affects other heroes and uses critical probability',()=>{
  const state=seasonState(),c=config('silver')
  const first=calculateSeasonHit('brainstorm-second',{...gear,chance:50},action(0),c,'Glacies',[],state)
  close(first.average,1500)
  const next=calculateSeasonHit('brainstorm-second',gear,action(1),c,'Ignis',[],state)
  close(next.seasonEffect.procChance,.5)
  close(next.average,1225)
  close(calculateSeasonHit('brainstorm-second',gear,action(2),c,'Glacies',[],state).average,1000)
  close(calculateSeasonHit('brainstorm-second',gear,action(20),c,'Ignis',[],state).average,1000)
})
test('Independent critical opportunities combine, utility cannot trigger the debuff',()=>{
  const state=seasonState(),c=config('silver')
  for(const time of [0,1])calculateSeasonHit('brainstorm-second',{...gear,chance:50},action(time),c,'Glacies',[],state)
  calculateSeasonHit('brainstorm-second',{...gear,chance:100},action(2,{kind:'heal'}),c,'Glacies',[],state)
  const next=calculateSeasonHit('brainstorm-second',gear,action(3),c,'Ignis',[],state)
  close(next.seasonEffect.procChance,.75);close(next.average,1337.5)
})
test('Unsupported reactions, mixed games and grouped hits cannot masquerade as complete results',()=>{
  assert.match(calculateSeasonHit('heartforge',gear,action(0,{kind:'nova'}),config('nte'),'Mental',[],seasonState()).warning,/не подтверждено/)
  assert.match(calculateSeasonHit('heartforge',gear,action(),config('silver'),'Chaos',[],seasonState()).warning,/другой игре/)
  assert.match(calculateSeasonHit('heartforge',gear,action(),config('nte'),'Chaos?',[],seasonState()).warning,/тип урона/)
  assert.match(calculateSeasonHit('brainstorm-first',gear,action(0,{hits:2}),config('silver'),'Ignis',[],seasonState()).warning,/интервал/)
  const p=empty();p.gear=[gear];p.rotations={[gear.hero]:config('nte')};p.rotations[gear.hero].actions=[action(0,{kind:'nova'})]
  p.teamSimulation={equipmentEffects:false,unbuffedStats:false,boss:false,affected:false,season:'heartforge'}
  const result=simulateSquad(p,[gear]);assert.equal(result.valid,false);assert.ok(result.warnings.some(w=>w.includes('не подтверждено')))
})
test('Old profiles keep ordinary results; seasonal profiles round-trip and rank through the shared timeline',()=>{
  const p=empty(),names=['lacrimosa','sakiri','daffodill','haniel'],members=endgameHeroes('nte',names)
  p.heroes=members.map(card=>({name:card.hero!,role:card.esper!.role,level:80,copies:0}))
  // Two physical copies of Diabolos use the existing inventory copy suffix.
  p.gear=members.map((card,index)=>{const items=endgameBuild('nte',card,members,'rails');return {...gear,id:String(index),hero:card.hero!,weapon:items.weapon!.title,set:items.set!.title+(index===2?' #2':'')}})
  p.rotations=Object.fromEntries(p.heroes.map(hero=>[hero.name,config('nte')]))
  p.teamSimulation={equipmentEffects:false,unbuffedStats:false,boss:false,affected:false}
  assert.equal(profileSchema.parse(p).teamSimulation?.season,undefined)
  const baseline=simulateSquad(p,p.gear)
  close(baseline.total,4000)
  p.teamSimulation.season='heartforge'
  const parsed=profileSchema.parse(p)
  assert.equal(parsed.teamSimulation?.season,'heartforge')
  const result=simulateSquad(parsed,parsed.gear)
  close(result.total,4900)
  const ranked=rankSquads('nte',parsed,'Лакримоса')
  assert.ok(ranked.length);assert.ok(ranked[0].timeline);close(ranked[0].total,result.total)
})
test('No-season calculations exactly preserve the existing hit formula',()=>{
  for(const game of ['nte','silver'] as const){
    const c=config(game),g={...gear,bonus:73,chance:63}
    const expected=calculateHit(g,action(),c)
    const actual=calculateSeasonHit('none',g,action(),c,'Ignis',[],seasonState())
    assert.equal(actual.average,expected.average);assert.equal(actual.normal,expected.normal);assert.equal(actual.critical,expected.critical)
  }
})

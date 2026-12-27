import test from 'node:test'
import assert from 'node:assert/strict'
import {createCinderellaParty,partyHeroes,partyPreset,type PartyOptions} from '../src/cinderellaParty'
import {empty,profileSchema,type Profile} from '../src/model'
import {combatDefaults} from '../src/combat'
import {rankSquads,simulate} from '../src/engine'
import {roster} from '../src/catalog'

function fixture(){
  const p:Profile=empty()
  p.config={...p.config,seconds:40,combat:{...combatDefaults('silver'),enemyDef:0}}
  p.heroes=partyHeroes.map(name=>({name,level:80,copies:0,role:roster.silver[name]}))
  p.gear=partyHeroes.map((hero,i)=>({hero,id:String(i),weapon:'custom-'+i,set:'set-'+i,
    atk:2000,chance:50,crit:100,bonus:0,locked:false}))
  const options:PartyOptions={level:1,seconds:40,slotSeconds:6,resourcesReady:true,
    unbuffedStats:true,sweetnessReady:false,
    gearIds:Object.fromEntries(p.gear.map(g=>[g.hero,g.id])),
    baseAttacks:Object.fromEntries(p.gear.map(g=>[g.id,1000]))}
  return {p,options}
}
test('Два состава имеют общие условия и отдельные ротации',()=>{
  const {p,options}=fixture()
  const plan=createCinderellaParty(p,options)
  assert.equal(Object.keys(plan.rotations).length,5)
  assert.equal(plan.rotations['Золушка'].actions[0].time,19)
  assert.ok(plan.rotations['Золушка'].actions.every(a=>a.baseAttackBonus===12&&a.atkFlat===0))
  assert.equal(plan.rotations['Аргос'].actions[0].hits,10)
  assert.equal(plan.rotations['Аргос'].actions[0].ratio,10.1)
  const serum=plan.teamEffects.filter(e=>e.source==='Фирто')
  assert.equal(serum.length,8)
  assert.ok(Math.abs(serum.reduce((n,e)=>n+(e.attack??0),0)-12)<1e-10)
  assert.equal(plan.rotations['Синтия II'].actions[0].time,12)
  assert.ok(profileSchema.safeParse({...p,...plan}).success)
  const results=rankSquads('silver',{...p,...plan},'Золушка')
  assert.equal(results.length,2)
  assert.ok(results[0].dps>results[1].dps)
  assert.ok(results.every(team=>team.members.length===4&&team.members.every(m=>m.valid)))
  assert.ok(results.every(team=>Math.abs(team.total-team.dps*40)<1e-8))
})
test('Шаблон не добавляет отсутствующего героя и не накапливает повторные эффекты',()=>{
  const {p,options}=fixture()
  p.heroes=p.heroes.filter(h=>h.name!=='Алая Роза')
  p.gear=p.gear.filter(g=>g.hero!=='Алая Роза')
  const first=createCinderellaParty(p,options)
  assert.equal(first.rotations['Алая Роза'],undefined)
  assert.ok(!first.teamEffects.some(e=>e.source==='Алая Роза'))
  const second=createCinderellaParty({...p,...first},options)
  assert.deepEqual(second,first)
  assert.ok(second.teamEffects.every(e=>e.preset===partyPreset))
  assert.equal(rankSquads('silver',{...p,...second},'Золушка').length,1)
})
test('Ресурсы, комплекты и длительность проверяются перед сохранением',()=>{
  const {p,options}=fixture()
  for(const change of [{resourcesReady:false},{unbuffedStats:false},{slotSeconds:20},{level:11},
    {baseAttacks:{}},{gearIds:{...options.gearIds,'Золушка':'0'}}]){
    assert.throws(()=>createCinderellaParty(p,{...options,...change}))
  }
  assert.equal(p.rotations,undefined)
})
test('Уровень участника и базовая атака конкретного комплекта применяются отдельно',()=>{
  const {p,options}=fixture()
  p.heroes[1].level=40
  p.config.combat!.stunned=true
  p.config.combat!.vulnerability=20
  const plan=createCinderellaParty(p,options)
  assert.equal(plan.rotations['Аргос'].combat?.level,40)
  assert.ok(Object.values(plan.rotations).every(c=>c.combat?.stunned&&c.combat.vulnerability===20))
  const g=plan.gear.find(g=>g.hero==='Золушка')!
  const c=plan.rotations['Золушка']
  const missing=simulate({...g,baseAtk:undefined},c,plan.teamEffects)
  assert.equal(missing.valid,false)
  const low=simulate({...g,baseAtk:500},c,plan.teamEffects)
  const high=simulate({...g,baseAtk:1000},c,plan.teamEffects)
  assert.ok(high.total>low.total)
  const full=createCinderellaParty(p,{...options,sweetnessReady:true})
  assert.ok(full.rotations['Синтия II'].actions.length>plan.rotations['Синтия II'].actions.length)
  assert.ok(full.teamEffects.some(e=>e.end-e.start===40))
})

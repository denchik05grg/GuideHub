import {existsSync} from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate, teams, distribute, unlocks, bestSquad } from '../src/engine'
import { empty, backup, type Gear } from '../src/model'
import { roster, catalog } from '../src/catalog'
import {parseScreens,mergeScreens} from '../src/scan'
import {combatDefaults} from '../src/combat'

test('Снимки NTE · сборка с двух экранов, крит и повторный импорт',()=>{
  const {single,gear}=parseScreens('nte',['Nanally Lv. 65\nATK 2,356\nCRIT Rate 63.5%\nCRIT DMG 145.2%\nDMG Bonus 36%','Ready-Ready\nFireflies and the Forest'])
  const p=empty()
  p.heroes.push({name:'Наналли',level:5,role:'Поддержка',copies:3})
  const next=mergeScreens('nte',p,[single],gear,true)
  assert.equal(p.heroes[0].level,5)
  assert.deepEqual(next.heroes,[{...p.heroes[0],level:65}])
  const g=next.gear[0]
  assert.deepEqual([g.weapon,g.set,g.atk,g.chance,g.crit,g.bonus],['Ready-Ready','Fireflies and the Forest',2356,63.5,45.2,36])
  g.locked=true
  assert.deepEqual(mergeScreens('nte',{...p,...next},[single],gear,true),next)
  for(const bad of [{weapon:'Day Off'},{atk:''},{chance:'101'},{crit:'54'}]){
    assert.throws(()=>mergeScreens('nte',p,[single],{...gear,...bad},true))
  }
})

test('Снимки Silver Palace · список, отдельная сборка и неоднозначные данные',()=>{
  const roster=parseScreens('silver',['Золушка Ур. 57\nКорделия Ур. 60','Cinderella\nАлая Роза Ур. 50'])
  assert.equal(roster.single.name,'')
  const {heroes}=mergeScreens('silver',empty(),roster.heroes)
  assert.deepEqual(heroes.map(h=>h.level),[57,60,50])
  assert.throws(()=>mergeScreens('silver',empty(),[roster.heroes[0],roster.heroes[0]]))
  const {single,gear}=parseScreens('silver',['Золушка\nУровень 67\nСила атаки 1 500\nШанс крит. попадания 48,5%\nКрит. урон 90%\nБонус урона 0%','The Burning Stone Mystery\nEmbers and Flame'])
  assert.equal(single.level,'67')
  assert.deepEqual(gear,{weapon:'The Burning Stone Mystery',set:'Embers and Flame',atk:'1500',chance:'48.5',crit:'90',bonus:'0'})
  assert.equal(parseScreens('silver',['The Cinderella Mystery']).heroes.length,0)
  assert.equal(parseScreens('nte',['ATK 2300','ATK 1444']).gear.atk,'')
  assert.equal(parseScreens('nte',['ATK 20%']).gear.atk,'')
  assert.equal(parseScreens('nte',['Cinderella']).heroes.length,0)
})
import { espers, compatible, sets, weapons, findEsper } from '../src/nte'

test('NTE · все составы, сеты и альтернативные арки связаны с каталогом',()=>{
  assert.equal(new Set(espers.map(e=>e.name)).size,28)
  assert.equal(new Set(Object.values(weapons).flat()).size,54)
  assert.equal(new Set(sets).size,12)
  assert.equal(new Set(catalog.nte.map(g=>g.path)).size,catalog.nte.length)
  for(const e of espers){
    assert.ok(catalog.nte.find(g=>g.esper===e))
    if(!e.weapon){assert.equal(e.en,'Ellie');continue}
    for(const weapon of [e.weapon,...e.alt])assert.ok(weapons[e.arc].includes(weapon))
    assert.ok(e.sets.length && e.sets.every(s=>sets.includes(s)))
    assert.equal(new Set(e.team).size,4)
    assert.ok(e.team.includes(e.name) && e.team.every(findEsper))
  }
  const nanally=findEsper('Наналли')!
  assert.ok(compatible(nanally,'Ready-Ready #2'))
  assert.equal(compatible(nanally,'day off #2'),false)
  assert.ok(compatible(nanally,'Моя арка'))
})

test('NTE · три отряда, в одном обязательно Наналли',()=>{
  const p=empty()
  p.heroes=espers.map(e=>({name:e.name,level:10,copies:0,role:e.role}))
  const squads=teams('nte',p,'Наналли',3,'')[0]
  const members=squads.flatMap(s=>s.members.map(h=>h.name))
  assert.equal(new Set(members).size,12)
  assert.ok(members.includes('Наналли'))
})

const hero=(name:string)=>({name,level:40,copies:0,role:roster.silver[name]})
const gear=(name:string,id:string,weapon:string,atk:number):Gear=>({
  hero:name,weapon,atk,id,set:id,chance:50,crit:100,bonus:0,locked:false
})
test('Золушка без Алой Розы и два непересекающихся отряда',()=>{
  const p=empty()
  p.heroes=['Золушка','Корделия','Синтия II','Фейс'].map(hero)
  const team=teams('silver',p,'Золушка',1,'')[0][0]
  assert.equal(team.replaced.length,0)
  assert.ok(!team.members.some(h=>h.name==='Алая Роза'))
  assert.ok(unlocks('silver',p).some(u=>u.need.includes('Грация')))
  p.heroes=Object.keys(roster.silver).map(hero)
  const both=teams('silver',p,'Золушка',2,'')[0]
  assert.equal(new Set(both.flatMap(t=>t.members.map(h=>h.name))).size,8)
})
test('Лучший отряд учитывает конкуренцию за оружие и закрепления',()=>{
  const p=empty()
  p.heroes=['Золушка','Корделия','Синтия II','Фейс','Грация'].map(hero)
  p.rotations=Object.fromEntries(p.heroes.map(h=>[h.name,{
    ...structuredClone(p.config),combat:{...combatDefaults('silver'),enemyDef:0,defRate:0}
  }]))
  p.gear=p.heroes.map((h,i)=>gear(h.name,String(i),'W'+i,100+i))
  p.gear.push(gear('Фейс','extra','W0',200))
  assert.ok(bestSquad('silver',p,'Золушка')?.members.some(m=>m.name==='Грация'))
  p.gear[0].weapon='other'
  const winner=bestSquad('silver',p,'Золушка')!
  assert.equal(winner.members.find(m=>m.name==='Фейс')?.build.id,'extra')
  assert.equal(winner.dps,503*1.5/10)
  p.gear[3].locked=true
  assert.ok(bestSquad('silver',p,'Золушка')?.members.some(m=>m.name==='Грация'))
})
test('Комплекты с общим оружием и закреплением',()=>{
  const p=empty()
  p.heroes=['Золушка','Корделия'].map(hero)
  p.gear=[gear('Золушка','1','A',120),gear('Золушка','2','B',110),gear('Корделия','3','A',100),gear('Корделия','4','C',20)]
  assert.equal(distribute(p,p.heroes).get('Золушка')?.weapon,'B')
  p.gear[0].locked=true
  assert.equal(distribute(p,p.heroes).get('Корделия')?.weapon,'C')
  p.gear[2].locked=true
  assert.equal(backup.safeParse({version:1,game:'silver',profile:p}).success,false)
})
test('Среднее значение критов, защита и откат',()=>{
  const c=empty().config
  c.actions[0].cd=3
  c.actions.push({...c.actions[0],time:2},{...c.actions[0],time:3})
  c.defense=20
  const result=simulate(gear('Золушка','1','A',1000),c)
  assert.equal(result.events[1].reason,'Откат')
  assert.equal(result.dps,240)
})

test('Переходы между карточками и локальные изображения обеих игр',()=>{
  for(const game of ['nte','silver'] as const){
    const cards=catalog[game]
    const heroes=cards.filter(c=>c.hero)
    const items=cards.filter(c=>c.category==='Снаряжение')
    assert.equal(heroes.length,game==='nte'?28:20)
    assert.equal(items.length,game==='nte'?78:137)
    assert.equal(new Set(cards.map(c=>c.path)).size,cards.length)
    for(const c of cards){
      if(c.art)assert.ok(existsSync('public/art/'+c.art+'.webp'),c.art)
      if(c.hero)assert.equal(c.skills?.length,c.notes?.length)
      if(c.hero)assert.ok(c.description&&c.art&&roster[game][c.hero],c.title)
      for(const name of c.members?.flat()??[])assert.ok(heroes.some(h=>h.hero===name),name)
      const d=c.detective,e=c.esper
      const names=d?[...d.motives,...d.implements,...d.epiphanies,...d.catalysts]:e?.weapon?[e.weapon,...e.alt,...e.sets]:[]
      for(const name of names)assert.ok(items.some(i=>i.title===name),name)
      if(c.type||c.item)assert.ok(c.description,c.title)
      if(c.item?.kind==='implements')assert.equal(c.item.parts.length,4)
    }
  }
})

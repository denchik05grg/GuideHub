import type {Game,Guide} from './catalog'
import type {Gear} from './model'
import {combatDefaults,calculateHit} from './combat'
import {arcDetails,silverGear} from './libraryData'
import {snapshotDefaults,resolveWeapon,resolveSet,type Snapshot,type EffectStats} from './equipmentEffects'

// GuideHub reference model v1, not the Genshin KQMS or an account damage prediction.
export const standardSources={
  nte:'https://www.prydwen.gg/neverness-to-everness/guides/modules-stats',
  cartridges:'https://www.prydwen.gg/neverness-to-everness/guides/modules-cartridge',
  silver:'https://tooltip.gg/silver-palace/gear/',
  addenda:'https://silverpalacetracker.com/en/wiki/epiphanies/addenda',
}
export type StandardSettings={quality:number;budget:number;refine:number;trigger:boolean;scale:'atk'|'hp'|'def';kind:'basic'|'skill'|'ultimate'|'tactical';baseAtk:number;baseHp:number;baseDef:number;charge:number;passives?:boolean;weaponRank?:number;snapshot?:Snapshot}
export const standardDefaults:StandardSettings={quality:3,budget:12,refine:5,trigger:false,scale:'atk',kind:'skill',baseAtk:1000,baseHp:10000,baseDef:700,charge:100,passives:true,weaponRank:1,snapshot:snapshotDefaults}
type Stats=EffectStats&{atkFlat?:number;hpFlat?:number;defFlat?:number;resChance?:number;resCrit?:number;healing?:number}
export const statLabels:Record<keyof Stats,string>={attack:'АТК, %',atkFlat:'АТК',health:'HP, %',hpFlat:'HP',defense:'Защита, %',defFlat:'Защита',chance:'Шанс крита, %',crit:'Крит. урон, %',bonus:'Бонус урона, %',charge:'Заряд ульты, %',ignore:'Игнорирование защиты, %',penetration:'Пробивание сопротивления, %',resChance:'Крит резонанса, %',resCrit:'Крит. урон резонанса, %',healing:'Лечение, %'}
const add=(...parts:Stats[]):Stats=>{
  const result:Stats={}
  for(const part of parts)for(const key of Object.keys(part) as (keyof Stats)[])result[key]=(result[key]??0)+(part[key]??0)
  return result
}
const multiply=(stats:Stats,factor:number):Stats=>Object.fromEntries(Object.entries(stats).map(([key,value])=>[key,value*factor]))

// 5-star secondary main stats at +0; equal refinement scales these for every set.
// Source: Tooltip.GG gear database, checked 2026-12-26. Universal slot mains are separate.
export const implementStats:Record<string,Stats&{element?:string;elementBonus?:number}>={
  "Queen's Divine Right":{attack:15,element:'Gravitas',elementBonus:15,crit:10},
  'To Serve and Protect':{attack:15,element:'Fulmen',elementBonus:15,resChance:12},
  "Retainer's Code":{health:25,charge:22.5},
  'The Pre-Argent Light':{health:25,charge:22.5},
  'Hippocratic Oath':{health:15,charge:22.5,healing:8},
  'Cogs of the City':{attack:15,chance:12},
  'Elitism':{attack:15,resCrit:24},
  'Illusion of Life':{attack:30,resCrit:24},
  'Centuries of Wisdom':{attack:15,element:'Alba',elementBonus:10},
  'Hey, Jack':{attack:15,element:'Gravitas',elementBonus:10},
  'The Hunter and the Hunted':{attack:15,charge:22.5,crit:10},
  'Séance Whispers':{health:25,charge:22.5},
  'Embers and Flame':{attack:15,element:'Ignis',elementBonus:15,chance:12},
  'City Grime Alliance':{health:25,charge:22.5},
  'Born With a Silver Spoon':{defense:15,charge:22.5,element:'Alba',elementBonus:10},
  'Flora and Fate':{attack:25,charge:22.5},
}
export function fixedSetStats(game:Game,title:string,element:string,refine:number):Stats{
  if(game==='silver'){
    const {element:attribute,elementBonus,...stats}=implementStats[title]??{}
    return add({atkFlat:325,hpFlat:3528,defFlat:248},multiply(add({atkFlat:162},stats,{bonus:attribute===element?elementBonus??0:0}),1+refine*.2))
  }
  const attribute:Record<string,string>={'Lost Radiance':'Cosmos','Fireflies and the Forest':'Anima','Crimson: Twin Butterflies':'Incantation','Street Boxer':'Lakshana','Quiet Manor':'Mental','Diabolos':'Chaos',"Devil's Blood: Curse":'Psyche'}
  return add({bonus:attribute[title]===element?10:0},
    title==='Shadow Creed'?{attack:10}:title==="Kingdom's Guard"?{defense:15}:title==="Thea's Night Tavern"||title==='Tiny Big Adventure'?{health:10}:title==='Speedy Hedgehog'?{charge:12}:{})
}
const statName=(label:string):keyof Stats|undefined=>{
  const s=label.replaceAll('\u00a0',' ').trim()
  if(/^(CRIT Rate|Шанс крита)$/i.test(s))return 'chance'
  if(/^(CRIT DMG|Крит\. урон)$/i.test(s))return 'crit'
  if(/^(ATK|АТК)\s*%?$/i.test(s))return 'attack'
  if(/^HP\s*%?$/i.test(s))return 'health'
  if(/^DEF\s*%?$/i.test(s))return 'defense'
  if(/^Заряд|Charge|Energy Recharge/i.test(s))return 'charge'
}
export function weaponStats(title:string):Stats{
  const arc=arcDetails.find(x=>x.title===title)
  const motive=silverGear.find(x=>x.kind==='motives'&&x.title===title)
  const meta=(arc?.meta??motive?.meta??'').replaceAll('\u00a0',' ')
  const flat=(label:string)=>Number(meta.match(new RegExp('(?:^| · )'+label+' (?:[\\d,]+ → )?([\\d,]+)(?= · |$)'))?.[1].replaceAll(',','')??0)
  const stats:Stats={atkFlat:flat('(?:ATK|АТК)'),hpFlat:flat('HP')}
  const chunks=meta.split(' · ')
  if(arc){
    const part=chunks.at(-1)??''
    const match=part.match(/^(.*?)\s+([\d.]+)%? → ([\d.]+)%$/)
    if(match){const key=statName(match[1]);if(key)stats[key]=+match[3]}
  }else if(motive){
    const key=statName(chunks.at(-2)??'')
    const value=Number(chunks.at(-1)?.split('/')[0].replace('%',''))
    if(key&&Number.isFinite(value))stats[key]=value // R1; amplification never assumed.
  }
  return stats
}
type Effect={stats:Stats;ignore:number;penetration:number}
function setEffect(game:Game,title:string,element:string,s:StandardSettings,stats:Stats):Effect{
  const effect:Effect={stats:{},ignore:0,penetration:0}
  if(game==='nte'){
    if(title==="Devil's Blood: Curse")effect.stats.bonus=s.trigger?36:18
    if(title==='Diabolos'&&element==='Chaos')effect.penetration=s.trigger?24:12
    // The source repeats 14% for both states; do not invent an enhanced value.
    if(title==='Street Boxer')effect.stats.chance=14
    if(s.trigger){
      if(title==='Shadow Creed')effect.stats.attack=25
      if(title==='Crimson: Twin Butterflies')effect.stats.attack=36
      if(title==='Fireflies and the Forest')effect.stats.crit=56
      if(title==='Quiet Manor'&&element==='Mental')effect.stats.bonus=36
      if(title==='Lost Radiance')effect.ignore=25
      if(title==='Speedy Hedgehog')effect.stats.attack=15
      if(title==='Tiny Big Adventure')effect.stats.health=40
    }
  }else if(s.trigger){
    const charge=s.charge+(stats.charge??0)
    if(title==='Embers and Flame')effect.stats.crit=48
    if(title==='Hippocratic Oath'||title==="Retainer's Code")effect.stats.attack=7
    if(title==='Born With a Silver Spoon')effect.stats.attack=12
    if(title==='The Pre-Argent Light'&&charge>=125)effect.stats.crit=20.2
    if(title==='The Hunter and the Hunted'&&charge>=150)effect.stats.attack=12
    if(title==="Queen's Divine Right"){
      effect.stats.bonus=(s.kind==='skill'?15:0)+(5+(stats.chance??0)>50?12:0)
    }
    // Flora and Fate affects OTHER allies, so it never buffs its own holder here.
  }
  return effect
}
type Allocation={key:keyof Stats;count:number;cartridge:number;value:number}
export type StandardResult={set:string;weapon:string;damage:number;gear:Gear;main:string;allocation:Allocation[];budget:number;rawChance:number;effects:{source:string;stat:keyof EffectStats;value:number;stacks:number;active:boolean}[];passiveKnown:boolean;partial?:string;effectSource?:string}
function distributions(size:number,total:number,cap:number,slots:number=size){
  const rows:number[][]=[]
  const fill=(row:number[],left:number,used:number)=>{
    const remaining=size-row.length
    if(left<0||left>remaining*cap||used>slots)return
    if(!remaining){if(!left)rows.push(row);return}
    for(let value=0;value<=Math.min(cap,left);value++)fill([...row,value],left-value,used+Number(value>0))
  }
  fill([],total,0)
  return rows
}
// Uniform row capacity makes every count vector realizable as five pieces with
// unique stat types per piece. Board geometry and character console effects are excluded.
const nteCounts=new Map<number,number[][]>()
const silverCounts=new Map<number,number[][]>()
function candidates(game:Game,s:StandardSettings){
  const percent=s.scale==='hp'?'health':s.scale==='def'?'defense':'attack'
  const flat=s.scale==='hp'?'hpFlat':s.scale==='def'?'defFlat':'atkFlat'
  const keys:[keyof Stats,keyof Stats,keyof Stats,keyof Stats,keyof Stats]=[percent,flat,'chance','crit','bonus']
  const module= s.scale==='hp'?[5,400,4,8,4]:s.scale==='def'?[7.5,32,4,8,4]:[5,32,4,8,4]
  const cartridge=s.scale==='hp'?[12.5,1000,10,20,10]:s.scale==='def'?[17.5,80,10,20,10]:[12.5,80,10,20,10]
  const main:{key:keyof Stats;value:number}[]=[{key:percent,value:s.scale==='def'?52.5:37.5},{key:'chance',value:30},{key:'crit',value:60},{key:'bonus',value:37.5}]
  if(game==='nte'){
    const quality=Math.max(1,Math.min(4,Math.trunc(s.quality)))
    if(!nteCounts.has(quality))nteCounts.set(quality,distributions(5,5*quality,5))
    const cart=distributions(5,quality,1)
    return {keys,values:module,rows:nteCounts.get(quality)!,cart,cartridge,main}
  }
  const budget=Math.max(4,Math.min(20,Math.trunc(s.budget)))
  if(!silverCounts.has(budget))silverCounts.set(budget,distributions(5,budget,5,4))
  return {keys,values:[6.8,s.scale==='hp'?178:s.scale==='def'?12:17,8.16,16.32,9.52],rows:silverCounts.get(budget)!,cart:[[0,0,0,0,0]],cartridge:[0,0,0,0,0],main:main.slice(0,1).map(item=>({...item,value:0}))}
}
export function compareStandard(game:Game,hero:Guide,weapon:string,sets:string[],settings:StandardSettings=standardDefaults):StandardResult[]{
  const element=(hero.esper??hero.detective)!.element
  const c={seconds:1,defense:0,resist:10,combat:combatDefaults(game),actions:[{label:'Эталонный удар',time:0,cd:0,ratio:100,hits:1,buff:0,scale:settings.scale}]}
  const w=weaponStats(weapon)
  const baseAtk=settings.baseAtk+(w.atkFlat??0),baseHp=settings.baseHp+(w.hpFlat??0)
  const {atkFlat:_atk,hpFlat:_hp,...weaponBonus}=w
  const context={...(settings.snapshot??snapshotDefaults),element,kind:settings.kind,charge:settings.charge}
  const passive=resolveWeapon(weapon,context,settings.weaponRank,hero.detective?.job)
  // Motive percentages in the old catalog already describe the always-on passive.
  // Replace that description with the verified rules, rather than adding it twice.
  const weaponFixed=game==='silver'?(settings.passives?(passive.known?passive.stats:weaponBonus):{}):add(weaponBonus,settings.passives?passive.stats:{})
  const options=candidates(game,settings)
  return sets.map(set=>{
    const fixed=add(fixedSetStats(game,set,element,settings.refine),weaponFixed)
    const timedContext={...context,charge:settings.charge+(fixed.charge??0)}
    const setWithoutCrit=resolveSet(set,{...timedContext,chance:0},settings.trigger)
    const setWithCrit=resolveSet(set,{...timedContext,chance:100},settings.trigger)
    let best:StandardResult|undefined
    for(const main of options.main)for(const cart of options.cart)for(const row of options.rows){
      const rolled:Stats={}
      options.keys.forEach((key,i)=>{rolled[key]=row[i]*options.values[i]+cart[i]*options.cartridge[i]})
      const stats=add(fixed,rolled,{[main.key]:main.value})
      const timedSet=5+(stats.chance??0)>50?setWithCrit:setWithoutCrit
      const effect=settings.snapshot?{stats:timedSet.stats,ignore:timedSet.stats.ignore??0,penetration:timedSet.stats.penetration??0}:setEffect(game,set,element,settings,stats)
      const all=add(stats,effect.stats)
      const rawChance=5+(all.chance??0)
      const gear:Gear={id:'standard',hero:hero.hero!,weapon,set,locked:false,baseAtk,
        atk:baseAtk*(1+(all.attack??0)/100)+(all.atkFlat??0),
        hp:baseHp*(1+(all.health??0)/100)+(all.hpFlat??0),
        def:settings.baseDef*(1+(all.defense??0)/100)+(all.defFlat??0),
        chance:Math.min(100,rawChance),crit:50+(all.crit??0),bonus:all.bonus??0}
      const hit=calculateHit(gear,c.actions[0],{...c,combat:{...c.combat,ignore:Math.min(100,effect.ignore+(weaponFixed.ignore??0)),penetration:effect.penetration+(weaponFixed.penetration??0)}})
      if(!best||hit.average>best.damage){
        best={set,weapon,damage:hit.average,gear,rawChance,passiveKnown:passive.known&&passive.compatible,partial:passive.partial,effectSource:passive.source,
          effects:[...(settings.passives?passive.details.map(detail=>({...detail,source:'Оружие'})):[]),...(settings.snapshot?timedSet.details.map(detail=>({...detail,source:'Сет'})):[])],
          main:game==='nte'?statLabels[main.key]+' +'+main.value+'%':'Фиксированные характеристики комплекта',
          allocation:options.keys.map((key,i)=>({key,count:row[i],cartridge:cart[i],value:row[i]*options.values[i]+cart[i]*options.cartridge[i]})),
          budget:game==='nte'?settings.quality*6:settings.budget}
      }
    }
    return best!
  }).sort((a,b)=>b.damage-a.damage||a.set.localeCompare(b.set))
}

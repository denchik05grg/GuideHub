import type {Kind} from './combat'
import {findEsper} from './nte'
import {detectives} from './libraryData'
import {catalog} from './catalog'
import {resolveWeapon,resolveSet,resolveAllyEffects,type EffectStats,type EffectContext,type EffectEvent} from './equipmentEffects'
import type {Gear,Profile,Config} from './model'
import {calculateSeasonHit,seasonState,seasons} from './seasonDamage'

type Modifier=EffectStats&{resonanceChance?:number;resonanceCrit?:number}
type Applied={source:string;label:string;stats:Modifier}
export type RotationEvent=Config['actions'][number]&{owner:string;normal:number;critical:number;average:number;reason:string;effects:Applied[]}
const itemName=(name:string)=>name.replace(/\s+#\d+$/,'')
const zero={normal:0,critical:0,average:0}
const add=(target:Modifier,source:Modifier)=>{
  for(const key of Object.keys(source) as (keyof Modifier)[])target[key]=(target[key]??0)+(source[key]??0)
}
const difference=(current:Modifier,baseline:Modifier):Modifier=>Object.fromEntries((Object.keys(current) as (keyof Modifier)[]).map(key=>[key,(current[key]??0)-(baseline[key]??0)]))
export function sameEncounter(a:Config,b:Config){
  const keys=['enemyDef','enemyLevel','defRate','stunned','vulnerability','defLoss','resonanceResist'] as const
  return !!a.combat&&!!b.combat&&a.combat.game===b.combat.game&&a.seconds===b.seconds&&a.resist===b.resist&&keys.every(key=>a.combat![key]===b.combat![key])
}

export function simulateSquad(p:Profile,builds:Gear[]){
  const reference=p.rotations?.[builds[0]?.hero]
  const seconds=reference?.seconds??0
  const warnings=new Set<string>()
  const season=p.teamSimulation?.season??'none',seasonHistory=seasonState()
  let valid=!!seconds&&!!builds.length&&new Set(builds.map(g=>g.hero)).size===builds.length
  const histories=new Map(builds.map(g=>[g.hero,[] as EffectEvent[]]))
  const damageHistory:{owner:string;time:number;element:string}[]=[]
  const reactions:{owner:string;time:number;kind:string}[]=[]
  const shields=new Map(builds.map(g=>[g.hero,[] as {start:number;end:number}[]]))
  const cooldowns=new Map<string,number>()
  const casts=new Map<string,boolean>()
  const metadata=(g:Gear)=>findEsper(g.hero)??detectives.find(hero=>hero.name===g.hero)
  const equipment=new Map(builds.map(g=>{
    const list=reference?.combat?catalog[reference.combat.game]:[]
    const weapon=itemName(g.weapon),set=itemName(g.set)
    return [g.hero,{weapon:list.some(c=>c.title===weapon&&(c.type||c.item?.kind==='motives'))?weapon:'',set:list.some(c=>c.title===set&&(c.set||c.item?.kind==='implements'))?set:''}] as const
  }))
  const element=(g:Gear)=>metadata(g)?.element??''
  const identity=(g:Gear)=>detectives.find(hero=>hero.name===g.hero)?.job
  const auto=!!p.teamSimulation?.equipmentEffects
  let expandedActions=0
  if(auto&&!p.teamSimulation?.unbuffedStats){valid=false;warnings.add('Подтверди, что характеристики и бонусы действий не включают временные эффекты предметов.')}
  const actions=builds.flatMap((g,order)=>{
    const config=p.rotations?.[g.hero]
    if(!config||!reference||!sameEncounter(config,reference)){valid=false;warnings.add('У всех участников нужны ротации с одинаковой длительностью и одним врагом.');return []}
    return config.actions.flatMap((action,index)=>{
      const split=action.hits>1&&action.hitInterval!==undefined
      if(split&&action.hits>200){valid=false;warnings.add(g.hero+': точное разбиение ограничено 200 попаданиями на действие.');return []}
      expandedActions+=split?action.hits:1
      if(expandedActions>2000){valid=false;warnings.add('Точная шкала ограничена 2000 событиями на отряд.');return []}
      const attackType=action.attackType??(['basic','skill','ultimate','tactical'].includes(action.trigger??'')?action.trigger as Config['actions'][number]['attackType']:undefined)
      return Array.from({length:split?action.hits:1},(_,hit)=>({g,config,order,index,hit,cast:g.hero+'|'+index,action:split?{...action,time:Math.round((action.time+hit*action.hitInterval!)*1e6)/1e6,hits:1,trigger:hit===0?action.trigger:undefined,attackType}:action}))
    })
  }).sort((a,b)=>a.action.time-b.action.time||a.order-b.order||a.index-b.index)
  if(actions.some((row,i)=>i>0&&row.action.time===actions[i-1].action.time&&row.g.hero!==actions[i-1].g.hero))warnings.add('Есть одновременные действия разных героев: они обработаны в порядке участников. Разнеси их по времени, если порядок бафов важен.')
  const context=(g:Gear,time:number,kind:string):EffectContext=>({
    time,kind,events:histories.get(g.hero)!,element:element(g),boss:p.teamSimulation?.boss??false,
    hp:100,enemyHp:100,broken:reference?.combat?.stunned??false,shielded:shields.get(g.hero)!.some(window=>time>=window.start&&time<window.end),
    chance:g.chance,charge:g.charge??0,
  })
  const timeline:RotationEvent[]=[]
  const manual=[...new Map((p.teamEffects??[]).filter(effect=>builds.some(g=>g.hero===effect.source)).map(effect=>[
    JSON.stringify([effect.source,effect.target,effect.label,effect.start,effect.end,effect.bonus,effect.crit,effect.chance,effect.ignore,effect.penetration,effect.attack??0,effect.resonanceChance??0,effect.resonanceCrit??0]),effect
  ])).values()]
  for(const {g,config,action:a,cast,hit:hitIndex} of actions){
    let reason=a.time>=seconds?'Вне ротации':hitIndex>0?(casts.get(cast)?'':'Откат'):a.time<(cooldowns.get(g.hero+'|'+a.label)??0)?'Откат':''
    if(hitIndex===0)casts.set(cast,!reason)
    const applied:Applied[]=[]
    if(reason){timeline.push({...a,owner:g.hero,...zero,reason,effects:applied});continue}
    if(hitIndex===0)cooldowns.set(g.hero+'|'+a.label,a.time+a.cd)
    const history=histories.get(g.hero)!
    const damageElement=a.damageElement??(a.kind==='mental'?'Mental':['blossom','scorch','nova','resonance'].includes(a.kind??'')?'':element(g))
    // Cast triggers happen before this hit; damage triggers are committed after it.
    if(a.trigger)history.push({kind:a.trigger,time:a.time})
    if(auto&&!a.trigger&&(a.ratio>0||(a.flat??0)>0)&&!['heal','shield','blossom','scorch','nova','resonance','dot'].includes(a.kind??'direct'))warnings.add(g.hero+': у части действий не указан триггер навыка; эффекты использования для них не активируются.')
    if(auto&&a.hits>1)warnings.add(g.hero+': многоударные действия считаются одной группой попаданий. Для точных стаков раздели их по времени.')
    const modifier:Modifier={}
    for(const effect of manual.filter(e=>a.time>=e.start&&a.time<e.end&&(!e.target||e.target===g.hero))){
      const stats:Modifier={attack:effect.attack??0,bonus:effect.bonus,crit:effect.crit,chance:effect.chance,ignore:effect.ignore,penetration:effect.penetration,resonanceChance:effect.resonanceChance??0,resonanceCrit:effect.resonanceCrit??0}
      add(modifier,stats);applied.push({source:effect.source,label:effect.label,stats})
    }
    if(auto){
      const kind=a.attackType??(['basic','skill','ultimate','tactical'].includes(a.trigger??'')?a.trigger!:'unknown')
      const c=context(g,a.time,kind)
      c.element=damageElement
      const weaponName=equipment.get(g.hero)!.weapon
      const weapon=resolveWeapon(weaponName,c,g.weaponRank??1,identity(g))
      if(!weapon.known||!weapon.compatible)warnings.add(g.hero+': пассивка оружия не подтверждена; автоматическая добавка пропущена.')
      if(weapon.partial)warnings.add(g.hero+': '+weapon.partial)
      const weaponBase=resolveWeapon(weaponName,{...c,events:[],shielded:false},g.weaponRank??1,identity(g))
      const own=difference(weapon.stats,weaponBase.stats)
      const ownSharedWeapon=resolveAllyEffects(weaponName,'',c,g.weaponRank??1,identity(g),element(g),false)
      for(const [key,value] of Object.entries(ownSharedWeapon) as [keyof Modifier,number][])if(own[key])own[key]!-=Math.min(own[key]!,value)
      if(Object.values(own).some(Boolean))applied.push({source:g.hero,label:itemName(g.weapon),stats:own})
      add(modifier,own)
      const set=equipment.get(g.hero)!.set
      if(!set)warnings.add(g.hero+': комплект не подтверждён для этой игры; его автоматические эффекты пропущены.')
      if(['Elitism','Hey, Jack','Centuries of Wisdom','City Grime Alliance'].includes(set))warnings.add(g.hero+': временный эффект комплекта '+set+' ещё не автоматизирован.')
      const setContext={...c,chance:g.chance+(modifier.chance??0),charge:c.charge!+(modifier.charge??0)}
      if(set==='Crimson: Twin Butterflies'||set==='Fireflies and the Forest'){
        const attr=set==='Crimson: Twin Butterflies'?'Incantation':'Anima'
        setContext.element=attr
        setContext.events=[...history.filter(e=>e.kind!=='damage'),...damageHistory.filter(e=>e.element===attr).map(e=>({kind:'damage' as const,time:e.time}))]
      }
      const setStats=difference(resolveSet(set,setContext,p.teamSimulation?.affected).stats,resolveSet(set,{...setContext,events:[],charge:g.charge??0,chance:g.chance},false).stats)
      if(set==='Diabolos'&&element(g)==='Chaos'&&reactions.some(e=>e.owner===g.hero&&a.time-e.time<20&&['nova','scorch'].includes(e.kind)))setStats.penetration=12
      if(set==='The Hunter and the Hunted'&&g.charge===undefined||set==='The Pre-Argent Light'&&g.charge===undefined||set==='Séance Whispers'&&g.charge===undefined)warnings.add(g.hero+': не указан заряд ульты комплекта; пороговый эффект не подтверждён.')
      if(set==='Illusion of Life')setStats.resonanceCrit=13.5*Math.min(3,history.filter(e=>e.kind==='damage'&&a.time-e.time<16).length)
      if(set==='To Serve and Protect'&&config.combat!.resonanceChance+(modifier.resonanceChance??0)>=50)setStats.resonanceCrit=28.8
      if(set!=='Flora and Fate'){
        const shared=resolveAllyEffects('',set,setContext,g.weaponRank??1,identity(g),element(g),false)
        for(const [key,value] of Object.entries(shared) as [keyof Modifier,number][])if(setStats[key])setStats[key]!-=Math.min(setStats[key]!,value)
      }
      if(Object.values(setStats).some(Boolean))applied.push({source:g.hero,label:set,stats:setStats})
      add(modifier,setStats)
      const groups=new Map<string,{stats:Modifier;source:string;label:string}>()
      for(const source of builds){
        const sc=context(source,a.time,'unknown')
        const sourceSet=equipment.get(source.hero)!.set,sourceWeapon=equipment.get(source.hero)!.weapon
        const current=resolveWeapon(sourceWeapon,sc,source.weaponRank??1,identity(source))
        const baseline=resolveWeapon(sourceWeapon,{...sc,events:[]},source.weaponRank??1,identity(source))
        sc.charge!+=(current.stats.charge??0)-(baseline.stats.charge??0)
        // Keep distinct items separate; copies of one item use the strongest bonus.
        const entries=[{label:sourceSet,stats:sourceSet==='Flora and Fate'&&source.hero===g.hero?{}:resolveAllyEffects('',sourceSet,sc,source.weaponRank??1,identity(source),element(g),false)},
          {label:sourceWeapon,stats:resolveAllyEffects(sourceWeapon,'',sc,source.weaponRank??1,identity(source),element(g),false)}]
        for(const entry of entries){
          for(const [key,value] of Object.entries(entry.stats) as [keyof Modifier,number][]){
            if(!value)continue
            const group=entry.label+'|'+key
            const previous=groups.get(group)
            if(previous&&previous.source!==source.hero&&entry.label!=='Speedy Hedgehog')warnings.add('Эффекты одинакового предмета '+entry.label+' взяты по максимуму, без сложения. Правило сложения разных владельцев требует проверки в игре.')
            if(!previous||value>(previous.stats[key]??0))groups.set(group,{stats:{[key]:value},source:source.hero,label:entry.label})
          }
        }
      }
      for(const effect of groups.values()){add(modifier,effect.stats);applied.push(effect)}
    }
    const scale=a.scale??'atk',cycle=['blossom','scorch','nova'].includes(a.kind??'direct')
    const attack=(modifier.attack??0)+(a.baseAttackBonus??0)
    const needed=a.ratio<=0||cycle?undefined:scale==='atk'&&attack>0?'baseAtk':scale==='hp'&&(modifier.health??0)>0?'baseHp':scale==='def'&&(modifier.defense??0)>0?'baseDef':undefined
    if(needed&&(g[needed]===undefined||g[needed]!<=0))reason='Не указана '+({baseAtk:'базовая АТК',baseHp:'базовая HP',baseDef:'базовая защита'}[needed])+' комплекта'
    const updated:Gear={...g,atk:g.atk+(a.atkFlat??0)+(g.baseAtk??0)*attack/100,
      hp:g.hp===undefined?undefined:g.hp+(g.baseHp??0)*(modifier.health??0)/100,
      def:g.def===undefined?undefined:g.def+(g.baseDef??0)*(modifier.defense??0)/100,
      bonus:g.bonus+(modifier.bonus??0),chance:Math.min(100,g.chance+(modifier.chance??0)),crit:g.crit+(modifier.crit??0)}
    const encounter={...config,combat:{...config.combat!,ignore:Math.min(100,config.combat!.ignore+(modifier.ignore??0)),penetration:config.combat!.penetration+(modifier.penetration??0),resonanceChance:config.combat!.resonanceChance+(modifier.resonanceChance??0),resonanceCrit:config.combat!.resonanceCrit+(modifier.resonanceCrit??0)}}
    const hit=reason?{...zero,warning:reason}:calculateSeasonHit(season,updated,a,encounter,damageElement,history,seasonHistory)
    if('seasonEffect' in hit&&season!=='none'&&(hit.seasonEffect.bonus||hit.seasonEffect.penetration))applied.push({source:'Сезон',label:seasons[season].ru,stats:{bonus:hit.seasonEffect.bonus,penetration:hit.seasonEffect.penetration}})
    reason=hit.warning
    if(reason){valid=false;warnings.add(reason)}
    timeline.push({...a,owner:g.hero,...hit,reason,effects:applied})
    if(hit.average>0&&!reason){
      if(a.kind==='heal')history.push({kind:'heal',time:a.time})
      else if(a.kind==='shield'){
        history.push({kind:'shield',time:a.time})
        const recipient=a.recipient??g.hero
        if(histories.has(recipient)){
          histories.get(recipient)!.push({kind:'receiveShield',time:a.time})
          if(a.statusSeconds)shields.get(recipient)!.push({start:a.time,end:a.time+a.statusSeconds})
          else warnings.add(g.hero+': длительность щита не указана; усиления за наличие щита не рассчитываются.')
        }
        else warnings.add(g.hero+': получатель щита отсутствует в этом отряде.')
      }else{
        history.push({kind:'damage',time:a.time,element:damageElement});damageHistory.push({owner:g.hero,time:a.time,element:damageElement})
        if(cycle)reactions.push({owner:g.hero,time:a.time,kind:a.kind!})
      }
    }
  }
  const byKind=(events:RotationEvent[],kinds:string[])=>events.filter(e=>kinds.includes(e.kind??'direct')).reduce((sum,e)=>sum+e.average,0)
  const members=builds.map(build=>{
    const events=timeline.filter(e=>e.owner===build.hero),healing=byKind(events,['heal']),shield=byKind(events,['shield'])
    const total=events.reduce((sum,e)=>sum+e.average,0)-healing-shield
    return {name:build.hero,build,events,total,dps:seconds?total/seconds:0,healing,shield,valid:events.every(e=>!e.reason||['Откат','Вне ротации'].includes(e.reason))}
  })
  const total=members.reduce((sum,m)=>sum+m.total,0)
  const last=timeline.filter(event=>!event.reason).at(-1)?.time
  if(last!==undefined&&seconds-last>Math.max(2,seconds*.1))warnings.add('После '+last+' с нет заданных действий. DPS делится на всю длительность '+seconds+' с, включая этот промежуток.')
  const damageByKind=Object.fromEntries((['direct','dot','mental','follow','blossom','scorch','nova','resonance'] as Kind[]).map(kind=>[kind,byKind(timeline,[kind])]))
  return {members,timeline,total,dps:seconds?total/seconds:0,seconds,valid,warnings:[...warnings],damageByKind}
}

export function optimizeSquad(p:Profile,heroes:string[],eligible:(g:Gear)=>boolean,limit=256){
  const events=heroes.reduce((sum,hero)=>sum+(p.rotations?.[hero]?.actions.reduce((total,a)=>total+(a.hitInterval===undefined?1:Math.min(201,a.hits)),0)??0),0)
  const budget=Math.min(limit,Math.max(1,Math.floor(20000/Math.max(1,events))))
  const used=new Set(p.gear.filter(g=>g.locked&&!heroes.includes(g.hero)).flatMap(g=>[g.weapon,g.set]))
  const choices=heroes.map(hero=>{
    const own=p.gear.filter(g=>g.hero===hero),locked=own.find(g=>g.locked)
    return (locked?[locked]:own).filter(eligible)
  })
  let best:ReturnType<typeof simulateSquad>|undefined,combinations=0,searchComplete=true
  const visit=(index:number,builds:Gear[])=>{
    if(combinations>=budget){searchComplete=false;return}
    if(index===choices.length){
      combinations++
      const result=simulateSquad(p,builds)
      if(result.valid&&(!best||result.dps>best.dps))best=result
      return
    }
    for(const g of choices[index]){
      if(used.has(g.weapon)||used.has(g.set))continue
      used.add(g.weapon);used.add(g.set);visit(index+1,[...builds,g]);used.delete(g.weapon);used.delete(g.set)
      if(!searchComplete)break
    }
  }
  visit(0,[])
  return best?{...best,combinations,searchComplete}:undefined
}

import {patterns,roster,type Game} from './catalog'
import type {Gear,Config,Hero,Profile,TeamEffect} from './model'
import {calculateHit} from './combat'
import {findEsper,compatible} from './nte'
import {detectives,silverGear} from './libraryData'
import {optimizeSquad} from './teamRotation'

// Сравнительная модель с настраиваемыми коэффициентами, без скрытых игровых констант.
export function simulate(g:Gear,c:Config,effects:TeamEffect[]=[]) {
  const ready=new Map<string,number>()
  const events=[...c.actions].sort((a,b)=>a.time-b.time).map(a=>{
    const reason=a.time>=c.seconds?'Вне ротации':a.time<(ready.get(a.label)??0)?'Откат':''
    if(!reason)ready.set(a.label,a.time+a.cd)
    if(c.combat&&!reason){
      const active=effects.filter(e=>a.time>=e.start&&a.time<e.end&&(!e.target||e.target===g.hero))
      const sum=(key:'bonus'|'crit'|'chance'|'penetration'|'ignore'|'resonanceChance'|'resonanceCrit')=>active.reduce((total,e)=>total+(e[key]??0),0)
      const attack=active.reduce((total,e)=>total+(e.attack??0),0)+(a.baseAttackBonus??0)
      const usesAttack=(a.scale??'atk')==='atk'&&!['blossom','scorch','nova'].includes(a.kind??'direct')
      if(usesAttack&&attack>0&&g.baseAtk===undefined)return {...a,reason:'Не указана базовая АТК комплекта',normal:0,critical:0,average:0}
      const hit=calculateHit({...g,atk:g.atk+(a.atkFlat??0)+(g.baseAtk??0)*attack/100,bonus:g.bonus+sum('bonus'),crit:g.crit+sum('crit'),chance:Math.min(100,g.chance+sum('chance'))},a,{
        ...c,combat:{...c.combat,penetration:c.combat.penetration+sum('penetration'),ignore:Math.min(100,c.combat.ignore+sum('ignore')),resonanceChance:c.combat.resonanceChance+sum('resonanceChance'),resonanceCrit:c.combat.resonanceCrit+sum('resonanceCrit')}
      })
      return {...a,reason:hit.warning,...hit}
    }
    const raw=reason?0:g.atk*a.ratio/100*a.hits*(1+g.bonus/100)*(1+a.buff/100)*(1-c.defense/100)*(1-c.resist/100)
    return {...a,reason,normal:raw,critical:raw*(1+g.crit/100),average:raw*(1+g.chance*g.crit/10000)}
  })
  const sum=(kind:string)=>!c.combat?0:events.filter(a=>a.kind===kind).reduce((s,a)=>s+a.average,0)
  const healing=sum('heal'),shield=sum('shield')
  const total=events.reduce((sum,a)=>sum+a.average,0)-healing-shield
  return {events,total,dps:total/c.seconds,healing,shield,valid:events.every(e=>!e.reason||['Откат','Вне ротации'].includes(e.reason))}
}
export function rankGear(p:Profile,hero:string,effects:TeamEffect[]=[]) {
  const config=p.rotations?.[hero]??p.config
  return p.gear.filter(g=>g.hero===hero).map(g=>({g,...simulate(g,config,effects)})).sort((a,b)=>Number(b.valid)-Number(a.valid)||b.dps-a.dps)
}
export function unlocks(game:Game,p:Profile) {
  const own=new Set(p.heroes.map(h=>h.name))
  return patterns[game].flatMap(([title,...slots])=>{
    const missing=slots.filter(slot=>!slot.split('|').some(name=>own.has(name)))
    return missing.length===1?[{title,need:missing[0].split('|')}]:[]
  })
}
type Team={title:string,members:Hero[],score:number,replaced:string[]}
export function teams(game:Game,p:Profile,target:string,count:number,scenario:string) {
  const seen=new Map<string,Team>()
  const available=p.heroes
  const ready=new Set(p.gear.map(g=>g.hero))
  function add(title:string,members:Hero[],replaced:string[]) {
    const key=members.map(h=>h.name).sort().join('|')
    const score=members.reduce((s,h)=>s+Math.min(h.level,100)+Number(ready.has(h.name))*10,0)-replaced.length*500
    if((seen.get(key)?.score??-Infinity)<score)seen.set(key,{title,members,score,replaced})
  }
  for(const [title,...slots] of patterns[game]) {
    if(scenario && title!==scenario)continue
    function fill(i:number, taken:Hero[], notes:string[]) {
      if(i===4)return add(title,taken,notes)
      const options=slots[i].split('|')
      const role=roster[game][options[0]]
      for(const h of available) {
        if(taken.includes(h))continue
        const exact=options.includes(h.name)
        if(!exact && (notes.length>=1 || h.role!==role))continue
        fill(i+1,[...taken,h],exact?notes:[...notes,`${options.join(' / ')} → ${h.name}`])
      }
    }
    fill(0,[],[])
  }
  const pool=[...seen.values()].sort((a,b)=>b.score-a.score)
  if(count===1)return pool.filter(t=>!target || t.members.some(h=>h.name===target)).slice(0,5).map(t=>[t])
  // Для каждого набора выбираем совместимые составы, не резервируя первого героя заранее.
  let best:Team[]=[],bestScore=-Infinity
  function visit(i:number,current:Team[],used:Set<string>,score:number) {
    if(current.length===count) {
      if((!target||used.has(target)) && score>bestScore) {best=current;bestScore=score}
      return
    }
    for(let j=i;j<pool.length;j++) {
      const t=pool[j]
      if(score+(count-current.length)*t.score<=bestScore)break
      if(t.members.some(h=>used.has(h.name)))continue
      visit(j+1,[...current,t],new Set([...used,...t.members.map(h=>h.name)]),score+t.score)
    }
  }
  visit(0,[],new Set(),0)
  return best.length?[best]:[]
}

// Название с номером экземпляра служит идентификатором предмета в ручном инвентаре.
export function distribute(p:Profile,members:Hero[],eligible:(gear:Gear)=>boolean=()=>true,effects:TeamEffect[]=[]) {
  const reserved=new Set(p.gear.filter(g=>g.locked && !members.some(h=>h.name===g.hero)).flatMap(g=>[g.weapon,g.set]))
  const used=new Set(reserved)
  const picked=new Map<string,Gear>()
  let result=new Map<string,Gear>(),best=-1
  const pending=[]
  for(const h of members) {
    const list=rankGear(p,h.name,effects).filter(x=>x.valid&&eligible(x.g))
    if(!list.some(x=>x.g.locked)&&p.gear.some(g=>g.hero===h.name&&g.locked))continue
    const locked=list.find(x=>x.g.locked)?.g
    if(locked){
      picked.set(h.name,locked)
      used.add(locked.weapon);used.add(locked.set)
    } else if(list.length)pending.push(list)
  }
  const order=pending.sort((a,b)=>a.length-b.length)
  const free=(g:Gear)=>!used.has(g.weapon)&&!used.has(g.set)
  function search(i:number,score:number) {
    if(i===order.length) {
      if(picked.size>result.size || (picked.size===result.size && score>best)) {
        result=new Map(picked);best=score
      }
      return
    }
    let upper=score,count=picked.size
    for(let j=i;j<order.length;j++){
      const next=order[j].find(x=>free(x.g))
      if(next){upper+=next.dps;count++}
    }
    if(count<result.size || (count===result.size && upper<=best))return
    for(const {g,dps} of order[i]){
      if(!free(g))continue
      picked.set(g.hero,g);used.add(g.weapon);used.add(g.set)
      search(i+1,score+dps)
      picked.delete(g.hero);used.delete(g.weapon);used.delete(g.set)
    }
    search(i+1,score)
  }
  search(0,0)
  return result
}

export function bestSquad(game:Game,p:Profile,target:string){
  return rankSquads(game,p,target)[0]
}
export function rankSquads(game:Game,p:Profile,target:string){
  const owned=new Map(p.heroes.map(h=>[h.name,h]))
  const candidates=new Map<string,Hero[]>()
  for(const [, ...slots] of patterns[game]){
    if(!slots.some(slot=>slot.split('|').includes(target)))continue
    let variants:Hero[][]=[[]]
    for(const slot of slots){
      const options=slot.split('|').map(name=>owned.get(name)).filter((h):h is Hero=>!!h)
      variants=variants.flatMap(group=>options.filter(h=>!group.includes(h)).map(h=>[...group,h]))
    }
    for(const group of variants){
      if(group.some(h=>h.name===target))candidates.set(group.map(h=>h.name).sort().join('|'),group)
    }
  }
  const ranked=[]
  for(const group of candidates.values()){
    if(group.some(h=>!p.rotations?.[h.name]))continue
    const configs=group.map(h=>p.rotations![h.name])
    const reference=configs[0]
    if(configs.some(c=>!c.combat||c.combat.game!==game||c.seconds!==reference.seconds||
      c.resist!==reference.resist||c.combat.enemyDef!==reference.combat?.enemyDef||
      c.combat.enemyLevel!==reference.combat?.enemyLevel||c.combat.defRate!==reference.combat?.defRate||
      c.combat.stunned!==reference.combat?.stunned||c.combat.vulnerability!==reference.combat?.vulnerability||
      c.combat.defLoss!==reference.combat?.defLoss))continue
    const effects=(p.teamEffects??[]).filter(e=>group.some(h=>h.name===e.source))
    const eligible=(g:Gear)=>{
      if(game==='nte'){
        const hero=findEsper(g.hero)
        return !!hero&&compatible(hero,g.weapon)
      }
      const motive=silverGear.find(m=>m.kind==='motives'&&m.title===g.weapon.replace(/\s+#\d+$/,''))
      return !motive||motive.meta.startsWith(detectives.find(h=>h.name===g.hero)?.job+' ')
    }
    if(p.teamSimulation?.equipmentEffects||p.teamSimulation?.season&&p.teamSimulation.season!=='none'){
      const result=optimizeSquad(p,group.map(h=>h.name),eligible)
      if(result)ranked.push(result)
      continue
    }
    const gear=distribute(p,group,eligible,effects)
    if(gear.size!==4)continue
    const members=group.map(h=>{
      const build=gear.get(h.name)!
      return {name:h.name,build,...simulate(build,p.rotations![h.name],effects)}
    })
    if(members.some(m=>!m.valid))continue
    ranked.push({members,seconds:reference.seconds,total:members.reduce((sum,m)=>sum+m.total,0),dps:members.reduce((sum,m)=>sum+m.dps,0),timeline:undefined,damageByKind:undefined,warnings:[] as string[],combinations:1,searchComplete:true})
  }
  return ranked.sort((a,b)=>b.dps-a.dps)
}

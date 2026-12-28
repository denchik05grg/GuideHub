import {calculateHit} from './combat'
import type {Config,Gear} from './model'
import type {EffectEvent} from './equipmentEffects'

export const seasonIds=['none','heartforge','brainstorm-first','brainstorm-second'] as const
export type Season=typeof seasonIds[number]
export const seasons={
  heartforge:{game:'nte',ru:'Heartforge · NTE',en:'Heartforge · NTE',endsAt:'2026-12-30T21:00:00Z',url:'https://www.reddit.com/r/NevernessToEverness/comments/1ym0vu7/heartforge_circle/'},
  'brainstorm-first':{game:'silver',ru:'Мозговой штурм · первая половина',en:'Brainstorm · first half',endsAt:'2027-01-10T20:00:00Z',url:'https://allthings.how/silver-palace-thought-experiment/'},
  'brainstorm-second':{game:'silver',ru:'Мозговой штурм · вторая половина',en:'Brainstorm · second half',endsAt:'2027-01-10T20:00:00Z',url:'https://allthings.how/silver-palace-thought-experiment/'},
} as const
export type SeasonState={crits:{time:number;chance:number;hits:number}[]}
export const seasonState=():SeasonState=>({crits:[]})
type Action=Config['actions'][number]
// Cast windows use [start,end). Critical debuffs apply after the triggering hit.
// Fractional critical chance is evaluated as an expectation, never as a guaranteed proc.
export function calculateSeasonHit(season:Season,g:Gear,a:Action,c:Config,element:string,events:EffectEvent[],state:SeasonState){
  const base=()=>calculateHit(g,a,c)
  const unchanged={bonus:0,penetration:0,procChance:0}
  if(season==='none')return {...base(),seasonEffect:unchanged}
  const fail=(warning:string)=>({...base(),warning,seasonEffect:unchanged})
  if(c.combat?.game!==seasons[season].game)return fail('Сезонный сценарий относится к другой игре.')
  const kind=a.kind??'direct'
  if(kind==='heal'||kind==='shield')return {...base(),seasonEffect:unchanged}
  if(season==='heartforge'){
    if(['blossom','scorch','nova'].includes(kind))return fail('Влияние Heartforge на реакции не подтверждено; полный сезонный DPS недоступен.')
    const damageElement=kind==='mental'?'Mental':element
    if(!['Cosmos','Anima','Incantation','Chaos','Psyche','Lakshana','Mental'].includes(damageElement)&&(a.ratio>0||(a.flat??0)>0))return fail('Для сезонного расчёта укажи тип урона действия.')
    const bonus=damageElement==='Mental'?15:['Chaos','Psyche'].includes(damageElement)?30:0
    return {...calculateHit({...g,bonus:g.bonus+bonus},a,c),seasonEffect:{...unchanged,bonus}}
  }
  if(a.hits>1&&a.hitInterval===undefined)return fail('Для сезонного окна раздели попадания по времени: укажи интервал между ними.')
  if(season==='brainstorm-first'){
    const active=events.some(event=>event.kind==='tactical'&&event.time<=a.time&&a.time-event.time<20)
    const bonus=active?100:0
    return {...calculateHit({...g,bonus:g.bonus+bonus},a,c),seasonEffect:{...unchanged,bonus}}
  }
  if(kind==='resonance')return fail('Срабатывание сезонного снижения сопротивления от крита резонанса не подтверждено.')
  const procChance=1-state.crits.filter(event=>event.time<=a.time&&a.time-event.time<20)
    .reduce((miss,event)=>miss*Math.pow(1-event.chance,event.hits),1)
  const before=base()
  const after=element==='Ignis'?calculateHit(g,a,{...c,resist:c.resist-45}):before
  const result={...before,
    normal:before.normal*(1-procChance)+after.normal*procChance,
    critical:before.critical*(1-procChance)+after.critical*procChance,
    average:before.average*(1-procChance)+after.average*procChance,
    seasonEffect:{bonus:0,penetration:element==='Ignis'?45*procChance:0,procChance},
  }
  if(!before.warning&&kind!=='dot'&&before.average>0)state.crits.push({time:a.time,chance:Math.max(0,Math.min(1,g.chance/100)),hits:a.hits})
  return result
}

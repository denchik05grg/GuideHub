import {weapons,bonuses} from './nte'
import {arcDetails,silverGear} from './libraryData'
import type {Guide} from './catalog'
import type {Editor} from './model'
import {SetComparison} from './SetComparison'

const free:Record<string,string>={
  Umbrella:'Задание «Подготовка к дождю»',
  'The Lucidity Mystery':'План развития · задания этапов 1, 5–8',
  'The Wild Ones Mystery':'План развития · этап 5',
  'The Festival Drinks Mystery':'План развития · этап 6',
  'The Formalism Mystery':'План развития · этап 7',
  'The Burned to Cinders Mystery':'Пройди эпилог шестого акта',
  'The Resurrection Mystery':'Истинная концовка истории Фирто'
}
const exchange=['The Snow White Mystery','The Little Mermaid Mystery']
type Entry={title:string;rank:string;info:string;effect:string;estimate:number}

// Средний прямой удар, без условных пассивок и командных усилений.
function estimate(meta:string,bonus=0){
  const atk=Number(meta.match(/(?:ATK|АТК) (?:\d+ → )?(\d+)/)?.[1]??0)
  const stat=meta.split(' · ').at(-1)?.replaceAll('\u00a0',' ')??''
  const value=Number(stat.split(' → ').at(-1)?.match(/[\d.]+/)?.[0]??0)/100
  const attack=(1000+atk)*(1+(/^(ATK|АТК) /.test(stat)?value:0))
  const chance=Math.min(1,0.5+(/^(CRIT Rate|Шанс крита)/i.test(stat)?value:0))
  const crit=1+(/^CRIT DMG/i.test(stat)?value:0)
  return attack*(1+chance*crit)*(1+bonus)
}
export function loadout(g:Guide){
  const e=g.esper,d=g.detective
  const picks=e?[e.weapon,...e.alt].filter(Boolean):d!.motives
  const pool=e?weapons[e.arc]:silverGear.filter(i=>i.kind==='motives'&&i.meta.startsWith(d!.job+' ')).map(i=>i.title)
  const choices=[...new Set([...picks,...pool])].filter(t=>pool.includes(t))
  const arms:Entry[]=choices.map(title=>{
    const arc=arcDetails.find(x=>x.title===title)
    const motive=silverGear.find(x=>x.title===title)
    const rank=arc?.meta.split(' ')[0]??motive?.meta.match(/★+/)?.[0]??''
    const info=free[title]?'Бесплатно · '+free[title]:exchange.includes(title)?'Обмен за 500 000 старинных монет':
      picks.includes(title)?'Из сборки героя':'Подходит по типу'
    return {title,rank,info,effect:arc?.effect??motive?.effect??'',estimate:estimate(arc?.meta??motive!.meta)}
  })
  const base=arms.find(a=>free[a.title])??arms.find(a=>exchange.includes(a.title))??
    arms.find(a=>a.rank==='A'||a.rank==='★★★★')??arms[0]
  const preferred=e?e.sets:d!.implements
  const all=e?Object.keys(bonuses):silverGear.filter(x=>x.kind==='implements').map(x=>x.title)
  const sets:Entry[]=[...new Set([...preferred,...all])].map(title=>{
    const gear=silverGear.find(i=>i.title===title)
    const first=e?bonuses[title]?.[0]??'':''
    const atk=first.match(/^Атака \+([\d.]+)%/)
    const element=first.match(/^Урон (\w+) \+([\d.]+)%/)
    const bonus=atk?Number(atk[1]):element&&(element[1]===e?.element||element[1]==='Mental'&&e?.element==='Psyche')?Number(element[2]):0
    const second=e?bonuses[title]?.[1]??'':''
    const attack=second.startsWith('После навыка атака')?25:second.startsWith('Ульта владельца')?15:0
    const damage=second.startsWith('Урон +18%')?18:0
    const skill=title==="Queen's Divine Right"?15:0
    const teamAtk=title==='Hippocratic Oath'?7:title==='The Hunter and the Hunted'||title==='Flora and Fate'?12:0
    const crit=title==='Embers and Flame'?48:0
    const factor=(1+(attack+teamAtk)/100)*(1+(damage+skill)/100)*(1+crit/300)
    const note=attack||damage||skill||teamAtk||crit?'Учтён активный бонус':'Без дополнительного бонуса к удару'
    return {title,estimate:estimate('',bonus/100)*factor,rank:e?'2 / 4 части':'4 части',info:(preferred.includes(title)?'Из сборки героя':'Другие комплекты')+' · '+note,
      effect:e?bonuses[title]?.join(' · ')??'':gear?.effect??''}
  })
  return {arms,sets,base}
}

export function GearRoster({guide,inspect,kind,game,p,patch,openTeams,openAccount}:{kind:string;guide:Guide;inspect:(title:string)=>void;openTeams?:()=>void;openAccount?:()=>void}&Editor){
  return <SetComparison key={guide.path+kind} game={game} guide={guide} p={p} patch={patch} inspect={inspect} kind={kind==='weapon'?'weapon':'set'} openTeams={openTeams} openAccount={openAccount}/>
}

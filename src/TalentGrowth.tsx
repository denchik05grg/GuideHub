import {useState} from 'react'
import nteLevels from './nteLevels.json'
import curves from './talentLevels.json'
import type {Guide} from './catalog'
import {ru} from './ru'

import {talentAdvice} from './talentAdvice'
import {SkillVideo} from './SkillVideo'

const sections:Record<string,string>={
  'Атака':'Базовая атака','Контратака':'Базовая атака','Базовая серия':'Базовая атака',
  'Усиленная форма':'Навык','Атака из резерва':'QTE','Поддержка':'QTE'
}
const kind=['Базовая атака','Навык','Ульта','Тактическая атака','Пассивный навык']
const groups={Melee:'Базовая атака',Skill:'Навык',UltraSkill:'Ульта',QTE:'QTE'}
const fmt=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
type Row={name:string;parts:number[];values?:number[];count?:number}


export function TalentGrowth({card}:{card:Guide}){
  const e=card.esper,d=card.detective
  const slug=(e??d)!.slug
  const source=nteLevels[slug as keyof typeof nteLevels]
  const order=e?.skills?e.skills.split(' → '):slug==='ellie'?['Ульта','Навык','Базовая атака','QTE']:[]
  const tip=talentAdvice[slug]
  const pick=tip.first??1
  const first=order[0]??kind[pick]
  const last=order.at(-1)??kind[tip.last!]
  const levels:Record<string,{values:number[];count:number}>|undefined=curves[slug as keyof typeof curves]
  const rows:Row[]=d?d.skills.map((_,i)=>({
    name:kind[i],parts:[i],...levels?.[String(i)]
  })):Object.entries(groups).map(([key,name])=>({
    name,parts:[],...levels?.[key]
  }))
  if(e){
    for(const [i,note] of (card.notes??[]).entries()){
      const prefix=note.split(' · ')[0]
      const category=sections[prefix]??prefix
      let group=rows.find(r=>r.name===category)
      if(!group){
        group={name:category,parts:[]}
        rows.push(group)
      }
      group.parts.push(i)
    }
  }
  rows.sort((a,b)=>Number(b.name===first)-Number(a.name===first))
  const skillName=(i:number)=>ru(card.skills?.[i]??'')
  const priority=(id:number|undefined,label:string)=>id===undefined?label:label+' · '+skillName(id)
  const [index,select]=useState(0)
  const [level,setLevel]=useState(1)
  const row=rows[index]
  const values=row.values
  const current=Math.min(level,values?.length??1)
  return <section className="growth">
    <div className="talent-start">
      <small>В первую очередь</small>
      <h3>{priority(tip.first,first)}</h3>
      <p>{tip.reason}</p>
      <small>Можно оставить на низком уровне</small>
      <h3>{priority(tip.last,last)}</h3>
      <p>{tip.delay}</p>
    </div>
    {order.length>0&&<div className="upgrade-order">{order.map((v,i)=><span key={i}>{i+1}. {v}</span>)}</div>}
    <details><summary>Как распределить материалы на аккаунте</summary>
      <p>Доведи основной источник урона одного бойца до доступного предела. Затем вложись в усиления, которые работают весь цикл, и прокачай лечение или щит до комфортного прохождения. Редкие удары оставь напоследок.</p>
      <p>Если навык даёт 60% урона за цикл, его усиление на 8% прибавит около 4,8% к урону цикла при тех же условиях. При одинаковой цене прокачки сравнивай именно этот прирост.</p>
    </details>
    <div className="talent-levels">
      <h3>Способности и прирост по уровням</h3>
      <div className="ability-switch">{rows.map((r,i)=>
        <button className="soft" key={r.name} aria-pressed={index===i} onClick={()=>select(i)}>{r.name}</button>)}</div>
      <div className="talent-description" key={row.name}>
        {row.parts.map(i=>{
          const title=skillName(i)
          const [tag,...lines]=(card.notes?.[i]??'').split(' · ')
          const description=d?tag:lines.join(' · ')
          return <article key={i}>
            {e&&tag!==row.name&&<small>{tag}</small>}
            <h3>{title}</h3>
            {description&&<p>{ru(description)}</p>}
            <SkillVideo slug={slug} index={i} title={card.title+' · '+title}/>
          </article>
        })}
        {!row.parts.length&&<p>Описание этой способности пока отсутствует в каталоге.</p>}
      </div>
      {values?<>
      <div className="level-result"><strong>{fmt(values[current-1])}%</strong>
        <span>{row.name} · ур. {level} · {current===1?'база':'+'+fmt(values[current-1]-100)+'% к первому уровню'}</span>
      </div>
      <input aria-label="Уровень способности" type="range" min="1" max={values.length} value={current} onChange={ev=>setLevel(+ev.target.value)}/>
      <small>Все способности на ур. 1 — 100%. Повышается только выбранная способность. Остальные остаются на первом уровне.</small>
      <div className="level-bars">{values.map((v,i)=><button key={i} aria-pressed={current===i+1} onClick={()=>setLevel(i+1)}>
        <span>Ур. {i+1}</span>
        <span className="gear-track"><i style={{width:100*v/Math.max(...values)+'%'}}/></span>
        <b>{fmt(v/values[0]*100)}%</b>
        <small>{i===0?'База':'+'+fmt((v/values[i-1]-1)*100)+'% к ур. '+i}</small>
      </button>)}</div>
      <p>На каждом уровне складываем растущие процентные коэффициенты способности с учётом повторов и делим на сумму на ур. 1. Это индекс прокачки способности, а не прирост общего урона героя.</p>
      <small>Учтено строк в таблице: {row.count}. Фиксированные прибавки, длительность и откат в индекс не входят.</small><br/>
      <a target="_blank" rel="noreferrer" href={source?'https://nte.nanoka.cc/character/'+source.id:'https://silverpalace.life/characters/'+slug+'/skills/'}>{source?'Nanoka · NTE 1.5.4':'SilverPalace.life · коэффициенты'}</a>
      </>:<p>{row.name==='Пассивный навык'?'Для пассивных эффектов нет отдельной шкалы прокачки.':'Для этой способности пока нет подтверждённых коэффициентов по уровням.'}</p>}
    </div>
  </section>
}

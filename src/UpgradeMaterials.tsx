import {t as i18nText,numberLocale} from './i18n'
import {useState} from 'react'
import {PackageOpen, Sparkles} from 'lucide-react'
import materialIcons from './materialIcons.json'
import nte from './nteCosts.json'
import silver from './silverCosts.json'
import {loadout} from './GearRoster'
import type {Guide} from './catalog'
import {ru} from './ru'

type Cost=Record<string,number>
type HeroCost={
  hero:Cost[]
  Skill?:Cost[]
  skill?:Cost[]
  passive?:Cost[]|Cost
  City?:Cost[]
  CityExtra?:Cost[]
  exp?:Cost
  nodes?:[string,string,Cost][]
}
type Stages={name:string;steps:Cost[];levels:number[];source:string;note?:string}
type Range=[number,number]
const num=(value:number)=>value.toLocaleString(numberLocale())
const title=(key:string)=>ru((nte.labels as Record<string,string>)[key]??key)
const sequence=(count:number)=>Array.from({length:count+1},(_,i)=>i+1)
const url=(key:string)=>{
  const path=(nte.links as Record<string,string>)[key]
  return path.startsWith('https:')?path:'https://nte.nanoka.cc/'+path
}
const nteData=nte.costs as unknown as Record<string,HeroCost|Cost[]>
const silverData=silver as unknown as Record<string,HeroCost|Cost[]>
const maxCostSource='https://www.ntebuild.com/stats'
const weaponExp:Stages={
  name:'Опыт дуги · полный путь',steps:[{'Опыт дуги (примерно)':3640000,'Beetle Coin':1092099}],levels:[1,80],source:maxCostSource,
  note:'Оценка опыта по данным сообщества за весь путь 1 → 80. Отключи строку, если дуга уже частично прокачана.'
}
function weaponInfo(name:string,isNte:boolean):Stages{
  const steps=(isNte?nteData:silverData)[name] as Cost[]
  return {name:ru(name),steps,levels:isNte?[20,30,40,50,60,70,80]:[1,20,30,40,50,60,70,80],
    source:isNte?url(name):'https://silverpalace.life/ru/database/motives/'+name.toLowerCase().replaceAll(' ','-')+'/',
    note:isNte?'Показана стоимость прорывов дуги. Затраты на опыт показаны отдельно. Повышение ранга копиями не учтено.':
    'Для каждого этапа учтены опыт мотива, унции и предметы возвышения на указанном рубеже.'}
}
function heroInfo(card:Guide):Stages[]{
  const e=card.esper,d=card.detective
  const slug=(e??d)!.slug
  const data=(e?nteData:silverData)[slug] as HeroCost
  const page=e?url(slug):'https://silverpalace.life/ru/characters/'+slug+'/'
  const source=e?page:page+'skills/'
  const ability=data.Skill??data.skill!
  const blocks:Stages[]=[{name:e?'Прорывы персонажа':'Повышение потенциала',steps:data.hero,levels:[20,30,40,50,60,70,80],source:page,
    note:'Выбери уже открытый предел и желаемый максимум. Например, 20 → 30 означает один прорыв на ур. 20. Опыт за обычные уровни сюда не входит.'}]
  if(e)blocks.push({name:'Опыт персонажа · полный путь',levels:[1,80],source:maxCostSource,
    steps:[{'Опыт персонажа':6494000,'Beetle Coin':1622891}],
    note:'Расчёт за все обычные уровни с 1 до 80. Монеты посчитаны по сумме NTE Build за вычетом прорывов и четырёх навыков. Отключи строку для частичной прокачки.'})
  if(data.exp)blocks.push({name:'Опыт персонажа · полный путь',levels:[1,80],steps:[data.exp],source:page,note:'Полная стоимость уровней без повышения потенциала. Для частичной прокачки нет разбивки опыта.'})
  const names=d?['Базовая атака','Навык','Ульта','Тактическая атака']:['Базовая атака','Навык','Ульта','QTE']
  names.forEach((name,i)=>blocks.push({name:d?name+' · '+ru(d.skills[i]):name,levels:sequence(ability.length),steps:ability,source}))
  if(data.passive){
    const steps=Array.isArray(data.passive)?data.passive:[data.passive]
    blocks.push({name:d?'Пассивный навык · '+ru(d.skills[4]):'Пассивные навыки',steps,levels:[0,...steps.map((_,i)=>i+1)],source,
      note:d?'Изучается один раз.':'Число открытых пассивных навыков. Первый доступен после второго прорыва, следующий — после четвёртого.'})
  }
  for(const [i,steps] of [data.City,data.CityExtra].entries()){
    if(steps)blocks.push({name:'Городская способность'+(i?' · дополнительная':''),steps,levels:[0,...steps.map((_,j)=>j+1)],source})
  }
  data.nodes?.forEach(([bonus,req,cost],i)=>blocks.push({name:'Узел '+(i+1)+' · '+bonus,levels:[0,1],steps:[cost],source,note:req}))
  return blocks
}
export function sumCosts(entries:Cost[]){
  const total:Cost={}
  for(const entry of entries)for(const [key,n] of Object.entries(entry))total[key]=(total[key]??0)+n
  return total
}
function MaterialIcon({name}:{name:string}){
  const [failed,setFailed]=useState(false)
  const src=(materialIcons as Record<string,string>)[name]
  const experience=name.startsWith('Опыт ')
  return <span className="material-icon" title={i18nText(experience?'Суммарный опыт':!src||failed?'Иконка материала пока недоступна':title(name))}>
    {src&&!failed?<img src={import.meta.env.BASE_URL+src.replace(/^\//,'')} alt="" width={48} height={48} loading="lazy" onError={()=>setFailed(true)}/>:
      experience?<Sparkles size={24} aria-label={i18nText("Суммарный опыт")}/>:<PackageOpen size={24} aria-label={i18nText("Иконка материала пока недоступна")}/>}
  </span>
}
function List({items}:{items:Cost}){
  return <div className="farm-list">{Object.entries(items).map(([k,v])=>
    <div key={k}><MaterialIcon name={k}/><span className="material-name">{i18nText(title(k))}</span><b>× {i18nText(num(v))}</b></div>
  )}</div>
}
function CostTable({part,range,update}:{part:Stages;range:Range;update:(r:Range)=>void}){
  const [low,high]=range
  const label=(i:number)=>part.levels[i]
  const selected=part.steps.slice(low,high)
  const toggle=part.steps.length===1
  return <details className="cost-card">
    <summary><b>{i18nText(toggle?(high?'Включено':'Пропустить'):label(low)+' → '+label(high))}</b>{i18nText(part.name)}</summary>
    {i18nText(part.note&&<p>{i18nText(part.note)}</p>)}
    {toggle?<label className="cost-check"><input type="checkbox" checked={high===1} onChange={ev=>update([0,Number(ev.target.checked)])}/>{i18nText("Включить в итог")}</label>:
      <div className="cost-range">
        <label>{i18nText("Сейчас")}<select value={low} onChange={ev=>update([+ev.target.value,Math.max(high,+ev.target.value)])}>
          {part.levels.map((n,i)=><option key={n} value={i}>{n}</option>)}</select></label>
        <label>{i18nText("Цель")}<select value={high} onChange={ev=>update([low,+ev.target.value])}>
          {part.levels.map((n,i)=><option key={n} disabled={i<low} value={i}>{n}</option>)}</select></label>
      </div>}
    {selected.length?<><List items={sumCosts(selected)}/>
      {selected.length>1&&<details><summary>{i18nText("По этапам")}</summary>{selected.map((cost,i)=><div key={i}>
        <h4>{label(low+i)} → {label(low+i+1)}</h4><List items={cost}/>
      </div>)}</details>}</>:<small>{i18nText("Этот раздел не входит в итог.")}</small>}
    <a className="cost-source" target="_blank" rel="noreferrer" href={part.source}>{i18nText("Таблица материалов ↗")}</a>
  </details>
}
export function UpgradeMaterials({card}:{card:Guide}){
  const e=card.esper,d=card.detective
  const gear=card.hero?loadout(card).arms:[]
  const [item,choose]=useState(gear[0]?.title??card.title)
  const [ranges,edit]=useState<Record<string,Range>>({})
  const [withWeapon,include]=useState(true)
  const parts=card.hero?heroInfo(card):[]
  const weapon=weaponInfo(item,!!(e||card.type))
  const includeArm=!card.hero||withWeapon&&gear.length>0
  const extraExp=e||card.type
  const shown=includeArm?[...parts,weapon,...(extraExp?[weaponExp]:[])]:parts
  const range=(part:Stages):Range=>ranges[part.name]??[0,part.steps.length]
  const total=sumCosts(shown.flatMap(part=>part.steps.slice(...range(part))))
  const section=(part:Stages)=><CostTable key={part.name} part={part} range={range(part)}
    update={r=>edit({...ranges,[part.name]:r})}/>
  const firstSkill=parts.findIndex(part=>part.name.startsWith('Базовая атака'))
  const skillEnd=firstSkill+4
  const extra=parts.slice(skillEnd)
  const direct=card.hero?(e?'Дуга':'Мотив'):ru(item)
  return <div className="materials">
    <h3>{i18nText("Материалы прокачки")}</h3>
    {(e||card.type)&&<p>{i18nText("Полный расчёт включает опыт с 1 до 80. Отключи его для частичной прокачки.")}</p>}
    {i18nText(card.hero&&<p>{i18nText("По умолчанию выбран путь до максимума. Раскрой раздел, чтобы указать текущий и целевой уровни.")}</p>)}
    {e&&!parts.some(x=>x.name==='Пассивные навыки')&&<p>{i18nText("Предварительные данные версии 1.6. Пассивные и городские способности пока не учтены.")}</p>}
    {i18nText(card.hero&&<>
      <h4>{i18nText("Персонаж")}</h4>
      {parts.slice(0,firstSkill).map(section)}
      <h4>{i18nText("Способности")}</h4>
      <small>{i18nText("Для каждого активного навыка можно задать свой диапазон. Стоимость общих материалов складывается.")}</small>
      <div className="actions">
        <button className="soft" onClick={()=>edit({...ranges,...Object.fromEntries(parts.slice(firstSkill,skillEnd).map(part=>[part.name,[0,0]]))})}>{i18nText("Все на ур. 1")}</button>
        <button className="soft" onClick={()=>edit({...ranges,...Object.fromEntries(parts.slice(firstSkill,skillEnd).map(part=>[part.name,[0,part.steps.length]]))})}>{i18nText("Все на максимум")}</button>
      </div>
      {parts.slice(firstSkill,skillEnd).map(section)}
      {extra.filter(part=>part.steps.length>1||!part.name.startsWith('Узел ')).map(section)}
      {d&&<details><summary>{i18nText("Узлы характеристик · ")}{extra.length-1}</summary>{extra.filter(part=>part.name.startsWith('Узел ')).map(section)}</details>}
      <h4>{i18nText(direct)}</h4>
      <label className="cost-check"><input type="checkbox" checked={withWeapon} onChange={ev=>include(ev.target.checked)}/>{i18nText("Считать оружие вместе с героем")}</label>
      {withWeapon&&<select aria-label={i18nText("Оружие для прокачки")} value={item} onChange={ev=>choose(ev.target.value)}>{gear.map(x=><option key={x.title} value={x.title}>{i18nText(ru(x.title))} · {i18nText(x.rank)}</option>)}</select>}
    </>)}
    {includeArm&&section(weapon)}
    {includeArm&&extraExp&&section(weaponExp)}
    <div className="cost-total" aria-live="polite">
      <h3>{i18nText("Всего нужно · ")}{Object.keys(total).length} {i18nText(" видов")}</h3>
      {Object.keys(total).length?<List items={total}/>:<p>{i18nText("Цели достигнуты. Материалы не нужны.")}</p>}
    </div>
    {i18nText(card.hero&&<button className="soft" onClick={()=>{edit({});include(true);choose(gear[0].title)}}>{i18nText("Сбросить расчёт")}</button>)}
    {(e||card.type)&&<small>{i18nText("Названия материалов NTE переведены для удобства. Под ними указан английский оригинал.")}</small>}
  </div>
}

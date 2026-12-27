import {useState} from 'react'
import {catalog,type Game,type Guide} from './catalog'
import type {Editor} from './model'
import {TeamEquipment,guideEquipment} from './TeamEquipment'

const starters={nte:['mint','adler','haniel','aurelia'],silver:['cordelia','alf','lorin','firtho']}
const slug=(g:Guide)=>(g.esper??g.detective)!.slug
const keyOf=(cards:Guide[])=>cards.map(c=>c.hero).sort().join('|')

export function SquadChart({game,guide,teams,hero,p,patch}:{game:Game;guide:Guide;teams:Guide[];hero:(name:string)=>Guide;p:Editor['p'];patch:Editor['patch']}){
  const free=starters[game].map(id=>catalog[game].find(c=>c.hero&&slug(c)===id)!)
  const starter=[guide]
  const role=(card:Guide)=>card.detective?.role??card.esper?.role
  const roles=new Set([role(guide)])
  for(const card of free){
    if(starter.length<4&&card!==guide&&!roles.has(role(card))){
      starter.push(card);roles.add(role(card))
    }
  }
  for(const card of free){
    if(starter.length<4&&!starter.includes(card))starter.push(card)
  }
  const heroes=catalog[game].filter(x=>x.hero)
  const [chosen,setChosen]=useState(()=>starter)
  const [slot,setSlot]=useState(1)
  const [query,search]=useState('')
  const [picking,pick]=useState(false)
  const target=guide.hero!
  function replace(card:Guide){
    if(slot===0||card.hero===target)return
    const copy=[...chosen]
    const other=copy.indexOf(card)
    if(other>=0)copy[other]=copy[slot]
    copy[slot]=card
    setChosen(copy);pick(false);search('')
  }
  const portrait=(c:Guide)=><img src={import.meta.env.BASE_URL+'art/'+c.art+'.webp'} alt=""/>
  const roster=new Map<string,Guide[]>()
  for(const team of teams){
    let variants:Guide[][]=[[]]
    for(const members of team.members!){
      const choices=members.includes(target)?[target]:members
      variants=variants.flatMap(row=>choices.map(n=>[...row,hero(n)]))
    }
    for(const cards of variants){
      if(cards.length===4&&cards.every(Boolean)&&cards.some(c=>c.hero===target)&&new Set(cards).size===4){
        roster.set(keyOf(cards),[guide,...cards.filter(c=>c.hero!==target)])
      }
    }
  }
  return <div className="team-comparison">
    <div className="squad-heading">
      <div><small>Твой отряд</small><h3>{guide.title}{keyOf(chosen)===keyOf(starter)?' + F2P':''}</h3></div>
      <button className="soft" onClick={()=>{setChosen(starter);pick(false)}}>Взять F2P</button>
    </div>
    <p>Выбирай напарников, оружие и сеты каждого героя. По умолчанию стоят примеры из гайдов, ★ отмечены рекомендации. Выбор сохраняется для каждого героя.</p>
    <div className="party-four">{chosen.map((card,i)=><article className="party-member" key={card.hero}>
      <button className="party-hero" disabled={i===0} aria-pressed={picking&&i===slot} onClick={()=>{pick(!picking||slot!==i);setSlot(i);search('')}}>
        {portrait(card)}<b>{card.title}</b><small>{card.detective?.style??card.esper?.role}</small><span>{i===0?'Основной герой':'Заменить'}</span>
      </button>
      <TeamEquipment game={game} hero={card} value={p.loadouts?.[card.hero!]??guideEquipment(card)}
        change={value=>patch({loadouts:{...p.loadouts,[card.hero!]:value}})}/>
    </article>)}</div>
    <small>Выбор предметов сохраняется автоматически. Для расчёта урона добавь итоговые характеристики в «Моих персонажах».</small>
    {picking&&<div className="party-pick">
      <div className="actions"><input placeholder="Найти персонажа" aria-label="Поиск замены" value={query} onChange={ev=>search(ev.target.value)}/><button className="soft" onClick={()=>pick(false)}>Закрыть</button></div>
      <div className="party-choices">{heroes.filter(c=>c.hero!==target&&(c.title+' '+(c.esper??c.detective)!.en).toLowerCase().includes(query.toLowerCase().trim())).map(c=>
        <button key={c.path} onClick={()=>replace(c)}>{portrait(c)}{c.title}<small>{chosen.includes(c)?'В отряде':role(c)}</small></button>
      )}</div>
    </div>}
    <small>F2P — выбранный герой и три доступных напарника. Условия получения зависят от наград аккаунта.</small>
    {!!roster.size&&<details><summary>Команды из гайдов · {roster.size}</summary>
      {[...roster.values()].map(cards=><div className="team-score" key={keyOf(cards)}>
        <div className="party-base">{cards.map(c=><span key={c.path}>{portrait(c)}{c.title}</span>)}</div>
        <button className="soft" disabled={keyOf(cards)===keyOf(chosen)} onClick={()=>{setChosen(cards);pick(false)}}>Выбрать состав</button>
      </div>)}
    </details>}
  </div>
}

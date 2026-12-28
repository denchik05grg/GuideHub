import {getLanguage,t,numberLocale} from './i18n'
import {ru} from './ru'
import {catalog,type Game,type Guide} from './catalog'
import {cinderellaHitGroups,hitGroupMultiplier,referenceRotation} from './referenceRotations'
import type {Copy} from './endgameData'

const text=(copy:Copy)=>copy[getLanguage()]
const ui=(ru:string,en:string)=>getLanguage()==='en'?en:ru
const fmt=(value:number)=>value.toLocaleString(numberLocale(),{maximumFractionDigits:2})
export function ReferenceRotation({game,members,mode}:{game:Game;members:Guide[];mode:string}){
  const recipe=referenceRotation(game,members,mode)
  if(mode==='hotel')return null
  if(!recipe)return <p className="reference-rotation-missing">{ui('Для этого состава проверенный шаблон ротации ещё не добавлен.','No verified rotation template for this party yet.')}</p>
  return <details className="reference-rotation">
    <summary>{ui('Ротация из гайда','Guide rotation')} · {text(recipe.title)}</summary>
    <p>{text(recipe.condition)}</p>
    <ol>{recipe.steps.map((step,index)=>{
      const hero=catalog[game].find(card=>card.hero&&(card.esper?.slug??card.detective?.slug)===step.hero)
      return <li key={index}>{hero?.art&&<img src={import.meta.env.BASE_URL+'art/'+hero.art+'.webp'} alt="" loading="lazy"/>}<div><b>{hero?t(ru(hero.title)):ui('Напарники','Allies')}</b><p>{text(step.action)}</p></div></li>
    })}</ol>
    {recipe.id==='cinderella-core'&&<details className="reference-multipliers"><summary>{ui('Проверенные коэффициенты атак · ур. навыков 1','Verified attack coefficients · skill Lv. 1')}</summary><p>{ui('Это проценты АТК за одну указанную атаку при попадании всех снарядов в цель, не урон и не DPS. Усиления, резонанс и число тиков горения сюда не включены.','These are ATK percentages per listed attack with every hit landing, not damage or DPS. Buffs, Resonance and burn tick counts are excluded.')}</p>
      <ul>{cinderellaHitGroups.map(group=><li key={group.id}><b>{text(group.label)}</b><span>{group.parts.map(part=>fmt(part.ratio)+'% × '+part.hits).join(' + ')} = <strong>{fmt(hitGroupMultiplier(group.parts))}%</strong></span></li>)}</ul>
    </details>}
    <p className="endgame-caveat">{text(recipe.limits)}</p><div className="reference-rotation-sources">{recipe.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title}</a>)}</div>
  </details>
}

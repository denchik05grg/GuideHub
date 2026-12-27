import {t as i18nText,numberLocale} from './i18n'
import {useState} from 'react'
import {createCinderellaRotation,redRoseWindow,type CinderellaOptions} from './cinderella'
import {combatDefaults} from './combat'
import {simulate} from './engine'
import {ru} from './ru'
import type {Editor} from './model'

const format=(value:number)=>value.toLocaleString(numberLocale(),{maximumFractionDigits:1})
export function CinderellaPlanner({p,patch}:Pick<Editor,'p'|'patch'>){
  const [options,setOptions]=useState<CinderellaOptions>({
    basicLevel:10,ultimateLevel:10,start:0,finish:11.5,step:1.5,
    baseAtk:0,attackAlreadyBuffed:false,energyReady:false
  })
  const [message,setMessage]=useState('')
  const [roseConfirmed,confirmRose]=useState(false)
  const saved=p.rotations?.['Золушка']??p.config
  const [seconds,setSeconds]=useState(Math.max(40,saved.seconds))
  const config={...saved,seconds,combat:saved.combat?.game==='silver'?saved.combat:combatDefaults('silver')}
  let preview:ReturnType<typeof createCinderellaRotation>|undefined
  let error=''
  try{preview=createCinderellaRotation(config,options)}catch(e){error=e instanceof Error?e.message:'Проверь настройки.'}
  const gear=p.gear.filter(g=>g.hero==='Золушка')
  const rows=preview?gear.map(g=>{
    const without=simulate(g,preview!)
    const withRose=roseConfirmed?simulate(g,preview!,redRoseWindow(options.start)):undefined
    return {g,without,withRose}
  }).sort((a,b)=>(b.withRose??b.without).total-(a.withRose??a.without).total):[]
  function number(key:'basicLevel'|'ultimateLevel'|'start'|'finish'|'step'|'baseAtk',label:string,min:number,max:number){
    return <label>{i18nText(label)}<input type="number" required min={min} max={max} step={key.endsWith('Level')?'1':'any'} value={options[key]}
      onChange={e=>{setOptions({...options,[key]:+e.target.value});setMessage('')}}/></label>
  }
  return <details className="card cinderella-planner">
    <summary>{i18nText("Золушка · заполнить окно ульты по гайду")}</summary>
    <p>{i18nText("Четыре усиленные атаки набирают 120 перегрева, затем заряженная атака и завершение ульты. Число попаданий и коэффициенты подставляются по уровню навыков.")}</p>
    <form onSubmit={event=>{
      event.preventDefault()
      if(!preview)return
      patch({rotations:{...p.rotations,'Золушка':preview}})
      setMessage('Окно сохранено. Полную ротацию можно дополнить в «Расчётах».')
    }}>
      <div className="fields">
        <label>{i18nText("Общая длительность ротации, с")}<input type="number" min="12" max="3600" step="any" required value={seconds} onChange={e=>setSeconds(+e.target.value)}/></label>
        {number('basicLevel','Уровень базовой атаки',1,10)}
        {number('ultimateLevel','Уровень ульты',1,10)}
        {number('start','Начало ульты, с',0,config.seconds)}
        {number('finish','Завершение ульты, с',0,config.seconds)}
        {number('step','Плановый интервал атак, с',0.1,3)}
        {!options.attackAlreadyBuffed&&number('baseAtk','Базовая АТК героя и мотива',1,1e7)}
      </div>
      <label className="scan-gear"><input type="checkbox" checked={options.energyReady} onChange={e=>setOptions({...options,energyReady:e.target.checked})}/>{i18nText("Ульта заряжена к началу окна")}</label>
      <label className="scan-gear"><input type="checkbox" checked={options.attackAlreadyBuffed} onChange={e=>setOptions({...options,attackAlreadyBuffed:e.target.checked})}/>{i18nText("В АТК комплектов уже учтены 12% от закалки")}</label>
      <label className="scan-gear"><input type="checkbox" checked={roseConfirmed} onChange={e=>confirmRose(e.target.checked)}/>{i18nText("Сравнить с усилениями Алой Розы +20% урона и +40% крит. урона")}</label>
      <p>{i18nText("Для сравнения с Алой Розой её Crimson Bloom и ульта должны быть активны до начала окна. Дополнительные эффекты Ignis и экипировки здесь не подставляются. Одинаковый интервал атак — плановое допущение, его нужно сверить с записью боя.")}</p>
      <small>{i18nText("Условия из сохранённого расчёта · защита врага ")}{config.combat.enemyDef} {i18nText(" · сопротивление ")}{config.resist}{i18nText("%. Время подготовки напарников включай в общую длительность.")}</small>
      {i18nText(error&&<p role="status">{i18nText(error)}</p>)}
      {rows.map(({g,without,withRose})=><div className="line" key={g.id}><div><b>{i18nText(ru(g.weapon))} · {i18nText(ru(g.set))}</b>
        <small>{i18nText("За окно ")}{i18nText(format(without.total))} {i18nText(" урона")}</small>
        {withRose&&<small>{i18nText("С Алой Розой ")}{i18nText(format(withRose.total))} · {i18nText(without.total>0?'+'+format((withRose.total/without.total-1)*100)+'%':'нет базы сравнения')}</small>}
        <small>{i18nText("Среднее за ")}{config.seconds} {i18nText(" с · ")}{i18nText(format((withRose??without).dps))} DPS</small>
      </div></div>)}
      {preview&&<details><summary>{i18nText("Сформированные попадания")}</summary>{preview.actions.map((action,i)=><p key={i}>{action.time} {i18nText(" с · ")}{i18nText(action.label)} · {action.ratio}% × {action.hits}</p>)}</details>}
      <button className="primary" disabled={!preview||!p.heroes.some(h=>h.name==='Золушка')}>{i18nText("Сохранить окно Золушки")}</button>
      {i18nText(message&&<p role="status">{i18nText(message)}</p>)}
    </form>
    <small>{i18nText("Silver Palace 1.0 · SilverPalace.life — коэффициенты, SilverPalaceMeta — порядок действий. Сравнивается окно личного урона Золушки. Для полного командного результата добавь подготовку и ротации напарников.")}</small>
  </details>
}

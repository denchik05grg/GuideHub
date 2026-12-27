import {useState} from 'react'
import {createCinderellaRotation,redRoseWindow,type CinderellaOptions} from './cinderella'
import {combatDefaults} from './combat'
import {simulate} from './engine'
import {ru} from './ru'
import type {Editor} from './model'

const format=(value:number)=>value.toLocaleString('ru-RU',{maximumFractionDigits:1})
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
    return <label>{label}<input type="number" required min={min} max={max} step={key.endsWith('Level')?'1':'any'} value={options[key]}
      onChange={e=>{setOptions({...options,[key]:+e.target.value});setMessage('')}}/></label>
  }
  return <details className="card cinderella-planner">
    <summary>Золушка · заполнить окно ульты по гайду</summary>
    <p>Четыре усиленные атаки набирают 120 перегрева, затем заряженная атака и завершение ульты. Число попаданий и коэффициенты подставляются по уровню навыков.</p>
    <form onSubmit={event=>{
      event.preventDefault()
      if(!preview)return
      patch({rotations:{...p.rotations,'Золушка':preview}})
      setMessage('Окно сохранено. Полную ротацию можно дополнить в «Расчётах».')
    }}>
      <div className="fields">
        <label>Общая длительность ротации, с<input type="number" min="12" max="3600" step="any" required value={seconds} onChange={e=>setSeconds(+e.target.value)}/></label>
        {number('basicLevel','Уровень базовой атаки',1,10)}
        {number('ultimateLevel','Уровень ульты',1,10)}
        {number('start','Начало ульты, с',0,config.seconds)}
        {number('finish','Завершение ульты, с',0,config.seconds)}
        {number('step','Плановый интервал атак, с',0.1,3)}
        {!options.attackAlreadyBuffed&&number('baseAtk','Базовая АТК героя и мотива',1,1e7)}
      </div>
      <label className="scan-gear"><input type="checkbox" checked={options.energyReady} onChange={e=>setOptions({...options,energyReady:e.target.checked})}/>Ульта заряжена к началу окна</label>
      <label className="scan-gear"><input type="checkbox" checked={options.attackAlreadyBuffed} onChange={e=>setOptions({...options,attackAlreadyBuffed:e.target.checked})}/>В АТК комплектов уже учтены 12% от закалки</label>
      <label className="scan-gear"><input type="checkbox" checked={roseConfirmed} onChange={e=>confirmRose(e.target.checked)}/>Сравнить с усилениями Алой Розы +20% урона и +40% крит. урона</label>
      <p>Для сравнения с Алой Розой её Crimson Bloom и ульта должны быть активны до начала окна. Дополнительные эффекты Ignis и экипировки здесь не подставляются. Одинаковый интервал атак — плановое допущение, его нужно сверить с записью боя.</p>
      <small>Условия из сохранённого расчёта · защита врага {config.combat.enemyDef} · сопротивление {config.resist}%. Время подготовки напарников включай в общую длительность.</small>
      {error&&<p role="status">{error}</p>}
      {rows.map(({g,without,withRose})=><div className="line" key={g.id}><div><b>{ru(g.weapon)} · {ru(g.set)}</b>
        <small>За окно {format(without.total)} урона</small>
        {withRose&&<small>С Алой Розой {format(withRose.total)} · {without.total>0?'+'+format((withRose.total/without.total-1)*100)+'%':'нет базы сравнения'}</small>}
        <small>Среднее за {config.seconds} с · {format((withRose??without).dps)} DPS</small>
      </div></div>)}
      {preview&&<details><summary>Сформированные попадания</summary>{preview.actions.map((action,i)=><p key={i}>{action.time} с · {action.label} · {action.ratio}% × {action.hits}</p>)}</details>}
      <button className="primary" disabled={!preview||!p.heroes.some(h=>h.name==='Золушка')}>Сохранить окно Золушки</button>
      {message&&<p role="status">{message}</p>}
    </form>
    <small>Silver Palace 1.0 · SilverPalace.life — коэффициенты, SilverPalaceMeta — порядок действий. Сравнивается окно личного урона Золушки. Для полного командного результата добавь подготовку и ротации напарников.</small>
  </details>
}

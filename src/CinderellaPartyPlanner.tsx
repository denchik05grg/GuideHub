import {useState} from 'react'
import {createCinderellaParty,partyHeroes,type PartyOptions} from './cinderellaParty'
import {rankSquads} from './engine'
import {ru} from './ru'
import {CinderellaPlanner} from './CinderellaPlanner'
import type {Editor} from './model'

export function CinderellaPartyPlanner({p,patch}:Pick<Editor,'p'|'patch'>){
  const [options,setOptions]=useState<PartyOptions>({
    level:10,seconds:40,slotSeconds:6,resourcesReady:false,unbuffedStats:false,sweetnessReady:false,
    gearIds:Object.fromEntries(partyHeroes.map(name=>[name,p.gear.find(g=>g.hero===name)?.id??''])),
    baseAttacks:Object.fromEntries(p.gear.filter(g=>g.baseAtk).map(g=>[g.id,g.baseAtk!]))
  })
  const [message,setMessage]=useState('')
  const available=partyHeroes.filter(name=>p.heroes.some(h=>h.name===name))
  let prepared:ReturnType<typeof createCinderellaParty>|undefined
  let error=''
  try{prepared=createCinderellaParty(p,options)}catch(e){error=e instanceof Error?e.message:'Проверь данные.'}
  const preview=prepared?rankSquads('silver',{...p,...prepared},'Золушка'):[]
  return <section className="card cinderella-party">
    <h2>Автоподготовка команды Золушки</h2>
    <p>Фирто → Аргос или Алая Роза → Синтия II → Золушка. Источник порядка действий — SilverPalaceMeta, коэффициентов — SilverPalace.life.</p>
    <p>В оценку входят подготовка и одно окно закалки. Остаток выбранного времени пока проходит без атак.</p>
    <form onSubmit={event=>{
      event.preventDefault()
      if(!prepared)return
      patch(prepared)
      setMessage('Командный план сохранён. Подробные результаты показаны ниже.')
    }}>
      <div className="fields">
        <label>Уровень навыков<input type="number" min="1" max="10" required value={options.level} onChange={e=>setOptions({...options,level:+e.target.value})}/></label>
        <label>Длительность боя, с<input type="number" min="30" max="3600" step="any" required value={options.seconds} onChange={e=>setOptions({...options,seconds:+e.target.value})}/></label>
        <label>Плановый слот напарника, с<input type="number" min="5" max="30" step="any" required value={options.slotSeconds} onChange={e=>setOptions({...options,slotSeconds:+e.target.value})}/></label>
      </div>
      {available.map(name=>{
        const builds=p.gear.filter(g=>g.hero===name)
        const id=options.gearIds[name]??''
        return <div className="fields" key={name}>
          <label>Комплект · {name}<select required value={id} onChange={e=>setOptions({...options,gearIds:{...options.gearIds,[name]:e.target.value}})}>
            <option value="">Выбери комплект</option>{builds.map(g=><option key={g.id} value={g.id}>{ru(g.weapon)} · {ru(g.set)}</option>)}
          </select></label>
          <label>Базовая АТК героя и мотива<input type="number" min="1" max="10000000" step="any" required disabled={!id} value={options.baseAttacks[id]??''}
            onChange={e=>setOptions({...options,baseAttacks:{...options.baseAttacks,[id]:+e.target.value}})}/></label>
        </div>
      })}
      <label className="scan-gear"><input type="checkbox" checked={options.resourcesReady} onChange={e=>setOptions({...options,resourcesReady:e.target.checked})}/>Ульты и энергия реактора готовы к запланированным входам</label>
      <label className="scan-gear"><input type="checkbox" checked={options.unbuffedStats} onChange={e=>setOptions({...options,unbuffedStats:e.target.checked})}/>Характеристики комплектов указаны без временных усилений</label>
      <label className="scan-gear"><input type="checkbox" checked={options.sweetnessReady} onChange={e=>setOptions({...options,sweetnessReady:e.target.checked})}/>У Синтии II готова сладкая бомба</label>
      <p>Сыворотка Фирто накапливается по 1,5% АТК каждые 0,2 с до восьми зарядов. Усиления Аргоса, Синтии II и Алой Розы включаются после соответствующих действий. Интервалы анимаций плановые, готовность ресурсов подтверждается вручную.</p>
      {error&&<p role="status">{error}</p>}
      {!!preview.length&&<p>Подготовлено вариантов · {preview.length}. После сохранения появятся экипировка, вклад участников и урон.</p>}
      <button className="primary" disabled={!prepared}>Сохранить командный план</button>
      {message&&<p role="status">{message}</p>}
    </form>
    <small>Сохраняются ротации доступных участников и базовая АТК выбранных комплектов. Повторное сохранение заменяет усиления этого шаблона. Ручные усиления сохраняются — проверь, нет ли среди них повторов шаблона. Эффекты предметов включаются ниже, в «Общей шкале боя». Дальнейшие атаки после окна Золушки, резонанс, взрывы роз, пробуждения, лечение и затраты HP добавь отдельными действиями в калькуляторе.</small>
    <CinderellaPlanner p={p} patch={patch}/>
  </section>
}

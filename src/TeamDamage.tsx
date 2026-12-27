import {useState,useMemo} from 'react'
import {catalog} from './catalog'
import {ru} from './ru'
import {rankSquads} from './engine'
import {teamEffectSchema,gearSchema,type Editor} from './model'
import {actionKinds} from './combat'
import {statLabels} from './standard'

const format=(value:number)=>value.toLocaleString('ru-RU',{maximumFractionDigits:1})
const fields=[['attack','АТК от базовой, п.п.'],['bonus','Бонус урона, п.п.'],['crit','Крит. урон, п.п.'],['chance','Шанс крита, п.п.'],['penetration','Пробивание сопротивления, п.п.'],['ignore','Игнорирование защиты, п.п.'],['resonanceChance','Крит резонанса, п.п.'],['resonanceCrit','Множитель крита резонанса, п.п.']] as const

export function TeamDamage({game,p,patch,target,calculate}:{game:Editor['game'];p:Editor['p'];patch:Editor['patch'];target:string;calculate?:()=>void}){
  const [error,setError]=useState('')
  const ranked=useMemo(()=>target?rankSquads(game,p,target):[],[game,p,target])
  const [editingHero,setEditingHero]=useState(target||p.heroes[0]?.name||'')
  const settings=p.teamSimulation??{equipmentEffects:false,unbuffedStats:false,boss:false,affected:false}
  const heroCard=(name:string)=>catalog[game].find(card=>card.hero===name)
  const itemCard=(name:string)=>catalog[game].find(card=>card.category==='Снаряжение'&&card.title===name.replace(/\s+#\d+$/,''))
  const art=(name:string,hero=false)=>{
    const card=hero?heroCard(name):itemCard(name)
    return <span className="damage-item">{card?.art&&<img src={import.meta.env.BASE_URL+'art/'+card.art+'.webp'} alt=""/>}{ru(name)}</span>
  }
  return <section className="card team-damage">
    <h2>Урон команд · {target||'выбери основного героя'}</h2>
    {target==='Наналли'&&<p>По гайду Prydwen начинай её окно урона навыком, затем ультой и базовыми атаками. Учитывай дополнительные атаки при уроне реакций и время записи Хотори, если она в составе.</p>}
    {target==='Золушка'&&<p>По гайдам SilverPalaceMeta сначала подготовь усиления союзников. Ульта Алой Розы повышает критический урон, Синтия II помогает собрать врагов под обстрел. Способности, зависящие от пробуждений, учитывай только при нужном уровне развития.</p>}
    <p>Сохрани каждому участнику ротацию в «Калькуляторе». Длительность, параметры защиты и сопротивление врага должны совпадать. Время действий задаётся от начала общего боя.</p>
    <div className="team-rotation-settings">
      <h3>Общая шкала боя и эффекты предметов</h3>
      <p>Действия всех четырёх героев объединяются по времени. Реакции NTE и резонанс Silver Palace считаются из явно добавленных действий — автоматического угадывания срабатываний нет.</p>
      <label className="check"><input type="checkbox" checked={settings.unbuffedStats} onChange={e=>patch({teamSimulation:{...settings,unbuffedStats:e.target.checked,equipmentEffects:e.target.checked&&settings.equipmentEffects}})}/>Постоянные свойства предметов уже включены в характеристики; временные и командные эффекты предметов не внесены вручную</label>
      <label className="check"><input aria-label="Эффекты предметов в ротации" type="checkbox" disabled={!settings.unbuffedStats} checked={settings.equipmentEffects} onChange={e=>patch({teamSimulation:{...settings,equipmentEffects:e.target.checked}})}/>Автоматически учитывать подтверждённые временные эффекты оружия и сетов</label>
      <div className="actions">{calculate&&<button className="soft" onClick={calculate}>Настроить ротации в калькуляторе</button>}</div>
      {settings.equipmentEffects&&<>
        <label className="check"><input type="checkbox" checked={settings.boss} onChange={e=>patch({teamSimulation:{...settings,boss:e.target.checked}})}/>Цель — босс</label>
        {game==='nte'&&<label className="check"><input type="checkbox" checked={settings.affected} onChange={e=>patch({teamSimulation:{...settings,affected:e.target.checked}})}/>Цель под Nova / Stain всё указанное окно</label>}
        <details><summary>Базовые характеристики комплектов для бафов</summary>
          <label>Участник<select aria-label="Характеристики участника" value={editingHero} onChange={e=>setEditingHero(e.target.value)}>{p.heroes.map(hero=><option key={hero.name}>{hero.name}</option>)}</select></label>
          {p.gear.filter(gear=>gear.hero===editingHero).map(gear=><form className="card" key={[gear.id,gear.baseAtk,gear.baseHp,gear.baseDef,gear.charge,gear.weaponRank].join('|')} onSubmit={e=>{
            e.preventDefault()
            const data=new FormData(e.currentTarget)
            const result=gearSchema.safeParse({...gear,...Object.fromEntries(['baseAtk','baseHp','baseDef','charge','weaponRank'].map(key=>[key,data.get(key)===''?undefined:Number(data.get(key))]))})
            if(!result.success){setError('Проверь базовые характеристики и ранг оружия.');return}
            patch({gear:p.gear.map(g=>g.id===gear.id?result.data:g)});setError('')
          }}><h4>{ru(gear.weapon)} · {ru(gear.set)}</h4><div className="fields">{([['baseAtk','Базовая АТК'],['baseHp','Базовое HP'],['baseDef','Базовая защита'],['charge','Заряд ульты, %']] as const).map(([key,label])=><label key={key}>{label}<input type="number" name={key} min="1" max="10000000" step="any" defaultValue={gear[key]??''}/></label>)}<label>Ранг оружия<input type="number" name="weaponRank" min="1" max="5" step="1" required defaultValue={gear.weaponRank??1}/></label></div><button className="soft">Сохранить данные комплекта</button></form>)}
          <small>Базовая АТК — герой + оружие до процентов. Базовые HP и защита нужны только для временных усилений этих характеристик. Заряд ульты — итоговый до временных бафов.</small>
        </details>
      </>}
    </div>
    {!ranked.length&&<p>Для выбранного героя пока нет полного расчёта команды из гайда. Проверь наличие четырёх героев, совместимых комплектов и сохранённых игровых ротаций с одинаковыми условиями.</p>}
    {ranked.slice(0,5).map((team,i)=><article className="team-result" key={team.members.map(m=>m.name).join('|')}>
      <h3>{i===0?'Лучший из рассчитанных вариантов':'Альтернативный состав'} · {format(team.dps)} DPS</h3>
      <p>{format(team.total)} урона за {team.seconds} с{i>0&&ranked[0].dps>0?' · На '+format((1-team.dps/ranked[0].dps)*100)+'% ниже первого':''}</p>
      {team.timeline&&<>
        <p>Проверено сочетаний экипировки: {team.combinations}. Реакции: {format(['blossom','scorch','nova'].reduce((sum,key)=>sum+(team.damageByKind?.[key]??0),0))} · Резонанс: {format(team.damageByKind?.resonance??0)}</p>
        {!team.searchComplete&&<p className="comparison-notice">Достигнут лимит перебора. Это лучший из проверенных вариантов, а не доказанный максимум среди всех комплектов.</p>}
        {!!team.warnings.length&&<details><summary>Точность расчёта: {team.warnings.length} замечаний</summary>{team.warnings.map(warning=><p key={warning}>{warning}</p>)}</details>}
        <details className="squad-timeline"><summary>Ротация всех героев по времени · {team.timeline.length} действий</summary><ol>{team.timeline.map((event,index)=><li key={index}>
          <span className="rotation-time">{format(event.time)} с</span><div><b>{event.owner}</b><p>{event.label} · {actionKinds[event.kind??'direct']}</p>{event.effects.length>0&&<details><summary>Активные усиления · {event.effects.length}</summary>{event.effects.map((effect,j)=><p key={j}>{effect.source} · {ru(effect.label)}: {Object.entries(effect.stats).filter(([,value])=>value).map(([key,value])=>(statLabels[key as keyof typeof statLabels]??(key==='resonanceCrit'?'Крит. урон резонанса':'Крит резонанса'))+' +'+format(value??0)).join(' · ')}</p>)}</details>}</div><strong>{event.reason||format(event.average)+(event.kind==='heal'?' лечения':event.kind==='shield'?' щита':' урона')}</strong>
        </li>)}</ol></details>
      </>}
      <div className="grid">{team.members.map(member=><div className="card" key={member.name}>
        <h3>{art(member.name,true)}</h3>
        <p>{art(member.build.weapon)}{art(member.build.set)}</p>
        <small>АТК {format(member.build.atk)} · Шанс крита {member.build.chance}% · Крит. урон +{member.build.crit}%</small>
        <p>{format(member.dps)} DPS · {team.total>0?format(member.total/team.total*100):0}% урона команды</p>
        <small>Лечение {format(member.healing)} · Создано щитов {format(member.shield)}</small>
        <details><summary>Действия и урон</summary>{member.events.map((event,j)=><p key={j}>{event.time} с · {event.label} · {event.reason||format(event.average)}</p>)}</details>
      </div>)}</div>
    </article>)}
    <details><summary>Командные усиления по времени</summary>
      <p>Укажи только дополнительные эффекты, ещё не включённые в характеристики и бонус действия. Одинаковые нескладываемые эффекты внеси одним интервалом. Эффект включается только при наличии его источника в команде.</p>
      <form className="fields" onSubmit={event=>{
        event.preventDefault()
        const form=event.currentTarget
        const data=Object.fromEntries(new FormData(form))
        const parsed=teamEffectSchema.safeParse({
          label:data.label,source:data.source,target:data.target,start:+data.start,end:+data.end,
          ...Object.fromEntries(fields.map(([key])=>[key,Number(data[key])]))
        })
        if(!parsed.success){setError('Проверь время и величины эффекта. Конец должен быть позже начала.');return}
        if((p.teamEffects?.length??0)>=100){setError('Достигнут предел 100 эффектов.');return}
        patch({teamEffects:[...p.teamEffects??[],parsed.data]});setError('');form.reset()
      }}>
        <label>Название эффекта<input name="label" required maxLength={80}/></label>
        <label>Источник<select name="source" required>{p.heroes.map(h=><option key={h.name}>{h.name}</option>)}</select></label>
        <label>Получатель<select name="target"><option value="">Вся команда</option>{p.heroes.map(h=><option key={h.name}>{h.name}</option>)}</select></label>
        <label>Начало, с<input name="start" type="number" min="0" step="any" required defaultValue={0}/></label>
        <label>Конец, с<input name="end" type="number" min="0" step="any" required defaultValue={20}/></label>
        {fields.map(([key,label])=><label key={key}>{label}<input type="number" name={key} required min="0" max={key==='chance'||key==='ignore'||key==='penetration'?100:1000} step="any" defaultValue={0}/></label>)}
        <button className="primary" disabled={!p.heroes.length}>Добавить усиление</button>
      </form>
      {error&&<p role="alert">{error}</p>}
      {(p.teamEffects??[]).map((effect,i)=><div className="line" key={i}><div><b>{effect.label}</b><small>{effect.source} → {effect.target||'Вся команда'} · {effect.start}–{effect.end} с</small></div><button aria-label={'Удалить '+effect.label} onClick={()=>patch({teamEffects:p.teamEffects!.filter((_,j)=>j!==i)})}>Удалить</button></div>)}
    </details>
    <small>Результат зависит от заданных действий и характеристик. Изменение HP, разрушение щитов, энергия, анимации, ауры и внутренние откаты реакций автоматически не проверяются. Лечение предполагает фактическое восстановление HP, без учёта перелечения. Многоударные группы и неподтверждённые пассивки отмечаются отдельно.</small>
  </section>
}

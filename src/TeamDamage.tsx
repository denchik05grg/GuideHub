import {t as i18nText,numberLocale} from './i18n'
import {useState,useMemo} from 'react'
import {catalog} from './catalog'
import {ru} from './ru'
import {rankSquads} from './engine'
import {teamEffectSchema,gearSchema,type Editor} from './model'
import {actionKinds} from './combat'
import {statLabels} from './standard'
import {SeasonSelector,SeasonComparison} from './SeasonSimulation'

const format=(value:number)=>value.toLocaleString(numberLocale(),{maximumFractionDigits:1})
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
    return <span className="damage-item">{i18nText(card?.art&&<img src={import.meta.env.BASE_URL+'art/'+card.art+'.webp'} alt=""/>)}{i18nText(ru(name))}</span>
  }
  return <section className="card team-damage">
    <h2>{i18nText("Урон команд · ")}{i18nText(target||'выбери основного героя')}</h2>
    {i18nText(target==='Наналли'&&<p>{i18nText("По гайду Prydwen начинай её окно урона навыком, затем ультой и базовыми атаками. Учитывай дополнительные атаки при уроне реакций и время записи Хотори, если она в составе.")}</p>)}
    {i18nText(target==='Золушка'&&<p>{i18nText("По гайдам SilverPalaceMeta сначала подготовь усиления союзников. Ульта Алой Розы повышает критический урон, Синтия II помогает собрать врагов под обстрел. Способности, зависящие от пробуждений, учитывай только при нужном уровне развития.")}</p>)}
    <p>{i18nText("Сохрани каждому участнику ротацию в «Калькуляторе». Длительность, параметры защиты и сопротивление врага должны совпадать. Время действий задаётся от начала общего боя.")}</p>
    <div className="team-rotation-settings">
      <SeasonSelector game={game} p={p} patch={patch}/>
      <h3>{i18nText("Общая шкала боя и эффекты предметов")}</h3>
      <p>{i18nText("Действия всех четырёх героев объединяются по времени. Реакции NTE и резонанс Silver Palace считаются из явно добавленных действий — автоматического угадывания срабатываний нет.")}</p>
      <label className="check"><input type="checkbox" checked={settings.unbuffedStats} onChange={e=>patch({teamSimulation:{...settings,unbuffedStats:e.target.checked,equipmentEffects:e.target.checked&&settings.equipmentEffects}})}/>{i18nText("Постоянные свойства предметов уже включены в характеристики; временные и командные эффекты предметов не внесены вручную")}</label>
      <label className="check"><input aria-label={i18nText("Эффекты предметов в ротации")} type="checkbox" disabled={!settings.unbuffedStats} checked={settings.equipmentEffects} onChange={e=>patch({teamSimulation:{...settings,equipmentEffects:e.target.checked}})}/>{i18nText("Автоматически учитывать подтверждённые временные эффекты оружия и сетов")}</label>
      <div className="actions">{i18nText(calculate&&<button className="soft" onClick={calculate}>{i18nText("Настроить ротации в калькуляторе")}</button>)}</div>
      {i18nText(settings.equipmentEffects&&<>
        <label className="check"><input type="checkbox" checked={settings.boss} onChange={e=>patch({teamSimulation:{...settings,boss:e.target.checked}})}/>{i18nText("Цель — босс")}</label>
        {i18nText(game==='nte'&&<label className="check"><input type="checkbox" checked={settings.affected} onChange={e=>patch({teamSimulation:{...settings,affected:e.target.checked}})}/>{i18nText("Цель под Nova / Stain всё указанное окно")}</label>)}
        <details><summary>{i18nText("Базовые характеристики комплектов для бафов")}</summary>
          <label>{i18nText("Участник")}<select aria-label={i18nText("Характеристики участника")} value={editingHero} onChange={e=>setEditingHero(e.target.value)}>{i18nText(p.heroes.map(hero=><option key={hero.name} value={hero.name}>{i18nText(hero.name)}</option>))}</select></label>
          {i18nText(p.gear.filter(gear=>gear.hero===editingHero).map(gear=><form className="card" key={[gear.id,gear.baseAtk,gear.baseHp,gear.baseDef,gear.charge,gear.weaponRank].join('|')} onSubmit={e=>{
            e.preventDefault()
            const data=new FormData(e.currentTarget)
            const result=gearSchema.safeParse({...gear,...Object.fromEntries(['baseAtk','baseHp','baseDef','charge','weaponRank'].map(key=>[key,data.get(key)===''?undefined:Number(data.get(key))]))})
            if(!result.success){setError('Проверь базовые характеристики и ранг оружия.');return}
            patch({gear:p.gear.map(g=>g.id===gear.id?result.data:g)});setError('')
          }}><h4>{i18nText(ru(gear.weapon))} · {i18nText(ru(gear.set))}</h4><div className="fields">{i18nText(([['baseAtk','Базовая АТК'],['baseHp','Базовое HP'],['baseDef','Базовая защита'],['charge','Заряд ульты, %']] as const).map(([key,label])=><label key={key}>{i18nText(label)}<input type="number" name={key} min="1" max="10000000" step="any" defaultValue={gear[key]??''}/></label>))}<label>{i18nText("Ранг оружия")}<input type="number" name="weaponRank" min="1" max="5" step="1" required defaultValue={gear.weaponRank??1}/></label></div><button className="soft">{i18nText("Сохранить данные комплекта")}</button></form>))}
          <small>{i18nText("Базовая АТК — герой + оружие до процентов. Базовые HP и защита нужны только для временных усилений этих характеристик. Заряд ульты — итоговый до временных бафов.")}</small>
        </details>
      </>)}
    </div>
    {i18nText(!ranked.length&&<p>{i18nText("Для выбранного героя пока нет полного расчёта команды из гайда. Проверь наличие четырёх героев, совместимых комплектов и сохранённых игровых ротаций с одинаковыми условиями.")}</p>)}
    {i18nText(ranked.slice(0,5).map((team,i)=><article className="team-result" key={team.members.map(m=>m.name).join('|')}>
      <h3>{i18nText(i===0?'Лучший из рассчитанных вариантов':'Альтернативный состав')} · {i18nText(format(team.dps))} DPS</h3>
      <p>{i18nText(format(team.total))} {i18nText(" урона за ")}{i18nText(team.seconds)} {i18nText(" с")}{i18nText(i>0&&ranked[0].dps>0?' · На '+format((1-team.dps/ranked[0].dps)*100)+'% ниже первого':'')}</p>
      <SeasonComparison p={p} builds={team.members.map(member=>member.build)} total={team.total} seconds={team.seconds}/>
      {i18nText(team.timeline&&<>
        <p>{i18nText("Проверено сочетаний экипировки: ")}{i18nText(team.combinations)}{i18nText(". Реакции: ")}{i18nText(format(['blossom','scorch','nova'].reduce((sum,key)=>sum+(team.damageByKind?.[key]??0),0)))} {i18nText(" · Резонанс: ")}{i18nText(format(team.damageByKind?.resonance??0))}</p>
        {i18nText(!team.searchComplete&&<p className="comparison-notice">{i18nText("Достигнут лимит перебора. Это лучший из проверенных вариантов, а не доказанный максимум среди всех комплектов.")}</p>)}
        {i18nText(!!team.warnings.length&&<details><summary>{i18nText("Точность расчёта: ")}{i18nText(team.warnings.length)} {i18nText(" замечаний")}</summary>{i18nText(team.warnings.map(warning=><p key={warning}>{i18nText(warning)}</p>))}</details>)}
        <details className="squad-timeline"><summary>{i18nText("Ротация всех героев по времени · ")}{i18nText(team.timeline.length)} {i18nText(" действий")}</summary><ol>{i18nText(team.timeline.map((event,index)=><li key={index}>
          <span className="rotation-time">{i18nText(format(event.time))} {i18nText(" с")}</span><div><b>{i18nText(event.owner)}</b><p>{i18nText(event.label)} · {i18nText(actionKinds[event.kind??'direct'])}</p>{i18nText(event.effects.length>0&&<details><summary>{i18nText("Активные усиления · ")}{i18nText(event.effects.length)}</summary>{i18nText(event.effects.map((effect,j)=><p key={j}>{i18nText(effect.source)} · {i18nText(ru(effect.label))}: {i18nText(Object.entries(effect.stats).filter(([,value])=>value).map(([key,value])=>(statLabels[key as keyof typeof statLabels]??(key==='resonanceCrit'?'Крит. урон резонанса':'Крит резонанса'))+' +'+format(value??0)).join(' · '))}</p>))}</details>)}</div><strong>{i18nText(event.reason||format(event.average)+(event.kind==='heal'?' лечения':event.kind==='shield'?' щита':' урона'))}</strong>
        </li>))}</ol></details>
      </>)}
      <div className="grid">{i18nText(team.members.map(member=><div className="card" key={member.name}>
        <h3>{i18nText(art(member.name,true))}</h3>
        <p>{i18nText(art(member.build.weapon))}{i18nText(art(member.build.set))}</p>
        <small>{i18nText("АТК ")}{i18nText(format(member.build.atk))} {i18nText(" · Шанс крита ")}{i18nText(member.build.chance)}{i18nText("% · Крит. урон +")}{i18nText(member.build.crit)}%</small>
        <p>{i18nText(format(member.dps))} DPS · {i18nText(team.total>0?format(member.total/team.total*100):0)}{i18nText("% урона команды")}</p>
        <small>{i18nText("Лечение ")}{i18nText(format(member.healing))} {i18nText(" · Создано щитов ")}{i18nText(format(member.shield))}</small>
        <details><summary>{i18nText("Действия и урон")}</summary>{i18nText(member.events.map((event,j)=><p key={j}>{i18nText(event.time)} {i18nText(" с · ")}{i18nText(event.label)} · {i18nText(event.reason||format(event.average))}</p>))}</details>
      </div>))}</div>
    </article>))}
    <details><summary>{i18nText("Командные усиления по времени")}</summary>
      <p>{i18nText("Укажи только дополнительные эффекты, ещё не включённые в характеристики и бонус действия. Одинаковые нескладываемые эффекты внеси одним интервалом. Эффект включается только при наличии его источника в команде.")}</p>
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
        <label>{i18nText("Название эффекта")}<input name="label" required maxLength={80}/></label>
        <label>{i18nText("Источник")}<select name="source" required>{i18nText(p.heroes.map(h=><option key={h.name} value={h.name}>{i18nText(h.name)}</option>))}</select></label>
        <label>{i18nText("Получатель")}<select name="target"><option value="">{i18nText("Вся команда")}</option>{i18nText(p.heroes.map(h=><option key={h.name} value={h.name}>{i18nText(h.name)}</option>))}</select></label>
        <label>{i18nText("Начало, с")}<input name="start" type="number" min="0" step="any" required defaultValue={0}/></label>
        <label>{i18nText("Конец, с")}<input name="end" type="number" min="0" step="any" required defaultValue={20}/></label>
        {i18nText(fields.map(([key,label])=><label key={key}>{i18nText(label)}<input type="number" name={key} required min="0" max={key==='chance'||key==='ignore'||key==='penetration'?100:1000} step="any" defaultValue={0}/></label>))}
        <button className="primary" disabled={!p.heroes.length}>{i18nText("Добавить усиление")}</button>
      </form>
      {i18nText(error&&<p role="alert">{i18nText(error)}</p>)}
      {i18nText((p.teamEffects??[]).map((effect,i)=><div className="line" key={i}><div><b>{i18nText(effect.label)}</b><small>{i18nText(effect.source)} → {i18nText(effect.target||'Вся команда')} · {i18nText(effect.start)}–{i18nText(effect.end)} {i18nText(" с")}</small></div><button aria-label={i18nText('Удалить '+effect.label)} onClick={()=>patch({teamEffects:p.teamEffects!.filter((_,j)=>j!==i)})}>{i18nText("Удалить")}</button></div>))}
    </details>
    <small>{i18nText("Результат зависит от заданных действий и характеристик. Изменение HP, разрушение щитов, энергия, анимации, ауры и внутренние откаты реакций автоматически не проверяются. Лечение предполагает фактическое восстановление HP, без учёта перелечения. Многоударные группы и неподтверждённые пассивки отмечаются отдельно.")}</small>
  </section>
}

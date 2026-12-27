import {useMemo,useState,useRef} from 'react'
import {catalog,type Guide,type Game} from './catalog'
import type {Profile,Editor} from './model'
import {rankGear} from './engine'
import {ru} from './ru'
import {equipmentOptions,guideEquipment} from './TeamEquipment'
import {compareStandard,standardDefaults,standardSources,statLabels,type StandardSettings} from './standard'
import {preparation,snapshotDefaults,type EventKind} from './equipmentEffects'

const fmt=(value:number)=>value.toLocaleString('ru-RU',{maximumFractionDigits:2})
export function SetComparison({game,guide,p,patch,inspect,kind='set',openTeams,openAccount}:{game:Game;guide:Guide;p:Profile;patch:Editor['patch'];inspect:(name:string)=>void;kind?:'set'|'weapon';openTeams?:()=>void;openAccount?:()=>void}){
  const [mode,setMode]=useState<'standard'|'account'>('standard')
  const [settings,configure]=useState(()=>({...standardDefaults,weaponRank:p.loadouts?.[guide.hero!]?.weaponRank??1}))
  const [preset,setPreset]=useState<'none'|'skill'|'burst'>('burst')
  const example=guideEquipment(guide)
  const choices=equipmentOptions(game,guide,'weapon')
  const selected=p.loadouts?.[guide.hero!]
  const [weapon,chooseWeapon]=useState(()=>choices.find(item=>item.title===(selected?.weapon||example.weapon))?.title??choices[0]?.title??'')
  const sets=equipmentOptions(game,guide,'set')
  const [set,chooseSet]=useState(()=>sets.find(item=>item.title===(selected?.set||example.set))?.title??sets[0].title)
  const [base,setBase]=useState(kind==='weapon'?weapon:set)
  const [active,select]=useState(base)
  const [showAll,expand]=useState(false)
  const previewRef=useRef<HTMLDivElement>(null)
  const variantsRef=useRef<HTMLDivElement>(null)
  const rows=useMemo(()=>kind==='set'?compareStandard(game,guide,weapon,sets.map(item=>item.title),settings):
    choices.flatMap(item=>compareStandard(game,guide,item.title,[set],settings)).sort((a,b)=>Number(!!settings.passives&&b.passiveKnown)-Number(!!settings.passives&&a.passiveKnown)||b.damage-a.damage),[game,guide,weapon,set,settings,kind])
  const rowName=(row:typeof rows[number])=>kind==='set'?row.set:row.weapon
  const reference=rows.find(row=>rowName(row)===base)
  const ref=reference?.damage??0
  const current=rows.find(row=>rowName(row)===active)??rows[0]
  const top=rows.slice(0,5)
  const visible=showAll?rows:top.includes(current)?top:[...top,current]
  const saved=selected?.weapon===current.weapon&&selected?.set===current.set&&(selected?.weaponRank??1)===settings.weaponRank
  const reveal=(element:HTMLElement|null)=>element?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
  const account=mode==='account'?rankGear(p,guide.hero!).filter(row=>choices.some(item=>item.title===row.g.weapon.replace(/\s+#\d+$/,''))):[]
  const accountBase=account.find(row=>row.valid&&row.g.set.replace(/\s+#\d+$/,'')===base)??account.find(row=>row.valid)
  const update=<K extends keyof StandardSettings>(key:K,value:StandardSettings[K])=>configure({...settings,[key]:value})
  const snapshot=settings.snapshot??snapshotDefaults
  const changeSnapshot=(part:Partial<typeof snapshot>)=>update('snapshot',{...snapshot,...part})
  const eventNames:Record<EventKind,string>={tactical:game==='nte'?'Навык поддержки':'Тактическая атака',skill:'Навык',ultimate:'Ульта',basic:'Базовая атака',damage:'Попадание',heal:'Лечение',shield:'Выдача щита',receiveShield:'Получение щита',hurt:'Получение урона',hpSpent:'Расход HP без получения урона'}
  const art=(name:string)=>{
    const item=catalog[game].find(c=>c.title===name.replace(/\s+#\d+$/,''))
    return item?.art?<img src={import.meta.env.BASE_URL+'art/'+item.art+'.webp'} alt=""/>:null
  }
  return <section className="set-comparison">
    <h3>{kind==='set'?'Сеты':game==='nte'?'Дуги':'Мотивы'} · {guide.title}</h3>
    <div className="comparison-modes" role="group" aria-label="Как подобрать сборку">
      <button aria-pressed={mode==='standard'} onClick={()=>setMode('standard')}><b>Подобрать сборку</b><small>Без ввода характеристик — сравни предметы</small></button>
      <button aria-pressed={mode==='account'} onClick={()=>setMode('account')}><b>Мои комплекты</b><small>Результат по твоей экипировке из игры</small></button>
    </div>
    {mode==='standard'?<>
      <p className="section-lead">Сравниваем предметы в одинаковых примерных условиях. Результат обновляется сразу. Для своих характеристик открой «Мои комплекты».</p>
      <h4 className="step-heading"><span className="step-number">1</span>Выбери {kind==='set'?'оружие для героя':'сет для героя'}</h4>
      <div className="fields">
        {kind==='set'?<label>{game==='nte'?'Дуга':'Мотив'}<select aria-label="Оружие для сравнения сетов" value={weapon} onChange={event=>chooseWeapon(event.target.value)}>
          {choices.map(item=><option key={item.path} value={item.title}>{ru(item.title)}</option>)}
        </select></label>:<label>Сет для сравнения оружия<select aria-label="Сет для сравнения оружия" value={set} onChange={event=>chooseSet(event.target.value)}>{sets.map(item=><option key={item.path} value={item.title}>{ru(item.title)}</option>)}</select></label>}
        <label>Ранг оружия<select aria-label="Ранг оружия" disabled={!settings.passives} value={settings.weaponRank??1} onChange={event=>update('weaponRank',+event.target.value)}>{[1,2,3,4,5].map(rank=><option key={rank} value={rank}>R{rank}{rank===1?' · без улучшений':''}</option>)}</select><small>Не знаешь ранг? Оставь R1.</small></label>
      </div>
      <details className="comparison-settings"><summary><span>Условия боя и тонкая настройка<small>Необязательно — начальные значения уже заполнены</small></span></summary>
      <div className="fields">
        <label>Тип удара<select aria-label="Тип удара" value={settings.kind} onChange={event=>update('kind',event.target.value as StandardSettings['kind'])}>
          <option value="basic">Базовая атака</option><option value="skill">Навык</option><option value="ultimate">Ульта</option><option value="tactical">{game==='nte'?'Навык поддержки':'Тактическая атака'}</option>
        </select></label>
        <label>Масштабирование<select value={settings.scale} onChange={event=>update('scale',event.target.value as StandardSettings['scale'])}>
          <option value="atk">От атаки</option><option value="hp">От здоровья</option><option value="def">От защиты</option>
        </select></label>
        {game==='nte'?<label>Полезные строки на предмете<select value={settings.quality} onChange={event=>update('quality',+event.target.value)}>{[1,2,3,4].map(value=><option key={value} value={value}>{value} из 4</option>)}</select></label>:<>
          <label>Бюджет аддендумов<select value={settings.budget} onChange={event=>update('budget',+event.target.value)}>{[4,8,12,16,20].map(value=><option key={value} value={value}>{value} ступеней · до 4 строк</option>)}</select></label>
          <label>Улучшение всех частей сета<select value={settings.refine} onChange={event=>update('refine',+event.target.value)}>{[0,1,2,3,4,5].map(value=><option key={value} value={value}>+{value}</option>)}</select></label>
        </>}
      </div>
      <label className="check"><input aria-label="Учитывать пассивки оружия" type="checkbox" checked={!!settings.passives} onChange={event=>configure({...settings,passives:event.target.checked,weaponRank:event.target.checked?settings.weaponRank:1})}/>Учитывать подтверждённые пассивки оружия</label>
      <div className="fields effect-controls">
        <label>Подготовка<select aria-label="Подготовка боя" value={preset} onChange={event=>{const value=event.target.value as typeof preset;setPreset(value);changeSnapshot({events:preparation(value)})}}><option value="none">Без действий</option><option value="skill">Навык на 1 с</option><option value="burst">Поддержка → навык → ульта → атаки</option></select></label>
        <label>Момент удара, с<input aria-label="Момент удара" type="number" min="0" max="180" step="0.1" value={snapshot.time} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isFinite(value)&&value>=0&&value<=180)changeSnapshot({time:value})}}/></label>
        <label>HP героя, %<input type="number" min="0" max="100" value={snapshot.hp} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isFinite(value)&&value>=0&&value<=100)changeSnapshot({hp:value})}}/></label>
        <label>HP врага, %<input type="number" min="0" max="100" value={snapshot.enemyHp} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isFinite(value)&&value>=0&&value<=100)changeSnapshot({enemyHp:value})}}/></label>
      </div>
      <div className="actions">{([['boss','Цель — босс'],['shielded','На герое есть щит'],['broken','Враг в пробитии']] as const).map(([key,label])=><label className="check" key={key}><input type="checkbox" checked={snapshot[key]} onChange={event=>changeSnapshot({[key]:event.target.checked})}/>{label}</label>)}</div>
      {game==='nte'&&<label className="check"><input type="checkbox" checked={settings.trigger} onChange={event=>update('trigger',event.target.checked)}/>Цель под Nova/Stain; владелец участвовал в Nova/Scorch в последние 20 с</label>}
      <details className="effect-timeline"><summary>Действия перед оцениваемым ударом</summary>
        <p>Условный пример подготовки: навыки и их перезарядки героя здесь не проверяются. Стаки и сроки действия считаются по событиям до выбранного момента. Все события принадлежат владельцу предметов.</p>
        {snapshot.events.map((event,i)=><div className="line" key={i}><small>{fmt(event.time)} с · {eventNames[event.kind]}{event.time>snapshot.time?' · ещё не произошло':''}</small><button className="soft" aria-label={'Удалить событие '+(i+1)} onClick={()=>changeSnapshot({events:snapshot.events.filter((_,j)=>j!==i)})}>Убрать</button></div>)}
        <form className="fields" onSubmit={event=>{
          event.preventDefault()
          const data=new FormData(event.currentTarget),kind=String(data.get('kind')) as EventKind,time=Number(data.get('time'))
          if(kind in eventNames&&Number.isFinite(time)&&time>=0&&time<=180&&snapshot.events.length<100)changeSnapshot({events:[...snapshot.events,{kind,time}]})
        }}><label>Событие<select name="kind">{Object.entries(eventNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label><label>Время, с<input name="time" type="number" min="0" max="180" step="0.1" required defaultValue={0}/></label><button className="soft" disabled={snapshot.events.length>=100}>Добавить событие</button></form>
      </details>
      <details><summary>Условия эталона и источники</summary>
        <p>{game==='nte'?'S-картридж +20 и пять S-модулей IV типа: 20 ячеек. Основная характеристика картриджа и дополнительные строки оптимизируются. На каждом предмете типы строк не повторяются. Геометрия, бонус консоли и плоские основные характеристики модулей не учитываются.':'Четыре части 5★ ур. 70 с одинаковым улучшением. Основные характеристики фиксированы сетом. Бюджет аддендумов распределяется между максимум четырьмя разными строками, до пяти ступеней в каждой. Базовые свойства и пассивка эпифании исключены одинаково для всех сетов.'}</p>
        <p>Один прямой удар 100% выбранного атрибута. Герой и враг ур. 80; сопротивление 10%. {game==='silver'?'Защита врага 1000. ':''}Начальные шанс крита 5%, критический урон 50%. База условная, её можно изменить ниже.</p>
        <div className="fields">{([['baseAtk','Базовая АТК'],['baseHp','Базовое HP'],['baseDef','Базовая защита'],['charge','Заряд ульты до сета, %']] as const).map(([key,label])=><label key={key}>{label}<input type="number" min="1" max="1000000" step="any" value={settings[key]} onChange={event=>{const value=event.currentTarget.valueAsNumber;if(Number.isFinite(value)&&value>0&&value<=1e6)update(key,value)}}/></label>)}</div>
        <p>Подтверждённые пассивки учитываются с выбранным рангом, триггерами, стаками и сроками действия. Реакции, резонанс, дополнительные атаки оружия, лечение, щиты, конверсия характеристик героя и урон всей команды не входят в рейтинг. Для Street Boxer учтено 14% шанса крита; усиленное значение в источнике неоднозначно.</p>
        <a href={standardSources[game]} target="_blank" rel="noreferrer">Характеристики {game==='nte'?'картриджей и модулей':'частей сетов'}</a> · <a href={game==='nte'?standardSources.cartridges:standardSources.addenda} target="_blank" rel="noreferrer">{game==='nte'?'Эффекты картриджей':'Аддендумы'}</a>
      </details>
      <label>{kind==='set'?'Сет':'Оружие'} для сравнения · 100%<select aria-label={kind==='set'?'Базовый сет':'Базовое оружие'} value={base} onChange={event=>{setBase(event.target.value);select(event.target.value)}}>{(kind==='set'?sets:choices).map(item=><option key={item.path} value={item.title}>{ru(item.title)}</option>)}</select></label>
      </details>
      {settings.passives&&!current.passiveKnown&&<p className="comparison-notice" role="status">У этого оружия ещё не учтена полная пассивка. Результат предварительный, по базовым свойствам R1.</p>}
      {settings.passives&&current.partial&&<p className="comparison-notice" role="status">Учтены не все эффекты: {current.partial}</p>}
      <div className="comparison-layout">
      <div className="variant-list" ref={variantsRef}>
      <h4 className="step-heading"><span className="step-number">2</span>Сравни варианты</h4>
      <p className="control-hint">За 100% взят «{ru(base)}». Нажми на предмет, чтобы открыть сборку. «—» означает, что для сравнения не хватает проверенных данных.</p>
      {visible.map(row=><button className="gear-row set-row" key={rowName(row)} aria-pressed={active===rowName(row)} onClick={()=>{select(rowName(row));if(window.matchMedia('(max-width: 1100px)').matches)requestAnimationFrame(()=>reveal(previewRef.current))}}>
        <span className="damage-item">{art(rowName(row))}{ru(rowName(row))}</span><strong>{ref>0&&(kind==='set'||!settings.passives||row.passiveKnown&&!row.partial&&reference?.passiveKnown&&!reference.partial)?fmt(row.damage/ref*100)+'%':'—'}</strong>
        <span className="gear-track"><i style={{width:100*row.damage/rows[0].damage+'%'}}/></span>
        <small>Средний удар · {fmt(row.damage)}{kind==='weapon'&&settings.passives&&(!row.passiveKnown||row.partial)?' · неполная пассивка':''}</small><small className="row-action">{active===rowName(row)?'✓ Выбрано':'Посмотреть →'}</small>
      </button>)}
      {rows.length>5&&<button className="soft show-variants" aria-expanded={showAll} onClick={()=>expand(!showAll)}>{showAll?'Свернуть список':'Показать все варианты · '+rows.length}</button>}
      </div>
      <div className="card standard-result" ref={previewRef} aria-live="polite">
        <h4 className="step-heading"><span className="step-number">3</span>Сохрани свой выбор</h4>
        <div className="chosen-items"><div>{art(current.weapon)}<span><small>Оружие · R{settings.weaponRank??1}</small><b>{ru(current.weapon)}</b></span></div><div>{art(current.set)}<span><small>Сет</small><b>{ru(current.set)}</b></span></div></div>
        <div className="actions save-build"><button className="primary" onClick={()=>patch({loadouts:{...p.loadouts,[guide.hero!]:{weapon:current.weapon,set:current.set,weaponRank:settings.weaponRank}}})} disabled={saved}>{saved?'✓ Сборка сохранена':'Сохранить сборку'}</button>{saved&&openTeams&&<button className="soft" onClick={openTeams}>Перейти к командам героя →</button>}</div>
        <small>Оружие и сет сохранятся для этого героя во вкладке «Команды героя».</small>
        <details className="build-numbers"><summary>Характеристики этой сборки</summary><p>{current.main}</p><p>АТК {fmt(current.gear.atk)} · HP {fmt(current.gear.hp!)} · Защита {fmt(current.gear.def!)}<br/>Шанс крита {fmt(current.rawChance)}% · Крит. урон {fmt(current.gear.crit)}% · Бонус урона {fmt(current.gear.bonus)}%</p>
        {current.rawChance>100&&<small>Шанс крита сверх 100% не повышает урон этого эталона.</small>}
        <small>Это характеристики эталона для сравнения. Твои игровые значения не изменяются.</small></details>
        <details><summary>Подобранные дополнительные характеристики</summary>
          {current.allocation.filter(row=>row.value>0).map(row=><p key={row.key}>{statLabels[row.key]}: +{fmt(row.value)} · {row.count} {game==='nte'?'строк модулей':'ступеней'}{row.cartridge>0?' + строка картриджа':''}</p>)}
          {game==='nte'&&<small>Значения включают дополнительные строки картриджа. Его основная характеристика указана отдельно выше.</small>}
          <small>Общий бюджет: {current.budget} {game==='nte'?'полезных строк на 6 предметах':'ступеней аддендумов'}.</small>
        </details>
        <details className="effect-details"><summary>Активные эффекты оружия и сета</summary>
          {current.effects.map((effect,i)=><p key={i}>{effect.source} · {statLabels[effect.stat]}: {effect.active?'+'+fmt(effect.value):'не активен'}{effect.stacks>1?' · '+effect.stacks+' стака':''}</p>)}
          {current.effectSource&&<a href={current.effectSource} target="_blank" rel="noreferrer">Источник пассивки оружия</a>}
        </details>
        <div className="actions"><button className="soft" onClick={()=>inspect(rowName(current))}>Прочитать эффекты {kind==='set'?'сета':'оружия'}</button><button className="soft back-to-variants" onClick={()=>reveal(variantsRef.current)}>← К вариантам</button></div>
      </div>
      </div>
    </>:<>
      <p>Сравнение сохранённых комплектов {guide.title} с их итоговыми характеристиками, по одной ротации и одному врагу. Бонусы предметов повторно не добавляются.</p>
      {!account.length&&<div className="empty-guide"><h4>У этого героя пока нет сохранённых комплектов</h4><p>Добавь его в «Мои персонажи» и укажи характеристики экипировки из игры. Для сравнения без ввода цифр выбери «Подобрать сборку».</p><div className="actions">{openAccount&&<button className="primary" onClick={openAccount}>Добавить мои характеристики</button>}<button className="soft" onClick={()=>setMode('standard')}>Подобрать сборку без ввода цифр</button></div></div>}
      {accountBase&&<p>База 100%: {ru(accountBase.g.weapon)} · {ru(accountBase.g.set)}.</p>}
      {account.map(row=><article className="card" key={row.g.id}>
        <h4 className="damage-item">{art(row.g.set)}{ru(row.g.set)}</h4><p>{ru(row.g.weapon)}</p>
        <p>АТК {fmt(row.g.atk)} · Шанс крита {row.g.chance}% · Крит. урон {row.g.crit}%</p>
        <strong>{row.valid?fmt(row.dps)+' DPS'+(accountBase&&accountBase.dps>0?' · '+fmt(row.dps/accountBase.dps*100)+'%':''):'Расчёт неполный'}</strong>
        {!row.valid&&<p>{row.events.find(event=>event.reason&&!['Откат','Вне ротации'].includes(event.reason))?.reason}</p>}
      </article>)}
    </>}
  </section>
}

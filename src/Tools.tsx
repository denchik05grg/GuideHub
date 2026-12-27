import {t as i18nText,numberLocale} from './i18n'
import {ru,original} from './ru'
import {useState, type FormEvent} from 'react'
import {arcLabel,compatible,findEsper,sets,weapons} from './nte'
import { Download,Upload,Plus,Lock,Unlock,Trash2} from 'lucide-react'
import {detectives,silverGear} from './libraryData'
import {games,names,patterns,roster,roles} from './catalog'
import {backup,heroSchema,gearSchema,triggerKinds,type Editor,type Config,type Goal} from './model'
import {rankGear,teams,unlocks,distribute} from './engine'
import {CombatFields,ActionFields} from './CombatFields'
import {SkillPicker} from './SkillPicker'
import {ScanImport} from './ScanImport'
import {TeamDamage} from './TeamDamage'
import {CinderellaPartyPlanner} from './CinderellaPartyPlanner'

const fmt=(x:number)=>x.toLocaleString(numberLocale(),{maximumFractionDigits:1})
function num(label:string,name:string,value=0,max=1e7,min=0,step='any'){
  return <label>{i18nText(label)}<input name={name} type="number" step={step} required min={min} max={max} defaultValue={value}/></label>
}
function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget))
}
function Field({label,name}:{label:string,name:string}){
  return <label>{i18nText(label)}<input name={name} required maxLength={80} autoComplete="off"/></label>
}
function Start({account,guides}:{account:()=>void;guides?:()=>void}){
  return <section className="card empty-guide"><span className="kicker">{i18nText("Расчёт по твоим предметам")}</span><h2>{i18nText("Сначала добавь героя и экипировку")}</h2><p>{i18nText("Выбери героя в «Моих персонажах», добавь оружие и сет, затем укажи характеристики из игры. После этого здесь можно сравнить его комплекты.")}</p><div className="actions"><button className="primary" onClick={account}>{i18nText("Добавить моего героя")}</button>{i18nText(guides&&<button className="soft" onClick={guides}>{i18nText("Смотреть сборки без аккаунта")}</button>)}</div></section>
}

export function Account({p,patch,game,focus}:Editor&{focus:string}){
  const [msg,message]=useState('')
  const [pending,importing]=useState<typeof p>()
  const [hero,setHero]=useState(focus&&(Object.hasOwn(roster[game],focus)||p.heroes.some(h=>h.name===focus))?focus:p.heroes[0]?.name??'')
  const [query,search]=useState('')
  const silver=game==='silver'?detectives.find(d=>d.name===hero):undefined
  const esper=game==='nte'?findEsper(hero):undefined
  const item=p.heroes.find(x=>x.name===hero)
  const heroes={...roster[game],...Object.fromEntries(p.heroes.map(h=>[h.name,h.role]))}
  function download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,game,profile:p})],{type:'application/json'}))
    a.download='GuideHub-'+game+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
  }
  function save(e:FormEvent<HTMLFormElement>){
    const f=submit(e)
    const h=heroSchema.safeParse({name:String(f.name).trim(),role:f.role,level:+f.level,copies:+f.copies})
    if(!h.success)return message('Проверь имя, уровень и дубликаты.')
    patch({heroes:[...p.heroes.filter(x=>x.name!==h.data.name),h.data]})
    setHero(h.data.name);message('')
  }
  return <>
    <div className="title"><h1>{i18nText("Мои персонажи")}</h1><div className="row profile-actions">
      <ScanImport game={game} p={p} patch={patch} done={(name,text)=>{setHero(name);message(text);importing(undefined)}}/>
      <button className="soft" onClick={download}><Download size={16}/>{i18nText("Скачать копию")}</button>
      <label className="soft"><Upload size={16}/>{i18nText("Импорт JSON")}<input type="file" accept="application/json" hidden onChange={async e=>{
        const file=e.target.files?.[0];e.target.value='';if(!file)return
        importing(undefined)
        try{
          if(file.size>2e6)throw Error()
          const data=backup.parse(JSON.parse(await file.text()))
          if(data.game!==game)throw Error()
          importing(data.profile);message('')
        } catch {message('Нужна копия GuideHub для этой игры. Данные сохранены без изменений.')}
      }}/></label>
    </div></div>
    {i18nText(pending&&<div className="card"><h2>{i18nText("Заменить текущий профиль ")}{i18nText(games[game].label)}?</h2><p>{i18nText("В копии героев — ")}{i18nText(pending.heroes.length)}{i18nText(", комплектов — ")}{i18nText(pending.gear.length)}.</p>
      <div className="row"><button className="primary" onClick={()=>{patch(pending);setHero(pending.heroes[0]?.name??'');importing(undefined)}}>{i18nText("Заменить")}</button><button onClick={()=>importing(undefined)}>{i18nText("Отмена")}</button></div></div>)}
    <p role="status">{i18nText(msg)}</p>
    {i18nText(!p.heroes.length&&<section className="getting-started"><div><span className="kicker">{i18nText("Твой первый герой")}</span><h2>{i18nText("Выбери того, кто у тебя есть")}</h2><p>{i18nText("Найди имя ниже и нажми «Добавить». Затем заполни экипировку справа или ниже на телефоне. Можно начать со скриншота — кнопка наверху.")}</p><small>{i18nText("Вход не нужен. Твой список сохраняется на этом устройстве.")}</small></div></section>)}
    <div className="cols">
      <section className="card">
        <h2>{i18nText("Персонажи · ")}{i18nText(p.heroes.length)}</h2>
        <input type="search" aria-label={i18nText("Поиск героя")} placeholder={i18nText("Имя на русском или английском")} value={query} onChange={e=>search(e.target.value)}/>
        <div className="actions">{i18nText(Object.keys(heroes).filter(name=>(name+' '+(names[name]??'')).toLowerCase().includes(query.trim().toLowerCase())).map(name=>{
          const h=p.heroes.find(h=>h.name===name)
          return <button className="soft" key={name} title={i18nText(name)} aria-pressed={hero===name} onClick={()=>setHero(name)}>{i18nText(h?'✓ ':'')}{i18nText(name)}</button>
        }))}<button className="soft" onClick={()=>setHero('')}><Plus size={16}/>{i18nText("Свой")}</button></div>
        <form className="fields" onSubmit={save} key={[hero,item?.level,item?.copies,item?.role].join('-')}>
          {i18nText(hero?<label>{i18nText("Герой")}<input readOnly value={i18nText(hero)}/><input type="hidden" name="name" value={hero}/></label>:<Field label="Имя" name="name"/>)}
          <label>{i18nText("Роль")}<select name="role" defaultValue={heroes[hero]}>{i18nText(roles.map(r=><option key={r} value={r}>{i18nText(r)}</option>))}</select></label>
          {i18nText(num('Уровень','level',item?.level??1,999,1,'1'))}{i18nText(num('Дубликаты','copies',item?.copies,999,0,'1'))}
          <button className="primary">{i18nText(item?'Сохранить':'Добавить')}</button>
          {i18nText(item&&<button type="button" onClick={()=>{if(confirm(i18nText('Убрать героя и его комплекты?'))){patch({heroes:p.heroes.filter(x=>x!==item),gear:p.gear.filter(g=>g.hero!==hero)});setHero('')}}}>{i18nText("Убрать")}</button>)}
        </form>
      </section>
      <section className="card"><h2>{i18nText("Экипировка")}{i18nText(item?' · '+hero:'')}</h2>
        {i18nText(!item?<p>{i18nText("Добавь или выбери персонажа из аккаунта.")}</p>:<>
          <p>{i18nText("Введи итоговые характеристики с экипировкой. Для второго экземпляра одного предмета допиши #2.")}</p>
          {i18nText(esper&&<p>{i18nText("Тип дуги · ")}{i18nText(arcLabel(esper.arc))}{i18nText(esper.weapon&&<small>{i18nText("По гайду · ")}{i18nText(ru(esper.weapon))} / {i18nText(esper.sets.map(ru).join(' · '))}</small>)}</p>)}
          <form key={hero} className="fields" onSubmit={e=>{
            const f=submit(e)
            const data=gearSchema.safeParse({hero,id:crypto.randomUUID(),weapon:original(String(f.weapon)),set:original(String(f.set)),atk:+f.atk,chance:+f.chance,crit:+f.crit,bonus:+f.bonus,locked:false,hp:f.hp===''?undefined:+f.hp,def:f.def===''?undefined:+f.def,...Object.fromEntries(['baseAtk','baseHp','baseDef','charge','weaponRank'].map(key=>[key,f[key]===''?undefined:Number(f[key])]))})
            if(!data.success)return message('Проверь характеристики комплекта.')
            patch({gear:[...p.gear,data.data]});e.currentTarget.reset();message('')
          }}>
            {i18nText(esper||silver?<><label>{i18nText(esper?'Дуга':'Мотив')}<input name="weapon" list="arcs" required maxLength={80} autoComplete="off" placeholder={i18nText(ru(esper?.weapon||silver?.motives[0]||'Выбери дугу'))}
                onInput={e=>e.currentTarget.setCustomValidity(i18nText(!esper||compatible(esper,original(e.currentTarget.value))?'':'Несовместимая дуга. Нужен тип «'+arcLabel(esper.arc)+'».'))}/>
              <datalist id="arcs">{i18nText((esper?weapons[esper.arc]:silverGear.filter(i=>i.kind==='motives'&&i.meta.startsWith(silver!.job+' ')).map(i=>i.title)).map(w=><option key={w} value={ru(w)}/>))}</datalist></label>
              <label>{i18nText("Сет")}<input name="set" list="modules" required maxLength={80} autoComplete="off" placeholder={i18nText(ru(esper?.sets[0]||silver?.implements[0]||'Выбери сет'))}/>
                <datalist id="modules">{i18nText((esper?sets:silverGear.filter(i=>i.kind==='implements').map(i=>i.title)).map(s=><option key={s} value={ru(s)}/>))}</datalist></label>
              {i18nText((esper?.weapon||silver)&&<button className="soft" type="button" onClick={e=>{
                const form=e.currentTarget.form!
                for(const [k,v] of [['weapon',ru(esper?.weapon??silver!.motives[0])],['set',ru(esper?.sets[0]??silver!.implements[0])]]){
                  const input=form.elements.namedItem(k) as HTMLInputElement
                  input.value=v
                  input.setCustomValidity(i18nText(''))
                }
              }}>{i18nText("Из гайда")}</button>)}
            </>:<><Field label={game==='nte'?'Арка':'Оружие'} name="weapon"/><Field label="Сет" name="set"/></>)}
            {i18nText(num('Атака','atk',1,1e7,1))}{i18nText(num('Шанс крита, %','chance',0,100))}{i18nText(num('Доп. крит. урон, %','crit'))}{i18nText(num('Бонус урона, %','bonus'))}
            {i18nText((['hp','def'] as const).map(k=><label key={k}>{i18nText(k.toUpperCase())}<input type="number" name={k} min="0" max="10000000" step="any" placeholder={i18nText("Не указано")}/></label>))}
            <details><summary>{i18nText("База для временных усилений команды")}</summary><p>{i18nText("Базовая АТК — атака героя плюс базовая атака оружия, до процентных бонусов. HP и защита — также до процентных бонусов.")}</p><div className="fields">{i18nText(([['baseAtk','Базовая АТК'],['baseHp','Базовое HP'],['baseDef','Базовая защита'],['charge','Заряд ульты, %']] as const).map(([key,label])=><label key={key}>{i18nText(label)}<input type="number" name={key} min="1" max="10000000" step="any" placeholder={i18nText("Не указано")}/></label>))}{i18nText(num('Ранг оружия','weaponRank',1,5,1,'1'))}</div></details>
            <button className="primary">{i18nText("Добавить комплект")}</button>
          </form>
          {i18nText(p.gear.filter(g=>g.hero===hero).map(g=><div className="line" key={g.id}><div><b>{i18nText(ru(g.weapon))} · {i18nText(ru(g.set))}</b><small>{i18nText("АТК ")}{i18nText(g.atk)} {i18nText(" · Крит ")}{i18nText(g.chance)} / {i18nText(g.crit)} {i18nText(" · Бонус ")}{i18nText(g.bonus)}%</small>{i18nText(esper&&!compatible(esper,g.weapon)&&<small>{i18nText("Несовместимая дуга. Комплект исключён из расчётов.")}</small>)}</div>
            <button aria-label={i18nText("Закрепить комплект")} aria-pressed={g.locked} onClick={()=>{
              if(!g.locked && p.gear.some(a=>a.locked && a.hero!==hero && (a.weapon===g.weapon||a.set===g.set)))return message('Предмет уже закреплён за другим героем.')
              message('');patch({gear:p.gear.map(a=>a.hero===hero?{...a,locked:a===g&&!g.locked}:a)})
            }}>{i18nText(g.locked?<Lock size={17}/>:<Unlock size={17}/>)}</button>
            <button aria-label={i18nText("Удалить комплект")} onClick={()=>patch({gear:p.gear.filter(a=>a!==g)})}><Trash2 size={17}/></button></div>))}
        </>)}
      </section>
    </div>
    <p>{i18nText("Данные ")}{i18nText(games[game].label)} {i18nText(" хранятся в этом браузере. Для переноса на другое устройство скачай копию.")}</p>
  </>
}

type Tool=Editor&{account:()=>void;guides?:()=>void;calculate?:()=>void}
export function Lab({p,patch,account,game,guides}:Tool){
  const [hero,choose]=useState(p.gear[0]?.hero??'')
  const [config,edit]=useState<Config>(p.rotations?.[hero]??p.config)
  const [objective,setObjective]=useState<'dps'|'healing'|'shield'>('dps')
  if(!p.gear.length)return <Start account={account} guides={guides}/>
  const ranked=rankGear(p,hero).sort((a,b)=>Number(b.valid)-Number(a.valid)||b[objective]-a[objective]), best=ranked[0]
  const field=(title:string,k:'seconds'|'defense'|'resist')=><label>{i18nText(title)}<input type="number" required step="any" min={k==='seconds'?0.1:k==='defense'?0:-100} max={k==='seconds'?3600:100} value={config[k]} onChange={e=>edit({...config,[k]:Number(e.target.value)})}/></label>
  return <>
    <div className="title"><h1>{i18nText("Сравнение сборок")}</h1>
      <select aria-label={i18nText("Герой")} value={hero} onChange={e=>{
        if(JSON.stringify(config)!==JSON.stringify(p.rotations?.[hero]??p.config)&&!confirm(i18nText('Переключить героя и сбросить несохранённые изменения?')))return
        choose(e.target.value);edit(p.rotations?.[e.target.value]??p.config)
      }}>{i18nText([...new Set(p.gear.map(g=>g.hero))].map(h=><option key={h} value={h}>{i18nText(h)}</option>))}</select>
    </div>
    <p>{i18nText("Укажи ротацию и условия боя для сравнения комплектов.")}</p>
    <div className="cols"><form className="card" onSubmit={e=>{e.preventDefault();patch({rotations:{...p.rotations,[hero]:config}})}}>
      <h2>{i18nText("Условия и ротация")}</h2><div className="fields">{i18nText(field('Длительность, с','seconds'))}{i18nText(!config.combat&&field('Снижение защитой, %','defense'))}{i18nText(field('Сопротивление, %','resist'))}</div>
      <CombatFields game={game} config={config} edit={edit}/>
      {i18nText(game==='silver'&&config.actions.length<60&&<SkillPicker key={hero} hero={hero} select={action=>edit({...config,actions:[...config.actions,action]})}/>)}
      {i18nText(config.actions.map((a,i)=><fieldset key={i}><legend>{i18nText("Действие ")}{i18nText(i+1)}</legend><div className="fields">
        {i18nText((['label','time','cd','ratio','hits','buff'] as const).map((k,j)=><label key={k}>{i18nText(['Навык','Момент, с','Откат, с','Коэффициент, %','Ударов','Бонус урона действия, %'][j])}<input type={k==='label'?'text':'number'} min={k==='hits'?1:0} max={1e7} step={k==='hits'?1:'any'} required maxLength={80} value={a[k]} onChange={e=>{
          edit({...config,actions:config.actions.map((act,n)=>i===n?{...act,[k]:k==='label'?e.target.value:Number(e.target.value)}:act)})
        }}/></label>))}
      </div>{i18nText(config.combat&&<ActionFields game={game} action={a} change={act=>edit({...config,actions:config.actions.map((v,j)=>j===i?act:v)})}/>)}
      <div className="fields"><label>{i18nText("Что герой делает для эффектов предметов?")}<select aria-label={i18nText('Триггер действия '+(i+1))} value={a.trigger??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,trigger:(e.target.value||undefined) as typeof a.trigger}:v)})}><option value="">{i18nText("Только попадание / без триггера")}</option>{i18nText(triggerKinds.map(kind=><option key={kind} value={kind}>{i18nText({basic:'Использует базовую атаку',skill:'Использует навык',ultimate:'Использует ульту',tactical:'Использует поддержку / тактическую атаку',hpSpent:'Расходует HP без получения урона',hurt:'Получает урон',receiveShield:'Получает щит'}[kind])}</option>))}</select></label>
      <label>{i18nText("Вид урона для пассивок")}<select value={a.attackType??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,attackType:(e.target.value||undefined) as typeof a.attackType}:v)})}><option value="">{i18nText("По триггеру / не указан")}</option><option value="basic">{i18nText("Базовая атака")}</option><option value="skill">{i18nText("Навык")}</option><option value="ultimate">{i18nText("Ульта")}</option><option value="tactical">{i18nText("Поддержка / тактическая атака")}</option></select></label>
      {i18nText(a.kind==='shield'&&<><label>{i18nText("Кто получает щит?")}<select value={a.recipient??hero} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,recipient:e.target.value}:v)})}>{i18nText(p.heroes.map(h=><option key={h.name} value={h.name}>{i18nText(h.name)}</option>))}</select></label><label>{i18nText("Длительность щита, с")}<input type="number" min="0.1" max="3600" step="any" value={a.statusSeconds??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,statusSeconds:e.target.value===''?undefined:Number(e.target.value)}:v)})}/></label></>)}
      <label>{i18nText("Интервал попаданий, с")}<input type="number" min="0" max="3600" step="any" placeholder={i18nText("Неизвестен — считать группой")} value={a.hitInterval??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,hitInterval:e.target.value===''?undefined:Number(e.target.value)}:v)})}/></label>
      {i18nText(['blossom','scorch','nova','resonance'].includes(a.kind??'')&&<label>{i18nText("Атрибут урона для эффектов предметов")}<select value={a.damageElement??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,damageElement:e.target.value||undefined}:v)})}><option value="">{i18nText("Не указан — без эффектов атрибута")}</option>{i18nText([...new Set(game==='nte'?[...Object.keys(roster.nte).map(name=>findEsper(name)?.element).filter((value):value is string=>!!value),'Mental']:detectives.map(hero=>hero.element))].map(element=><option key={element} value={element}>{i18nText(ru(element))}</option>))}</select></label>)}</div>
      {i18nText(config.actions.length>1&&<button type="button" onClick={()=>edit({...config,actions:config.actions.filter((_,n)=>i!==n)})}>{i18nText("Удалить действие")}</button>)}</fieldset>))}
      <div className="actions"><button type="button" className="soft" disabled={config.actions.length>=60} onClick={()=>edit({...config,actions:[...config.actions,{...config.actions.at(-1)!,time:config.actions.at(-1)!.time+1}]})}>{i18nText("+ Действие")}</button><button className="primary">{i18nText("Рассчитать")}</button></div>
    </form>
    <section className="card"><h2>{i18nText("Результаты · ")}{i18nText(hero)}</h2>
      <label>{i18nText("Сравнивать по")}<select value={objective} onChange={e=>setObjective(e.target.value as typeof objective)}><option value="dps">{i18nText("Урон в секунду")}</option><option value="healing">{i18nText("Лечение за ротацию")}</option><option value="shield">{i18nText("Сумма созданных щитов")}</option></select></label>
      {i18nText(JSON.stringify(config)!==JSON.stringify(p.rotations?.[hero]??p.config)&&<p>{i18nText("Показан последний расчёт. Примени изменения кнопкой «Рассчитать».")}</p>)}
      {i18nText(ranked.map(({g,dps,total,healing,shield,valid})=><div className="line" key={g.id}><div><b>{i18nText(ru(g.weapon))} · {i18nText(ru(g.set))}</b><small>{i18nText("АТК ")}{i18nText(g.atk)} {i18nText(" · Крит ")}{i18nText(g.chance)} / {i18nText(g.crit)}</small><small>{i18nText("Урон ")}{i18nText(fmt(total))} {i18nText(" · Лечение ")}{i18nText(fmt(healing))} {i18nText(" · Щиты ")}{i18nText(fmt(shield))}</small></div><strong>{i18nText(valid?fmt(dps)+' DPS':'Не хватает данных')}</strong></div>))}
      {i18nText(best?.valid&&ranked[1]?.valid&&<p>{i18nText("Лучший комплект по выбранной цели")}{i18nText(ranked[1][objective]>0?' превосходит второй на '+fmt((best[objective]/ranked[1][objective]-1)*100)+'%':'. Второй комплект даёт нулевой результат.')}</p>)}
      <h3>{i18nText("Ротация лучшего комплекта")}</h3>
      {i18nText(best?.events.map((a,i)=><p key={i}>{i18nText(a.time)} {i18nText(" с · ")}{i18nText(a.label)} · {i18nText(a.reason||fmt(a.average)+(a.kind==='heal'?' лечения':a.kind==='shield'?' щита':' урона в среднем'))}</p>))}
      <details><summary>{i18nText("Как считается урон")}</summary><p>{i18nText("Урон = атака × коэффициент навыка × число ударов × (1 + бонус) × (1 + усиление) × (1 − защита) × (1 − сопротивление). Средний урон учитывает шанс крита × дополнительный критический урон. Проценты переводятся в доли. DPS равен сумме урона за выбранное время, делённой на длительность.")}</p><p>{i18nText("Для откатов используй одинаковое имя навыка. Удары за пределами ротации и до завершения отката пропускаются.")}</p></details>
    </section></div>
  </>
}

export function Teams({game,p,patch,account,calculate,focus,setFocus}:Tool&{focus:string;setFocus:(n:string)=>void}){
  const [count,choose]=useState(1),[scenario,change]=useState('')
  const target=p.heroes.some(h=>h.name===focus)?focus:''
  const results=teams(game,p,target,count,scenario)
  function addExample(){
    const ids=patterns[game][0].slice(1).map(x=>x.split('|')[0])
    patch({heroes:[...p.heroes,...ids.filter(name=>!p.heroes.some(h=>h.name===name)).map(name=>({name,role:roster[game][name],level:1,copies:0}))]})
  }
  return <><div className="title"><h1>{i18nText("Подбор команды")}</h1></div>
    <p className="section-lead">{i18nText("Выбери главного героя — ниже появятся составы из твоего списка. Для каждого отряда нужны четыре разных персонажа.")}</p>
    <section className="card">
      <div className="fields">
        <label>{i18nText("Для кого собрать команду?")}<select aria-label={i18nText("Главный герой команды")} value={target} onChange={e=>setFocus(e.target.value)}><option value="">{i18nText("Все мои герои")}</option>{i18nText(p.heroes.map(h=><option key={h.name} value={h.name}>{i18nText(h.name)}</option>))}</select></label>
        <label>{i18nText("Количество отрядов")}<select value={count} onChange={e=>{choose(+e.target.value);change('')}}>{i18nText([1,2,3].map(n=><option key={n} value={n}>{i18nText(n)}</option>))}</select></label>
        {i18nText(count===1&&<label>{i18nText("Сценарий")}<select value={scenario} onChange={e=>change(e.target.value)}><option value="">{i18nText("Все варианты")}</option>{i18nText(patterns[game].map(([t])=><option key={t} value={t}>{i18nText(t)}</option>))}</select></label>)}
      </div>
      <details><summary>{i18nText("Как подбираются составы")}</summary><p>{i18nText("Сначала совпадение с гайдом, затем уровни и наличие комплектов. Допускается одна замена по роли.")}</p></details>
      <div className="actions"><button className={p.heroes.length?'soft':'primary'} onClick={account}>{i18nText(p.heroes.length?'Изменить моих героев':'Добавить моих героев')}</button>
      {i18nText(!p.heroes.length&&<button className="primary" onClick={addExample}>{i18nText("Добавить пример · ")}{i18nText(patterns[game][0][1])} {i18nText(" и 3 союзника")}</button>)}</div>
    </section>
    {i18nText(game==='silver'&&target==='Золушка'&&<CinderellaPartyPlanner p={p} patch={patch}/>)}
    {i18nText(count===1&&<TeamDamage game={game} p={p} patch={patch} target={target} calculate={calculate}/>)}
    {i18nText(!results.length&&<div className="empty-guide card"><h2>{i18nText(p.heroes.length<4?'Не хватает героев для отряда':'Пока нет подходящей команды')}</h2><p>{i18nText(p.heroes.length<4?'Добавь минимум четырёх разных персонажей в свой список. Затем вернись сюда и выбери главного героя.':'Попробуй другой сценарий или добавь недостающих напарников.')}</p></div>)}
    {i18nText(results.map((group,i)=>{
      const gear=distribute(p,group.flatMap(t=>t.members))
      return <div className="cols" key={i}>{i18nText(group.map(t=><section key={t.title+t.members.map(h=>h.name).join()} className="card">
        <span className="kicker">{i18nText(t.replaced.length?'Замена по роли':'Состав из гайда')}</span><h2>{i18nText(t.title)}</h2>
        {i18nText(t.replaced.map(s=><p key={s}>{i18nText(s)}</p>))}
        {i18nText(t.members.map(h=>{
          const g=gear.get(h.name)
          return <div className="line" key={h.name}><div><b>{i18nText(h.name)}</b><small>{i18nText(g?ru(g.weapon)+' · '+ru(g.set):'Нет свободного комплекта')}</small></div><small>{i18nText(h.role)} {i18nText(" · ур. ")}{i18nText(h.level)}</small></div>
        }))}
      </section>))}</div>
    }))}
    <p>{i18nText("Закреплённые комплекты имеют приоритет. Из остальных выбираем комбинацию, которая одевает больше героев, затем сравниваем сумму оценок DPS. Оружие и сеты не повторяются.")}</p>
  </>
}

export function Development({game,p,patch}:Editor){
  const missing=unlocks(game,p)
  const [kind,setKind]=useState<Goal['kind']>('Прокачка')
  const rows=p.goals.map((g,i)=>({...g,i})).sort((a,b)=>b.gain/b.days-a.gain/a.days)
  const cost=p.goals.reduce((s,g)=>s+g.pulls,0)
  return <><div className="title"><h1>{i18nText("Оптимальное развитие")}</h1></div>
    <div className="cols">
    <section className="card"><h2>{i18nText("Кого не хватает")}</h2>
      <p>{i18nText("Составы из гайдов, для которых остался один свободный слот.")}</p>
      {i18nText(missing.map(m=><div className="line" key={m.title}><b>{i18nText(m.need.join(' или '))}</b><small>{i18nText(m.title)}</small></div>))}
      {i18nText(!missing.length&&<p>{i18nText("Пока таких составов нет.")}</p>)}
      <h3>{i18nText("План круток")}</h3>
      <form className="actions" onSubmit={e=>patch({budget:+submit(e).budget})}>{i18nText(num('Доступно круток','budget',p.budget,1e7,0,'1'))}<button className="soft">{i18nText("Сохранить")}</button></form>
      <p>{i18nText("В плане ")}{i18nText(cost)} · {i18nText(p.budget>=cost?'останется '+(p.budget-cost):'не хватает '+(cost-p.budget))}</p>
      <p>{i18nText("Укажи собственную оценку затрат. Гарант баннера и вероятность выпадения здесь не учитываются.")}</p>
    </section>
    <section className="card"><h2>{i18nText("Что улучшить первым")}</h2>
      <p>{i18nText("Сравнивай варианты для одной цели. Прирост и время фарма вводятся вручную.")}</p>
      <form className="fields" onSubmit={e=>{
        const f=submit(e)
        patch({goals:[...p.goals,{title:String(f.title),kind,days:+f.days,gain:+f.gain,pulls:+f.pulls}]})
        e.currentTarget.reset()
      }}>
        <Field name="title" label="Цель"/>
        <label>{i18nText("Тип")}<select value={kind} onChange={e=>setKind(e.target.value as Goal['kind'])}>{i18nText(['Прокачка','Герой','Оружие','Дубликат'].map(n=><option key={n} value={n}>{i18nText(n)}</option>))}</select></label>
        {i18nText(num('Прирост, %','gain'))}{i18nText(num('Дней фарма','days',1,1e7,0.1))}{i18nText(num('Крутки','pulls',0,1e7,0,'1'))}
        <button className="primary">{i18nText("В план")}</button>
      </form>
      {i18nText(rows.map(g=><div className="line" key={g.i}><div><b>{i18nText(g.title)}</b><small>{i18nText(g.kind)} · {i18nText(g.days)} {i18nText(" дн. · ")}{i18nText(g.pulls)} {i18nText(" круток")}</small></div><strong>{i18nText(fmt(g.gain/g.days))}{i18nText("% / день")}</strong><button aria-label={i18nText("Убрать цель")} onClick={()=>patch({goals:p.goals.filter((_,n)=>n!==g.i)})}><Trash2 size={17}/></button></div>))}
    </section></div></>
}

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

const fmt=(x:number)=>x.toLocaleString('ru-RU',{maximumFractionDigits:1})
function num(label:string,name:string,value=0,max=1e7,min=0,step='any'){
  return <label>{label}<input name={name} type="number" step={step} required min={min} max={max} defaultValue={value}/></label>
}
function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget))
}
function Field({label,name}:{label:string,name:string}){
  return <label>{label}<input name={name} required maxLength={80} autoComplete="off"/></label>
}
function Start({account,guides}:{account:()=>void;guides?:()=>void}){
  return <section className="card empty-guide"><span className="kicker">Расчёт по твоим предметам</span><h2>Сначала добавь героя и экипировку</h2><p>Выбери героя в «Моих персонажах», добавь оружие и сет, затем укажи характеристики из игры. После этого здесь можно сравнить его комплекты.</p><div className="actions"><button className="primary" onClick={account}>Добавить моего героя</button>{guides&&<button className="soft" onClick={guides}>Смотреть сборки без аккаунта</button>}</div></section>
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
    <div className="title"><h1>Мои персонажи</h1><div className="row profile-actions">
      <ScanImport game={game} p={p} patch={patch} done={(name,text)=>{setHero(name);message(text);importing(undefined)}}/>
      <button className="soft" onClick={download}><Download size={16}/>Скачать копию</button>
      <label className="soft"><Upload size={16}/>Импорт JSON<input type="file" accept="application/json" hidden onChange={async e=>{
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
    {pending&&<div className="card"><h2>Заменить текущий профиль {games[game].label}?</h2><p>В копии героев — {pending.heroes.length}, комплектов — {pending.gear.length}.</p>
      <div className="row"><button className="primary" onClick={()=>{patch(pending);setHero(pending.heroes[0]?.name??'');importing(undefined)}}>Заменить</button><button onClick={()=>importing(undefined)}>Отмена</button></div></div>}
    <p role="status">{msg}</p>
    {!p.heroes.length&&<section className="getting-started"><div><span className="kicker">Твой первый герой</span><h2>Выбери того, кто у тебя есть</h2><p>Найди имя ниже и нажми «Добавить». Затем заполни экипировку справа или ниже на телефоне. Можно начать со скриншота — кнопка наверху.</p><small>Вход не нужен. Твой список сохраняется на этом устройстве.</small></div></section>}
    <div className="cols">
      <section className="card">
        <h2>Персонажи · {p.heroes.length}</h2>
        <input type="search" aria-label="Поиск героя" placeholder="Имя на русском или английском" value={query} onChange={e=>search(e.target.value)}/>
        <div className="actions">{Object.keys(heroes).filter(name=>(name+' '+(names[name]??'')).toLowerCase().includes(query.trim().toLowerCase())).map(name=>{
          const h=p.heroes.find(h=>h.name===name)
          return <button className="soft" key={name} title={names[name]??name} aria-pressed={hero===name} onClick={()=>setHero(name)}>{h?'✓ ':''}{name}</button>
        })}<button className="soft" onClick={()=>setHero('')}><Plus size={16}/>Свой</button></div>
        <form className="fields" onSubmit={save} key={[hero,item?.level,item?.copies,item?.role].join('-')}>
          {hero?<label>Герой<input readOnly name="name" value={hero}/></label>:<Field label="Имя" name="name"/>}
          <label>Роль<select name="role" defaultValue={heroes[hero]}>{roles.map(r=><option key={r}>{r}</option>)}</select></label>
          {num('Уровень','level',item?.level??1,999,1,'1')}{num('Дубликаты','copies',item?.copies,999,0,'1')}
          <button className="primary">{item?'Сохранить':'Добавить'}</button>
          {item&&<button type="button" onClick={()=>{if(confirm('Убрать героя и его комплекты?')){patch({heroes:p.heroes.filter(x=>x!==item),gear:p.gear.filter(g=>g.hero!==hero)});setHero('')}}}>Убрать</button>}
        </form>
      </section>
      <section className="card"><h2>Экипировка{item?' · '+hero:''}</h2>
        {!item?<p>Добавь или выбери персонажа из аккаунта.</p>:<>
          <p>Введи итоговые характеристики с экипировкой. Для второго экземпляра одного предмета допиши #2.</p>
          {esper&&<p>Тип дуги · {arcLabel(esper.arc)}{esper.weapon&&<small>По гайду · {ru(esper.weapon)} / {esper.sets.map(ru).join(' · ')}</small>}</p>}
          <form key={hero} className="fields" onSubmit={e=>{
            const f=submit(e)
            const data=gearSchema.safeParse({hero,id:crypto.randomUUID(),weapon:original(String(f.weapon)),set:original(String(f.set)),atk:+f.atk,chance:+f.chance,crit:+f.crit,bonus:+f.bonus,locked:false,hp:f.hp===''?undefined:+f.hp,def:f.def===''?undefined:+f.def,...Object.fromEntries(['baseAtk','baseHp','baseDef','charge','weaponRank'].map(key=>[key,f[key]===''?undefined:Number(f[key])]))})
            if(!data.success)return message('Проверь характеристики комплекта.')
            patch({gear:[...p.gear,data.data]});e.currentTarget.reset();message('')
          }}>
            {esper||silver?<><label>{esper?'Дуга':'Мотив'}<input name="weapon" list="arcs" required maxLength={80} autoComplete="off" placeholder={ru(esper?.weapon||silver?.motives[0]||'Выбери дугу')}
                onInput={e=>e.currentTarget.setCustomValidity(!esper||compatible(esper,original(e.currentTarget.value))?'':'Несовместимая дуга. Нужен тип «'+arcLabel(esper.arc)+'».')}/>
              <datalist id="arcs">{(esper?weapons[esper.arc]:silverGear.filter(i=>i.kind==='motives'&&i.meta.startsWith(silver!.job+' ')).map(i=>i.title)).map(w=><option key={w} value={ru(w)}/>)}</datalist></label>
              <label>Сет<input name="set" list="modules" required maxLength={80} autoComplete="off" placeholder={ru(esper?.sets[0]||silver?.implements[0]||'Выбери сет')}/>
                <datalist id="modules">{(esper?sets:silverGear.filter(i=>i.kind==='implements').map(i=>i.title)).map(s=><option key={s} value={ru(s)}/>)}</datalist></label>
              {(esper?.weapon||silver)&&<button className="soft" type="button" onClick={e=>{
                const form=e.currentTarget.form!
                for(const [k,v] of [['weapon',ru(esper?.weapon??silver!.motives[0])],['set',ru(esper?.sets[0]??silver!.implements[0])]]){
                  const input=form.elements.namedItem(k) as HTMLInputElement
                  input.value=v
                  input.setCustomValidity('')
                }
              }}>Из гайда</button>}
            </>:<><Field label={game==='nte'?'Арка':'Оружие'} name="weapon"/><Field label="Сет" name="set"/></>}
            {num('Атака','atk',1,1e7,1)}{num('Шанс крита, %','chance',0,100)}{num('Доп. крит. урон, %','crit')}{num('Бонус урона, %','bonus')}
            {(['hp','def'] as const).map(k=><label key={k}>{k.toUpperCase()}<input type="number" name={k} min="0" max="10000000" step="any" placeholder="Не указано"/></label>)}
            <details><summary>База для временных усилений команды</summary><p>Базовая АТК — атака героя плюс базовая атака оружия, до процентных бонусов. HP и защита — также до процентных бонусов.</p><div className="fields">{([['baseAtk','Базовая АТК'],['baseHp','Базовое HP'],['baseDef','Базовая защита'],['charge','Заряд ульты, %']] as const).map(([key,label])=><label key={key}>{label}<input type="number" name={key} min="1" max="10000000" step="any" placeholder="Не указано"/></label>)}{num('Ранг оружия','weaponRank',1,5,1,'1')}</div></details>
            <button className="primary">Добавить комплект</button>
          </form>
          {p.gear.filter(g=>g.hero===hero).map(g=><div className="line" key={g.id}><div><b>{ru(g.weapon)} · {ru(g.set)}</b><small>АТК {g.atk} · Крит {g.chance} / {g.crit} · Бонус {g.bonus}%</small>{esper&&!compatible(esper,g.weapon)&&<small>Несовместимая дуга. Комплект исключён из расчётов.</small>}</div>
            <button aria-label="Закрепить комплект" aria-pressed={g.locked} onClick={()=>{
              if(!g.locked && p.gear.some(a=>a.locked && a.hero!==hero && (a.weapon===g.weapon||a.set===g.set)))return message('Предмет уже закреплён за другим героем.')
              message('');patch({gear:p.gear.map(a=>a.hero===hero?{...a,locked:a===g&&!g.locked}:a)})
            }}>{g.locked?<Lock size={17}/>:<Unlock size={17}/>}</button>
            <button aria-label="Удалить комплект" onClick={()=>patch({gear:p.gear.filter(a=>a!==g)})}><Trash2 size={17}/></button></div>)}
        </>}
      </section>
    </div>
    <p>Данные {games[game].label} хранятся в этом браузере. Для переноса на другое устройство скачай копию.</p>
  </>
}

type Tool=Editor&{account:()=>void;guides?:()=>void;calculate?:()=>void}
export function Lab({p,patch,account,game,guides}:Tool){
  const [hero,choose]=useState(p.gear[0]?.hero??'')
  const [config,edit]=useState<Config>(p.rotations?.[hero]??p.config)
  const [objective,setObjective]=useState<'dps'|'healing'|'shield'>('dps')
  if(!p.gear.length)return <Start account={account} guides={guides}/>
  const ranked=rankGear(p,hero).sort((a,b)=>Number(b.valid)-Number(a.valid)||b[objective]-a[objective]), best=ranked[0]
  const field=(title:string,k:'seconds'|'defense'|'resist')=><label>{title}<input type="number" required step="any" min={k==='seconds'?0.1:k==='defense'?0:-100} max={k==='seconds'?3600:100} value={config[k]} onChange={e=>edit({...config,[k]:Number(e.target.value)})}/></label>
  return <>
    <div className="title"><h1>Сравнение сборок</h1>
      <select aria-label="Герой" value={hero} onChange={e=>{
        if(JSON.stringify(config)!==JSON.stringify(p.rotations?.[hero]??p.config)&&!confirm('Переключить героя и сбросить несохранённые изменения?'))return
        choose(e.target.value);edit(p.rotations?.[e.target.value]??p.config)
      }}>{[...new Set(p.gear.map(g=>g.hero))].map(h=><option key={h}>{h}</option>)}</select>
    </div>
    <p>Укажи ротацию и условия боя для сравнения комплектов.</p>
    <div className="cols"><form className="card" onSubmit={e=>{e.preventDefault();patch({rotations:{...p.rotations,[hero]:config}})}}>
      <h2>Условия и ротация</h2><div className="fields">{field('Длительность, с','seconds')}{!config.combat&&field('Снижение защитой, %','defense')}{field('Сопротивление, %','resist')}</div>
      <CombatFields game={game} config={config} edit={edit}/>
      {game==='silver'&&config.actions.length<60&&<SkillPicker key={hero} hero={hero} select={action=>edit({...config,actions:[...config.actions,action]})}/>}
      {config.actions.map((a,i)=><fieldset key={i}><legend>Действие {i+1}</legend><div className="fields">
        {(['label','time','cd','ratio','hits','buff'] as const).map((k,j)=><label key={k}>{['Навык','Момент, с','Откат, с','Коэффициент, %','Ударов','Бонус урона действия, %'][j]}<input type={k==='label'?'text':'number'} min={k==='hits'?1:0} max={1e7} step={k==='hits'?1:'any'} required maxLength={80} value={a[k]} onChange={e=>{
          edit({...config,actions:config.actions.map((act,n)=>i===n?{...act,[k]:k==='label'?e.target.value:Number(e.target.value)}:act)})
        }}/></label>)}
      </div>{config.combat&&<ActionFields game={game} action={a} change={act=>edit({...config,actions:config.actions.map((v,j)=>j===i?act:v)})}/>}
      <div className="fields"><label>Что герой делает для эффектов предметов?<select aria-label={'Триггер действия '+(i+1)} value={a.trigger??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,trigger:(e.target.value||undefined) as typeof a.trigger}:v)})}><option value="">Только попадание / без триггера</option>{triggerKinds.map(kind=><option key={kind} value={kind}>{{basic:'Использует базовую атаку',skill:'Использует навык',ultimate:'Использует ульту',tactical:'Использует поддержку / тактическую атаку',hpSpent:'Расходует HP без получения урона',hurt:'Получает урон',receiveShield:'Получает щит'}[kind]}</option>)}</select></label>
      <label>Вид урона для пассивок<select value={a.attackType??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,attackType:(e.target.value||undefined) as typeof a.attackType}:v)})}><option value="">По триггеру / не указан</option><option value="basic">Базовая атака</option><option value="skill">Навык</option><option value="ultimate">Ульта</option><option value="tactical">Поддержка / тактическая атака</option></select></label>
      {a.kind==='shield'&&<><label>Кто получает щит?<select value={a.recipient??hero} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,recipient:e.target.value}:v)})}>{p.heroes.map(h=><option key={h.name}>{h.name}</option>)}</select></label><label>Длительность щита, с<input type="number" min="0.1" max="3600" step="any" value={a.statusSeconds??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,statusSeconds:e.target.value===''?undefined:Number(e.target.value)}:v)})}/></label></>}
      <label>Интервал попаданий, с<input type="number" min="0" max="3600" step="any" placeholder="Неизвестен — считать группой" value={a.hitInterval??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,hitInterval:e.target.value===''?undefined:Number(e.target.value)}:v)})}/></label>
      {['blossom','scorch','nova','resonance'].includes(a.kind??'')&&<label>Атрибут урона для эффектов предметов<select value={a.damageElement??''} onChange={e=>edit({...config,actions:config.actions.map((v,j)=>j===i?{...v,damageElement:e.target.value||undefined}:v)})}><option value="">Не указан — без эффектов атрибута</option>{[...new Set(game==='nte'?[...Object.keys(roster.nte).map(name=>findEsper(name)?.element).filter((value):value is string=>!!value),'Mental']:detectives.map(hero=>hero.element))].map(element=><option key={element} value={element}>{ru(element)}</option>)}</select></label>}</div>
      {config.actions.length>1&&<button type="button" onClick={()=>edit({...config,actions:config.actions.filter((_,n)=>i!==n)})}>Удалить действие</button>}</fieldset>)}
      <div className="actions"><button type="button" className="soft" disabled={config.actions.length>=60} onClick={()=>edit({...config,actions:[...config.actions,{...config.actions.at(-1)!,time:config.actions.at(-1)!.time+1}]})}>+ Действие</button><button className="primary">Рассчитать</button></div>
    </form>
    <section className="card"><h2>Результаты · {hero}</h2>
      <label>Сравнивать по<select value={objective} onChange={e=>setObjective(e.target.value as typeof objective)}><option value="dps">Урон в секунду</option><option value="healing">Лечение за ротацию</option><option value="shield">Сумма созданных щитов</option></select></label>
      {JSON.stringify(config)!==JSON.stringify(p.rotations?.[hero]??p.config)&&<p>Показан последний расчёт. Примени изменения кнопкой «Рассчитать».</p>}
      {ranked.map(({g,dps,total,healing,shield,valid})=><div className="line" key={g.id}><div><b>{ru(g.weapon)} · {ru(g.set)}</b><small>АТК {g.atk} · Крит {g.chance} / {g.crit}</small><small>Урон {fmt(total)} · Лечение {fmt(healing)} · Щиты {fmt(shield)}</small></div><strong>{valid?fmt(dps)+' DPS':'Не хватает данных'}</strong></div>)}
      {best?.valid&&ranked[1]?.valid&&<p>Лучший комплект по выбранной цели{ranked[1][objective]>0?' превосходит второй на '+fmt((best[objective]/ranked[1][objective]-1)*100)+'%':'. Второй комплект даёт нулевой результат.'}</p>}
      <h3>Ротация лучшего комплекта</h3>
      {best?.events.map((a,i)=><p key={i}>{a.time} с · {a.label} · {a.reason||fmt(a.average)+(a.kind==='heal'?' лечения':a.kind==='shield'?' щита':' урона в среднем')}</p>)}
      <details><summary>Как считается урон</summary><p>Урон = атака × коэффициент навыка × число ударов × (1 + бонус) × (1 + усиление) × (1 − защита) × (1 − сопротивление). Средний урон учитывает шанс крита × дополнительный критический урон. Проценты переводятся в доли. DPS равен сумме урона за выбранное время, делённой на длительность.</p><p>Для откатов используй одинаковое имя навыка. Удары за пределами ротации и до завершения отката пропускаются.</p></details>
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
  return <><div className="title"><h1>Подбор команды</h1></div>
    <p className="section-lead">Выбери главного героя — ниже появятся составы из твоего списка. Для каждого отряда нужны четыре разных персонажа.</p>
    <section className="card">
      <div className="fields">
        <label>Для кого собрать команду?<select aria-label="Главный герой команды" value={target} onChange={e=>setFocus(e.target.value)}><option value="">Все мои герои</option>{p.heroes.map(h=><option key={h.name}>{h.name}</option>)}</select></label>
        <label>Количество отрядов<select value={count} onChange={e=>{choose(+e.target.value);change('')}}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label>
        {count===1&&<label>Сценарий<select value={scenario} onChange={e=>change(e.target.value)}><option value="">Все варианты</option>{patterns[game].map(([t])=><option key={t}>{t}</option>)}</select></label>}
      </div>
      <details><summary>Как подбираются составы</summary><p>Сначала совпадение с гайдом, затем уровни и наличие комплектов. Допускается одна замена по роли.</p></details>
      <div className="actions"><button className={p.heroes.length?'soft':'primary'} onClick={account}>{p.heroes.length?'Изменить моих героев':'Добавить моих героев'}</button>
      {!p.heroes.length&&<button className="primary" onClick={addExample}>Добавить пример · {patterns[game][0][1]} и 3 союзника</button>}</div>
    </section>
    {game==='silver'&&target==='Золушка'&&<CinderellaPartyPlanner p={p} patch={patch}/>}
    {count===1&&<TeamDamage game={game} p={p} patch={patch} target={target} calculate={calculate}/>}
    {!results.length&&<div className="empty-guide card"><h2>{p.heroes.length<4?'Не хватает героев для отряда':'Пока нет подходящей команды'}</h2><p>{p.heroes.length<4?'Добавь минимум четырёх разных персонажей в свой список. Затем вернись сюда и выбери главного героя.':'Попробуй другой сценарий или добавь недостающих напарников.'}</p></div>}
    {results.map((group,i)=>{
      const gear=distribute(p,group.flatMap(t=>t.members))
      return <div className="cols" key={i}>{group.map(t=><section key={t.title+t.members.map(h=>h.name).join()} className="card">
        <span className="kicker">{t.replaced.length?'Замена по роли':'Состав из гайда'}</span><h2>{t.title}</h2>
        {t.replaced.map(s=><p key={s}>{s}</p>)}
        {t.members.map(h=>{
          const g=gear.get(h.name)
          return <div className="line" key={h.name}><div><b>{h.name}</b><small>{g?ru(g.weapon)+' · '+ru(g.set):'Нет свободного комплекта'}</small></div><small>{h.role} · ур. {h.level}</small></div>
        })}
      </section>)}</div>
    })}
    <p>Закреплённые комплекты имеют приоритет. Из остальных выбираем комбинацию, которая одевает больше героев, затем сравниваем сумму оценок DPS. Оружие и сеты не повторяются.</p>
  </>
}

export function Development({game,p,patch}:Editor){
  const missing=unlocks(game,p)
  const [kind,setKind]=useState<Goal['kind']>('Прокачка')
  const rows=p.goals.map((g,i)=>({...g,i})).sort((a,b)=>b.gain/b.days-a.gain/a.days)
  const cost=p.goals.reduce((s,g)=>s+g.pulls,0)
  return <><div className="title"><h1>Оптимальное развитие</h1></div>
    <div className="cols">
    <section className="card"><h2>Кого не хватает</h2>
      <p>Составы из гайдов, для которых остался один свободный слот.</p>
      {missing.map(m=><div className="line" key={m.title}><b>{m.need.join(' или ')}</b><small>{m.title}</small></div>)}
      {!missing.length&&<p>Пока таких составов нет.</p>}
      <h3>План круток</h3>
      <form className="actions" onSubmit={e=>patch({budget:+submit(e).budget})}>{num('Доступно круток','budget',p.budget,1e7,0,'1')}<button className="soft">Сохранить</button></form>
      <p>В плане {cost} · {p.budget>=cost?'останется '+(p.budget-cost):'не хватает '+(cost-p.budget)}</p>
      <p>Укажи собственную оценку затрат. Гарант баннера и вероятность выпадения здесь не учитываются.</p>
    </section>
    <section className="card"><h2>Что улучшить первым</h2>
      <p>Сравнивай варианты для одной цели. Прирост и время фарма вводятся вручную.</p>
      <form className="fields" onSubmit={e=>{
        const f=submit(e)
        patch({goals:[...p.goals,{title:String(f.title),kind,days:+f.days,gain:+f.gain,pulls:+f.pulls}]})
        e.currentTarget.reset()
      }}>
        <Field name="title" label="Цель"/>
        <label>Тип<select value={kind} onChange={e=>setKind(e.target.value as Goal['kind'])}>{['Прокачка','Герой','Оружие','Дубликат'].map(n=><option key={n}>{n}</option>)}</select></label>
        {num('Прирост, %','gain')}{num('Дней фарма','days',1,1e7,0.1)}{num('Крутки','pulls',0,1e7,0,'1')}
        <button className="primary">В план</button>
      </form>
      {rows.map(g=><div className="line" key={g.i}><div><b>{g.title}</b><small>{g.kind} · {g.days} дн. · {g.pulls} круток</small></div><strong>{fmt(g.gain/g.days)}% / день</strong><button aria-label="Убрать цель" onClick={()=>patch({goals:p.goals.filter((_,n)=>n!==g.i)})}><Trash2 size={17}/></button></div>)}
    </section></div></>
}

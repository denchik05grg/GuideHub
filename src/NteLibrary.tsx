import {UpgradeMaterials} from './UpgradeMaterials'
import {TalentGrowth} from './TalentGrowth'
import {heroStories} from './heroStories'
import levels from './nteLevels.json'
import {SquadChart} from './SquadChart'
import {GearRoster,loadout} from './GearRoster'
import {heroTips} from './heroTips'
import {useState,useRef,useEffect} from 'react'
import {rankGear,simulate} from './engine'
import {gearSchema} from './model'
import {weapons} from './nte'
import {compatible} from './nte'
import {ru} from './ru'
import {arcLabel,arcTypes,bonuses,type ArcType} from './nte'
import {catalog,itemKinds,roles,type Game,type Guide} from './catalog'
import type {Profile,Editor} from './model'

export const initial={role:'',element:'',arc:'',rank:'',kind:'',owned:false}
type Filters=typeof initial
const types=Object.keys(arcTypes) as ArcType[]

export function matches(g:Guide,category:string,f:Filters,p:Profile){
  if(category==='Персонажи'){
    const e=g.esper??g.detective
    if(!e||f.owned&&!p.heroes.some(h=>h.name===e.name))return false
    return (!f.role||e.role===f.role)&&(!f.element||e.element===f.element)&&(!f.arc||g.esper?.arc===f.arc)&&(!f.rank||e.rank===f.rank)
  }
  return category!=='Снаряжение'||(!f.kind||g.kind===f.kind)&&(!f.arc||f.arc===g.type)
}
export function LibraryFilters({game,category,f,change,count}:{game:Game;category:string;f:Filters;change:(f:Filters)=>void;count:number}){
  const heroes=category==='Персонажи'
  const nte=game==='nte'
  const elements=[...new Set(catalog[game].flatMap(g=>g.esper?[g.esper.element]:g.detective?[g.detective.element]:[]))].sort()
  function select(k:Exclude<keyof Filters,'owned'>,label:string,options:readonly string[]){
    return <select aria-label={label} value={f[k]} onChange={e=>change({...f,[k]:e.target.value,...(k==='kind'?{arc:''}:{})})}>
      <option value="">{label}</option>
      {options.map(o=><option key={o} value={o}>{k==='arc'?arcLabel(o as ArcType):ru(o)}</option>)}
    </select>
  }
  return <div className="facets">
    {heroes&&<>{select('role','Все роли',nte?roles.filter(r=>r!=='Пробитие'):roles)}{select('rank','Все ранги',nte?['S','A']:['5★','4★'])}{select('element','Все атрибуты',elements)}</>}
    {category==='Снаряжение'&&select('kind','Все предметы',nte?['Дуги','Сеты','Модули']:Object.values(itemKinds))}
    {nte&&(heroes||category==='Снаряжение'&&(!f.kind||f.kind==='Дуги'))&&select('arc','Тип дуги',types)}
    {heroes&&<button className="soft" aria-pressed={f.owned} onClick={()=>change({...f,owned:!f.owned})}>Есть у меня</button>}
    <small>Найдено · {count}</small>
  </div>
}

const groups=['motives','implements','epiphanies','catalysts'] as const
export function Shape({shape}:{shape:string}){
  const rows=shape.split('/')
  return <span className="shape" aria-hidden="true" style={{gridTemplateColumns:'repeat('+rows[0].length+',12px)'}}>
    {rows.join('').split('').map((v,i)=><i key={i} data-on={v==='1'}/>)}
  </span>
}

const fields={atk:'Атака',chance:'Шанс крита, %',crit:'Крит. урон, %',bonus:'Бонус урона, %',hp:'Здоровье',def:'Защита'}
type Form=Record<string,string>
function initialTrial(guide:Guide,index:number){
  const e=guide.esper,d=guide.detective
  const sets=e?e.sets:d!.implements
  const {base,sets:choices}=loadout(guide)
  return {weapon:(index===0?base?.title:e?.weapon||d?.motives[0])||base?.title||'',set:ru(sets[0]??choices[0].title),chance:'0',crit:'0',bonus:'0'}
}
function Trial({guide,p,index,form,update}:{guide:Guide;p:Profile;index:number;form:Form;update:(v:Form)=>void}){
  const e=guide.esper,d=guide.detective
  const options=loadout(guide).arms.map(item=>item.title)
  const sets=e?e.sets:d!.implements
  const saved=p.gear.filter(x=>x.hero===guide.hero&&(!e||compatible(e,x.weapon)))
  const change=(key:string,value:string)=>update({...form,[key]:value})
  return <fieldset className="trial">
    <legend>Сборка {index===0?'А':'Б'}</legend>
    {saved.length>0&&<label>Заполнить из аккаунта<select value="" onChange={ev=>{
      const build=saved.find(x=>x.id===ev.target.value)
      if(build)update({...Object.fromEntries(Object.entries(build).map(([k,v])=>[k,String(v)])),weapon:build.weapon,set:ru(build.set)})
    }}><option value="">Выбери комплект</option>{saved.map(x=><option key={x.id} value={x.id}>{ru(x.weapon)} · {ru(x.set)} · {x.atk} АТК</option>)}</select></label>}
    <label>{e?'Дуга':'Мотив'}<select value={form.weapon} onChange={ev=>change('weapon',ev.target.value)}>
      {options.map(w=><option key={w} value={w}>{ru(w)}</option>)}</select></label>
    <label>Сет артефактов<input value={form.set} list={'sets-'+index} onChange={ev=>change('set',ev.target.value)}/></label>
    <datalist id={'sets-'+index}>{sets.map(set=><option key={set} value={ru(set)}/>)}</datalist>
    {Object.entries(fields).map(([k,label])=><label key={k}>{label}<input type="number" placeholder={k==='atk'?'Например, 2200':undefined} min={k==='atk'?1:0} step="any" max={k==='chance'?100:undefined}
      value={form[k]??''} onChange={ev=>change(k,ev.target.value)}/></label>)}
  </fieldset>
}
function Compare({guide,p}:{guide:Guide;p:Profile}){
  const [forms,setForms]=useState<Form[]>(()=>[initialTrial(guide,0),initialTrial(guide,1)])
  const [compare,toggle]=useState(false)
  const [mode,switchMode]=useState('simple')
  const [hit,setHit]=useState({ratio:'100',hits:'1',seconds:'1'})
  const {ratio,hits,seconds}=Object.fromEntries(Object.entries(hit).map(([k,v])=>[k,Number(v)]))
  const ok=ratio>0&&ratio<=1e7&&Number.isInteger(hits)&&hits>0&&hits<=1e7&&seconds>0&&seconds<=1e7
  const config=mode==='simple'?{seconds,defense:0,resist:0,actions:[{label:'Удар',time:0,cd:0,ratio,hits,buff:0}]}:p.config
  const results=forms.map(form=>{
    const data=gearSchema.safeParse({weapon:form.weapon||'—',set:form.set||'—',id:'trial',locked:false,hero:guide.hero,
      ...Object.fromEntries(Object.keys(fields).map(k=>[k,form[k]?.trim()?Number(form[k]):undefined]))})
    if(!data.success||mode==='simple'&&!ok)return null
    return simulate(data.data,config)
  })
  const [a,b]=results
  const fmt=(x:number)=>x.toLocaleString('ru-RU',{maximumFractionDigits:2})
  return <>
    <h3>1. Выбери способ расчёта</h3>
    <div className="actions">
      <button className="soft" aria-pressed={mode==='simple'} onClick={()=>switchMode('simple')}>Быстрый расчёт</button>
      <button className="soft" aria-pressed={mode==='full'} onClick={()=>switchMode('full')}>Моя ротация</button>
    </div>
    {mode==='simple'?<>
      <p>Укажи процент атаки за одно попадание из описания навыка. Например, для 3 ударов по 120% за 2 секунды введи 120, 3 и 2.</p>
      <div className="hit-inputs">{Object.entries({ratio:'Урон за удар, %',hits:'Попаданий',seconds:'Время, с'}).map(([k,title])=>
        <label key={k}>{title}<input type="number" min="0" step={k==='hits'?1:'any'} value={hit[k as keyof typeof hit]} onChange={ev=>setHit({...hit,[k]:ev.target.value})}/></label>)}</div>
      <small>Средний урон от атаки с учётом критов по цели без защиты и сопротивления. Для навыков от здоровья или защиты выбери «Моя ротация».</small>
    </>:<p>Ротация за {p.config.seconds} с · {p.config.actions.map(a=>a.label+' ×'+a.hits).join(' → ')}. Сопротивление цели {p.config.resist}%. Изменить можно в разделе «Калькулятор».</p>}
    <h3>2. Перенеси характеристики из игры</h3>
    <p>Введи атаку и проценты из карточки героя с надетыми предметами. При выборе дуги, мотива или сета обнови цифры вручную.</p>
    <div className="actions">
      <button className="primary" onClick={()=>{setForms([{...forms[0],atk:'2000',chance:'50',crit:'100',bonus:'0'},{...forms[1],atk:'2100',chance:'50',crit:'100',bonus:'0'}]);toggle(true);switchMode('simple');setHit({ratio:'100',hits:'1',seconds:'1'})}}>Показать пример</button>
      <button className="soft" onClick={()=>{setForms([initialTrial(guide,0),initialTrial(guide,1)]);toggle(false)}}>Очистить сборки</button>
    </div>
    <div className="trials">{forms.slice(0,compare?2:1).map((form,i)=><Trial key={i} guide={guide} p={p} index={i} form={form} update={next=>setForms(forms.map((old,j)=>i===j?next:old))}/>)}</div>
    <div className="actions">
      <button className="soft" aria-expanded={compare} onClick={()=>toggle(!compare)}>{compare?'Скрыть сборку Б':'+ Сравнить со второй сборкой'}</button>
      {compare&&<button className="soft" onClick={()=>setForms([forms[0],{...forms[0]}])}>Скопировать А в Б</button>}
    </div>
    <div className="damage-result" aria-live="polite">
      <b>3. Средний урон в секунду</b>
      {compare&&a?.valid&&b?.valid&&a.dps>0&&<p>Сборка А · 100% → Сборка Б · {fmt(b.dps/a.dps*100)}% от базы</p>}
      {results.slice(0,compare?2:1).map((r,i)=><p key={i}>Сборка {i?'Б':'А'} · <strong>{mode==='simple'&&!ok?'Проверь процент, число попаданий и время':!r?'Укажи атаку и проверь проценты':r.valid?fmt(r.dps)+' урона/с':r.events.find(x=>x.reason&&x.reason!=='Откат'&&x.reason!=='Вне ротации')?.reason}</strong></p>)}
      {compare&&a?.valid&&b?.valid&&<strong>{a.dps===b.dps?'Урон одинаковый':'Сборка '+(b.dps>a.dps?'Б':'А')+' сильнее на '+fmt(Math.abs(b.dps-a.dps))+' урона/с'+(Math.min(a.dps,b.dps)>0?' ('+fmt(Math.abs(b.dps-a.dps)*100/Math.min(a.dps,b.dps))+'%)':'')}</strong>}
    </div>
  </>
}
export function Details({game,guide:g,p,patch,view,account}:{game:Game;guide:Guide;p:Profile;patch:Editor['patch'];view:(g:Guide)=>void;account?:()=>void}){
  const list=catalog[game],e=g.esper,d=g.detective
  const own=new Set(p.heroes.map(h=>h.name))
  function link(card:Guide){
    const have=!!card.hero&&own.has(card.hero)
    return <button key={card.path} type="button" className="member" data-have={have} onClick={()=>view(card)}>
      {card.art&&<img alt="" src={import.meta.env.BASE_URL+'art/'+card.art+'.webp'}/>}{have?'✓ ':''}{ru(card.title)}
    </button>
  }
  const items=(titles:string[])=>titles.map(name=>link(list.find(c=>c.category==='Снаряжение'&&c.title===name)!))
  const hero=(name:string)=>list.find(c=>c.hero===name)!
  const related=list.filter(c=>g.type?c.esper?.arc===g.type:g.set?c.esper?.sets.includes(g.title):
    g.item&&c.detective&&groups.some(k=>c.detective![k].includes(g.title)))
  const [tab,selectTab]=useState('Обзор')
  const tabsRef=useRef<HTMLElement>(null)
  useEffect(()=>{
    const nav=tabsRef.current,active=nav?.querySelector<HTMLElement>('[aria-pressed=true]')
    if(nav&&active)nav.scrollTo({left:active.offsetLeft-(nav.clientWidth-active.clientWidth)/2})
  },[tab])
  const tabLabels:Record<string,string>={'Обзор':'О герое','Гайд':'Как играть','Способности':'Способности','Прокачка':'Прокачка','Оружие':'Оружие','Сеты':'Сборка и сеты','Урон':'Расчёт урона','Отряды':'Команды героя'}
  const slug=(e??d)?.slug
  const stats=levels[slug as keyof typeof levels]
  const builds=g.hero&&tab==='Урон'?rankGear(p,g.hero).filter(({g})=>!e||compatible(e,g.weapon)):[]
  const teams=list.filter(c=>g.hero&&c.members?.some(slot=>slot.includes(g.hero!)))
  return <div className="spec">
    {g.hero&&<nav className="profile-nav" aria-label="Разделы персонажа" ref={tabsRef}>
      {['Обзор','Гайд','Способности','Прокачка','Оружие','Сеты','Урон','Отряды'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>selectTab(t)}>{tabLabels[t]}</button>)}
    </nav>}
    <div hidden={tab!=='Обзор'}>
    {g.hero&&<div className="profile-shortcuts" aria-label="Что сделать с героем">
      <button onClick={()=>selectTab('Сеты')}><span className="step-number">1</span><span><b>Подобрать сборку</b><small>Сравнить оружие и сеты</small></span><span aria-hidden="true">→</span></button>
      <button onClick={()=>selectTab('Отряды')}><span className="step-number">2</span><span><b>Выбрать команду</b><small>Напарники и их экипировка</small></span><span aria-hidden="true">→</span></button>
      <button onClick={()=>selectTab('Гайд')}><span className="step-number">?</span><span><b>Разобраться в герое</b><small>Как играть и что прокачивать</small></span><span aria-hidden="true">→</span></button>
    </div>}
    {g.hero&&slug&&<section className="hero-intro">
      <div className="identity-strip">
        {[['Ранг',(e??d)!.rank],['Роль',d?.style??e?.role],['Атрибут',ru((e??d)!.element)],
          [e?'Тип дуги':'Класс мотива',e?arcLabel(e.arc):ru(d!.job)]].map(([term,value])=>
            <div key={term}><small>{term}</small><b>{value}</b></div>)}
      </div>
      {(stats||d)&&<><h3>{d?'Характеристики · ур. 80':'Характеристики · максимум уровня'}</h3>
        <div className="hero-numbers">{[['Здоровье',d?.hp??stats?.hp],['Атака',d?.atk??stats?.atk],['Защита',d?.defense??stats?.def]].map(([label,value])=>
          <div key={label}><small>{label}</small><strong>{value?.toLocaleString('ru-RU')}</strong></div>)}</div></>}
      <details className="hero-history">
        <summary>История персонажа</summary>
        <p>{heroStories[slug]}</p>
        {(d||stats)&&<a target="_blank" rel="noreferrer" href={d?'https://silver-palacepedia.com/wiki/'+d.en.replaceAll(' ','_'):'https://nte.nanoka.cc/character/'+stats.id}>Профиль · {d?'Silver Palace Wiki':'Nanoka'}</a>}
      </details>
    </section>}
    {!g.hero&&g.description&&<><h3>{g.shape?'Установка':'Основной эффект'}</h3><p>{ru(g.description)}</p></>}
    </div>
    {g.hero&&<section hidden={tab!=='Гайд'}>
    {g.description&&<><h3>Как играть</h3><p>{ru(g.description)}</p></>}
    {slug&&<div className="hero-advice"><b>Совет для боя</b><p>{heroTips[slug]}</p>
      {slug==='ellie'?<a target="_blank" rel="noreferrer" href="https://www.ldshop.gg/blog/nte/ellie-build.html">LDShop · Элли</a>:e?
        <a target="_blank" rel="noreferrer" href="https://wotpack.ru/luchshie-personazhi-neverness-to-everness-tir-list-geroev-nte/">Wotpack · роли в NTE</a>:
        <a target="_blank" rel="noreferrer" href="https://showgamer.com/guides/9520-luchshie-personazhi-silver-palace-tir-list-i-reyting-geroev">ShowGamer · роли в Silver Palace</a>}
    </div>}
    {e?.slug==='nanally'&&<section>
      <h3>Как собрать Наналли</h3>
      <p>По ориентирам Wotpack до временных усилений нужны 2200 атаки, 75% шанса крита, 100% критического урона и 10% бонуса урона.</p>
      <a href="https://wotpack.ru/nanalli-v-neverness-to-everness-nte-gayd-i-luchshiy-bild/" target="_blank" rel="noreferrer">Wotpack · характеристики</a> · <a href="https://www.ldshop.gg/ru/blog/nte/lutsshiy-gayd-po-nanally.html" target="_blank" rel="noreferrer">LDShop · команды</a>
    </section>}
    {d?.slug==='cinderella'&&<section>
      <h3>Сборка Золушки · LDShop</h3>
      <p>Сначала прокачай обычную атаку для усиленных ударов, затем ульту, навык и тактическую атаку.</p>
      <p>С сигнатурным мотивом Wotpack советует довести шанс крита до 89%, без него — до 65%. LDShop приводит пример для бета-версии с двумя открытыми узлами и сигнатурой первого ранга: 70% до закалки и 105% во время неё. Избыток шанса крита эпифания Золушки переводит в атаку.</p>
      <a href="https://showgamer.com/guides/9850-luchshiy-bild-na-zolushku-v-silver-palace-oruzhie-i-otryady" target="_blank" rel="noreferrer">ShowGamer · замены</a> · <a href="https://wotpack.ru/zolushka-v-silver-palace-gayd-i-luchshiy-bild/" target="_blank" rel="noreferrer">Wotpack · боссы и крит</a>
      <h3>Ротация</h3>
      <p>Активируй усиления союзников. Золушкой заполни шкалу пламени и удерживай навык. При 120 ед. перегрева зажми обычную атаку. В режиме Quenched проведи четыре удара и успей применить ульту до его окончания.</p>
      <a href="https://www.ldshop.gg/ru/blog/silver-palace/cinderella-build-guide.html" target="_blank" rel="noreferrer">Источник сборки и трёх отрядов · LDShop</a>
    </section>}
    </section>}
    {g.hero&&(tab==='Оружие'||tab==='Сеты')&&<section>
    <GearRoster guide={g} game={game} p={p} patch={patch} kind={tab==='Оружие'?'weapon':'set'} openTeams={()=>selectTab('Отряды')} openAccount={account} inspect={name=>view(list.find(c=>c.category==='Снаряжение'&&c.title===name)!)}/>
      {d&&tab==='Сеты'&&<details><summary>Эпифании и катализаторы</summary>
        {groups.slice(2).map(k=><div key={k}><h3>{itemKinds[k]}</h3>{items(d[k])}{k==='catalysts'&&<small>Названия катализаторов — рабочий перевод; официальная русская терминология пока не сверена.</small>}</div>)}</details>}
    </section>}
    {g.hero&&<section hidden={tab!=='Прокачка'}><UpgradeMaterials key={g.path} card={g}/></section>}
    {(g.type||g.item?.kind==='motives')&&<UpgradeMaterials key={g.path} card={g}/>}
    {g.hero&&tab==='Способности'&&<TalentGrowth key={slug} card={g}/>}
    {g.hero&&<section hidden={tab!=='Урон'}>
      <h3>Урон в секунду · {ru(g.title)}</h3>
      <Compare guide={g} p={p}/>
      {builds.length>0&&<h3>Комплекты из аккаунта</h3>}
      {builds.map(({g,dps,valid,events})=><div className="slot" key={g.id}>
        {valid&&builds[0].valid&&builds[0].dps>0&&<small>{g.id===builds[0].g.id?'Лучшая сборка':(100*dps/builds[0].dps-100).toLocaleString('ru-RU',{maximumFractionDigits:2})+'% к лучшей сборке'}</small>}
        <b>{ru(g.weapon)} · {ru(g.set)}</b>
        <small>Атака {g.atk} · Крит. шанс {g.chance}% · Крит. урон {g.crit}% · Бонус {g.bonus}%</small>
        <strong>{valid?dps.toLocaleString('ru-RU',{maximumFractionDigits:1})+' урона/с':events.find(a=>a.reason&&a.reason!=='Откат'&&a.reason!=='Вне ротации')?.reason}</strong>
      </div>)}
      <small>Личный урон по итоговым характеристикам. Учитываются только усиления, заданные в расчётах.</small>
    </section>}
    {g.hero&&<section hidden={tab!=='Отряды'} id="squads">
      <SquadChart key={g.path} game={game} guide={g} teams={teams} hero={hero} p={p} patch={patch}/>
    </section>}
    {g.members&&g.title.endsWith('по ролям')&&<p>Пример по ролям. Эффективность в бою пока не проверена.</p>}
    {g.members&&<>
      <h3>В аккаунте · {g.members.filter(slot=>slot.some(n=>own.has(n))).length} из 4</h3>
      {g.members.map((slot,i)=><section className="slot" key={i}>
        {slot.map((name,j)=>{
          const card=hero(name)
          return <div key={name}>{j>0&&<small>Замена</small>}{link(card)} <small>{card.detective?.style??card.esper?.role}</small><p>{ru(card.description??'')}</p></div>
        })}
      </section>)}
    </>}
    {g.set&&<dl>{bonuses[g.title].map((bonus,i)=><div className="bonus" key={i}><dt>{2*i+2} части</dt><dd>{ru(bonus)}</dd></div>)}</dl>}
    {!!g.item?.parts.length&&<><h3>Состав комплекта</h3>{g.item.parts.map(part=><p key={ru(part)}>{ru(part)}</p>)}</>}
    {(g.type||g.item?.kind==='motives')&&<small>Эффект указан для начального ранга. Характеристики меняются при улучшении.</small>}
    {related.length>0&&<><h3>{g.type?'Совместимые герои':'Кому рекомендуют'}</h3><div className="actions">{related.map(link)}</div></>}
  </div>
}

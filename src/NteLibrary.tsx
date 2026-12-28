import {t as i18nText,numberLocale} from './i18n'
import {UpgradeMaterials} from './UpgradeMaterials'
import {TalentGrowth} from './TalentGrowth'
import {heroStories} from './heroStories'
import levels from './nteLevels.json'
import {SquadChart} from './SquadChart'
import {GearRoster,loadout} from './GearRoster'
import {HeroPresets} from './BuildPresets'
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

export const initial={role:'',element:'',arc:'',rank:'',kind:'',identity:'',owned:false}
type Filters=typeof initial
const types=Object.keys(arcTypes) as ArcType[]
export function guideRank(g:Guide){
  if(g.esper||g.detective)return (g.esper??g.detective)!.rank
  const stars=g.item?.meta.match(/★+/)?.[0]
  return stars?stars.length+'★':g.kind==='Дуги'?g.text.match(/(?:^|·\s*)(S|A|B|C)(?:\s|·|$)/)?.[1]??'':''
}
export const guideIdentity=(g:Guide)=>g.detective?.job??(g.item?.kind==='motives'?g.item.meta.split(/\s/)[0]:'')

export function matches(g:Guide,category:string,f:Filters,p:Profile){
  if(category==='Персонажи'){
    const e=g.esper??g.detective
    if(!e||f.owned&&!p.heroes.some(h=>h.name===e.name))return false
    return (!f.role||e.role===f.role)&&(!f.element||e.element===f.element)&&(!f.arc||g.esper?.arc===f.arc)&&(!f.rank||e.rank===f.rank)&&(!f.identity||guideIdentity(g)===f.identity)
  }
  return category!=='Снаряжение'||(!f.kind||g.kind===f.kind)&&(!f.arc||f.arc===g.type)&&(!f.rank||guideRank(g)===f.rank)&&(!f.identity||guideIdentity(g)===f.identity)
}
export function LibraryFilters({game,category,f,change,count}:{game:Game;category:string;f:Filters;change:(f:Filters)=>void;count:number}){
  const heroes=category==='Персонажи'
  const nte=game==='nte'
  const elements=[...new Set(catalog[game].flatMap(g=>g.esper?[g.esper.element]:g.detective?[g.detective.element]:[]))].sort()
  const entries=catalog[game].filter(g=>g.category===category&&(!f.kind||g.kind===f.kind))
  const ranks=[...new Set(entries.map(guideRank).filter(Boolean))].sort((a,b)=>'5★4★3★2★1★SABC'.indexOf(a)-'5★4★3★2★1★SABC'.indexOf(b))
  const identities=[...new Set(entries.map(guideIdentity).filter(Boolean))].sort()
  function chips(k:Exclude<keyof Filters,'owned'>,label:string,options:readonly string[]){
    if(!options.length)return null
    return <div className="wiki-filter-row" role="group" aria-label={i18nText(label)}><span>{i18nText(label)}</span><div>
      {['',...options].map(o=><button type="button" key={o} className="wiki-chip" aria-pressed={f[k]===o} data-rank={k==='rank'?o:undefined} onClick={()=>change({...f,[k]:o,...(k==='kind'?{arc:'',rank:'',identity:''}:{})})}>{i18nText(o?k==='arc'?arcLabel(o as ArcType):ru(o):'Все')}</button>)}
    </div></div>
  }
  return <div className="wiki-facets">
    {category==='Снаряжение'&&chips('kind','Предметы',nte?['Дуги','Сеты','Модули']:Object.values(itemKinds))}
    {(heroes||category==='Снаряжение')&&chips('rank','Редкость',ranks)}
    {heroes&&chips('element','Атрибут',elements)}
    {heroes&&chips('role','Роль',nte?roles.filter(r=>r!=='Пробитие'):roles)}
    {!nte&&(heroes||category==='Снаряжение')&&chips('identity','Класс',identities)}
    {nte&&(heroes||category==='Снаряжение'&&(!f.kind||f.kind==='Дуги'))&&chips('arc','Тип дуги',types)}
    <div className="wiki-filter-footer">{heroes&&<button type="button" className="wiki-chip" aria-pressed={f.owned} onClick={()=>change({...f,owned:!f.owned})}>{i18nText('Есть у меня')}</button>}<small aria-live="polite">{i18nText('Найдено: ')}{count}</small></div>
  </div>
}

const groups=['motives','implements','epiphanies','catalysts'] as const
export function Shape({shape}:{shape:string}){
  const rows=shape.split('/')
  return <span className="shape" aria-hidden="true" style={{gridTemplateColumns:'repeat('+rows[0].length+',12px)'}}>
    {i18nText(rows.join('').split('').map((v,i)=><i key={i} data-on={v==='1'}/>))}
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
    <legend>{i18nText("Сборка ")}{i18nText(index===0?'А':'Б')}</legend>
    {i18nText(saved.length>0&&<label>{i18nText("Заполнить из аккаунта")}<select value="" onChange={ev=>{
      const build=saved.find(x=>x.id===ev.target.value)
      if(build)update({...Object.fromEntries(Object.entries(build).map(([k,v])=>[k,String(v)])),weapon:build.weapon,set:ru(build.set)})
    }}><option value="">{i18nText("Выбери комплект")}</option>{i18nText(saved.map(x=><option key={x.id} value={x.id}>{i18nText(ru(x.weapon))} · {i18nText(ru(x.set))} · {i18nText(x.atk)} {i18nText(" АТК")}</option>))}</select></label>)}
    <label>{i18nText(e?'Дуга':'Мотив')}<select value={form.weapon} onChange={ev=>change('weapon',ev.target.value)}>
      {i18nText(options.map(w=><option key={w} value={w}>{i18nText(ru(w))}</option>))}</select></label>
    <label>{i18nText("Сет артефактов")}<input value={form.set} list={'sets-'+index} onChange={ev=>change('set',ev.target.value)}/></label>
    <datalist id={'sets-'+index}>{i18nText(sets.map(set=><option key={set} value={ru(set)}/>))}</datalist>
    {i18nText(Object.entries(fields).map(([k,label])=><label key={k}>{i18nText(label)}<input type="number" placeholder={i18nText(k==='atk'?'Например, 2200':undefined)} min={k==='atk'?1:0} step="any" max={k==='chance'?100:undefined}
      value={form[k]??''} onChange={ev=>change(k,ev.target.value)}/></label>))}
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
  const fmt=(x:number)=>x.toLocaleString(numberLocale(),{maximumFractionDigits:2})
  return <>
    <h3>{i18nText("1. Выбери способ расчёта")}</h3>
    <div className="actions">
      <button className="soft" aria-pressed={mode==='simple'} onClick={()=>switchMode('simple')}>{i18nText("Быстрый расчёт")}</button>
      <button className="soft" aria-pressed={mode==='full'} onClick={()=>switchMode('full')}>{i18nText("Моя ротация")}</button>
    </div>
    {i18nText(mode==='simple'?<>
      <p>{i18nText("Укажи процент атаки за одно попадание из описания навыка. Например, для 3 ударов по 120% за 2 секунды введи 120, 3 и 2.")}</p>
      <div className="hit-inputs">{i18nText(Object.entries({ratio:'Урон за удар, %',hits:'Попаданий',seconds:'Время, с'}).map(([k,title])=>
        <label key={k}>{i18nText(title)}<input type="number" min="0" step={k==='hits'?1:'any'} value={hit[k as keyof typeof hit]} onChange={ev=>setHit({...hit,[k]:ev.target.value})}/></label>))}</div>
      <small>{i18nText("Средний урон от атаки с учётом критов по цели без защиты и сопротивления. Для навыков от здоровья или защиты выбери «Моя ротация».")}</small>
    </>:<p>{i18nText("Ротация за ")}{i18nText(p.config.seconds)} {i18nText(" с · ")}{i18nText(p.config.actions.map(a=>a.label+' ×'+a.hits).join(' → '))}{i18nText(". Сопротивление цели ")}{i18nText(p.config.resist)}{i18nText("%. Изменить можно в разделе «Калькулятор».")}</p>)}
    <h3>{i18nText("2. Перенеси характеристики из игры")}</h3>
    <p>{i18nText("Введи атаку и проценты из карточки героя с надетыми предметами. При выборе дуги, мотива или сета обнови цифры вручную.")}</p>
    <div className="actions">
      <button className="primary" onClick={()=>{setForms([{...forms[0],atk:'2000',chance:'50',crit:'100',bonus:'0'},{...forms[1],atk:'2100',chance:'50',crit:'100',bonus:'0'}]);toggle(true);switchMode('simple');setHit({ratio:'100',hits:'1',seconds:'1'})}}>{i18nText("Показать пример")}</button>
      <button className="soft" onClick={()=>{setForms([initialTrial(guide,0),initialTrial(guide,1)]);toggle(false)}}>{i18nText("Очистить сборки")}</button>
    </div>
    <div className="trials">{i18nText(forms.slice(0,compare?2:1).map((form,i)=><Trial key={i} guide={guide} p={p} index={i} form={form} update={next=>setForms(forms.map((old,j)=>i===j?next:old))}/>))}</div>
    <div className="actions">
      <button className="soft" aria-expanded={compare} onClick={()=>toggle(!compare)}>{i18nText(compare?'Скрыть сборку Б':'+ Сравнить со второй сборкой')}</button>
      {i18nText(compare&&<button className="soft" onClick={()=>setForms([forms[0],{...forms[0]}])}>{i18nText("Скопировать А в Б")}</button>)}
    </div>
    <div className="damage-result" aria-live="polite">
      <b>{i18nText("3. Средний урон в секунду")}</b>
      {i18nText(compare&&a?.valid&&b?.valid&&a.dps>0&&<p>{i18nText("Сборка А · 100% → Сборка Б · ")}{i18nText(fmt(b.dps/a.dps*100))}{i18nText("% от базы")}</p>)}
      {i18nText(results.slice(0,compare?2:1).map((r,i)=><p key={i}>{i18nText("Сборка ")}{i18nText(i?'Б':'А')} · <strong>{i18nText(mode==='simple'&&!ok?'Проверь процент, число попаданий и время':!r?'Укажи атаку и проверь проценты':r.valid?fmt(r.dps)+' урона/с':r.events.find(x=>x.reason&&x.reason!=='Откат'&&x.reason!=='Вне ротации')?.reason)}</strong></p>))}
      {i18nText(compare&&a?.valid&&b?.valid&&<strong>{i18nText(a.dps===b.dps?'Урон одинаковый':'Сборка '+(b.dps>a.dps?'Б':'А')+' сильнее на '+fmt(Math.abs(b.dps-a.dps))+' урона/с'+(Math.min(a.dps,b.dps)>0?' ('+fmt(Math.abs(b.dps-a.dps)*100/Math.min(a.dps,b.dps))+'%)':''))}</strong>)}
    </div>
  </>
}
export function Details({game,guide:g,p,patch,view,account}:{game:Game;guide:Guide;p:Profile;patch:Editor['patch'];view:(g:Guide)=>void;account?:()=>void}){
  const list=catalog[game],e=g.esper,d=g.detective
  const own=new Set(p.heroes.map(h=>h.name))
  function link(card:Guide){
    const have=!!card.hero&&own.has(card.hero)
    return <button key={card.path} type="button" className="member" data-have={have} onClick={()=>view(card)}>
      {i18nText(card.art&&<img alt="" src={import.meta.env.BASE_URL+'art/'+card.art+'.webp'}/>)}{i18nText(have?'✓ ':'')}{i18nText(ru(card.title))}
    </button>
  }
  const items=(titles:string[])=>titles.map(name=>link(list.find(c=>c.category==='Снаряжение'&&c.title===name)!))
  const hero=(name:string)=>list.find(c=>c.hero===name)!
  const related=list.filter(c=>g.type?c.esper?.arc===g.type:g.set?c.esper?.sets.includes(g.title):
    g.item&&c.detective&&groups.some(k=>c.detective![k].includes(g.title)))
  const [tab,selectTab]=useState('Обзор')
  const [presetDraft,newPresetDraft]=useState(0)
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
    {g.hero&&<HeroPresets game={game} guide={g} p={p} patch={patch} openEditor={()=>{selectTab('Сеты');newPresetDraft(v=>v+1);requestAnimationFrame(()=>{const form=tabsRef.current?.parentElement?.querySelector<HTMLElement>('.build-preset-editor');form?.scrollIntoView({block:'center'});const input=form?.querySelector<HTMLInputElement>('input');input?.focus({preventScroll:true});input?.select()})}}/>}
    {i18nText(g.hero&&<nav className="profile-nav" aria-label={i18nText("Разделы персонажа")} ref={tabsRef}>
      {i18nText(['Обзор','Гайд','Способности','Прокачка','Оружие','Сеты','Урон','Отряды'].map(t=><button key={t} aria-pressed={tab===t} onClick={()=>selectTab(t)}>{i18nText(tabLabels[t])}</button>))}
    </nav>)}
    <div hidden={tab!=='Обзор'}>
    {i18nText(g.hero&&slug&&<section className="hero-intro">
      <div className="hero-overview-layout">
      <section className="hero-about-panel"><h2>{i18nText('О герое')}</h2>
      {g.description&&<p>{i18nText(ru(g.description))}</p>}
      <details className="hero-history">
        <summary>{i18nText("История персонажа")}</summary>
        <p>{i18nText(heroStories[slug])}</p>
        {i18nText((d||stats)&&<a target="_blank" rel="noreferrer" href={d?'https://silver-palacepedia.com/wiki/'+d.en.replaceAll(' ','_'):'https://nte.nanoka.cc/character/'+stats.id}>{i18nText("Профиль · ")}{i18nText(d?'Silver Palace Wiki':'Nanoka')}</a>)}
      </details>
      </section>
      {i18nText((stats||d)&&<section className="hero-stats-panel"><h2>{i18nText('Характеристики')}</h2><small>{i18nText(d?'Характеристики · ур. 80':'Характеристики · максимум уровня')}</small>
        <div className="hero-numbers">{i18nText([['Здоровье',d?.hp??stats?.hp],['Атака',d?.atk??stats?.atk],['Защита',d?.defense??stats?.def]].map(([label,value])=>
          <div key={label}><small>{i18nText(label)}</small><strong>{i18nText(value?.toLocaleString(numberLocale()))}</strong></div>))}</div></section>)}
      </div>
    </section>)}
    {i18nText(g.hero&&<div className="profile-shortcuts" aria-label={i18nText('Что сделать с героем')}>
      <button onClick={()=>selectTab('Сеты')}><span className="step-number">1</span><span><b>{i18nText('Подобрать сборку')}</b><small>{i18nText('Сравнить оружие и сеты')}</small></span><span aria-hidden="true">→</span></button>
      <button onClick={()=>selectTab('Отряды')}><span className="step-number">2</span><span><b>{i18nText('Выбрать команду')}</b><small>{i18nText('Напарники и их экипировка')}</small></span><span aria-hidden="true">→</span></button>
      <button onClick={()=>selectTab('Гайд')}><span className="step-number">?</span><span><b>{i18nText('Разобраться в герое')}</b><small>{i18nText('Как играть и что прокачивать')}</small></span><span aria-hidden="true">→</span></button>
    </div>)}
    {i18nText(!g.hero&&g.description&&<><h3>{i18nText(g.shape?'Установка':'Основной эффект')}</h3><p>{i18nText(ru(g.description))}</p></>)}
    </div>
    {i18nText(g.hero&&<section hidden={tab!=='Гайд'}>
    {i18nText(g.description&&<><h3>{i18nText("Как играть")}</h3><p>{i18nText(ru(g.description))}</p></>)}
    {i18nText(slug&&<div className="hero-advice"><b>{i18nText("Совет для боя")}</b><p>{i18nText(heroTips[slug])}</p>
      {i18nText(slug==='ellie'?<a target="_blank" rel="noreferrer" href="https://www.ldshop.gg/blog/nte/ellie-build.html">{i18nText("LDShop · Элли")}</a>:e?
        <a target="_blank" rel="noreferrer" href="https://wotpack.ru/luchshie-personazhi-neverness-to-everness-tir-list-geroev-nte/">{i18nText("Wotpack · роли в NTE")}</a>:
        <a target="_blank" rel="noreferrer" href="https://showgamer.com/guides/9520-luchshie-personazhi-silver-palace-tir-list-i-reyting-geroev">{i18nText("ShowGamer · роли в Silver Palace")}</a>)}
    </div>)}
    {i18nText(e?.slug==='nanally'&&<section>
      <h3>{i18nText("Как собрать Наналли")}</h3>
      <p>{i18nText("По ориентирам Wotpack до временных усилений нужны 2200 атаки, 75% шанса крита, 100% критического урона и 10% бонуса урона.")}</p>
      <a href="https://wotpack.ru/nanalli-v-neverness-to-everness-nte-gayd-i-luchshiy-bild/" target="_blank" rel="noreferrer">{i18nText("Wotpack · характеристики")}</a> · <a href="https://www.ldshop.gg/ru/blog/nte/lutsshiy-gayd-po-nanally.html" target="_blank" rel="noreferrer">{i18nText("LDShop · команды")}</a>
    </section>)}
    {i18nText(d?.slug==='cinderella'&&<section>
      <h3>{i18nText("Сборка Золушки · LDShop")}</h3>
      <p>{i18nText("Сначала прокачай обычную атаку для усиленных ударов, затем ульту, навык и тактическую атаку.")}</p>
      <p>{i18nText("С сигнатурным мотивом Wotpack советует довести шанс крита до 89%, без него — до 65%. LDShop приводит пример для бета-версии с двумя открытыми узлами и сигнатурой первого ранга: 70% до закалки и 105% во время неё. Избыток шанса крита эпифания Золушки переводит в атаку.")}</p>
      <a href="https://showgamer.com/guides/9850-luchshiy-bild-na-zolushku-v-silver-palace-oruzhie-i-otryady" target="_blank" rel="noreferrer">{i18nText("ShowGamer · замены")}</a> · <a href="https://wotpack.ru/zolushka-v-silver-palace-gayd-i-luchshiy-bild/" target="_blank" rel="noreferrer">{i18nText("Wotpack · боссы и крит")}</a>
      <h3>{i18nText("Ротация")}</h3>
      <p>{i18nText("Активируй усиления союзников. Золушкой заполни шкалу пламени и удерживай навык. При 120 ед. перегрева зажми обычную атаку. В режиме Quenched проведи четыре удара и успей применить ульту до его окончания.")}</p>
      <a href="https://www.ldshop.gg/ru/blog/silver-palace/cinderella-build-guide.html" target="_blank" rel="noreferrer">{i18nText("Источник сборки и трёх отрядов · LDShop")}</a>
    </section>)}
    </section>)}
    {i18nText(g.hero&&(tab==='Оружие'||tab==='Сеты')&&<section>
    <GearRoster key={presetDraft} guide={g} game={game} p={p} patch={patch} kind={tab==='Оружие'?'weapon':'set'} openTeams={()=>selectTab('Отряды')} openAccount={account} inspect={name=>view(list.find(c=>c.category==='Снаряжение'&&c.title===name)!)}/>
      {i18nText(d&&tab==='Сеты'&&<details><summary>{i18nText("Эпифании и катализаторы")}</summary>
        {i18nText(groups.slice(2).map(k=><div key={k}><h3>{i18nText(itemKinds[k])}</h3>{i18nText(items(d[k]))}{i18nText(k==='catalysts'&&<small>{i18nText("Названия катализаторов — рабочий перевод; официальная русская терминология пока не сверена.")}</small>)}</div>))}</details>)}
    </section>)}
    {i18nText(g.hero&&<section hidden={tab!=='Прокачка'}><UpgradeMaterials key={g.path} card={g}/></section>)}
    {i18nText((g.type||g.item?.kind==='motives')&&<UpgradeMaterials key={g.path} card={g}/>)}
    {i18nText(g.hero&&tab==='Способности'&&<TalentGrowth key={slug} card={g}/>)}
    {i18nText(g.hero&&<section hidden={tab!=='Урон'}>
      <h3>{i18nText("Урон в секунду · ")}{i18nText(ru(g.title))}</h3>
      <Compare guide={g} p={p}/>
      {i18nText(builds.length>0&&<h3>{i18nText("Комплекты из аккаунта")}</h3>)}
      {i18nText(builds.map(({g,dps,valid,events})=><div className="slot" key={g.id}>
        {i18nText(valid&&builds[0].valid&&builds[0].dps>0&&<small>{i18nText(g.id===builds[0].g.id?'Лучшая сборка':(100*dps/builds[0].dps-100).toLocaleString(numberLocale(),{maximumFractionDigits:2})+'% к лучшей сборке')}</small>)}
        <b>{i18nText(ru(g.weapon))} · {i18nText(ru(g.set))}</b>
        <small>{i18nText("Атака ")}{i18nText(g.atk)} {i18nText(" · Крит. шанс ")}{i18nText(g.chance)}{i18nText("% · Крит. урон ")}{i18nText(g.crit)}{i18nText("% · Бонус ")}{i18nText(g.bonus)}%</small>
        <strong>{i18nText(valid?dps.toLocaleString(numberLocale(),{maximumFractionDigits:1})+' урона/с':events.find(a=>a.reason&&a.reason!=='Откат'&&a.reason!=='Вне ротации')?.reason)}</strong>
      </div>))}
      <small>{i18nText("Личный урон по итоговым характеристикам. Учитываются только усиления, заданные в расчётах.")}</small>
    </section>)}
    {i18nText(g.hero&&<section hidden={tab!=='Отряды'} id="squads">
      <SquadChart key={g.path} game={game} guide={g} teams={teams} hero={hero} p={p} patch={patch}/>
    </section>)}
    {i18nText(g.members&&g.title.endsWith('по ролям')&&<p>{i18nText("Пример по ролям. Эффективность в бою пока не проверена.")}</p>)}
    {i18nText(g.members&&<>
      <h3>{i18nText("В аккаунте · ")}{i18nText(g.members.filter(slot=>slot.some(n=>own.has(n))).length)} {i18nText(" из 4")}</h3>
      {i18nText(g.members.map((slot,i)=><section className="slot" key={i}>
        {i18nText(slot.map((name,j)=>{
          const card=hero(name)
          return <div key={name}>{i18nText(j>0&&<small>{i18nText("Замена")}</small>)}{i18nText(link(card))} <small>{i18nText(card.detective?.style??card.esper?.role)}</small><p>{i18nText(ru(card.description??''))}</p></div>
        }))}
      </section>))}
    </>)}
    {i18nText(g.set&&<dl>{i18nText(bonuses[g.title].map((bonus,i)=><div className="bonus" key={i}><dt>{i18nText(2*i+2)} {i18nText(" части")}</dt><dd>{i18nText(ru(bonus))}</dd></div>))}</dl>)}
    {i18nText(!!g.item?.parts.length&&<><h3>{i18nText("Состав комплекта")}</h3>{i18nText(g.item.parts.map(part=><p key={ru(part)}>{i18nText(ru(part))}</p>))}</>)}
    {i18nText((g.type||g.item?.kind==='motives')&&<small>{i18nText("Эффект указан для начального ранга. Характеристики меняются при улучшении.")}</small>)}
    {i18nText(related.length>0&&<><h3>{i18nText(g.type?'Совместимые герои':'Кому рекомендуют')}</h3><div className="actions">{i18nText(related.map(link))}</div></>)}
  </div>
}

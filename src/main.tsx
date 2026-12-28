import {t as i18nText} from './i18n'
import {ru} from './ru'
function routeHero(){
  return (['nte','silver'] as const).flatMap(game=>catalog[game].filter(g=>g.hero&&location.hash==='#/'+game+'/'+g.path).map(guide=>({game,guide})))[0]
}
import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import {getLanguage,setLanguage,subscribeLanguage,registerNames} from './i18n'
import {LanguageSwitch} from './LanguageSwitch'
import { createRoot } from 'react-dom/client'
import { get, set } from 'idb-keyval'
import { BookOpen, Bookmark, Search, ChevronRight, Palette, Minus, Users, Calculator, CircleUserRound, TrendingUp, ArrowUpRight, X, Check, ArrowLeft, Menu, Plus } from 'lucide-react'
import '@fontsource-variable/manrope'
import '@fontsource/cormorant-garamond/latin-600.css'
import '@fontsource/cormorant-garamond/cyrillic-600.css'
import './style.css'
import {LibraryFilters,Details,Shape,initial,matches,guideRank,guideIdentity} from './NteLibrary'
import {bonuses,compatible,findEsper,arcLabel} from './nte'
import {catalog,games,type Game,type Theme,type Guide,names,roster} from './catalog'
import {empty,profileSchema,type Profile,type Editor} from './model'
import {Account,Lab,Teams,Development} from './Tools'
import {WorldMap} from './WorldMap'
import {Endgame} from './Endgame'
import {Trophy} from 'lucide-react'
import {Map as MapIcon} from 'lucide-react'

const nav=[['Гайдотека',BookOpen],['Карта',MapIcon],['Аккаунт',CircleUserRound],['Расчёты',Calculator],['Команды',Users],['Эндгейм',Trophy],['Развитие',TrendingUp]] as const
type Section=typeof nav[number][0]
const sectionInfo:Record<Section,{title:string;hint:string}>={
  'Эндгейм':{title:'Эндгейм',hint:'Сезонные команды и испытания'},
  'Карта':{title:'Карта мира',hint:'Своя карта, точки и прогресс исследования'},
  'Гайдотека':{title:'Герои и гайды',hint:'Сборки, оружие и советы'},
  'Аккаунт':{title:'Мои персонажи',hint:'Твои герои и экипировка'},
  'Расчёты':{title:'Калькулятор',hint:'Урон по твоим характеристикам'},
  'Команды':{title:'Подбор команды',hint:'Составы из твоих героев'},
  'Развитие':{title:'План развития',hint:'Что улучшать следующим'},
}
function read(key:string) { try{return localStorage.getItem('gh.'+key)}catch{return null} }
function save(key:string,value:string) { try{localStorage.setItem('gh.'+key,value)}catch{/* настройка сохранится до перезагрузки */} }

const compact=window.matchMedia('(max-width: 900px)')
registerNames(Object.fromEntries(Object.entries(names).map(([ru,en])=>[en,ru])))
registerNames({'Weapons & sets':'Оружие и сеты','Choose a card to open its stats and description.':'Выбери карточку, чтобы открыть характеристики и описание.',
  'Catalog filters':'Фильтры каталога','Reset filters':'Сбросить фильтры','Rarity':'Редкость','Items':'Предметы','Attribute':'Атрибут','Role':'Роль','Identity':'Класс',
  'Stats':'Характеристики','Saved to favorites':'В избранном','Add to favorites':'В избранное'})
function App(){
  const language=useSyncExternalStore(subscribeLanguage,getLanguage)
  useEffect(()=>{document.documentElement.lang=language;document.title=language==='en'?'GuideHub · Guide library':'GuideHub · Гайдотека'},[language])
  const drawer=useRef<HTMLDialogElement>(null)
  const [mobile,setMobile]=useState(compact.matches)
  useEffect(()=>{
    const resize=()=>setMobile(compact.matches)
    compact.addEventListener('change',resize)
    return ()=>compact.removeEventListener('change',resize)
  },[])
  function navigate(next?:Section){
    drawer.current?.close()
    if(location.hash)window.history.replaceState(null,'',location.pathname+location.search)
    setHome(!next)
    if(next)go(next)
    window.scrollTo(0,0)
  }
  const [game,setGame]=useState<Game>(()=>routeHero()?.game??'nte')
  useEffect(()=>{
    function syncRoute(){
      const route=routeHero()
      if(route){setGame(route.game);setHome(false);go('Гайдотека')}
    }
    window.addEventListener('hashchange',syncRoute)
    return ()=>window.removeEventListener('hashchange',syncRoute)
  },[])
  const [home,setHome]=useState(()=>!routeHero())
  const [theme,setTheme]=useState<Theme>(read('theme')==='minimal'?'minimal':'game')
  const [section,go]=useState<Section>('Гайдотека')
  const [profiles,setProfiles]=useState<Record<Game,Profile>>()
  const [error,setError]=useState('')
  const [focus,setFocus]=useState('')
  useEffect(()=>{
    Promise.all((['nte','silver'] as const).map(async key=>profileSchema.parse(await get('profile.1.'+key)??empty())))
      .then(([nte,silver])=>setProfiles({nte,silver})).catch(()=>setError('Не удалось открыть локальный профиль. Данные не перезаписаны.'))
  },[])
  function patch(part:Partial<Profile>){
    if(!profiles)return
    const result=profileSchema.safeParse({...profiles[game],...part})
    if(!result.success){setError('Проверь названия и диапазоны чисел. Изменения не сохранены.');return}
    setProfiles({...profiles,[game]:result.data})
    set('profile.1.'+game,result.data).catch(()=>setError('Не удалось сохранить данные. Скачай копию профиля.'))
  }
  const editor=profiles && {game,p:profiles[game],patch}
  const active=editor && game==='nte'?{...editor,p:{...editor.p,gear:editor.p.gear.filter(g=>{
    const e=findEsper(g.hero)
    return !e||compatible(e,g.weapon)
  })}}:editor
  const sidebar=<div className="sidebar">
    <div className="side-top">
      <button className="brand" aria-label={i18nText("На главную")} onClick={()=>navigate()}><svg width="34" height="36" viewBox="0 0 34 36" aria-hidden="true"><path fill="currentColor" d="M17 1 33 9.5 17 18 1 9.5ZM1 14l16 8.5L33 14v5L17 28 1 19ZM1 23l16 9 16-9v5l-16 8L1 28Z"/></svg>Guide<span>Hub</span></button>
      {i18nText(mobile&&<button aria-label={i18nText("Закрыть меню")} onClick={()=>drawer.current?.close()}><X size={20}/></button>)}
    </div>
    {i18nText(!home&&<>
      <button className="back-home" onClick={()=>navigate()}><ArrowLeft size={16}/>{i18nText("Сменить игру")}</button>
      <div className="side-label">{i18nText(games[game].label)} · {i18nText(games[game].version)}</div>
      <nav aria-label={i18nText("Разделы")}>{i18nText(nav.map(([name,Icon])=><button key={name} aria-label={i18nText(sectionInfo[name].title)} aria-current={section===name?'page':undefined} onClick={()=>navigate(name)}><Icon size={19}/><span><b>{i18nText(sectionInfo[name].title)}</b><small>{i18nText(sectionInfo[name].hint)}</small></span></button>))}</nav>
    </>)}
    <div className="appearance">
      <LanguageSwitch value={language} change={setLanguage}/>
      <div className="side-label">{i18nText("Оформление")}</div>
      <div className="modes" role="group" aria-label={i18nText("Оформление")}>
        {i18nText((['minimal','game'] as const).map(id=>{
          const Icon=id==='minimal'?Minus:Palette
          return <button key={id} aria-pressed={theme===id} onClick={()=>{save('theme',id);setTheme(id);drawer.current?.close()}}><Icon size={16}/>{i18nText(id==='game'?'Стиль игры':'Минимализм')}</button>
        }))}
      </div>
    </div>
  </div>
  return <div className="app" data-theme={home?'home':theme==='minimal'?'minimal':game}>
    {i18nText(mobile?<dialog className="drawer" aria-label={i18nText("Меню")} ref={drawer}
      onClick={e=>{if(e.target===drawer.current)drawer.current.close()}}>{i18nText(sidebar)}</dialog>
      :<aside>{i18nText(sidebar)}</aside>)}
    <main className="wrap">
      {i18nText(mobile&&<header className="mobile-toolbar"><div><b>{i18nText(home?'GuideHub':games[game].label)}</b><small>{i18nText(home?'Гайды и сборки':sectionInfo[section].title)}</small></div><button className="menu-toggle" aria-haspopup="dialog" onClick={()=>drawer.current?.showModal()}><Menu size={19}/>{i18nText("Разделы")}</button></header>)}
      {i18nText(home?<section className="lobby" data-mode={theme}>
        <span className="kicker">{i18nText("Твой помощник по сборкам")}</span>
        <h1>{i18nText("С какой игры начнём?")}</h1>
        <p className="lobby-lead">{i18nText("Выбери игру, открой героя и найди подходящее оружие, сеты и команду.")}</p>
        <div className="covers">{i18nText((['nte','silver'] as const).map(id=>
          <button key={id} className={'cover '+id} onClick={()=>{setGame(id);setHome(false);setFocus('');go('Гайдотека');window.scrollTo(0,0)}}>
            {i18nText(theme==='game'&&<img alt="" src={import.meta.env.BASE_URL+'art/cover-'+id+'.jpg'}/>)}
            <span className="version">{i18nText("Версия ")}{i18nText(games[id].version)}</span>
            <span className="cover-copy"><b>{i18nText(games[id].title)}</b>
              <span>{i18nText(catalog[id].filter(g=>g.hero).length)} {i18nText(" персонажей · ")}{i18nText(catalog[id].filter(g=>g.category==='Снаряжение').length)} {i18nText(" предметов")}</span>
              <span className="cover-cta">{i18nText("Открыть героев и гайды ")}<ChevronRight size={17}/></span>
            </span><ArrowUpRight className="enter"/>
          </button>
        ))}</div>
        <ol className="start-steps" aria-label={i18nText("Как начать")}><li><span>1</span><div><b>{i18nText("Выбери игру")}</b><small>{i18nText("Нажми на её карточку")}</small></div></li><li><span>2</span><div><b>{i18nText("Открой героя")}</b><small>{i18nText("Сборки и советы уже внутри")}</small></div></li><li><span>3</span><div><b>{i18nText("Подбери сборку")}</b><small>{i18nText("Сравни предметы и сохрани выбор")}</small></div></li></ol>
      </section>:<>
      {i18nText(error&&<div role="alert">{i18nText(error)} <button onClick={()=>setError('')} aria-label={i18nText("Скрыть")}><X size={16}/></button></div>)}
      {i18nText(editor&&active?<div key={game}>
        {i18nText(section==='Гайдотека'&&<Library {...editor} theme={theme} toHero={(name,next)=>{setFocus(name);navigate(next)}}/>)}
        {i18nText(section==='Аккаунт'&&<Account {...editor} focus={focus}/>)}
        {i18nText(section==='Расчёты'&&<Lab {...active} account={()=>go('Аккаунт')} guides={()=>go('Гайдотека')}/>)}
        {i18nText(section==='Команды'&&<Teams {...active} focus={focus} setFocus={setFocus} account={()=>go('Аккаунт')} calculate={()=>go('Расчёты')}/>)}
        {i18nText(section==='Развитие'&&<Development {...editor}/>)}
        {section==='Карта'&&<WorldMap {...editor}/>}
        {section==='Эндгейм'&&<Endgame game={game}/>}
      </div>:!error&&<p>{i18nText("Открываю профиль…")}</p>)}
      </>)}
    </main>
  </div>
}

function Library({game,p,patch,theme,toHero}:Editor&{theme:Theme;toHero:(hero:string,next:Section)=>void}) {
  const info=games[game]
  const [query,search]=useState(''),[category,filter]=useState('Персонажи'),[fav,only]=useState(false)
  const [history,push]=useState<Guide[]>([])
  const [page,setPage]=useState(()=>routeHero()?.guide)
  useEffect(()=>{
    function sync(){
      modal.current?.close()
      setPage(routeHero()?.guide)
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[game])
  const selected=history.at(-1)
  const modal=useRef<HTMLDialogElement>(null)
  const resultsRef=useRef<HTMLDivElement>(null)
  const view=(g:Guide)=>{
    if(g.hero){
      modal.current?.close()
      location.hash='/'+game+'/'+g.path
      return
    }
    push(prev=>[...prev,g])
    modal.current?.showModal()
    modal.current?.scrollTo(0,0)
  }
  const [facets,change]=useState(initial)
  const [limit,more]=useState(12)
  const reset=()=>{change(initial);more(12)}
  const needle=query.trim().toLowerCase().replaceAll('ё','е')
  const shown=catalog[game].filter(g=>(!fav||p.favorites.includes(g.path))&&(category==='Все'||g.category===category)&&
    matches(g,category,facets,p)&&
    [g.title,ru(g.title),ru(g.text),ru(g.esper?.weapon??''),ru(g.esper?.element??g.detective?.element??''),g.text,g.hero && names[g.hero],g.category,g.description,g.skills?.join(' '),g.item?.parts.join(' '),g.kind,g.esper?.weapon,g.esper?.sets.join(' '),g.esper?.sets.map(ru).join(' '),g.detective?.implements.map(ru).join(' '),g.set&&bonuses[g.title][0]]
    .join(' ').toLowerCase().replaceAll('ё','е').includes(needle))
  const favorites=catalog[game].filter(g=>p.favorites.includes(g.path)).length
  const gallery=category==='Персонажи'||category==='Снаряжение'
  const ranks=gallery?[...new Set(shown.map(guideRank))].sort((a,b)=>{const order=['5★','4★','3★','2★','1★','S','A','B','C',''];return order.indexOf(a)-order.indexOf(b)}):['']
  const heading=category==='Снаряжение'?facets.kind||'Оружие и сеты':category
  const profileData=page?.esper??page?.detective
  return <>
    {i18nText(page?<article className="hero-page hero-profile">
      <div className="hero-profile-top">
        <button className="previous" onClick={()=>{location.hash=''}}><ArrowLeft size={17}/>{i18nText('Все персонажи')}</button>
        <button className="soft" aria-pressed={p.favorites.includes(page.path)} aria-label={i18nText('В избранное · '+ru(page.title))} onClick={()=>patch({favorites:p.favorites.includes(page.path)?p.favorites.filter(path=>path!==page.path):[...p.favorites,page.path]})}><Bookmark size={16} fill={p.favorites.includes(page.path)?'currentColor':'none'}/>{i18nText(p.favorites.includes(page.path)?'В избранном':'В избранное')}</button>
      </div>
      <header className="hero-profile-banner">
        <div className="hero-profile-art" data-rank={guideRank(page)}><img src={import.meta.env.BASE_URL+'art/'+page.art+'.webp'} alt=""/><span>{guideRank(page)}</span></div>
        <div className="hero-profile-copy">
        <div className="hero-profile-name"><span className="kicker">{info.title} · {info.version}</span><h1>{i18nText(ru(page.title))}</h1></div>
        {profileData&&<div className="hero-profile-meta">{[['Роль',page.detective?.style??profileData.role],['Атрибут',ru(profileData.element)],[page.esper?'Тип дуги':'Класс мотива',page.esper?arcLabel(page.esper.arc):ru(page.detective!.job)]].map(([label,value])=><div key={label}><small>{i18nText(label)}</small><b>{i18nText(value)}</b></div>)}</div>}
      <div className="actions hero-profile-actions">
        {i18nText(p.heroes.some(h=>h.name===page.hero)?<>
          <span className="saved-chip"><Check size={15}/>{i18nText("В моих персонажах")}</span>
          <button className="soft" onClick={()=>toHero(page.hero!,'Аккаунт')}>{i18nText("Мои характеристики")}</button>
          <button className="soft" onClick={()=>toHero(page.hero!,'Команды')}>{i18nText("Команда из моих героев")}</button></>:
          <><button className="primary" onClick={()=>patch({heroes:[...p.heroes,{name:page.hero!,level:1,copies:0,role:roster[game][page.hero!]}]})}><Plus size={16}/>{i18nText("У меня есть этот герой")}</button><small>{i18nText("Добавить в свой список. Вход не нужен.")}</small></>)}
      </div>
        </div>
      </header>
      <Details key={game+page.path} game={game} guide={page} p={p} patch={patch} view={view} account={()=>toHero(page.hero!,'Аккаунт')}/>
      {i18nText(page.esper&&<a href={'https://www.ntebuild.com/'+page.path} target="_blank" rel="noreferrer">{i18nText("Профиль на NTE Build")}</a>)}
      <small className="credit">{i18nText(game==='nte'?'Prydwen · NTE Build':<a href="https://tooltip.gg/ru/silver-palace/motives/" target="_blank" rel="noreferrer">{i18nText("Мотивы · Tooltip.gg")}</a>)} · {i18nText(info.version)}</small>
    </article>:<>
    <section className="wiki-header">
      {theme==='game'&&<img className="wiki-header-art" alt="" src={import.meta.env.BASE_URL+'art/'+game+'-'+info.version+'.jpg'}/>}
      <div><span className="kicker">{info.title} · {info.version}</span><h1>{i18nText(fav?'Избранное':heading)}</h1><p>{i18nText(category==='Персонажи'?'Выбери героя — его сборки, оружие и команды уже внутри.':'Выбери карточку, чтобы открыть характеристики и описание.')}</p></div>
      <button className="soft" onClick={()=>toHero('','Аккаунт')}><CircleUserRound size={17}/>{i18nText(p.heroes.length?'Мои персонажи':'Добавить моих героев')}</button>
    </section>
    <div className="filters">
      <div className="scroll">{i18nText(['Персонажи','Готовые команды','Снаряжение','Все'].map(c=><button key={c} aria-pressed={category===c} onClick={()=>{filter(c);search('');reset();if(c==='Снаряжение')change({...initial,kind:game==='silver'?'Мотивы':'Дуги'})}}>{i18nText(c==='Снаряжение'?'Оружие и сеты':c)}</button>))}</div>
      <button className="fav" aria-pressed={fav} onClick={()=>{only(!fav);filter('Все');reset()}} aria-label={i18nText("Избранное")}><Bookmark size={17} fill={fav?'currentColor':'none'}/><span>{i18nText("Избранное")}</span> {i18nText(favorites)}</button>
    </div>
    <section className="wiki-filter-panel" aria-label={i18nText('Фильтры каталога')}>
      <div className="wiki-search-row"><label className="search"><Search size={18}/><input type="search" aria-label={i18nText('Поиск по гайдам')} value={query} placeholder={i18nText('Имя героя или название предмета')} onChange={e=>search(e.target.value)}/></label><button className="soft" disabled={!query&&!fav&&!Object.values(facets).some(Boolean)} onClick={()=>{search('');only(false);reset()}}><X size={14}/>{i18nText('Сбросить фильтры')}</button></div>
      <LibraryFilters game={game} category={category} f={facets} change={change} count={shown.length}/>
    </section>
    <div className="wiki-results" ref={resultsRef}>{ranks.map(rank=>{const entries=gallery?shown.filter(g=>guideRank(g)===rank):shown.slice(0,limit);return <section className="wiki-rank-group" key={rank}>
    {gallery&&<div className="wiki-rank-heading" data-rank={rank}><h2>{i18nText(rank||facets.kind||'Предметы')}</h2><span>{entries.length}</span></div>}
    <div className={gallery?'wiki-grid':'grid'}>{i18nText(entries.map(g=>{
      const saved=p.favorites.includes(g.path)
      const subtitle=g.esper?g.esper.element+' · '+g.esper.role:g.detective?g.detective.element+' · '+g.detective.job:guideIdentity(g)||(g.type?g.text.split(' · ')[0]:g.kind||g.category)
      return <article className={'card guide'+(gallery?' wiki-card':'')} key={g.path} data-rank={guideRank(g)}>
        <button className="guide-open" onClick={()=>view(g)}>
          {gallery?<>
            <div className={'wiki-art'+(g.hero?' wiki-portrait':g.kind==='Мотивы'?' wiki-motive':'')}>
              {g.shape?<Shape shape={g.shape}/>:g.art?<img loading="lazy" decoding="async" alt="" src={import.meta.env.BASE_URL+'art/'+g.art+'.webp'}/>:<g.icon size={44}/>}
              <span className="wiki-rarity">{guideRank(g)||g.kind}</span>
            </div>
            <div className="wiki-card-copy"><h2>{i18nText(ru(g.title))}</h2><p>{i18nText(ru(subtitle))}</p></div>
          </>:<>
          <div className="row">
            {i18nText(g.shape?<Shape shape={g.shape}/>:g.art?<img className="portrait" alt="" src={import.meta.env.BASE_URL+'art/'+g.art+'.webp'}/>:<span className="badge"><g.icon size={22}/></span>)}
            <span className="topic">{i18nText(ru(g.esper?g.esper.rank+' · '+g.esper.element:g.detective?g.detective.rank+' · '+g.detective.element:g.kind||g.category))}</span>
          </div>
          <h2>{i18nText(ru(g.title))}</h2><p>{i18nText(ru(g.text))}</p>
          {i18nText(g.members&&<div className="squad">{i18nText(g.members.map(([name])=><img key={name} alt="" src={import.meta.env.BASE_URL+'art/'+catalog[game].find(h=>h.hero===name)?.art+'.webp'}/>))}</div>)}
          <div className="bottom">{i18nText(g.hero?'Открыть гайд и сборки':g.members?'Посмотреть состав':'Посмотреть эффекты')}<ChevronRight size={18}/></div>
          </>}
        </button>
        <button className="mark" aria-label={i18nText('В избранное · '+ru(g.title))} aria-pressed={saved} onClick={()=>patch({favorites:saved?p.favorites.filter(x=>x!==g.path):[...p.favorites,g.path]})}><Bookmark size={19} fill={saved?'currentColor':'none'}/></button>
      </article>
    }))}</div></section>})}</div>
    {i18nText(!gallery&&shown.length>limit&&<button className="soft more" onClick={()=>more(limit+24)}>{i18nText("Показать ещё · ")}{i18nText(shown.length-limit)}</button>)}
    {i18nText(!shown.length&&<div className="card"><h2>{i18nText(fav?'Нет подходящих избранных гайдов':'Ничего не найдено')}</h2><button className="primary" onClick={()=>{only(false);filter('Все');search('');reset()}}>{i18nText("Показать все")}</button></div>)}
    </>)}
    <dialog aria-label={i18nText(selected&&ru(selected.title))} ref={modal} onClose={()=>push([])} onClick={e=>{if(e.target===modal.current)modal.current.close()}}>
      {i18nText(selected&&<div className="card">
        <button className="mark" aria-label={i18nText("Закрыть")} onClick={()=>modal.current?.close()}><X/></button>
        {i18nText(history.length>1&&<button className="previous" onClick={()=>{push(history.slice(0,-1));modal.current?.scrollTo(0,0)}}><ArrowLeft size={17}/>{i18nText("Назад")}</button>)}
        <div className="row profile-head">
          {i18nText(selected.shape&&<Shape shape={selected.shape}/>)}{i18nText(selected.art&&<img className="portrait" src={import.meta.env.BASE_URL+'art/'+selected.art+'.webp'} alt=""/>)}
          <div><span className="kicker">{i18nText(selected.kind||selected.category)}</span><h2>{i18nText(ru(selected.title))}</h2></div>
        </div>
        {i18nText(!selected.hero&&<p>{i18nText(ru(selected.text))}</p>)}
        <Details game={game} guide={selected} p={p} patch={patch} view={view} account={()=>toHero(selected.hero??'','Аккаунт')}/>
        {i18nText(selected.hero&&<div className="actions">
          {i18nText(p.heroes.some(h=>h.name===selected.hero)?<>
            <button className="primary" onClick={()=>toHero(selected.hero!,'Команды')}>{i18nText("Подобрать команду")}</button>
            <button className="soft" onClick={()=>toHero(selected.hero!,'Аккаунт')}>{i18nText("Экипировка")}</button></>:
            <button className="primary" onClick={()=>{const name=selected.hero!;patch({heroes:[...p.heroes,{name,level:1,copies:0,role:roster[game][name]}]})}}><Check size={17}/>{i18nText("Добавить в аккаунт")}</button>)}
        </div>)}

      <small className="credit">{i18nText(game==='nte'?'Perfect World Games · Prydwen · NTE Build · GachaFans · Pity.gg':'Elementa · Silver Studio · SilverPalace.life')} · 24.12.2026</small>
      </div>)}
    </dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)

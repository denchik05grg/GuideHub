import {useEffect,useState} from 'react'
import {Trophy,ArrowUpRight,Clock3} from 'lucide-react'
import {getLanguage,registerNames,t} from './i18n'
import {ru} from './ru'
import type {Game} from './catalog'
import {endgameModes,endgameHeroes,seasonStatus,type Copy} from './endgameData'
import {endgameBuild,endgameBuildSources} from './endgameBuilds'
import {ReferenceRotation} from './ReferenceRotation'
import './endgame.css'

registerNames({'Endgame':'Эндгейм','Seasonal teams and challenges':'Сезонные команды и испытания'})
const text=(value:Copy)=>value[getLanguage()]
const ui=(ru:string,en:string)=>getLanguage()==='en'?en:ru
export function Endgame({game}:{game:Game}){
  const modes=endgameModes.filter(mode=>mode.game===game)
  const [selected,select]=useState(modes[0].id)
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{const timer=window.setInterval(()=>setNow(Date.now()),60000);return ()=>window.clearInterval(timer)},[])
  const mode=modes.find(item=>item.id===selected)??modes[0]
  const status=seasonStatus(mode,now)
  return <section className="endgame" aria-label={ui('Эндгейм','Endgame')}>
    <header className="endgame-heading"><span className="kicker"><Trophy size={17}/>{ui('Эталонные команды','Reference teams')}</span><h1>{ui('Эндгейм','Endgame')}</h1><p>{ui('Выбери испытание. Оружие, сеты и характеристики — под каждым героем. Нажми на портрет для полного гайда.','Choose a challenge. Weapons, sets and stat priorities appear under each character. Open a portrait for the full guide.')}</p></header>
    <div className="endgame-modes" aria-label={ui('Испытания','Challenges')}>{modes.map(item=><button key={item.id} aria-pressed={item.id===mode.id} onClick={()=>select(item.id)}>{text(item.title)}</button>)}</div>
    <article className="endgame-season">
      <div className="endgame-season-head"><h2>{text(mode.title)}</h2><span className="endgame-status" data-status={status}><Clock3 size={14}/>{status==='current'?ui('Снимок сезона','Season snapshot'):status==='expired'?ui('Сезон завершён','Season ended'):status==='upcoming'?ui('Ещё не начался','Not started'):ui('Нужна перепроверка','Needs review')}</span></div>
      <p>{text(mode.period)}</p><small>{text(mode.scope)} · {ui('Проверено','Checked')}: <time dateTime={mode.checked}>{mode.checked}</time></small>
      {status!=='current'&&<p role="status" className="endgame-warning">{ui('Эти рекомендации сохранены для указанного периода. Актуальный сезон ещё не проверен.','These recommendations belong to the listed period. The current season has not been verified.')}</p>}
      <ul>{mode.rules.map(rule=><li key={rule.en}>{text(rule)}</li>)}</ul>
      <p className="endgame-caveat">{text(mode.caveat)}</p>
    </article>
    <div className="endgame-packages">{mode.recommendations.map(row=><article className="endgame-package" key={row.id}>
      <h2>{text(row.title)}</h2><p>{text(row.note)}</p>
      <div className="endgame-parties">{row.parties.map(party=><section key={party.label.en} className="endgame-party">
        <h3>{text(party.label)}</h3><div className="endgame-members">{endgameHeroes(game,party.heroes).map((hero,index)=>{
          const members=endgameHeroes(game,party.heroes),build=endgameBuild(game,hero,members,mode.id)
          return <article key={hero.path} className="endgame-member"><a className="endgame-hero" href={'#/'+game+'/'+hero.path}>
          <span className="endgame-portrait"><img src={import.meta.env.BASE_URL+'art/'+hero.art+'.webp'} alt="" loading="lazy"/>{mode.id==='hotel'&&<span>{index===0?ui('На поле','On field'):ui('Тактика','Tactical')}</span>}</span>
          <span className="endgame-identity"><b>{t(ru(hero.title))}</b><small>{mode.id==='hotel'?index===0?ui('На поле','On field'):ui('Тактическая поддержка','Tactical support'):t(ru(hero.esper?.role??hero.detective?.role??''))}</small><span className="endgame-build">{ui('Гайд','Guide')}<ArrowUpRight size={13}/></span></span>
        </a><div className="endgame-loadout">{(['weapon','set'] as const).map(kind=>{
          const item=build[kind]
          return <div className="endgame-gear" key={kind}>{item?.art&&<img src={import.meta.env.BASE_URL+'art/'+item.art+'.webp'} alt="" loading="lazy"/>}<div><small>{kind==='set'?ui('Сет','Set'):game==='nte'?ui('Дуга','Arc'):ui('Мотив','Motive')}</small><b>{item?t(ru(item.title)):ui('Нет проверенной рекомендации','No verified recommendation')}</b></div></div>
        })}<div className="endgame-priorities"><small>{ui('Приоритет характеристик','Stat priorities')}</small><p>{build.priorities?text(build.priorities):t(ru(hero.esper?.stats??''))||ui('Пока не подтверждён','Not verified yet')}</p></div>
        <small className="endgame-build-basis">{build.note?text(build.note):ui('Базовая сборка из профиля','Baseline profile build')}</small>
        {build.source&&<a className="endgame-build-source" href={build.source.url} target="_blank" rel="noreferrer">{build.source.title}<ArrowUpRight size={12}/></a>}</div></article>
        })}</div>{party.tip&&<p>{text(party.tip)}</p>}
        <ReferenceRotation game={game} members={endgameHeroes(game,party.heroes)} mode={mode.id}/>
      </section>)}</div>
    </article>)}</div>
    <footer className="endgame-sources"><b>{ui('Источники и условия','Sources and conditions')}</b><p>{ui('Составы не требуют импорта аккаунта. Показаны базовые сборки из профилей и отмеченные адаптации под отряд, не рассчитанный сезонный оптимум. Характеристики — приоритеты, не итоговые значения. Для других регионов даты могут отличаться.','No account import required. These are baseline profile builds and labeled party adaptations, not calculated seasonal optima. Stats are priorities, not final totals. Dates may differ by region.')}</p>{mode.id==='hotel'&&<p>{ui('Для отеля базовые сеты не проверены как оптимальные. Катализаторы и карты забега подбирай под активного героя и крыло. Приоритеты поддержки относятся к обычной сборке героя.','Baseline sets are not verified as Hotel optima. Draft run Catalysts and cards for the active character and wing. Support priorities describe the character’s regular build.')}</p>}<div>{[...mode.sources,...game==='silver'?[endgameBuildSources.silver,endgameBuildSources.shield]:[endgameBuildSources.sets,endgameBuildSources.nitsa]].map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">{t(source.title)}<ArrowUpRight size={13}/></a>)}</div></footer>
  </section>
}

import {useMemo,useState} from 'react'
import {t,registerNames,numberLocale} from './i18n'
import {ru} from './ru'
import type {Game,Guide} from './catalog'
import {referenceTeams,teamKey,teamReference,type GuideTeam} from './guideTeamRanking'

registerNames({'Team damage comparison':'Сравнение урона команд','Compare teams':'Сравнить команды',
  'Highest damage first. Every team includes the selected hero.':'От большего урона к меньшему. В каждом составе есть выбранный герой.',
  'Reference builds: Lv. 80, P0, R1, one boss, normal swaps, a 50-second round and source-optimized equipment.':'Эталонные сборки: ур. 80, P0, R1, один босс, обычные смены, цикл 50 с и экипировка источника.',
  'Reference damage is approximate; small differences are not decisive.':'Эталонный урон приблизительный; небольшая разница не определяет победителя.',
  'The source dates Red Rose’s banner to January 4, 2027.':'Баннер Алой Розы источник датирует 4 января 2027.',
  'NTE has no verified comparable DPS benchmarks in GuideHub yet.':'Для NTE в GuideHub пока нет проверенных DPS в одинаковых условиях.',
  'No verified benchmark for this hero yet.':'Для этого героя пока нет проверенного эталона.',
  'Damage per second':'Урон в секунду','Total damage':'Общий урон','of the best shown':'от лучшего показанного','Best of the shown teams':'Лучший из показанных составов',
  'No confirmed DPS':'Без подтверждённого DPS','More guide teams':'Другие команды из гайдов','Main damage dealer':'Основной урон',
  'Show all compared teams':'Все сравниваемые составы','Show top five':'Показать первые пять'})
const fmt=(n:number)=>n.toLocaleString(numberLocale(),{maximumFractionDigits:0})
type Props={game:Game;guide:Guide;teams:GuideTeam[];chosen:Guide[];choose:(members:Guide[])=>void}
export function GuideTeamComparison({game,guide,teams,chosen,choose}:Props){
  const [showAll,expand]=useState(false)
  const examples=useMemo(()=>referenceTeams(game,guide.hero!),[game,guide.hero])
  const shown=showAll?examples:examples.slice(0,5),best=examples[0]?.referenceDps??0
  const rated=new Set(examples.map(row=>teamKey(row.members))),unrated=teams.filter(row=>!rated.has(teamKey(row.members)))
  const portraits=(members:Guide[])=><div className="ranking-members">{members.map(card=><span key={card.path}><img src={import.meta.env.BASE_URL+'art/'+card.art+'.webp'} alt="" loading="lazy"/><b>{t(ru(card.title))}</b></span>)}</div>
  return <section className="guide-team-ranking" aria-label={t('Сравнение урона команд')}>
    <h3>{t('Сравнение урона команд')}</h3><p>{t('От большего урона к меньшему. В каждом составе есть выбранный герой.')}</p>
    {game==='silver'?<><p className="ranking-note">{t('Эталонные сборки: ур. 80, P0, R1, один босс, обычные смены, цикл 50 с и экипировка источника.')}</p>
      <small>{t('Эталонный урон приблизительный; небольшая разница не определяет победителя.')} <a href={teamReference.url} target="_blank" rel="noreferrer">Silver Palace Meta</a> · {teamReference.version} · {teamReference.checked}</small>
      {examples.some(team=>team.members.some(c=>c.detective?.slug==='red-rose'))&&<p className="ranking-note">{t('Баннер Алой Розы источник датирует 4 января 2027.')}</p>}
    </>:<p className="ranking-note">{t('Для NTE в GuideHub пока нет проверенных DPS в одинаковых условиях.')}</p>}
    {shown.map((row,index)=><article className="team-damage-row" key={teamKey(row.members)} data-team-dps={row.referenceDps}>
      <div className="ranking-row-head"><span className="ranking-position">{index+1}</span><div><strong>{fmt(row.referenceDps!)} DPS</strong><small>{index===0?t('Лучший из показанных составов'):fmt(best>0?row.referenceDps!/best*100:0)+'% '+t('от лучшего показанного')}</small></div><button className="soft" disabled={teamKey(row.members)===teamKey(chosen)} onClick={()=>choose([guide,...row.members.filter(c=>c.hero!==guide.hero)])}>{t('Выбрать состав')}</button></div>
      {portraits(row.members)}<progress max={best||1} value={row.referenceDps} aria-label={t('Урон в секунду')}/><small>{t('Общий урон')}: ≈{fmt(row.referenceDps!*teamReference.seconds)} · {teamReference.seconds} {t('с')} · {t('Основной урон')}: {t(ru(row.members[0].title))}</small>
    </article>)}
    {examples.length>5&&<button className="soft" onClick={()=>expand(!showAll)}>{t(showAll?'Показать первые пять':'Все сравниваемые составы')} · {examples.length}</button>}
    {!examples.length&&game==='silver'&&<p>{t('Для этого героя пока нет проверенного эталона.')}</p>}
    {!!unrated.length&&<details className="ranking-missing"><summary>{t('Другие команды из гайдов')} · {unrated.length} · {t('Без подтверждённого DPS')}</summary>{unrated.map(row=><div key={teamKey(row.members)}>{portraits(row.members)}<button className="soft" disabled={teamKey(row.members)===teamKey(chosen)} onClick={()=>choose(row.members)}>{t('Выбрать состав')}</button></div>)}</details>}
  </section>
}

import {useMemo} from 'react'
import {getLanguage,numberLocale,registerNames} from './i18n'
import {seasons,type Season} from './seasonDamage'
import {simulateSquad} from './teamRotation'
import type {Editor,Gear,Profile} from './model'

registerNames({'Season':'Сезон',
  'Season scenario belongs to another game.':'Сезонный сценарий относится к другой игре.',
  'Specify a damage type for seasonal calculations.':'Для сезонного расчёта укажи тип урона действия.',
  'Set a hit interval to split attacks across seasonal windows.':'Для сезонного окна раздели попадания по времени: укажи интервал между ними.',
  'Heartforge interaction with reactions is unverified; full seasonal DPS is unavailable.':'Влияние Heartforge на реакции не подтверждено; полный сезонный DPS недоступен.',
  'Seasonal resistance reduction from Resonance CRIT is unverified.':'Срабатывание сезонного снижения сопротивления от крита резонанса не подтверждено.'})
registerNames(Object.fromEntries(Object.values(seasons).map(mode=>[mode.en,mode.ru])))
const ui=(ru:string,en:string)=>getLanguage()==='en'?en:ru
const format=(value:number)=>value.toLocaleString(numberLocale(),{maximumFractionDigits:1})
export function SeasonSelector({game,p,patch}:Editor){
  const value=p.teamSimulation?.season??'none'
  const options=(Object.entries(seasons) as [Exclude<Season,'none'>,typeof seasons[keyof typeof seasons]][]).filter(([,mode])=>mode.game===game)
  const mode=value==='none'?undefined:seasons[value]
  return <div className="season-simulation">
    <label>{ui('Сезонный расчёт','Seasonal calculation')}<select aria-label={ui('Сезонный сценарий','Season scenario')} value={value} onChange={event=>patch({teamSimulation:{equipmentEffects:false,unbuffedStats:false,boss:false,affected:false,...p.teamSimulation,season:event.target.value as Season}})}>
      <option value="none">{ui('Без сезонных бонусов','No seasonal bonuses')}</option>{options.map(([id,item])=><option key={id} value={id}>{getLanguage()==='en'?item.en:item.ru}</option>)}
    </select></label>
    {mode&&<>
      <p>{value==='heartforge'?ui('Хаос и Психика: +30 п.п. к бонусу соответствующего урона; ментальные атаки: +15 п.п. Реакции пока исключены из полного сезонного расчёта.','Chaos and Psyche: +30 percentage points to the matching damage bonus; Mental attacks: +15 points. Reactions currently prevent a complete seasonal calculation.'):value==='brainstorm-first'?ui('Тактическая атака включает +100 п.п. бонуса урона своему герою на 20 с. Для многоударных атак нужен интервал попаданий.','Tactical Assault grants its owner +100 damage bonus points for 20s. Multi-hit attacks require hit intervals.'):ui('Крит даёт снижение сопротивления Игнис на 45% на 20 с после попадания. При неполном шансе крита считается ожидаемый эффект по вероятности, а не постоянный баф.','A critical hit reduces Ignis RES by 45% for 20s after the hit. Fractional CRIT Rate uses a probability-weighted expectation, not a permanent buff.')}</p>
      <small>{ui('Бонусы не должны быть уже включены в характеристики или ручные усиления. Неподтверждённые действия исключают команду из сезонного рейтинга. Для второй половины Silver Palace это также касается критов резонанса. Готовые эталонные ротации пока не добавлены.','Exclude these bonuses from stats and manual effects to avoid double counting. Unverified actions exclude a team from the seasonal ranking. For Silver Palace’s second half this also includes Resonance CRIT. Complete reference rotations are not available yet.')} <a href={mode.url} target="_blank" rel="noreferrer">{ui('Источник сообщества','Community source')}</a></small>
      {Date.now()>=Date.parse(mode.endsAt)&&<p className="comparison-notice" role="status">{ui('Этот сезон завершён. Расчёт использует его сохранённые правила.','This season has ended. The calculation uses its archived rules.')}</p>}
    </>}
  </div>
}
export function SeasonComparison({p,builds,total,seconds}:{p:Profile;builds:Gear[];total:number;seconds:number}){
  const active=p.teamSimulation?.season&&p.teamSimulation.season!=='none'
  const baseline=useMemo(()=>active?simulateSquad({...p,teamSimulation:{...p.teamSimulation!,season:'none'}},builds):undefined,[p,builds,active])
  if(!baseline?.valid||!active)return null
  const gain=baseline.total>0?(total/baseline.total-1)*100:undefined
  return <p className="comparison-notice season-comparison">{ui('Та же сборка без сезона','Same build without seasonal effects')}: {format(baseline.dps)} DPS · {ui('С сезоном','With seasonal effects')}: {format(seconds>0?total/seconds:0)} DPS{gain!==undefined?' · '+(gain>=0?'+':'')+format(gain)+'%':''}</p>
}

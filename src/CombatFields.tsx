import {t as i18nText} from './i18n'
import {combatDefaults,actionKinds,type Combat} from './combat'
import type {Config} from './model'
import type {Game} from './catalog'

const labels:Partial<Record<keyof Combat,string>>={level:'Уровень атакующего',enemyLevel:'Уровень врага',enemyDef:'Защита врага',defRate:'Коэффициент защиты врага',ignore:'Игнорирование защиты, %',shred:'Снижение защиты, %',penetration:'Пробивание сопротивления, %',deepening:'Углубление урона, %',finalBonus:'Финальный бонус, %',nonBreak:'Урон по непробитой цели, %',nonBreakCoef:'Личный коэффициент пробития, %',vulnerability:'Уязвимость в оглушении, %',defLoss:'Множитель потери защиты',cycle:'Сила цикла',resonanceChance:'Шанс крита резонанса, %',resonanceCrit:'Множитель крита резонанса, %',resonanceResist:'Сопротивление резонансу, %',resonancePen:'Пробивание резонанса, %',resonanceLevel:'Коэффициент уровня резонанса',healing:'Бонус лечения, %',shield:'Бонус щита, %'}
export function CombatFields({game,config,edit}:{game:Game;config:Config;edit:(c:Config)=>void}){
  const m=config.combat
  const fields=(keys:(keyof Combat)[])=><div className="fields">{i18nText(keys.map(k=><label key={k}>{i18nText(labels[k])}<input type="number" required min={['level','enemyLevel','defLoss'].includes(k)?1:0} max={k==='defRate'||k==='defLoss'?10:k==='resonanceLevel'?100:['enemyDef','cycle'].includes(k)?1e7:1000} step={k==='level'||k==='enemyLevel'?1:'any'} value={Number(m![k])} onChange={e=>edit({...config,combat:{...m!,[k]:+e.target.value}})}/></label>))}</div>
  return <>
    <label className="scan-gear"><input type="checkbox" checked={!!m} onChange={e=>edit({...config,combat:e.target.checked?combatDefaults(game):undefined})}/>{i18nText("Формулы ")}{i18nText(game==='nte'?'NTE':'Silver Palace')}</label>
    {i18nText(m&&<>
      {i18nText(fields(['level',...(game==='nte'?['enemyLevel','defRate','shred'] as const:['enemyDef'] as const),'ignore','penetration']))}
      <details><summary>{i18nText("Усиления, реакции и поддержка")}</summary>
        {i18nText(fields(['deepening','finalBonus','vulnerability','healing','shield']))}
        <label className="scan-gear"><input type="checkbox" checked={m.stunned} onChange={e=>edit({...config,combat:{...m,stunned:e.target.checked}})}/>{i18nText("Цель оглушена")}</label>
        {i18nText(fields(game==='nte'?['cycle']:['nonBreak','nonBreakCoef','defLoss','resonanceChance','resonanceCrit','resonanceResist','resonancePen','resonanceLevel']))}
      </details>
      <p>{i18nText("Исходные параметры врага — пример. Введи значения для своей цели. Бонусы экипировки уже входят в итоговые характеристики. Условные эффекты добавляй в ротацию вручную.")}</p>
    </>)}
  </>
}
export function ActionFields({game,action,change}:{game:Game;action:Config['actions'][number];change:(a:Config['actions'][number])=>void}){
  const allowed=game==='nte'?['direct','dot','mental','blossom','scorch','nova','heal','shield']:['direct','dot','follow','resonance','heal','shield']
  return <div className="fields">
    <label>{i18nText("Тип действия")}<select value={action.kind??'direct'} onChange={e=>change({...action,kind:e.target.value as keyof typeof actionKinds})}>{i18nText(allowed.map(k=><option key={k} value={k}>{i18nText(actionKinds[k as keyof typeof actionKinds])}</option>))}</select></label>
    <label>{i18nText("Исходная характеристика")}<select value={action.scale??'atk'} onChange={e=>change({...action,scale:e.target.value as 'atk'|'hp'|'def'})}>{i18nText(['atk','hp','def'].map(k=><option key={k} value={k}>{i18nText(k.toUpperCase())}</option>))}</select></label>
    <label>{i18nText("Фиксированная часть")}<input type="number" min="0" max="10000000" step="any" value={action.flat??0} onChange={e=>change({...action,flat:+e.target.value})}/></label>
    <label>{i18nText("Дополнительная АТК на момент удара")}<input type="number" min="0" max="10000000" step="any" value={action.atkFlat??0} onChange={e=>change({...action,atkFlat:+e.target.value})}/></label>
    <label>{i18nText("Бонус от базовой АТК, %")}<input type="number" min="0" max="1000" step="any" value={action.baseAttackBonus??0} onChange={e=>change({...action,baseAttackBonus:+e.target.value})}/></label>
  </div>
}

import {useEffect,useState} from 'react'
import {Check,Plus,Trash2} from 'lucide-react'
import {t,registerNames} from './i18n'
import {ru} from './ru'
import type {Guide} from './catalog'
import type {Editor} from './model'
import type {EquipmentSelection} from './TeamEquipment'
import {applyBuildPreset,deleteBuildPreset,presetCompatible,presetNameKey,saveBuildPreset} from './presetStore'

registerNames({'Build presets':'Пресеты сборок','New preset':'Новый пресет','Save your variants for bosses, clearing and budget builds.':'Сохраняй свои варианты для боссов, зачистки и бюджетной сборки.',
  'Bosses':'Боссы','Clearing':'Зачистка','Budget':'Бюджетная','Preset name':'Название пресета','Save preset':'Сохранить пресет','Update preset':'Обновить пресет',
  'Saves the weapon, set and weapon rank shown above.':'Сохраняются оружие, сет и ранг оружия, показанные выше.',
  'Preset saved and equipped.':'Пресет сохранён и применён.','Preset applied.':'Пресет применён.','Preset deleted.':'Пресет удалён.',
  'Delete preset':'Удалить пресет','Delete this preset?':'Удалить этот пресет?',
  'This preset’s items are not compatible with this hero.':'Предметы пресета не подходят этому герою.',
  'Enter a name of 1–80 characters and a valid build.':'Укажи название от 1 до 80 символов и корректную сборку.',
  'You can save up to 200 presets. Delete unused ones.':'Можно сохранить до 200 пресетов. Удали ненужные.'})

type Props=Editor&{guide:Guide}
export function HeroPresets({game,guide,p,patch,openEditor}:Props&{openEditor:()=>void}){
  const [message,setMessage]=useState(''),presets=p.buildPresets?.filter(b=>b.hero===guide.hero)??[],value=p.loadouts?.[guide.hero!]
  const active=presets.find(b=>b.id===value?.presetId&&b.weapon===value.weapon&&b.set===value.set&&b.weaponRank===(value.weaponRank??1))
  return <section className="hero-presets" aria-label={t('Пресеты сборок')}>
    <div className="preset-heading"><h2>{t('Пресеты сборок')} <small>{presets.length||''}</small></h2><button className="soft" type="button" onClick={openEditor}><Plus size={14}/>{t('Новый пресет')}</button></div>
    {!presets.length?<p>{t('Сохраняй свои варианты для боссов, зачистки и бюджетной сборки.')}</p>:<div className="preset-list">{presets.map(b=><div className="preset-chip" key={b.id}>
      <button type="button" aria-pressed={active?.id===b.id} disabled={!presetCompatible(game,guide,b)} onClick={()=>{patch(applyBuildPreset(p,game,guide,b.id));setMessage('Пресет применён.')}}>{active?.id===b.id&&<Check size={13}/>}<span>{b.name}</span></button>
      <button type="button" className="preset-remove" aria-label={t('Удалить пресет')+' · '+b.name} onClick={()=>{if(confirm(t('Удалить этот пресет?')+' '+b.name)){patch(deleteBuildPreset(p,b.id));setMessage('Пресет удалён.')}}}><Trash2 size={13}/></button>
    </div>)}</div>}
    {active&&<p className="preset-equipment">{t(ru(active.weapon))} · {t(ru(active.set))} · R{active.weaponRank}</p>}
    {message&&<small role="status">{t(message)}</small>}
  </section>
}
export function PresetEditor({game,guide,p,patch,value}:Props&{value:EquipmentSelection}){
  const [name,setName]=useState(''),[message,setMessage]=useState('')
  const selection=p.loadouts?.[guide.hero!]
  useEffect(()=>{
    const selected=p.buildPresets?.find(b=>b.id===selection?.presetId)
    if(selected&&selected.name!==name){setName(selected.name);setMessage('')}
  },[selection?.presetId,selection?.presetRevision])
  const existing=p.buildPresets?.find(b=>b.hero===guide.hero&&presetNameKey(b.name)===presetNameKey(name))
  return <form className="build-preset-editor" aria-label={t('Сохранить пресет')} onSubmit={e=>{e.preventDefault();try{patch(saveBuildPreset(p,game,guide,name,value));setMessage('Пресет сохранён и применён.')}catch(error){setMessage(error instanceof Error?error.message:'')}}}>
    <h4>{t('Пресеты сборок')}</h4><p>{t('Сохраняются оружие, сет и ранг оружия, показанные выше.')}</p>
    <div className="preset-suggestions">{['Боссы','Зачистка','Бюджетная'].map(label=><button className="wiki-chip" type="button" key={label} onClick={()=>{setName(t(label));setMessage('')}}>{t(label)}</button>)}</div>
    <label>{t('Название пресета')}<input name="preset-name" aria-label={t('Название пресета')} value={name} maxLength={80} required onChange={e=>{setName(e.target.value);setMessage('')}}/></label>
    <button className="primary" type="submit" disabled={!name.trim()}>{t(existing?'Обновить пресет':'Сохранить пресет')}</button>
    {message&&<p role="status">{t(message)}</p>}
  </form>
}

import {t as i18nText} from './i18n'
import {catalog,type Game,type Guide} from './catalog'
import {ru} from './ru'

export type EquipmentSelection={weapon:string;set:string;weaponRank?:number}
export function equipmentOptions(game:Game,hero:Guide,kind:'weapon'|'set'){
  return catalog[game].filter(item=>{
    if(kind==='set')return !!item.set||item.item?.kind==='implements'
    if(hero.esper)return item.type===hero.esper.arc
    return item.item?.kind==='motives'&&item.item.meta.startsWith(hero.detective!.job+' ')
  })
}
export function guideEquipment(hero:Guide):EquipmentSelection{
  return {weapon:hero.esper?.weapon??hero.detective?.motives[0]??'',set:hero.esper?.sets[0]??hero.detective?.implements[0]??''}
}
export function TeamEquipment({game,hero,value,change}:{game:Game;hero:Guide;value:EquipmentSelection;change:(value:EquipmentSelection)=>void}){
  const example=guideEquipment(hero)
  const pick=(kind:'weapon'|'set')=>{
    const list=equipmentOptions(game,hero,kind)
    const selected=list.find(item=>item.title===value[kind])
    const recommended=kind==='weapon'?(hero.esper?.alt??hero.detective?.motives??[]):(hero.esper?.sets??hero.detective?.implements??[])
    return <label key={kind}>{i18nText(kind==='weapon'?hero.esper?'Дуга':'Мотив':'Сет')}
      <select aria-label={i18nText((kind==='weapon'?'Оружие':'Сет')+' · '+hero.title)} value={selected?.title??''} onChange={event=>change({...value,[kind]:event.target.value,...kind==='weapon'?{weaponRank:1}:{}})}>
        <option value="" disabled>{i18nText(value[kind]?'Выбери совместимый предмет':'Выбери предмет')}</option>
        {list.map(item=><option key={item.path} value={item.title}>{i18nText(example[kind]===item.title||recommended.includes(item.title)?'★ ':'')}{i18nText(ru(item.title))}</option>)}
      </select>
      {selected&&<span className="equipment-preview">
        {i18nText(selected.art&&<img src={import.meta.env.BASE_URL+'art/'+selected.art+'.webp'} alt=""/>)}
        <span>{i18nText(ru(selected.title))}</span>
      </span>}
    </label>
  }
  return <div className="equipment-choice">
    {pick('weapon')}{pick('set')}
    {(!example.weapon||!example.set)&&<small>{i18nText("В гайде пока нет полной рекомендации. Выбери предметы вручную.")}</small>}
    <button className="soft" type="button" disabled={!example.weapon||!example.set} onClick={()=>change(example)}>{i18nText("Из гайда")}</button>
  </div>
}

import {t as i18nText} from './i18n'
import {ru} from './ru'
import {useState} from 'react'
import {detectives} from './libraryData'
import values from './skillValues.json'
import type {Config} from './model'
export function SkillPicker({hero,select}:{hero:string;select:(action:Config['actions'][number])=>void}){
 const [level,setLevel]=useState(1)
 const slug=detectives.find(h=>h.name===hero)?.slug
 const rows=slug?values[slug as keyof typeof values]:[]
 if(!rows?.length)return null
 return <div className="fields"><label>{i18nText("Уровень навыка")}<input type="number" min="1" max="20" value={level} onChange={e=>setLevel(Math.max(1,Math.min(20,+e.target.value)))}/></label>
 <label>{i18nText("Добавить отдельный удар")}<select value="" onChange={e=>{
   if(e.target.value==='')return
   const skill=rows[+e.target.value]
   if(skill)select({label:ru(skill.name),time:0,cd:0,hits:1,buff:0,ratio:skill.values[level-1],kind:'direct',scale:'atk'})
 }}><option value="">{i18nText("Выбери удар")}</option>{i18nText(rows.map((r,i)=>r.values.length>=level?<option key={i} value={i}>{i18nText(ru(r.name))}</option>:null))}</select></label>
 <small>{i18nText("SilverPalace.life · коэффициенты отдельных попаданий. Время, откат и условия навыка укажи в ротации.")}</small></div>
}

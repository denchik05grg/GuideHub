import english from './en.json'

export type Language='ru'|'en'
let language:Language='ru'
try{if(typeof window!=='undefined'&&localStorage.getItem('gh.language')==='en')language='en'}catch{/* Private browsing can disable storage. */}
const listeners=new Set<()=>void>()
const names=new Map<string,string>()
const cache=new Map<string,string>()
const dictionary:Record<string,string>={...english,
  'Язык':'Language','Гайдотека':'Guide library','Герои и гайды':'Characters & guides',
  'Мои персонажи':'My characters','Калькулятор':'Calculator','Подбор команды':'Team builder',
  'План развития':'Upgrade planner','Расчёты':'Calculations','Команды':'Teams','Развитие':'Progression',
  'Сборки, оружие и советы':'Builds, weapons and tips','Твои герои и экипировка':'Your characters and equipment',
  'Урон по твоим характеристикам':'Damage based on your stats','Составы из твоих героев':'Teams from your roster',
  'Что улучшать следующим':'What to upgrade next','С какой игры начнём?':'Which game shall we start with?',
  'Открыть героев и гайды':'Explore characters and guides','Твой помощник по сборкам':'Your build companion',
  'Дуги':'Arcs','Мотивы':'Motives','Озарения':'Epiphanies','Эпифании':'Epiphanies',
  'Катализаторы':'Catalysts','Сеты':'Sets','Комплекты':'Sets','Прокачка':'Upgrades','Отряды':'Teams',
  'Пробитие':'Break','Атака':'Attack','Защита':'Defense','Здоровье':'HP',
  'Защита отряда':'Team protection',
  'Protection отряда':'Team protection','отряд':'team','отряда':'team',
  'ур.':'Lv.','дн.':'days','шт.':'pcs.','сек.':'s','сек':'s','с':'s',
  'Да':'Yes','Нет':'No','Все':'All','Обзор':'Overview','Гайд':'Guide','Способности':'Abilities',
  'Оружие':'Weapons','Урон':'Damage','На главную':'Home','Разделы':'Sections','Меню':'Menu',
  'Оформление':'Appearance','Стиль игры':'Game theme','Минимализм':'Minimal',
  'Выбери игру':'Choose a game','Открой героя':'Open a character','Подбери сборку':'Find a build',
}
let pattern:RegExp|undefined
export const getLanguage=()=>language
export const numberLocale=()=>language==='en'?'en-US':'ru-RU'
export function subscribeLanguage(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener)}}
export function setLanguage(next:Language){
  if(next!=='ru'&&next!=='en')return
  if(language===next)return
  language=next;cache.clear()
  try{if(typeof window!=='undefined')localStorage.setItem('gh.language',next)}catch{/* Keep this session's choice. */}
  listeners.forEach(listener=>listener())
}
export function registerNames(entries:Record<string,string>){
  for(const [en,ru] of Object.entries(entries))if(/[\u0400-\u04ff]/.test(ru))names.set(ru,en)
  pattern=undefined;cache.clear()
}
function translate(value:string){
  const direct=names.get(value)??dictionary[value]
  if(direct!==undefined)return direct
  const trimmed=value.trim(),known=names.get(trimmed)??dictionary[trimmed]
  if(known!==undefined)return value.slice(0,value.indexOf(trimmed))+known+value.slice(value.indexOf(trimmed)+trimmed.length)
  if(!pattern){
    const keys=[...new Set([...Object.keys(dictionary),...names.keys()])].filter(k=>k&&/[\u0400-\u04ff]/.test(k)).sort((a,b)=>b.length-a.length)
    pattern=new RegExp('(?<![\\p{L}\\p{N}])(?:'+keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\p{N}])','gu')
  }
  return value.replace(pattern,match=>names.get(match)??dictionary[match]??match)
}
// Only presentation strings are translated. Elements, numbers and form values pass through.
export function t<T>(value:T):T{
  if(language==='ru'||typeof value!=='string'||!/[\u0400-\u04ff]/.test(value))return value
  let result=cache.get(value)
  if(result===undefined){result=translate(value);if(cache.size>10000)cache.clear();cache.set(value,result)}
  return result as T
}

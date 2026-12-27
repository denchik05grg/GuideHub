import { WandSparkles, Users, Swords, Gem, type LucideIcon } from 'lucide-react'
import {arcDetails,detectives,nteProfiles,silverGear} from './libraryData'
import { espers, profileUrl, weapons, sets, arcLabel, type ArcType, type Esper } from './nte'

export const games = {
  nte:{title:'Neverness to Everness',label:'NTE',version:'1.6'},
  silver:{title:'Silver Palace',label:'Silver Palace',version:'1.0'}
}
export type Game = keyof typeof games
export type Theme = 'minimal' | 'game'
export const itemKinds:Record<string,string>={motives:'Мотивы',implements:'Комплекты',epiphanies:'Озарения',catalysts:'Катализаторы'}
export type Guide = {
  path:string; category:string; title:string; text:string; icon:LucideIcon; hero?:string; esper?:Esper; type?:ArcType; set?:boolean
  art?:string; description?:string; skills?:string[]; notes?:string[]; detective?:typeof detectives[number]; item?:typeof silverGear[number]
  members?:string[][]; kind?:string; shape?:string
}
function esperGuide(e:Esper):Guide {
  const data=nteProfiles.find(x=>x.slug===e.slug)!
  return {path:profileUrl(e),category:'Персонажи',title:e.name,hero:e.name,esper:e,icon:WandSparkles,
    text:[e.en,e.role,arcLabel(e.arc)].join(' · '),art:'nte-'+(e.slug==='daffodill'?'daffodil':e.slug),
    description:data.description,skills:data.skills,notes:data.notes}
}
const moduleShapes=[
  ['II','Горизонталь','11'],['II','Вертикаль','1/1'],
  ['III','Горизонталь','111'],['III','Вертикаль','1/1/1'],
  ['III','Угол без верхней левой клетки','01/11'],['III','Угол без верхней правой клетки','10/11'],
  ['III','Угол без нижней левой клетки','11/01'],['III','Угол без нижней правой клетки','11/10'],
  ['IV','Горизонталь','1111'],['IV','Вертикаль','1/1/1/1'],
  ['IV','Горизонтальный зигзаг','011/110'],['IV','Вертикальный зигзаг','10/11/01']
]
export const equipment:Guide[]=[
  ...(Object.keys(weapons) as ArcType[]).flatMap(type=>weapons[type].map((title):Guide=>{
    const arc=arcDetails.find(a=>a.title===title)!
    return {title,type,category:'Снаряжение',kind:'Дуги',path:'arc/'+title,icon:Swords,text:arcLabel(type)+' · '+arc.meta,
      art:arc.slug?'nte-'+arc.slug:undefined,description:arc.effect}
  })),
  ...sets.map(title=>({title,set:true,category:'Снаряжение',kind:'Сеты',path:'set/'+title,icon:Gem,text:'Сет модулей консоли'})),
  ...moduleShapes.map(([type,label,shape]):Guide=>({
    title:'Тип '+type+' · '+label,category:'Снаряжение',kind:'Модули',icon:Gem,shape,
    path:'module/'+shape,text:'Модуль консоли · '+String(shape.split('1').length-1)+' клетки · B / A / S',
    description:'Подбери эту форму под рисунок картриджа. Два совпадения открывают первый бонус набора, четыре — второй. Для поиска конкретной формы выбери режим по модулю на обычной или высокой сложности.'
  }))
]

// Один слот может иметь несколько допустимых замен, перечисленных в источнике.
type Pattern = [string,string,string,string,string]
export const patterns:Record<Game,Pattern[]> = {
  nte:[
    ['Наналли · усиление','Наналли','Сакири','Ирои|Цзююань','Зеро'],
    ['Элли · массовый урон','Ницца','Даффодилл','Элли','Сакири'],
    ['Цветение','Хотори','Наналли','Ирои|Цзююань','Зеро'],
    ['Быстрая смена','Лакримоса','Сакири','Даффодилл','Ханиэль'],
    ['Заряд','Синку','Зеро','Хатор|Ския','Ирои'],
    ['Горение','Дзанкоу','Лакримоса','Ханиэль','Сакири'],
    ...espers.filter(e=>e.team.length===4).map((e):Pattern=>[`${e.name} · отряд`,e.team[0],e.team[1],e.team[2],e.team[3]])
  ],
  silver:[
    ['Золушка · без Алой Розы · SilverPalaceMeta','Золушка','Фирто','Аргос','Синтия II'],
    ['Бентам · Гляцио','Бентам','Аргос','Тинсли','Грация'],
    ['Альф · по ролям','Альф','Лорин','Гуция','Фирто'],
    ['Детектив · по ролям','Детектив','Капитан Кабум','Сьюзан','Фейс'],
    ['Золушка · по ролям','Золушка','Корделия','Скинк','Грация'],
    ['Группы врагов','Золушка','Корделия','Синтия II','Фейс'],
    ['Боссы','Золушка','Корделия','Синтия II','Грация'],
    ['Стартовый отряд','Детектив','Корделия','Синтия II','Фирто'],
    ['Оглушение','Детектив','Тинсли','Синтия II','Грация'],
    ['Рекс · одиночная цель','Рекс','Тинсли','Моргана','Грация'],
    ['Рекс · резонанс','Рекс','Лорин','Гримм','Фирто'],
    ['Золушка · Ignis','Золушка','Корделия','Алая Роза','Грация'],
    ['Золушка · боссы · LDShop','Золушка','Алая Роза','Альф','Фирто'],
    ['Золушка · волны врагов · LDShop','Золушка','Алая Роза','Синтия II','Фирто'],
    ['Золушка · без Алой Розы · LDShop','Золушка','Синтия II','Альф','Фирто'],
    ['Золушка · универсальный · ShowGamer и Wotpack','Золушка','Тинсли','Синтия II','Грация'],
    ['Золушка · боссы · Wotpack','Золушка','Тинсли','Алая Роза','Грация'],
    ['Золушка · доступный состав · ShowGamer','Золушка','Корделия','Синтия II','Фирто']
  ]
}
export const roles=['Урон','Пробитие','Поддержка','Защита'] as const
export type Role=typeof roles[number]
export const roster:Record<Game,Record<string,Role>>={
  nte:Object.fromEntries(espers.map(e=>[e.name,e.role])),
  silver:Object.fromEntries(detectives.map(e=>[e.name,e.role as Role]))
}
export const names:Record<string,string>=Object.fromEntries([...espers,...detectives].map(e=>[e.name,e.en]))
function teamGuides(game:Game):Guide[]{
  return patterns[game].map(([title,...slots],i)=>{
    const members=slots.map(slot=>slot.split('|'))
    const path=game==='silver'&&i===0?'best-teams/':'team/'+title
    return {title,category:'Готовые команды',members,path,icon:Users,text:members.map(m=>m[0]).join(' · ')}
  })
}
export const catalog:Record<Game,Guide[]>={
  nte:[...espers.map(esperGuide),...teamGuides('nte'),...equipment],
  silver:[
    ...detectives.map(d=>({title:d.name,hero:d.name,detective:d,skills:d.skills,notes:d.notes,description:d.description,art:'silver-'+d.slug,
      category:'Персонажи',path:'characters/'+d.slug+'/',icon:WandSparkles,text:[d.en,d.style,d.job].join(' · ')})),
    ...teamGuides('silver'),
    ...silverGear.map(item=>({title:item.title,item,description:item.effect,art:item.art,kind:itemKinds[item.kind],
      category:'Снаряжение',path:item.kind+'/'+item.title,icon:Gem,text:item.meta}))
  ]
}

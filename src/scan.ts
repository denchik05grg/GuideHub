import {ru,original} from './ru'
import {catalog,names,roster,type Game} from './catalog'
import {compatible,findEsper} from './nte'
import {profileSchema,type Profile} from './model'

export type Candidate={name:string;level:string;copies:string}
export const blankGear={weapon:'',set:'',atk:'',chance:'',crit:'',bonus:''}
export type ScanGear=typeof blankGear
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().replaceAll('ё','е')
  .replace(/[^a-zа-я0-9]+/g,' ').trim()
const levelTag=/(?:^|[^\p{L}])(?:lv[l]?|level|ур(?:овень)?)\.?\s*:?\s*(\d{1,3})(?!\d)/iu
const copyTag=/(?:copies|duplicates|дубликаты|копии)\s*:?\s*(\d{1,2})/iu
const labels={
  atk:/(?:^|[^\p{L}])(?:atk|attack|атк|(?:сила\s+)?атак[аи])\s*[:+]?\s*(\d+(?:[., \u00a0]\d+)*)(?![\d.,]|\s*%)/iu,
  chance:/(?:crit(?:ical)?\.?\s*(?:rate|chance)|крит\.?\s*шанс|шанс\s*крит(?:ического)?\.?(?:\s*попадания)?)\s*[:+]?\s*(\d+(?:[.,]\d+)?)/iu,
  crit:/(?:crit(?:ical)?\.?\s*(?:dmg|damage)|крит(?:ический)?\.?\s*урон)\s*[:+]?\s*(\d+(?:[.,]\d+)?)/iu,
  bonus:/(?:^(?:total\s+)?(?:dmg|damage)\s*bonus|^бонус\s*урона)\s*[:+]?\s*(\d+(?:[.,]\d+)?)/iu
}

function contains(line:string,name:string){
  return (' '+line+' ').includes(' '+normalize(name)+' ')
}
function uniqueNumber(lines:string[],label:RegExp,attack=false){
  const values=new Set<string>()
  for(const line of lines){
    const value=line.match(label)?.[1]
    if(value){
      const raw=value.replace(/\s/g,'')
      const clean=(attack?raw.replace(/[.,](?=\d{3}$)/,''):raw).replace(',','.')
      if(Number.isFinite(+clean))values.add(String(+clean))
    }
  }
  return values.size===1?[...values][0]:''
}
export function parseScreens(game:Game,texts:string[]){
  const lines=texts.flatMap(s=>s.split(/\r?\n/)).map(s=>s.trim()).filter(Boolean)
  const words=lines.map(normalize)
  const items=catalog[game].filter(c=>c.type||c.set||['motives','implements'].includes(c.item?.kind??''))
    .sort((a,b)=>b.title.length-a.title.length)
  const equipment=items.filter(i=>words.some(s=>contains(s,i.title)||contains(s,ru(i.title))))
  const candidates=new Map<string,Candidate>()
  for(const [i,line] of words.entries()){
    // Название мотива может содержать имя другого героя.
    if(equipment.some(item=>contains(line,item.title)||contains(line,ru(item.title))))continue
    const hits=Object.keys(roster[game]).filter(name=>[name,names[name],...(name==='Ницца'?['Ница']:[])].some(alias=>contains(line,alias)))
    for(const name of hits){
      const old=candidates.get(name)
      const level=hits.length===1?lines[i].match(levelTag)?.[1]:''
      candidates.set(name,{name,level:old?.level||level||'',copies:''})
    }
  }
  const heroes=Array.from(candidates.values())
  const levels=lines.map(s=>s.match(levelTag)?.[1]).filter(Boolean)
  const single={
    name:heroes.length===1?heroes[0].name:'',
    level:heroes.length===1&&heroes[0].level|| (new Set(levels).size===1?levels[0]!:''),
    copies:uniqueNumber(lines,copyTag)
  }
  const weapons=equipment.filter(g=>g.type||g.item?.kind==='motives')
  const sets=equipment.filter(g=>g.set||g.item?.kind==='implements')
  const gear={
    weapon:weapons.length===1?weapons[0].title:'',
    set:sets.length===1?sets[0].title:'',
    atk:uniqueNumber(lines,labels.atk,true),chance:uniqueNumber(lines,labels.chance),
    crit:uniqueNumber(lines,labels.crit),bonus:uniqueNumber(lines,labels.bonus)
  }
  return {heroes,single,gear}
}

export function mergeScreens(game:Game,p:Profile,rows:Candidate[],gear?:ScanGear,totalCrit=false){
  const heroes=[...p.heroes],inventory=[...p.gear]
  if(!rows.length||rows.some(r=>!Object.hasOwn(roster[game],r.name)))throw Error('Выбери персонажа для каждой строки.')
  if(new Set(rows.map(r=>r.name)).size!==rows.length)throw Error('Один герой указан дважды. Убери повтор.')
  for(const r of rows){
    const index=heroes.findIndex(h=>h.name===r.name)
    const old=heroes[index]
    const h={name:r.name,role:old?.role??roster[game][r.name],level:r.level?Number(r.level):old?.level??1,copies:r.copies?Number(r.copies):old?.copies??0}
    if(old)heroes[index]=h
    else heroes.push(h)
  }
  if(gear){
    if(rows.length!==1||Object.values(gear).some(v=>!v.trim()))throw Error('Заполни комплект целиком или отключи его импорт.')
    const hero=rows[0].name
    const weapon=original(gear.weapon.trim()),set=original(gear.set.trim())
    const esper=game==='nte'?findEsper(hero):undefined
    if(esper&&!compatible(esper,weapon))throw Error('Эта дуга не подходит герою.')
    const crit=totalCrit?Number((Number(gear.crit)-100).toFixed(6)):+gear.crit
    const data={hero,weapon,set,atk:+gear.atk,chance:+gear.chance,crit,bonus:+gear.bonus}
    if(!inventory.some(g=>g.hero===hero&&g.weapon===weapon&&g.set===set&&g.atk===data.atk&&g.chance===data.chance&&g.crit===data.crit&&g.bonus===data.bonus)){
      inventory.push({...data,locked:false,id:crypto.randomUUID()})
    }
  }
  const checked=profileSchema.safeParse({...p,heroes,gear:inventory})
  if(!checked.success)throw Error('Проверь уровни, дубликаты, характеристики и размер профиля.')
  return {heroes:checked.data.heroes,gear:checked.data.gear}
}

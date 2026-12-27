import {z} from 'zod'
import {createCinderellaRotation} from './cinderella'
import {combatDefaults} from './combat'
import {detectives,silverGear} from './libraryData'
import values from './cinderellaSupportValues.json'
import {profileSchema,type Config,type Profile,type TeamEffect} from './model'

export const partyPreset='cinderella-party-1.0'
export const partyHeroes=['Фирто','Аргос','Алая Роза','Синтия II','Золушка'] as const
export const partyOptions=z.object({
  level:z.number().int().min(1).max(10),
  seconds:z.number().min(30).max(3600),
  slotSeconds:z.number().min(5).max(30),
  baseAttacks:z.record(z.string(),z.number().positive().max(1e7)),
  gearIds:z.record(z.string(),z.string()),
  resourcesReady:z.boolean(),unbuffedStats:z.boolean(),sweetnessReady:z.boolean()
})
export type PartyOptions=z.infer<typeof partyOptions>

export function createCinderellaParty(p:Profile,input:PartyOptions){
  const parsed=partyOptions.safeParse(input)
  if(!parsed.success)throw Error('Проверь уровни, длительность и базовую атаку комплектов.')
  const o=parsed.data
  if(!o.resourcesReady)throw Error('Подтверди готовность ульт и энергии реактора для входов.')
  if(!o.unbuffedStats)throw Error('Нужны итоговые характеристики без временных усилений.')
  const owned=new Set(p.heroes.map(h=>h.name))
  if(['Фирто','Синтия II','Золушка'].some(name=>!owned.has(name)))throw Error('Добавь Фирто, Синтию II и Золушку в аккаунт.')
  const alternatives=['Аргос','Алая Роза'].filter(name=>owned.has(name))
  if(!alternatives.length)throw Error('Нужен Аргос или Алая Роза.')
  const participants=['Фирто',...alternatives,'Синтия II','Золушка']
  const gear=p.gear.map(g=>{
    if(!participants.includes(g.hero)||o.gearIds[g.hero]!==g.id)return g
    const baseAtk=o.baseAttacks[g.id]
    if(!baseAtk)throw Error('Укажи базовую АТК · '+g.hero)
    if(baseAtk>g.atk)throw Error('Базовая АТК не может превышать итоговую · '+g.hero)
    const motive=silverGear.find(m=>m.kind==='motives'&&m.title===g.weapon.replace(/\s+#\d+$/,''))
    if(motive&&!motive.meta.startsWith(detectives.find(h=>h.name===g.hero)!.job+' '))throw Error('Несовместимый мотив · '+g.hero)
    return {...g,baseAtk}
  })
  for(const name of participants){
    if(!gear.some(g=>g.id===o.gearIds[name]&&g.hero===name&&g.baseAtk))throw Error('Выбери комплект и укажи базовую АТК · '+name)
  }
  const source=p.rotations?.['Золушка']??p.config
  const common:Config={...source,seconds:o.seconds,combat:source.combat?.game==='silver'?source.combat:combatDefaults('silver')}
  const rotations={...p.rotations}
  function rotation(name:string,actions:Config['actions']):Config{
    return {...common,actions,combat:{
      ...combatDefaults('silver'),...p.rotations?.[name]?.combat,
      game:'silver',level:p.heroes.find(h=>h.name===name)!.level,
      enemyDef:common.combat!.enemyDef,enemyLevel:common.combat!.enemyLevel,defRate:common.combat!.defRate,
      stunned:common.combat!.stunned,vulnerability:common.combat!.vulnerability,defLoss:common.combat!.defLoss
    }}
  }
  const effects:TeamEffect[]=[]
  function effect(source:string,label:string,start:number,bonus=0,crit=0,attack=0,duration=50){
    effects.push({label,source,target:'',start,end:start+duration,bonus,crit,attack,chance:0,penetration:0,ignore:0,preset:partyPreset})
  }
  function row(slug:keyof typeof values,index:number,label:string,time:number,actions:Config['actions'],trigger?:Config['actions'][number]['attackType']){
    for(const [partIndex,part] of values[slug][index].levels[o.level-1].entries()){
      actions.push({label:label+(partIndex?' · часть '+(partIndex+1):''),time:Number(time.toFixed(3)),
        cd:0,ratio:part.ratio,hits:part.hits,buff:0,kind:'direct',scale:'atk',...trigger?{attackType:trigger,...partIndex===0?{trigger}:{}}:{}})
    }
  }
  const firtho:Config['actions']=[]
  for(let i=0;i<6;i++)row('firtho',i,'Фирто · атака '+(i+1),i*0.5,firtho,'basic')
  row('firtho',6,'Фирто · удержание навыка',3,firtho,'skill')
  for(let i=1;i<=8;i++)effect('Фирто','Сыворотка · заряд '+i,3+i*0.2,0,0,1.5)
  rotations['Фирто']=rotation('Фирто',firtho)
  if(owned.has('Аргос')){
    const actions:Config['actions']=[]
    row('argos',0,'Аргос · ульта',o.slotSeconds,actions,'ultimate')
    rotations['Аргос']=rotation('Аргос',actions)
    effect('Аргос','Аргос · усиление ульты',o.slotSeconds,8)
  }
  if(owned.has('Алая Роза')){
    const actions:Config['actions']=[]
    const start=o.slotSeconds
    row('red-rose',0,'Алая Роза · тактическая атака',start,actions,'tactical')
    row('red-rose',1,'Алая Роза · навык',start+1,actions,'skill')
    row('red-rose',2,'Алая Роза · Crimson Bloom',start+2,actions)
    row('red-rose',3,'Алая Роза · ульта',start+3,actions,'ultimate')
    rotations['Алая Роза']=rotation('Алая Роза',actions)
    effect('Алая Роза','Алая Роза · Crimson Bloom',start+2,20)
    effect('Алая Роза','Алая Роза · ульта',start+3,0,40)
  }
  const cynthia:Config['actions']=[]
  const start=o.slotSeconds*2
  row('cynthia-ii',0,'Синтия II · тактическая атака',start,cynthia,'tactical')
  row('cynthia-ii',1,'Синтия II · усиленный прыжок',start+1,cynthia)
  row('cynthia-ii',2,'Синтия II · ульта',start+2,cynthia,'ultimate')
  effect('Синтия II','Синтия II · Fluffy',start+1,12)
  if(o.sweetnessReady){
    row('cynthia-ii',3,'Синтия II · сладкая бомба',start+3,cynthia)
    effect('Синтия II','Синтия II · уязвимость от бомбы',start+3,15,0,0,40)
  }
  rotations['Синтия II']=rotation('Синтия II',cynthia)
  const cinderella=createCinderellaRotation(common,{
    basicLevel:o.level,ultimateLevel:o.level,start:o.slotSeconds*3,finish:o.slotSeconds*3+11.5,
    step:1.5,baseAtk:0,attackAlreadyBuffed:true,energyReady:true
  })
  rotations['Золушка']=rotation('Золушка',cinderella.actions.map(a=>({...a,atkFlat:0,baseAttackBonus:12})))
  const teamEffects=[...(p.teamEffects??[]).filter(e=>e.preset!==partyPreset),...effects]
  const result={...p,gear,rotations,teamEffects}
  if(!profileSchema.safeParse(result).success)throw Error('Не удалось сохранить план. Проверь ограничения профиля.')
  return {gear,rotations,teamEffects}
}

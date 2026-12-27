import {z} from 'zod'
import values from './cinderellaValues.json'
import type {Config,TeamEffect} from './model'

export const cinderellaOptions=z.object({
  basicLevel:z.number().int().min(1).max(10),
  ultimateLevel:z.number().int().min(1).max(10),
  start:z.number().nonnegative(),
  finish:z.number().positive(),
  step:z.number().min(0.1).max(3),
  baseAtk:z.number().nonnegative().max(1e7),
  attackAlreadyBuffed:z.boolean(),
  energyReady:z.boolean()
})
export type CinderellaOptions=z.infer<typeof cinderellaOptions>
const round=(number:number)=>Math.round(number*1000)/1000

// SilverPalace.life skill tables, levels 1–10. Timing is supplied by the user.
export function createCinderellaRotation(config:Config,input:CinderellaOptions):Config{
  const parsed=cinderellaOptions.safeParse(input)
  if(!parsed.success)throw Error('Проверь уровни навыков, время и базовую атаку.')
  const options=parsed.data
  if(config.combat?.game!=='silver')throw Error('Включи формулы Silver Palace в условиях расчёта.')
  if(!options.energyReady)throw Error('Для этого окна нужна заряженная ульта Золушки.')
  if(!options.attackAlreadyBuffed&&options.baseAtk<=0)throw Error('Укажи базовую атаку или подтверди, что усиление атаки уже учтено.')
  const chargedTime=round(options.start+1+4*options.step)
  if(options.finish<=chargedTime)throw Error('Завершение ульты должно быть позже четырёх атак и усиленного удара.')
  if(options.finish>options.start+12)throw Error('Закалка длится 12 секунд.')
  if(options.finish>=config.seconds)throw Error('Конец окна должен находиться внутри общей ротации.')
  const actions:Config['actions']=[]
  const atkFlat=options.attackAlreadyBuffed?0:options.baseAtk*0.12
  function add(key:keyof typeof values.levels,label:string,time:number,level:number,kind:'direct'|'dot'='direct'){
    const basic=key.startsWith('Quenched BA')
    for(const [index,part] of values.levels[key][level-1].entries()){
      actions.push({label:label+(index?' · часть '+(index+1):''),time:round(time),cd:0,
        ratio:part.ratio,hits:part.hits,buff:0,scale:'atk',kind,atkFlat,...basic?{attackType:'basic' as const,...index===0?{trigger:'basic' as const}:{}}:{}})
    }
  }
  const basicKeys=['Quenched BA1 DMG','Quenched BA2 DMG','Quenched BA3 DMG','Quenched BA4 DMG'] as const
  basicKeys.forEach((key,index)=>add(key,'Закалка · атака '+(index+1),options.start+1+index*options.step,options.basicLevel))
  add('Enhanced Charged Attack DMG','Усиленная заряженная атака',chargedTime,options.basicLevel)
  // Ending Quenched removes its burn. No extra direct hit is added on activation.
  for(let tick=1;options.start+tick<options.finish;tick++){
    add('Burn DMG/s','Горение закалки · '+tick,options.start+tick,options.ultimateLevel,'dot')
  }
  add('All to Ashes DMG','Всё в пепел',options.finish,options.ultimateLevel)
  return {...config,actions:actions.sort((a,b)=>a.time-b.time)}
}

export function redRoseWindow(start:number,target='Золушка'):TeamEffect[]{
  return [{label:'Алая Роза · Crimson Bloom и ульта',source:'Алая Роза',target,
    start,end:start+50,bonus:20,crit:40,chance:0,penetration:0,ignore:0}]
}

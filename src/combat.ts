import {z} from 'zod'
import type {Gear,Config} from './model'

const pct=z.number().min(0).max(1000).default(0)
export const combatSchema=z.object({
  game:z.enum(['nte','silver']),level:z.number().int().min(1).max(999).default(80),
  enemyLevel:z.number().int().min(1).max(999).default(80),enemyDef:z.number().min(0).max(1e7).default(1000),
  defRate:z.number().min(0).max(10).default(1),ignore:pct,shred:pct,penetration:pct,
  deepening:pct,finalBonus:pct,nonBreak:pct,nonBreakCoef:pct,stunned:z.boolean().default(false),
  vulnerability:pct,defLoss:z.number().min(1).max(10).default(1),cycle:z.number().min(0).max(1e7).default(0),
  resonanceChance:pct,resonanceCrit:pct,resonanceResist:pct,resonancePen:pct,
  resonanceLevel:z.number().min(0).max(100).default(1),
  healing:pct,shield:pct
})
export type Combat=z.infer<typeof combatSchema>
export const actionKinds={direct:'Прямой урон',dot:'Периодический урон',mental:'Ментальный урон',follow:'Преследование',blossom:'Цветение',scorch:'Горение',nova:'Нова',resonance:'Резонанс',heal:'Лечение',shield:'Щит'} as const
export type Kind=keyof typeof actionKinds
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const trunc=(v:number)=>Math.trunc((v+1e-10)*10000)/10000
export const combatDefaults=(game:'nte'|'silver')=>combatSchema.parse({game,resonanceResist:game==='silver'?50:0})

// SP mechanics v4.0, parts 02 and 03. Integer resonance rolls include both endpoints.
export function resonanceDistribution(chance:number,crit:number){
  const p=clamp(chance/100),q=(Math.floor(p*10000)+1)/10001,t=Math.max(0,crit/100)
  const anchors=[[10000,0,0,0,0],[2000,6500,1000,500,0],[0,2000,6500,1000,500]]
  const left=t<1?0:1,u=t<2?t-left:t-Math.floor(t),offset=t<2?0:Math.floor(t-1)
  let end=-1
  const out=[{multiplier:1,probability:1-q}]
  anchors[left].forEach((a,k)=>{
    const weight=Math.round((1-u)*a+u*anchors[left+1][k])
    const next=k===4?10000:Math.min(10000,end+weight+(k===0?1:0))
    out.push({multiplier:1+offset+k,probability:q*Math.max(0,next-end)/10001})
    end=next
  })
  return out
}
export function calculateHit(g:Gear,a:Config['actions'][number],c:Config){
  const m=c.combat!,kind=a.kind??'direct',stat=a.scale??'atk'
  const value=g[stat]??0,flat=a.flat??0,level=m.level
  const cycle=['blossom','scorch','nova'].includes(kind),utility=kind==='heal'||kind==='shield'
  const missing=stat!=='atk'&&g[stat]===undefined&&!cycle
  if(missing)return {normal:0,critical:0,average:0,warning:'У комплекта не указан '+stat.toUpperCase()}
  if(cycle&&m.game!=='nte'||kind==='resonance'&&m.game!=='silver'||kind==='mental'&&m.game!=='nte')return {normal:0,critical:0,average:0,warning:'Тип действия не поддерживается этой игрой'}
  const ratio=a.ratio/100
  let base=value*ratio+flat
  if(utility){
    const amount=base*(1+(kind==='heal'?m.healing:m.shield)/100)*a.hits
    return {normal:amount,critical:amount,average:amount,warning:''}
  }
  if(cycle){
    const bases={blossom:9000,scorch:2700,nova:45000}
    if(level!==80&&!(a.flat&&a.flat>0))return {normal:0,critical:0,average:0,warning:'Для реакции ниже ур. 80 укажи базовый урон в поле «Фиксированная часть»'}
    base=(a.flat||bases[kind as keyof typeof bases])*ratio*(1+m.cycle/600)
  }
  let defense=1
  if(!['mental','nova','resonance'].includes(kind)&&!(m.game==='silver'&&kind==='dot')){
    if(m.game==='nte')defense=(level+100)/((level+100)+(m.enemyLevel+100)*m.defRate*(1-clamp(m.shred/100))*(1-clamp(m.ignore/100)))
    else defense=trunc((10*level+200)/(10*level+200+trunc(m.enemyDef*(1-clamp(m.ignore/100)))))
  }
  const res=(c.resist-m.penetration)/100
  const resistance=m.game==='nte'&&res<0?1-res/(1-res):Math.max(0,1-res)
  if(m.game==='silver'&&!['resonance','dot'].includes(kind))base=value*ratio*defense+flat
  else base*=defense
  if(kind==='resonance')base=(value*m.resonanceLevel*ratio+flat)*Math.max(0,1+Math.round((m.resonancePen-m.resonanceResist)*50)/10000)
  base*=resistance*(cycle?1:1+(g.bonus+a.buff)/100)*(1+m.deepening/100)
  if(m.stunned)base*=(1+m.vulnerability/100)*(kind==='follow'&&m.game==='silver'?m.defLoss:1)
  const unbroken=m.game==='silver'&&!m.stunned&&!['dot','resonance'].includes(kind)?trunc(m.nonBreak*m.nonBreakCoef/10000):0
  const chance=kind==='scorch'||m.game==='nte'&&kind==='dot'?0.5:kind==='blossom'||kind==='nova'||m.game==='silver'&&kind==='dot'?0:clamp(g.chance/100)
  const final=m.game==='silver'&&kind==='dot'?1:1+m.finalBonus/100
  const finish=(x:number)=>m.game==='silver'&&kind!=='dot'?(x<=0?0:Math.ceil(Math.min(9e8,x))):x
  const normal=finish(base*(1+unbroken)*final),critical=chance===0?normal:finish(base*(1+g.crit/100+unbroken)*final)
  const average=kind==='resonance'?resonanceDistribution(m.resonanceChance,m.resonanceCrit).reduce((s,r)=>s+finish(base*r.multiplier*final)*r.probability,0):normal*(1-chance)+critical*chance
  return {normal:normal*a.hits,critical:critical*a.hits,average:average*a.hits,warning:''}
}

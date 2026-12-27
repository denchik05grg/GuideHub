import type {Game} from './catalog'

export type EventKind='skill'|'ultimate'|'tactical'|'basic'|'damage'|'heal'|'shield'|'receiveShield'|'hurt'|'hpSpent'
export type EffectEvent={time:number;kind:EventKind;element?:string}
export type Snapshot={time:number;events:EffectEvent[];boss:boolean;shielded:boolean;broken:boolean;hp:number;enemyHp:number}
export type EffectStats={attack?:number;health?:number;defense?:number;chance?:number;crit?:number;bonus?:number;charge?:number;ignore?:number;penetration?:number}
type Stat=keyof EffectStats
type Condition='boss'|'shielded'|'broken'|'highHp'|'lowHp'|'enemyLowHp'
type Rule={stat:Stat;values:number[];element?:string;triggerElement?:string;kinds?:string[];event?:EventKind[];duration?:number;max?:number;icd?:number;refresh?:boolean;fullOn?:EventKind;decay?:number;window?:EventKind;windowDuration?:number;pair?:[EventKind,EventKind];condition?:Condition;minimum?:number;once?:boolean;critAbove?:number;chargeAtLeast?:number}
type Model={game:Game;source:string;rules:Rule[];partial?:string;identity?:string}
export type EffectContext=Snapshot&{element:string;kind:string;chance?:number;charge?:number}
const arcSource='https://www.prydwen.gg/neverness-to-everness/arcs/'
const motiveSource=(slug:string)=>'https://silverpalacetracker.com/en/wiki/motives/'+slug+'-mystery'
const nte=(rules:Rule[],partial?:string):Model=>({game:'nte',source:arcSource,rules,partial})
const silver=(slug:string,identity:string,rules:Rule[]):Model=>({game:'silver',source:motiveSource(slug),identity,rules})
const rule=(stat:Stat,values:number[],extra:Omit<Rule,'stat'|'values'>={}):Rule=>({stat,values,...extra})
const sp=(value:number)=>[value,value*1.25,value*1.5,value*1.75,value*2]

// Numeric mechanics checked against the linked sources on 2026-12-26.
// Unlisted or out-of-scope effects remain explicitly incomplete in the interface.
export const weaponEffects:Record<string,Model>={
  'Blushing Mirage':nte([rule('attack',[20,23,26,29,32]),rule('bonus',[32,36.8,41.6,46.4,51.2],{element:'Cosmos',event:['ultimate'],duration:20}),rule('ignore',[12,13.8,15.6,17.4,19.2],{event:['ultimate'],duration:20})]),
  'Day Off':nte([rule('attack',[30,35,40,45,50])],'Восстановление энергии Arc: Eclipse вне модели прямого удара.'),
  'Dotted Horizon':nte([rule('crit',[32,40,48,56,64])],'Урон призывов и их усиления пока не рассчитываются.'),
  'Ready-Ready':nte([rule('attack',[15,18.8,22.5,26.2,30]),rule('bonus',[15,18.8,22.5,26.2,30],{kinds:['basic'],event:['skill','ultimate'],duration:15,max:2}),rule('bonus',[10,12.5,15,17.5,20],{condition:'boss',pair:['skill','ultimate'],duration:10})]),
  'Crime and Punishment':nte([rule('bonus',[20,25,30,35,40],{element:'Psyche'}),rule('crit',[48,60,72,84,96],{event:['ultimate'],duration:15})],'Интенсивность цикла и усиление других союзников вне личного прямого урона.'),
  'Camellia Society':nte([rule('crit',[12,14,16,18,20],{event:['hpSpent'],duration:5,max:4})],'Дополнительные атаки Arc: Silent Garden не включены.'),
  'Clear Skies':nte([rule('bonus',[20,23.8,27.5,31.2,35],{element:'Anima',kinds:['skill','ultimate']})]),
  'Cosmos Daze, Wild Reverie':nte([rule('bonus',[18,21,24,27,30],{event:['tactical'],duration:10,icd:20})]),
  'Song of the Whale':nte([rule('attack',[12,14,16,18,20]),rule('bonus',[12,14,16,18,20],{condition:'broken'})],'Восстановление здоровья не относится к личному урону.'),
  'Stellar Veil':nte([rule('bonus',[12,14.5,17,19.5,21],{element:'Psyche'}),rule('crit',[2,2.4,2.8,3.2,3.6],{triggerElement:'Psyche',event:['damage'],duration:5,max:10,icd:.1})]),
  "The Fools' Spring":nte([rule('attack',[18,21,24,27,30],{condition:'shielded'})]),
  'The Forgotten':nte([rule('attack',[20,24,28,32,36],{condition:'highHp'}),rule('defense',[20,24,28,32,36],{condition:'lowHp'})]),
  'Umbrella':nte([rule('health',[10,12,14,16,18])],'Усиление щита не входит в рейтинг прямого урона.'),
  'Us.':nte([rule('bonus',[12,13,14,15,16],{kinds:['basic']})]),
  '"Real Music"':nte([rule('bonus',[12,13,14,15,16],{kinds:['skill']})]),
  "Hethereau's Keeper":nte([rule('attack',[15,17.5,20,22.5,25]),rule('bonus',[15,17.5,20,22.5,25],{condition:'boss'})],'Атаки Officer Whisker не включены.'),
  'Voice of the Voyager':nte([rule('attack',[24,30,36,42,48]),rule('crit',[66,82.5,99,115.5,132],{kinds:['tactical']})],'Критический урон ульты от попаданий навыка поддержки требует отдельного учёта попаданий.'),
  'The Burning Stone Mystery':silver('burning-stone','Outlaw',[
    rule('chance',sp(24)),rule('bonus',sp(2.4),{element:'Ignis',event:['basic'],duration:6,max:10,refresh:true,fullOn:'ultimate'}),
    rule('crit',sp(33.6),{event:['basic'],duration:6,max:10,refresh:true,fullOn:'ultimate',minimum:10,once:true})]),
  'The Little Red Riding Hood Mystery':silver('little-red-riding-hood','Outlaw',[rule('attack',sp(14)),rule('attack',sp(2),{event:['damage'],duration:16,max:8,window:'ultimate',windowDuration:16})]),
  'The Doppelganger Mystery':silver('doppelganger','Hero',[rule('attack',sp(16)),rule('bonus',sp(10),{element:'Gravitas',event:['tactical'],duration:16}),rule('bonus',sp(5),{event:['skill'],duration:8,max:4})]),
  'The Peter Pan Mystery':silver('peter-pan','Hero',[rule('attack',sp(14)),rule('bonus',sp(6),{kinds:['skill'],fullOn:'tactical',duration:16,max:4,decay:4})]),
  'The Cinderella Mystery':silver('cinderella','Guardian',[rule('attack',sp(14)),rule('bonus',sp(20),{condition:'enemyLowHp'})]),
  'The Chivalry Mystery':silver('chivalry','Guardian',[rule('health',sp(16)),rule('attack',sp(5),{event:['shield'],duration:50}),rule('charge',sp(5),{event:['shield'],duration:50})]),
  'The Daydream Mystery':silver('daydream','Witness',[rule('charge',sp(30)),rule('attack',sp(10),{event:['tactical'],duration:16}),rule('attack',sp(10),{event:['ultimate'],duration:50})]),
  'The Entwined Fates Mystery':silver('entwined-fates','Guardian',[rule('attack',sp(14)),rule('bonus',sp(18),{event:['tactical'],duration:20})]),
}

export function preparation(preset:'none'|'skill'|'burst'):EffectEvent[]{
  if(preset==='none')return []
  if(preset==='skill')return [{kind:'skill',time:1},{kind:'damage',time:1.1}]
  return [{kind:'tactical',time:0},{kind:'skill',time:1},{kind:'damage',time:1.1},{kind:'ultimate',time:2},{kind:'damage',time:2.1},
    ...Array.from({length:8},(_,i):EffectEvent[]=>[{kind:'basic',time:3+i},{kind:'damage',time:3.1+i}]).flat()]
}
export const snapshotDefaults:Snapshot={time:5,events:preparation('burst'),boss:false,shielded:false,broken:false,hp:100,enemyHp:100}

export function effectStacks(r:Rule,c:EffectContext){
  if(r.element&&r.element!==c.element||r.kinds&&!r.kinds.includes(c.kind))return 0
  if(r.critAbove!==undefined&&(c.chance??0)<=r.critAbove||r.chargeAtLeast!==undefined&&(c.charge??0)<r.chargeAtLeast)return 0
  if(r.condition&&!({boss:c.boss,shielded:c.shielded,broken:c.broken,highHp:c.hp>50,lowHp:c.hp<50,enemyLowHp:c.enemyHp<50})[r.condition])return 0
  const past=c.events.filter(e=>Number.isFinite(e.time)&&e.time>=0&&e.time<=c.time).sort((a,b)=>a.time-b.time)
  if(r.pair){
    const relevant=past.filter(e=>r.pair!.includes(e.kind))
    let last=-Infinity
    for(let i=0;i<relevant.length;i++)for(let j=0;j<i;j++)if(relevant[i].kind!==relevant[j].kind&&relevant[i].time-relevant[j].time<=15)last=relevant[i].time
    return c.time-last<(r.duration??Infinity)?1:0
  }
  if(!r.event&&!r.fullOn)return 1
  let windowStart=-Infinity
  if(r.window){
    const window=past.filter(e=>e.kind===r.window).at(-1)
    if(!window||c.time-window.time>=(r.windowDuration??Infinity))return 0
    windowStart=window.time
  }
  const triggers=past.filter(e=>e.time>=windowStart&&(r.event?.includes(e.kind)||e.kind===r.fullOn)&&(!r.triggerElement||e.kind!=='damage'||(e.element??c.element)===r.triggerElement))
  let last=-Infinity,count=0,proc=-Infinity
  const times:number[]=[]
  for(const event of triggers){
    const full=event.kind===r.fullOn
    if(!full&&event.time-proc<(r.icd??0))continue
    if(event.time-last>=(r.duration??Infinity))count=0
    const grant=full?(r.max??1):1
    count=Math.min(r.max??1,count+grant)
    for(let i=0;i<grant;i++)times.push(event.time)
    last=event.time;proc=event.time
  }
  if(r.decay)count=Math.max(0,(r.max??1)-Math.floor((c.time-last)/r.decay))
  else if(!r.refresh)count=Math.min(r.max??1,times.filter(time=>c.time-time<(r.duration??Infinity)).length)
  if(c.time-last>=(r.duration??Infinity))count=0
  if(count<(r.minimum??0))return 0
  return r.once?Number(count>0):count
}
export function resolveRules(rules:Rule[],context:EffectContext,rank=1){
  const stats:EffectStats={}
  const details:{stat:Stat;value:number;stacks:number;active:boolean}[]=[]
  const tier=Math.max(0,Math.min(4,Math.trunc(rank)-1))
  for(const r of rules){
    const stacks=effectStacks(r,context),value=(r.values[tier]??r.values[0])*stacks
    stats[r.stat]=(stats[r.stat]??0)+value
    details.push({stat:r.stat,value,stacks,active:stacks>0})
  }
  return {stats,details}
}
export function resolveWeapon(title:string,context:EffectContext,rank=1,identity?:string){
  const model=weaponEffects[title]
  const compatible=!model?.identity||model.identity===identity
  return {known:!!model,compatible,source:model?.source,partial:model?.partial,
    ...resolveRules(model&&compatible?model.rules:[],context,rank)}
}

const timedSets:Record<string,Rule[]>={
  'Shadow Creed':[rule('attack',[25],{event:['skill'],duration:20})],
  'Lost Radiance':[rule('ignore',[25],{event:['ultimate'],duration:20})],
  'Speedy Hedgehog':[rule('attack',[15],{event:['ultimate'],duration:20})],
  'Crimson: Twin Butterflies':[rule('attack',[6],{element:'Incantation',event:['damage'],duration:10,max:6})],
  'Fireflies and the Forest':[rule('crit',[8],{element:'Anima',event:['damage'],duration:10,max:7})],
  'Quiet Manor':[rule('bonus',[12],{element:'Mental',event:['basic'],duration:6,max:3})],
  'Tiny Big Adventure':[rule('health',[4],{event:['hurt'],duration:10,max:10,fullOn:'ultimate'})],
  'Embers and Flame':[rule('crit',[48],{event:['ultimate'],duration:20})],
  "Queen's Divine Right":[rule('bonus',[15],{kinds:['skill'],event:['tactical'],duration:16}),rule('bonus',[12],{critAbove:50,event:['tactical'],duration:16})],
  'Hippocratic Oath':[rule('attack',[7],{event:['heal'],duration:50}),rule('charge',[7],{event:['ultimate'],duration:50})],
  "Retainer's Code":[rule('charge',[10.5],{event:['tactical'],duration:50}),rule('attack',[7],{event:['receiveShield'],duration:50,window:'tactical',windowDuration:50})],
  'Born With a Silver Spoon':[rule('charge',[18]),rule('attack',[12],{event:['ultimate'],duration:50})],
  'The Pre-Argent Light':[rule('crit',[20.2],{event:['tactical'],duration:50,chargeAtLeast:125})],
  'The Hunter and the Hunted':[rule('attack',[12],{chargeAtLeast:150})],
}
export function resolveSet(title:string,c:EffectContext,reaction=false){
  const result=resolveRules(timedSets[title]??[],c)
  if(title==="Devil's Blood: Curse")result.stats.bonus=reaction?36:18
  if(title==='Diabolos'&&c.element==='Chaos')result.stats.penetration=reaction?24:12
  if(title==='Street Boxer')result.stats.chance=14
  return result
}

// Bonuses sent to another party member. Self bonuses already resolved above are
// deliberately excluded; Seance is an exception because its self part is not there.
export function resolveAllyEffects(weapon:string,set:string,c:EffectContext,rank:number,identity:string|undefined,recipientElement:string,self:boolean){
  const result:EffectStats&{resonanceCrit?:number}={}
  const addRules=(rules:Rule[],tier=1)=>{
    for(const [key,value] of Object.entries(resolveRules(rules,c,tier).stats))result[key as keyof EffectStats]=(result[key as keyof EffectStats]??0)+value
  }
  if(!self){
    if(set==='Speedy Hedgehog')addRules([rule('attack',[15],{event:['ultimate'],duration:20})])
    if(set==='Born With a Silver Spoon')addRules([rule('attack',[12],{event:['ultimate'],duration:50})])
    if(set==='Hippocratic Oath')addRules([rule('attack',[7],{event:['heal'],duration:50})])
    if(set==="Retainer's Code")addRules([rule('attack',[7],{event:['receiveShield'],duration:50,window:'tactical',windowDuration:50})])
    if(set==='The Pre-Argent Light')addRules([rule('crit',[20.2],{event:['tactical'],duration:50,chargeAtLeast:125})])
    if(set==='Flora and Fate'&&c.element==='Ignis'&&recipientElement==='Ignis')addRules([rule('attack',[12],{triggerElement:'Ignis',event:['damage'],duration:50})])
    if(weapon==='Crime and Punishment')addRules([rule('crit',[16,20,24,28,32],{event:['ultimate'],duration:15})],rank)
    if(weapon==='The Daydream Mystery'&&identity==='Witness')addRules([rule('attack',sp(10),{event:['ultimate'],duration:50})],rank)
    if(weapon==='The Chivalry Mystery'&&identity==='Guardian')addRules([rule('attack',sp(5),{event:['shield'],duration:50})],rank)
  }
  if(set==='Séance Whispers'&&(c.charge??0)>=125&&effectStacks(rule('crit',[1],{event:['tactical'],duration:50}),c))result.resonanceCrit=20.2
  return result
}

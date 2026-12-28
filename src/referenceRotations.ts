import type {Game,Guide} from './catalog'
import {copy,type Copy} from './endgameData'

type Step={hero:string;action:Copy}
export type RotationRecipe={id:string;game:Game;main:string;members?:string[];title:Copy;condition:Copy;steps:Step[];limits:Copy;sources:{title:string;url:string}[]}
// Source order only. No invented cast durations, reaction counts or per-hit timings.
export const referenceRotations:RotationRecipe[]=[{
  id:'cinderella-core',game:'silver',main:'cinderella',title:copy('Золушка · основная комбинация','Cinderella · core combo'),
  condition:copy('P0. Начни с 80 ед. Пламени мести. Подготовка напарников зависит от состава.','P0. Start with 80 Vengeful Flame. Ally preparation depends on the party.'),
  steps:[
    {hero:'cinderella',action:copy('Удерживай навык: 20 выстрелов накапливают 60 ед. перегрева.','Hold Skill: 20 shots build 60 Overheat.')},
    {hero:'allies',action:copy('Пока идёт обстрел, переключись на напарников и активируй усиления.','During the barrage, switch to allies and prepare buffs.')},
    {hero:'cinderella',action:copy('Вернись тактической атакой и используй ульту.','Return with Tactical Assault, then use Ultimate.')},
    {hero:'cinderella',action:copy('Примени навык в закалке при полном запасе пепла.','Use Quenched Skill with full Blazing Ash.')},
    {hero:'cinderella',action:copy('Удары 1–3: перегрев до 120. Удержи атаку.','Basic hits 1–3: reach 120 Overheat, then hold Basic Attack.')},
    {hero:'cinderella',action:copy('Полная серия из 4 ударов, затем ещё одна усиленная заряженная атака.','Full four-hit combo, then another Enhanced Charged Attack.')},
    {hero:'cinderella',action:copy('Заверши окно колесницей, снова начни обстрел и переключись.','Finish with the chariot, restart the barrage and swap out.')},
  ],
  limits:copy('Нет точных времён попаданий, числа тиков и полного вклада напарников. Порядок подтверждён, полный DPS ещё недоступен.','Exact hit timings, tick counts and complete ally contributions are missing. The order is sourced; full DPS is not available.'),
  sources:[{title:'GachaOwl · Rotation',url:'https://gachaowl.com/games/silver-palace/guides/cinderella/'},{title:'Tooltip.GG · Skill multipliers',url:'https://tooltip.gg/silver-palace/characters/cinderella/'}],
},{
  id:'lacrimosa-quickswap',game:'nte',main:'lacrimosa',members:['lacrimosa','haniel','sakiri','daffodill'],title:copy('Лакримоса · быстрая смена','Lacrimosa · Quickswap'),
  condition:copy('Вариант с Ханиэль. Если ульты поддержки не готовы, повторяй короткую связку.','Haniel variant. Repeat the short sub-loop while support Ultimates recharge.'),
  steps:[
    {hero:'haniel',action:copy('Навык → ульта: подготовь усиление атаки.','Skill → Ultimate: prepare the ATK buff.')},
    {hero:'sakiri',action:copy('Ульта → навык.','Ultimate → Skill.')},
    {hero:'daffodill',action:copy('Ульта → навык; прерви анимацию переключением.','Ultimate → Skill; swap-cancel the animation.')},
    {hero:'lacrimosa',action:copy('Навык превращения; переключись на Сакири во время анимации.','Transformation Skill; swap-cancel into Sakiri.')},
    {hero:'sakiri',action:copy('Вызови Горение и вернись к Лакримосе.','Trigger Scorch, then return to Lacrimosa.')},
    {hero:'lacrimosa',action:copy('Базовые атаки 1–5; на пятом ударе переключись на Даффодилл.','Basic hits 1–5; swap to Daffodill during hit five.')},
    {hero:'daffodill',action:copy('Усиленная базовая атака → Лакримоса.','Enhanced Basic Attack → Lacrimosa.')},
    {hero:'lacrimosa',action:copy('Навык → пятый базовый удар → Даффодилл.','Skill → basic hit five → Daffodill.')},
    {hero:'daffodill',action:copy('Вторая усиленная атака → Ханиэль; повтори цикл.','Second enhanced attack → Haniel; repeat the cycle.')},
  ],
  limits:copy('Пока не подтверждены точные времена, полный набор коэффициентов и события реакций. Шаблон не переносится на вариант с Дзанкоу и Блэкбёрд.','Exact timings, the full coefficient set and reaction events are unverified. This template does not apply to the Zankou/Blackbird variant.'),
  sources:[{title:'Prydwen · Lacrimosa Quickswap',url:'https://www.prydwen.gg/neverness-to-everness/characters/lacrimosa'}],
},{
  id:'shinku-charge',game:'nte',main:'shinku',members:['shinku','zero','hathor','iroi'],title:copy('Синку · первый цикл Заряда','Shinku · first Charge cycle'),
  condition:copy('Для Зеро, Хатора и Ирои. Следующие циклы имеют другую подготовку; первый нельзя повторять вслепую.','For Zero, Hathor and Iroi. Later cycles use a different setup; do not repeat the opener blindly.'),
  steps:[
    {hero:'shinku',action:copy('Начни навыком с готовой пассивкой.','Open with Skill and a prepared passive.')},
    {hero:'zero',action:copy('Навык → Синку: сохрани готовый цикл.','Skill → Shinku: preserve the ready Cycle.')},
    {hero:'iroi',action:copy('Ульта → навык.','Ultimate → Skill.')},
    {hero:'hathor',action:copy('Удержание навыка → ульта → три нажатия навыка.','Hold Skill → Ultimate → three Skill uses.')},
    {hero:'zero',action:copy('Переключись на Зеро, затем на Хатора для Реморы.','Switch to Zero, then Hathor to trigger Remora.')},
    {hero:'zero',action:copy('Ульта → навык → Ирои для Цветения.','Ultimate → Skill → Iroi for Blossom.')},
    {hero:'shinku',action:copy('Навык → ульта. Останься на поле.','Skill → Ultimate. Stay on field.')},
    {hero:'shinku',action:copy('Атаки и контратаки после уклонений; усиленный навык по готовности.','Basic attacks and dodge counters; enhanced Skill when ready.')},
    {hero:'shinku',action:copy('Используй подсвеченную ульту для завершающего удара.','Use the flashing Ultimate for the finisher.')},
  ],
  limits:copy('Точное число усиленных атак зависит от исполнения. Времена попаданий и реакции пока не подтверждены для DPS. Не применять к варианту с Элимс.','Enhanced attack count depends on execution. Hit timings and reactions are unverified for DPS. Do not apply to the Elyms variant.'),
  sources:[{title:'Mobalytics · Shinku Charge',url:'https://mobalytics.gg/neverness-to-everness/teams/shinku-charge-team-blossom-remora'}],
}]

const slug=(hero:Guide)=>hero.esper?.slug??hero.detective?.slug
export function referenceRotation(game:Game,members:Guide[],mode:string){
  if(mode==='hotel'||members.length!==4||new Set(members.map(slug)).size!==4)return undefined
  const ids=members.map(slug)
  return referenceRotations.find(recipe=>recipe.game===game&&recipe.main===ids[0]&&(!recipe.members||recipe.members.length===ids.length&&recipe.members.every(id=>ids.includes(id))))
}
// Tooltip.GG level-1 values. A part is a per-hit coefficient and hit count, not a cast total.
export const cinderellaHitGroups=[
  {id:'barrage',label:copy('Полный обстрел','Full barrage'),parts:[{ratio:11.55,hits:20},{ratio:30.41,hits:1}]},
  {id:'tactical',label:copy('Тактическая атака','Tactical Assault'),parts:[{ratio:94.44,hits:2}]},
  {id:'quenched-skill',label:copy('Навык в закалке','Quenched Skill'),parts:[{ratio:28.24,hits:4},{ratio:11.87,hits:9}]},
  {id:'quenched-basic-1',label:copy('Закалка · базовый удар 1','Quenched · Basic 1'),parts:[{ratio:10.91,hits:4}]},
  {id:'quenched-basic-2',label:copy('Закалка · базовый удар 2','Quenched · Basic 2'),parts:[{ratio:8.18,hits:7}]},
  {id:'quenched-basic-3',label:copy('Закалка · базовый удар 3','Quenched · Basic 3'),parts:[{ratio:15.27,hits:5}]},
  {id:'quenched-basic-4',label:copy('Закалка · базовый удар 4','Quenched · Basic 4'),parts:[{ratio:21.86,hits:7}]},
  {id:'enhanced-charged',label:copy('Усиленная заряженная атака','Enhanced Charged Attack'),parts:[{ratio:104.17,hits:2}]},
  {id:'chariot',label:copy('Колесница · завершение','Chariot · finisher'),parts:[{ratio:2.23,hits:9},{ratio:91.45,hits:1}]},
] as const
export function hitGroupMultiplier(parts:readonly {ratio:number;hits:number}[]){
  if(!parts.length||parts.some(part=>!Number.isFinite(part.ratio)||part.ratio<0||!Number.isSafeInteger(part.hits)||part.hits<1))throw new Error('Invalid reference hit group')
  return Math.round(parts.reduce((sum,part)=>sum+part.ratio*part.hits,0)*100)/100
}

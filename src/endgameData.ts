import {catalog,type Game} from './catalog'

export type Copy={ru:string;en:string}
export const copy=(ru:string,en:string):Copy=>({ru,en})
type Source={title:string;url:string}
type Party={label:Copy;heroes:[string,string,string,string];tip?:Copy}
type Recommendation={id:string;title:Copy;note:Copy;parties:Party[]}
export type EndgameMode={
  id:string;game:Game;title:Copy;scope:Copy;checked:string;startsAt?:string;endsAt?:string;reviewDays:number
  period:Copy;rules:Copy[];caveat:Copy;sources:Source[];recommendations:Recommendation[]
}
// Manually curated examples. Each package is a pair of disjoint parties or one Hotel run.
// Dates belong to the cited region; ordinary calculator DPS is not a seasonal benchmark.
export const endgameModes:EndgameMode[]=[{
  id:'thought',game:'silver',title:copy('Мыслительный эксперимент','Thought Experiment'),
  scope:copy('Глобальный сервер · Азия (UTC+8)','Global · Asia (UTC+8)'),checked:'2026-12-28',
  startsAt:'2026-12-13T20:00:00Z',endsAt:'2027-01-10T20:00:00Z',reviewDays:14,
  period:copy('Мозговой штурм · до 11 января, 03:59 UTC+8','Brainstorm · through January 11, 03:59 UTC+8'),
  rules:[copy('Первая половина: тактическое вступление усиливает вошедшего героя на 100% на 20 с.','First half: Tactical Assault grants its user +100% damage for 20s.'),
    copy('Вторая половина: крит снижает сопротивление Игнис врагов на 45% на 20 с.','Second half: a critical hit reduces enemy Ignis RES by 45% for 20s.')],
  caveat:copy('Составы из записанных прохождений; условия сборок различаются. Это не рейтинг DPS.','Recorded clear teams with different builds, not a DPS ranking.'),
  sources:[{title:'Silver Palace Meta · Thought Experiment',url:'https://www.silverpalacemeta.com/guides/thought-experiment-teams'},
    {title:'All Things How · Asia',url:'https://allthings.how/silver-palace-thought-experiment/'}],
  recommendations:[{
    id:'brainstorm-4-6',title:copy('Мозговой штурм · залы 4–6','Brainstorm · rooms 4–6'),
    note:copy('Золушка играет во второй половине под снижение сопротивления Игнис.','Cinderella takes the second half to benefit from the Ignis RES reduction.'),
    parties:[{label:copy('Первая половина','First half'),heroes:['detective','tinsley','susan','gratia']},
      {label:copy('Вторая половина','Second half'),heroes:['cinderella','captain-kaboom','cynthia-ii','firtho']}]
  },{
    id:'brainstorm-7',title:copy('Мозговой штурм · зал 7','Brainstorm · room 7'),
    note:copy('Альтернативная пара для последнего зала. Герои между половинами не повторяются.','An alternative pair for the final room, with no shared characters.'),
    parties:[{label:copy('Первая половина','First half'),heroes:['detective','gratia','susan','feys']},
      {label:copy('Вторая половина','Second half'),heroes:['cinderella','alf','cynthia-ii','firtho']}]
  }]
},{
  id:'hotel',game:'silver',title:copy('Отель Гильберта','Hilbert’s Hotel'),
  scope:copy('Правила крыльев · проверка источника 19.12.2026','Wing rules · source checked December 19, 2026'),checked:'2026-12-28',reviewDays:7,
  period:copy('Еженедельный режим · состав под выбранное крыло','Weekly mode · choose a wing'),
  rules:[copy('Сражается только первый герой. Остальные трое выполняют тактические атаки.','Only the first hero fights on field. The other three use Tactical Assaults.')],
  caveat:copy('Подбор по механикам, без замеров времени. Катализаторы и карты случайны; это не фиксированный сезонный рейтинг.','Mechanics-based picks without timed tests. Catalysts and cards are random; this is not a fixed seasonal ranking.'),
  sources:[{title:'Silver Palace Meta · Hilbert’s Hotel',url:'https://www.silverpalacemeta.com/hilberts-hotel'}],
  recommendations:[{
    id:'glory',title:copy('Крыло славы · Tiers of Glory','Tiers of Glory'),
    note:copy('Крыло ослабляет крит резонанса. Активный Аргос: катализаторы Flurry; Сьюзан собирает врагов.','Resonance CRIT is penalized. On-field Argos: draft Flurry; Susan groups enemies.'),
    parties:[{label:copy('Аргос · активный герой','Argos · on field'),heroes:['argos','susan','cinderella','gratia']}]
  },{
    id:'hardship',title:copy('Крыло испытаний · Tiers of Hardship','Tiers of Hardship'),
    note:copy('Лечение снижено на 40%. Грация даёт щит; Золушке нужны катализаторы Flurry.','Healing is reduced by 40%. Gratia supplies a shield; Cinderella wants Flurry Catalysts.'),
    parties:[{label:copy('Золушка · активный герой','Cinderella · on field'),heroes:['cinderella','argos','susan','gratia']}]
  },{
    id:'modernity',title:copy('Крыло современности · Tiers of Modernity','Tiers of Modernity'),
    note:copy('Защита врагов +50%, усилен резонанс. Аргос игнорирует защиту; Рексу нужны Flurry.','Enemy DEF +50%, Resonance is favored. Argos ignores DEF; Rex wants Flurry.'),
    parties:[{label:copy('Рекс · активный герой','Rex · on field'),heroes:['rex','argos','morgane','grimm']}]
  }]
},{
  id:'rails',game:'nte',title:copy('За пределами рельсов','Beyond the Rails'),
  scope:copy('Глобальный сервер · UTC','Global · UTC'),checked:'2026-12-28',reviewDays:14,
  startsAt:'2026-12-16T21:00:00Z',endsAt:'2026-12-30T21:00:00Z',
  period:copy('Heartforge Circle · до 30 декабря, 20:59 UTC','Heartforge Circle · through December 30, 20:59 UTC'),
  rules:[copy('Две половины, два разных отряда и общий таймер.','Two halves, two distinct parties and one shared timer.'),
    copy('С 30 декабря, 21:00 UTC: Muted Circle. На последней станции понадобятся три отряда с отдельными таймерами.','From December 30, 21:00 UTC: Muted Circle. Its final station needs three parties with separate timers.')],
  caveat:copy('Бонусы и враги Heartforge не подтверждены. Ниже — сильная пара для эндгейма, а не доказанный оптимум сезона. Порядок половин выбирай по сопротивлениям врагов.','Heartforge buffs and enemies are unverified. This is a strong general endgame pair, not a proven seasonal optimum. Assign halves according to enemy resistances.'),
  sources:[{title:'NTE Global · Heartforge',url:'https://bsky.app/profile/nte-global.bsky.social/post/3n4rrcz67522e'},
    {title:'GachaFans · Beyond the Rails',url:'https://gachafans.com/nte/guides/endgame-guide'},
    {title:'Prydwen · Team tiers',url:'https://www.prydwen.gg/neverness-to-everness/team-tier-list'},
    {title:'Mobalytics · Shinku Charge',url:'https://mobalytics.gg/neverness-to-everness/teams/shinku-charge-team-blossom-remora'},
    {title:'Prydwen · Lacrimosa Quickswap',url:'https://www.prydwen.gg/neverness-to-everness/characters/lacrimosa'}],
  recommendations:[{
    id:'charge-discord',title:copy('Заряд + быстрая смена','Charge + Quickswap'),
    note:copy('Два архетипа категории T0 у Prydwen на 27.12.2026. Восемь разных героев; места половин можно поменять.','Two archetypes rated T0 by Prydwen on December 27, 2026. Eight different characters; halves can be swapped.'),
    parties:[{label:copy('Заряд · Синку','Charge · Shinku'),heroes:['shinku','hathor','zero','iroi'],
      tip:copy('Подготовь цикл и усиления союзников, затем атакуй Синку в ульте.','Set up Cycles and ally buffs, then attack with Shinku during her Ultimate.')},
    {label:copy('Быстрая смена · Лакримоса','Quickswap · Lacrimosa'),heroes:['lacrimosa','sakiri','daffodill','haniel'],
      tip:copy('Ханиэль и Сакири усиливают атаку; Даффодилл помогает пробитию и Диссонансу.','Haniel and Sakiri buff ATK; Daffodill supports Break and Discord.')}]
  }]
}]

export function endgameHeroes(game:Game,slugs:readonly string[]){
  return slugs.map(slug=>{
    const hero=catalog[game].find(card=>card.hero&&(card.esper?.slug??card.detective?.slug)===slug)
    if(!hero)throw new Error('Unknown endgame hero: '+game+'/'+slug)
    return hero
  })
}
export function seasonStatus(mode:EndgameMode,now=Date.now()):'upcoming'|'expired'|'review'|'current'{
  if(mode.startsAt&&now<Date.parse(mode.startsAt))return 'upcoming'
  if(mode.endsAt&&now>=Date.parse(mode.endsAt))return 'expired'
  if(now>=Date.parse(mode.checked+'T00:00:00Z')+mode.reviewDays*86400000)return 'review'
  return 'current'
}

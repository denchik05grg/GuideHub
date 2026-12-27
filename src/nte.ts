// Срез на 24.12.2026. Свойства героя — Prydwen, варианты сборки — NTE Build.
// Английские имена предметов сохранены для поиска в игре.
export const version='1.6'
export const source='https://www.ntebuild.com/'
export const arcTypes={Plasma:'Плазма',Solid:'Твёрдый',Gas:'Газ',Liquid:'Жидкий',Condensate:'Гибридный'}
export type ArcType=keyof typeof arcTypes
export const weapons:Record<ArcType,string[]>={
  Plasma: ["Dotted Horizon","Drawn Blade","Fluff of Fortitude","Oraora!","Raging Flames","Ready-Ready","Song of the Whale","Stellar Veil","Us.","Voice of the Voyager"],
  Solid: ["Blow up the Crowd","Day Off","E8=Q#","Echoes on Hold","First Step to Success","Fluff of Fearlessness","Hethereau's Keeper","Marching Beyond Time","Reality Refuge","The Forgotten","The Rain That Shook the World","Time Bandit","Your Happiness is Priceless"],
  Liquid: ["\"Real Music\"","Call of the Twisted City","Clear Skies","Far Side of the Moon","Fluff of Fleetness","Mind Royale","Shiny Days","The Last Rose","The Wrong Gate","Youthful Fantasy"],
  Gas: ["Be Happy","Contemplative Cat","Cosmos Daze, Wild Reverie","Crime and Punishment","Failing You, Heavy in My Heart","Fluff of Finesse","Good Boy's Grand Adventure","Ravenous Blade","Tears Beneath the Mask","Watch Your Heads!"],
  Condensate: ["A Time Will Come","Blushing Mirage","Camellia Society","Dangerous Game","Eternal Waltz","Fluff of Ferocity","The Fools' Spring","The Good, The Bad, The Bitter","The Great Thief","Umbrella","What's Desired"],
}
// Справочные эффекты. В калькуляторе игрок уже указывает итоговые характеристики.
export const bonuses:Record<string,[string,string]>={
  'Lost Radiance':['Урон Cosmos +10%','После ульты на 20 с игнорируется 25% защиты цели. Повторный эффект не складывается.'],
  'Fireflies and the Forest':['Урон Anima +10%','Урон Anima по ближайшим целям даёт +8% крит. урона на 10 с. До 7 уровней.'],
  'Crimson: Twin Butterflies':['Урон Incantation +10%','Урон Incantation по врагам рядом даёт +6% атаки на 10 с. До 6 уровней.'],
  'Street Boxer':['Урон Lakshana +10%','Бонус к шансу крита. Значение при Remora и Stain стоит сверить в игре.'],
  "Thea's Night Tavern":['Здоровье +10%','Лечение +20%.'],
  'Quiet Manor':['Урон Mental +10%','Базовая атака даёт +12% урона Mental на 6 с. До 3 уровней.'],
  "Kingdom's Guard":['Защита +15%','Щиты +20%.'],
  'Shadow Creed':['Атака +10%','После навыка атака повышается на 25% на 20 с.'],
  'Diabolos':['Урон Chaos +10%','Игнорирует 12% сопротивления Chaos. После Nova или Scorch — 24% на 20 с.'],
  "Devil's Blood: Curse":['Урон Psyche +10%','Урон +18%. Против целей под Nova или Stain — +36%.'],
  'Tiny Big Adventure':['Здоровье +10%','За попадание +4% максимального здоровья на 10 с. Ульта сразу даёт все 10 уровней.'],
  'Speedy Hedgehog':['Эффективность зарядки +12%','Ульта владельца даёт отряду +15% атаки на 20 с. Эффекты не суммируются.']
}
export const sets=Object.keys(bonuses)
export type Esper={
  name:string; en:string; slug:string; rank:'A'|'S'; element:string; role:'Урон'|'Защита'|'Поддержка'; arc:ArcType
  weapon:string; alt:string[]; sets:string[]; stats:string; skills:string; team:string[]
}
export const espers:Esper[]=[
  {"slug":"adler","en":"Adler","name":"Адлер","rank":"A","element":"Incantation","role":"Защита","arc":"Condensate","weapon":"Umbrella","alt":["The Fools' Spring"],"sets":["Kingdom's Guard"],"stats":"DEF%, DEF","skills":"Навык → Ульта → Базовая атака → QTE","team":["Адлер","Даффодилл","Байканг","Сакири"]},
  {"slug":"akane-rin","en":"Akane Rin","name":"Аканэ Рин","rank":"S","element":"Lakshana","role":"Урон","arc":"Liquid","weapon":"Far Side of the Moon","alt":["Fluff of Fleetness","Shiny Days","The Last Rose"],"sets":["Street Boxer","Shadow Creed"],"stats":"шанс крита / крит. урон, урон Lakshana","skills":"Навык → Базовая атака → Ульта → QTE","team":["Аканэ Рин","Блэкбёрд","Зеро","Ирои"]},
  {"slug":"aurelia","en":"Aurelia","name":"Аурелия","rank":"A","element":"Psyche","role":"Урон","arc":"Plasma","weapon":"Stellar Veil","alt":["Fluff of Fortitude","Ready-Ready","Song of the Whale"],"sets":["Devil's Blood: Curse"],"stats":"шанс крита, ATK%","skills":"Базовая атака → Ульта → QTE → Навык","team":["Аурелия","Хатор","Зеро","Цзююань"]},
  {"slug":"baicang","en":"Baicang","name":"Байканг","rank":"S","element":"Incantation","role":"Урон","arc":"Condensate","weapon":"Camellia Society","alt":["A Time Will Come","Fluff of Ferocity"],"sets":["Crimson: Twin Butterflies"],"stats":"урон Incantation, шанс крита","skills":"Ульта → Навык → Базовая атака → QTE","team":["Байканг","Даффодилл","Сакири","Цзююань"]},
  {"slug":"blackbird","en":"Blackbird","name":"Блэкбёрд","rank":"S","element":"Psyche","role":"Урон","arc":"Gas","weapon":"Crime and Punishment","alt":["Good Boy's Grand Adventure","Ravenous Blade","Watch Your Heads!"],"sets":["Devil's Blood: Curse","Speedy Hedgehog"],"stats":"крит. урон, урон Psyche","skills":"Ульта → Навык → Базовая атака → QTE","team":["Блэкбёрд","Лакримоса","Дзанкоу","Сакири"]},
  {"slug":"chaos","en":"Chaos","name":"Хаос","rank":"S","element":"Lakshana","role":"Урон","arc":"Condensate","weapon":"What's Desired","alt":["A Time Will Come","Camellia Society","Fluff of Ferocity"],"sets":["Street Boxer"],"stats":"урон Lakshana, шанс крита / крит. урон","skills":"Ульта → Навык → Базовая атака → QTE","team":["Хаос","Цзююань","Хотори","Зеро"]},
  {"slug":"chiz","en":"Chiz","name":"Чиз","rank":"S","element":"Cosmos","role":"Урон","arc":"Gas","weapon":"Contemplative Cat","alt":["Cosmos Daze, Wild Reverie"],"sets":["Lost Radiance"],"stats":"урон Cosmos, шанс крита","skills":"Навык → Ульта → Базовая атака → QTE","team":["Чиз","Цзююань","Зеро","Хатор"]},
  {"slug":"daffodill","en":"Daffodill","name":"Даффодилл","rank":"S","element":"Chaos","role":"Урон","arc":"Liquid","weapon":"Youthful Fantasy","alt":["Fluff of Fleetness","Mind Royale","Shiny Days"],"sets":["Diabolos"],"stats":"крит. урон, шанс крита","skills":"Ульта → Навык → Базовая атака → QTE","team":["Даффодилл","Сакири","Байканг","Ханиэль"]},
  {"slug":"edgar","en":"Edgar","name":"Эдгар","rank":"A","element":"Cosmos","role":"Защита","arc":"Liquid","weapon":"Call of the Twisted City","alt":["Mind Royale"],"sets":["Speedy Hedgehog"],"stats":"бонус лечения, HP%","skills":"Навык → Ульта → Базовая атака → QTE","team":["Эдгар","Наналли","Цзююань","Зеро"]},
  {"slug":"ellie","en":"Ellie","name":"Элли","rank":"S","element":"Incantation","role":"Защита","arc":"Condensate","weapon":"","alt":[],"sets":[],"stats":"","skills":"","team":[]},
  {"slug":"elyms","en":"Elyms","name":"Элимс","rank":"S","element":"Cosmos","role":"Урон","arc":"Solid","weapon":"Echoes on Hold","alt":["Day Off","First Step to Success","The Rain That Shook the World"],"sets":["Speedy Hedgehog","Lost Radiance","Shadow Creed"],"stats":"ATK%, урон Cosmos, шанс крита / крит. урон","skills":"Ульта → Навык → QTE → Базовая атака","team":["Элимс","Синку","Аканэ Рин","Ирои"]},
  {"slug":"exe","en":"Exe","name":"Экс","rank":"S","element":"Chaos","role":"Урон","arc":"Plasma","weapon":"Dotted Horizon","alt":["Fluff of Fortitude","Ready-Ready","Song of the Whale","Voice of the Voyager"],"sets":["Diabolos"],"stats":"шанс крита / крит. урон, урон Chaos","skills":"Базовая атака → Ульта → Навык → QTE","team":["Экс","Блэкбёрд","Сакири","Линко"]},
  {"slug":"fadia","en":"Fadia","name":"Фадия","rank":"S","element":"Psyche","role":"Защита","arc":"Condensate","weapon":"Eternal Waltz","alt":["The Good, The Bad, The Bitter","The Great Thief"],"sets":["Tiny Big Adventure"],"stats":"HP%, урон Psyche","skills":"Ульта → Навык → Базовая атака → QTE","team":["Фадия","Ханиэль","Даффодилл","Аурелия"]},
  {"slug":"haniel","en":"Haniel","name":"Ханиэль","rank":"A","element":"Psyche","role":"Поддержка","arc":"Solid","weapon":"Blow up the Crowd","alt":["Day Off","Hethereau's Keeper","The Forgotten"],"sets":["Speedy Hedgehog"],"stats":"шанс крита, урон Psyche","skills":"Навык → Ульта → Базовая атака → QTE","team":["Ханиэль","Даффодилл","Фадия","Байканг"]},
  {"slug":"hathor","en":"Hathor","name":"Хатор","rank":"S","element":"Lakshana","role":"Урон","arc":"Plasma","weapon":"Raging Flames","alt":["Drawn Blade","Fluff of Fortitude","Song of the Whale"],"sets":["Street Boxer"],"stats":"урон Lakshana, крит. урон","skills":"Ульта → Навык → Базовая атака → QTE","team":["Хатор","Ханиэль","Зеро","Цзююань"]},
  {"slug":"hotori","en":"Hotori","name":"Хотори","rank":"S","element":"Cosmos","role":"Поддержка","arc":"Solid","weapon":"Marching Beyond Time","alt":["Fluff of Fearlessness","The Rain That Shook the World"],"sets":["Lost Radiance"],"stats":"урон Cosmos, крит. урон","skills":"Ульта → Навык → QTE → Базовая атака","team":["Хотори","Наналли","Цзююань","Зеро"]},
  {"slug":"iroi","en":"Iroi","name":"Ирои","rank":"S","element":"Anima","role":"Защита","arc":"Liquid","weapon":"The Wrong Gate","alt":["Clear Skies","Fluff of Fleetness","Shiny Days","The Last Rose","Youthful Fantasy"],"sets":["Speedy Hedgehog","Fireflies and the Forest"],"stats":"ATK%, ATK, шанс крита, крит. урон","skills":"Ульта → Навык → QTE → Базовая атака","team":["Ирои","Синку","Хаос","Хатор"]},
  {"slug":"jiuyuan","en":"Jiuyuan","name":"Цзююань","rank":"S","element":"Anima","role":"Урон","arc":"Solid","weapon":"Reality Refuge","alt":["Day Off","Fluff of Fearlessness","Hethereau's Keeper"],"sets":["Fireflies and the Forest"],"stats":"шанс крита, крит. урон","skills":"Ульта → Навык → Базовая атака → QTE","team":["Цзююань","Зеро","Наналли","Хатор"]},
  {"slug":"lacrimosa","en":"Lacrimosa","name":"Лакримоса","rank":"S","element":"Chaos","role":"Урон","arc":"Liquid","weapon":"The Last Rose","alt":["Fluff of Fleetness","Shiny Days","Youthful Fantasy"],"sets":["Diabolos"],"stats":"шанс крита, урон Chaos","skills":"Ульта → Навык → Базовая атака → QTE","team":["Лакримоса","Сакири","Даффодилл","Ханиэль"]},
  {"slug":"linko","en":"Linko","name":"Линко","rank":"S","element":"Anima","role":"Урон","arc":"Plasma","weapon":"Voice of the Voyager","alt":["Raging Flames","Ready-Ready"],"sets":["Fireflies and the Forest","Lost Radiance","Speedy Hedgehog"],"stats":"шанс крита, крит. урон, урон Anima","skills":"Навык → Ульта → Базовая атака → QTE","team":["Линко","Дзанкоу","Даффодилл","Сакири"]},
  {"slug":"mint","en":"Mint","name":"Минт","rank":"A","element":"Anima","role":"Урон","arc":"Liquid","weapon":"Mind Royale","alt":["Clear Skies","Fluff of Fleetness","Shiny Days"],"sets":["Fireflies and the Forest"],"stats":"урон Anima, шанс крита","skills":"Навык → Ульта → Базовая атака → QTE","team":["Минт","Сакири","Цзююань","Зеро"]},
  {"slug":"nanally","en":"Nanally","name":"Наналли","rank":"S","element":"Anima","role":"Урон","arc":"Plasma","weapon":"Ready-Ready","alt":["Fluff of Fortitude","Oraora!","Raging Flames"],"sets":["Fireflies and the Forest"],"stats":"крит. урон, ATK%","skills":"Базовая атака → Ульта → Навык → QTE","team":["Наналли","Цзююань","Адлер","Ханиэль"]},
  {"slug":"nitsa","en":"Nitsa","name":"Ницца","rank":"S","element":"Psyche","role":"Урон","arc":"Solid","weapon":"E8=Q#","alt":["Blow up the Crowd","Fluff of Fearlessness","Hethereau's Keeper","Marching Beyond Time"],"sets":["Devil's Blood: Curse","Quiet Manor"],"stats":"шанс крита, крит. урон, урон Mental","skills":"Навык → Ульта → Базовая атака → QTE","team":["Ницца","Блэкбёрд","Даффодилл","Сакири"]},
  {"slug":"sakiri","en":"Sakiri","name":"Сакири","rank":"S","element":"Incantation","role":"Поддержка","arc":"Gas","weapon":"Good Boy's Grand Adventure","alt":["Failing You, Heavy in My Heart"],"sets":["Speedy Hedgehog"],"stats":"ATK%, крит. урон","skills":"Ульта → Навык → Базовая атака → QTE","team":["Сакири","Наналли","Цзююань","Байканг"]},
  {"slug":"shinku","en":"Shinku","name":"Синку","rank":"S","element":"Cosmos","role":"Урон","arc":"Condensate","weapon":"Blushing Mirage","alt":["A Time Will Come","Camellia Society","Fluff of Ferocity","What's Desired"],"sets":["Lost Radiance","Street Boxer","Fireflies and the Forest"],"stats":"шанс крита, крит. урон, урон Cosmos","skills":"Базовая атака → Ульта → Навык → QTE","team":["Синку","Хатор","Сакири","Ирои"]},
  {"slug":"skia","en":"Skia","name":"Ския","rank":"A","element":"Lakshana","role":"Урон","arc":"Gas","weapon":"Good Boy's Grand Adventure","alt":["Cosmos Daze, Wild Reverie","Failing You, Heavy in My Heart","Watch Your Heads!"],"sets":["Street Boxer"],"stats":"урон Lakshana, крит. урон, шанс крита, ATK%","skills":"Навык → Ульта → Базовая атака → QTE","team":["Ския","Ханиэль","Зеро","Цзююань"]},
  {"slug":"zankou","en":"Zankou","name":"Дзанкоу","rank":"S","element":"Incantation","role":"Урон","arc":"Gas","weapon":"Ravenous Blade","alt":["Contemplative Cat","Failing You, Heavy in My Heart","Fluff of Finesse","Watch Your Heads!"],"sets":["Crimson: Twin Butterflies"],"stats":"крит. урон, интенсивность цикла, урон Incantation, шанс крита, ATK%","skills":"Навык → Ульта → Базовая атака → QTE","team":["Дзанкоу","Лакримоса","Ханиэль","Сакири"]},
  {"slug":"zero","en":"Zero","name":"Зеро","rank":"S","element":"Cosmos","role":"Урон","arc":"Solid","weapon":"Day Off","alt":["Fluff of Fearlessness","The Forgotten","The Rain That Shook the World"],"sets":["Lost Radiance"],"stats":"шанс крита, крит. урон, ATK%","skills":"Навык → Ульта → QTE → Базовая атака","team":["Зеро","Наналли","Цзююань","Адлер"]},
]
export const findEsper=(name:string)=>espers.find(e=>e.name===name)
export const arcLabel=(t:ArcType)=>arcTypes[t]
export const profileUrl=(e:Esper)=>'characters/'+(e.slug==='daffodill'?'daffodil':e.slug)
export function compatible(e:Esper,value:string){
  const key=value.trim().replace(/\s+#\d+$/,'').toLowerCase()
  const type=(Object.keys(weapons) as ArcType[]).find(t=>weapons[t].some(w=>w.toLowerCase()===key))
  return !type || type===e.arc
}

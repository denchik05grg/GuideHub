import test from 'node:test'
import assert from 'node:assert/strict'
import {empty,profileSchema,type Gear} from '../src/model'
import {combatDefaults,resonanceDistribution} from '../src/combat'
import {simulate,rankGear,rankSquads} from '../src/engine'
import {roster} from '../src/catalog'
const gear:Gear={id:'test',hero:'Лорин',weapon:'A',set:'B',atk:2400,chance:50,crit:150,bonus:60,locked:false}
test('Silver Palace · контрольный пример прямого урона',()=>{
 const c=empty().config
 c.combat={...combatDefaults('silver'),enemyDef:1300,ignore:30,deepening:20,penetration:20,nonBreak:80,nonBreakCoef:259.94}
 c.resist=10;c.actions[0].ratio=250
 const hit=simulate(gear,c).events[0]
 assert.equal(hit.normal,20429);assert.equal(hit.critical,30380)
 c.combat.stunned=true
 assert.equal(simulate(gear,c).events[0].critical,16585)
})
test('NTE · реакции, отсутствие крита и отдельное лечение',()=>{
 const c=empty().config;c.combat=combatDefaults('nte');c.resist=20
 c.actions[0].kind='nova'
 assert.equal(simulate(gear,c).total,36000)
 c.actions[0].kind='scorch'
 const a=simulate({...gear,bonus:0,crit:100},c)
 assert.equal(a.total,1620)
 c.actions[0].kind='heal';c.actions[0].scale='hp'
 assert.equal(simulate(gear,c).valid,false)
 const heal=simulate({...gear,hp:10000},c)
 assert.equal(heal.healing,10000);assert.equal(heal.total,0)
})
test('Резонанс · нормированная вероятность и контрольное среднее',()=>{
 const r=resonanceDistribution(80,150)
 assert.ok(Math.abs(r.reduce((s,x)=>s+x.probability,0)-1)<1e-12)
 assert.ok(Math.abs(r.reduce((s,x)=>s+x.probability*x.multiplier,0)-2.199910)<1e-6)
})
test('Старые профили остаются совместимы',()=>assert.ok(profileSchema.safeParse(empty()).success))

test('Командный эффект учитывает получателя и полуоткрытый интервал времени',()=>{
 const c=empty().config;c.combat={...combatDefaults('silver'),enemyDef:0};c.seconds=20
 c.actions=[0,5,10].map(time=>({...c.actions[0],time}))
 const g={...gear,chance:0,bonus:0,atk:1000}
 const effect={label:'Усиление',source:'Золушка',target:g.hero,start:5,end:10,bonus:20,crit:0,chance:0,penetration:0,ignore:0}
 assert.deepEqual(simulate(g,c,[effect]).events.map(e=>e.average),[1000,1200,1000])
 assert.equal(simulate(g,c,[{...effect,target:'Корделия'}]).total,3000)
})

test('Команды используют общие условия, личные ротации и только присутствующие источники',()=>{
 const p=empty()
 const names=['Золушка','Корделия','Синтия II','Грация']
 p.heroes=names.map(name=>({name,role:roster.silver[name],level:80,copies:0}))
 p.gear=names.map((hero,i)=>({...gear,hero,id:String(i),weapon:'custom'+i,set:'set'+i,atk:1000,chance:0,bonus:0}))
 const c=empty().config;c.combat={...combatDefaults('silver'),enemyDef:0}
 p.rotations=Object.fromEntries(names.map(name=>[name,structuredClone(c)]))
 const before=rankSquads('silver',p,'Золушка')[0]
 assert.equal(before.total,4000)
 p.teamEffects=[{label:'Бафф',source:'Золушка',target:'',start:0,end:10,bonus:20,crit:0,chance:0,penetration:0,ignore:0}]
 assert.equal(rankSquads('silver',p,'Золушка')[0].total,4800)
 p.teamEffects[0].source='Алая Роза'
 assert.equal(rankSquads('silver',p,'Золушка')[0].total,4000)
 p.rotations!['Грация'].seconds=20
 assert.equal(rankSquads('silver',p,'Золушка').length,0)
})

test('Персональная ротация применяется только к выбранному герою и сохраняется в копии',()=>{
 const p=empty()
 const other={...gear,id:'other',hero:'Золушка'}
 p.gear=[gear,other]
 const rotation={...p.config,actions:[{...p.config.actions[0],ratio:300}]}
 const original=rankGear(p,gear.hero)[0].total
 p.rotations={[gear.hero]:rotation}
 assert.equal(rankGear(p,gear.hero)[0].total,original*3)
 assert.equal(rankGear(p,other.hero)[0].total,original)
 p.heroes=[{name:gear.hero,role:'Пробитие',level:80,copies:0},{name:other.hero,role:'Урон',level:80,copies:0}]
 assert.deepEqual(profileSchema.parse(JSON.parse(JSON.stringify(p))).rotations,p.rotations)
})

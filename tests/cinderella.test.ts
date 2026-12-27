import test from 'node:test'
import assert from 'node:assert/strict'
import {createCinderellaRotation,redRoseWindow,type CinderellaOptions} from '../src/cinderella'
import {combatDefaults} from '../src/combat'
import {simulate} from '../src/engine'
import {empty,profileSchema,type Gear} from '../src/model'

const options:CinderellaOptions={basicLevel:1,ultimateLevel:1,start:0,finish:11.5,step:1.5,baseAtk:1000,attackAlreadyBuffed:false,energyReady:true}
const config=()=>({...empty().config,seconds:40,combat:{...combatDefaults('silver'),enemyDef:0}})
const gear:Gear={hero:'Золушка',id:'test',weapon:'test',set:'test',atk:1000,chance:50,crit:100,bonus:0,locked:false}

test('Закалка · точные попадания, горение и завершение',()=>{
 const c=createCinderellaRotation(config(),options)
 const basic=c.actions.filter(a=>a.label.startsWith('Закалка'))
 assert.deepEqual(basic.map(a=>[a.ratio,a.hits]),[[10.91,4],[8.18,7],[15.27,5],[21.86,7]])
 assert.equal(c.actions.filter(a=>a.kind==='dot').length,11)
 assert.ok(c.actions.every(a=>a.atkFlat===120))
 const finale=c.actions.filter(a=>a.label.startsWith('Всё в пепел'))
 assert.deepEqual(finale.map(a=>[a.ratio,a.hits]),[[2.23,9],[91.45,1]])
 assert.equal(c.actions.length,18)
 assert.ok(c.actions.every(a=>a.time<12))
 assert.equal(config().actions[0].ratio,100)
})
test('Ресурсы и длительность проверяются до заполнения',()=>{
 for(const bad of [{energyReady:false},{basicLevel:11},{baseAtk:0},{finish:13},{finish:6}]){
  assert.throws(()=>createCinderellaRotation(config(),{...options,...bad}))
 }
 assert.throws(()=>createCinderellaRotation({...config(),seconds:11},options))
 const c=createCinderellaRotation(config(),{...options,attackAlreadyBuffed:true,baseAtk:0})
 assert.ok(c.actions.every(a=>a.atkFlat===0))
 assert.equal(createCinderellaRotation(config(),{...options,finish:8}).actions.filter(a=>a.kind==='dot').length,7)
})
test('Пассивная атака и бонусы Алой Розы учитываются один раз',()=>{
 const c=createCinderellaRotation(config(),options)
 const without=simulate(gear,c)
 const withRose=simulate(gear,c,redRoseWindow(0))
 const first=without.events.find(a=>a.label==='Закалка · атака 1')!
 assert.equal(first.normal,Math.ceil(1120*0.1091)*4)
 assert.equal(first.critical,Math.ceil(1120*0.1091*2)*4)
 assert.ok(withRose.total>without.total)
 const burn=without.events.find(a=>a.kind==='dot')!
 assert.equal(burn.normal,burn.critical)
 const sameAtk=createCinderellaRotation(config(),{...options,attackAlreadyBuffed:true})
 assert.equal(simulate({...gear,atk:1120},sameAtk).total,without.total)
 const p=empty();p.rotations={'Золушка':c}
 assert.deepEqual(profileSchema.parse(JSON.parse(JSON.stringify(p))).rotations,p.rotations)
})

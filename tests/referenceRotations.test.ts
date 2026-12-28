import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../src/catalog'
import {endgameHeroes,endgameModes} from '../src/endgameData'
import {referenceRotations,referenceRotation,cinderellaHitGroups,hitGroupMultiplier} from '../src/referenceRotations'

test('Templates match only their supported parties and never apply normal rotations to Hotel',()=>{
  const classic=endgameHeroes('nte',['lacrimosa','sakiri','daffodill','haniel'])
  assert.equal(referenceRotation('nte',classic,'rails')?.id,'lacrimosa-quickswap')
  assert.equal(referenceRotation('nte',[classic[0],classic[3],classic[2],classic[1]],'rails')?.id,'lacrimosa-quickswap')
  assert.equal(referenceRotation('nte',endgameHeroes('nte',['lacrimosa','sakiri','zankou','blackbird']),'rails'),undefined)
  assert.equal(referenceRotation('nte',endgameHeroes('nte',['shinku','elyms','akane-rin','iroi']),'rails'),undefined)
  assert.equal(referenceRotation('silver',endgameHeroes('silver',['cinderella','argos','susan','gratia']),'hotel'),undefined)
  assert.equal(referenceRotation('nte',[classic[0],classic[0],classic[2],classic[3]],'rails'),undefined)
})
test('Every source step names a real character and each template appears in supported endgame parties',()=>{
  const found=new Set<string>()
  for(const recipe of referenceRotations){
    assert.ok(recipe.sources.length&&recipe.sources.every(source=>new URL(source.url).protocol==='https:'))
    for(const step of recipe.steps)assert.ok(step.hero==='allies'||catalog[recipe.game].some(hero=>(hero.esper?.slug??hero.detective?.slug)===step.hero))
  }
  for(const mode of endgameModes)for(const row of mode.recommendations)for(const party of row.parties){
    const recipe=referenceRotation(mode.game,endgameHeroes(mode.game,party.heroes),mode.id)
    if(recipe)found.add(recipe.id)
  }
  assert.equal(found.size,referenceRotations.length)
})
test('Mixed coefficients preserve every hit instead of treating a multi-hit attack as a single hit',()=>{
  const skill=cinderellaHitGroups.find(group=>group.id==='quenched-skill')!
  assert.equal(skill.parts.reduce((sum,part)=>sum+part.hits,0),13)
  assert.equal(hitGroupMultiplier(skill.parts),219.79)
  assert.equal(hitGroupMultiplier(cinderellaHitGroups.find(group=>group.id==='enhanced-charged')!.parts),208.34)
  assert.equal(hitGroupMultiplier(cinderellaHitGroups.find(group=>group.id==='chariot')!.parts),111.52)
  assert.throws(()=>hitGroupMultiplier([{ratio:100,hits:1.5}]))
  assert.throws(()=>hitGroupMultiplier([{ratio:NaN,hits:1}]))
})

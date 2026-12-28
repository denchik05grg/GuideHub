import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {endgameModes,endgameHeroes} from '../src/endgameData'
import {endgameBuild} from '../src/endgameBuilds'
import {guideEquipment} from '../src/TeamEquipment'

test('Every seasonal hero has compatible equipment, local art and stat priorities',()=>{
  for(const mode of endgameModes)for(const row of mode.recommendations)for(const party of row.parties){
    const members=endgameHeroes(mode.game,party.heroes)
    for(const hero of members){
      const build=endgameBuild(mode.game,hero,members,mode.id)
      for(const item of [build.weapon,build.set]){
        assert.ok(item,mode.id+'/'+hero.title)
        assert.ok(item.art&&existsSync('public/art/'+item.art+'.webp'),item.title)
      }
      assert.ok(build.priorities?.ru||hero.esper?.stats,hero.title)
    }
  }
})
test('NTE parties use a single Hedgehog holder and keep profile recommendations unchanged',()=>{
  for(const mode of endgameModes.filter(mode=>mode.game==='nte'))for(const row of mode.recommendations)for(const party of row.parties){
    const members=endgameHeroes('nte',party.heroes)
    const before=members.map(guideEquipment)
    const builds=members.map(hero=>endgameBuild('nte',hero,members,mode.id))
    assert.equal(builds.filter(build=>build.set?.title==='Speedy Hedgehog').length,1,row.id)
    assert.deepEqual(members.map(guideEquipment),before)
    for(const build of builds.filter(build=>build.source))assert.ok(build.note)
  }
})

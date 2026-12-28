import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {endgameModes,endgameHeroes,seasonStatus} from '../src/endgameData'

test('Reference parties resolve to artwork and never share heroes across halves',()=>{
  for(const mode of endgameModes){
    assert.ok(mode.sources.length&&mode.sources.every(source=>new URL(source.url).protocol==='https:'))
    for(const row of mode.recommendations){
      const all=row.parties.flatMap(party=>party.heroes)
      assert.equal(new Set(all).size,all.length,row.id)
      assert.equal(row.parties.length,mode.id==='hotel'?1:2)
      for(const party of row.parties){
        assert.equal(party.heroes.length,4)
        for(const hero of endgameHeroes(mode.game,party.heroes))assert.ok(existsSync('public/art/'+hero.art+'.webp'),hero.title)
      }
    }
  }
})
test('Season boundaries and stale snapshots never claim to be current',()=>{
  const rails=endgameModes.find(mode=>mode.id==='rails')!
  assert.equal(seasonStatus(rails,Date.parse('2026-12-16T20:59:59Z')),'upcoming')
  assert.equal(seasonStatus(rails,Date.parse('2026-12-28T14:00:00Z')),'current')
  assert.equal(seasonStatus(rails,Date.parse('2026-12-30T20:59:59Z')),'current')
  assert.equal(seasonStatus(rails,Date.parse('2026-12-30T21:00:00Z')),'expired')
  assert.equal(seasonStatus(endgameModes.find(mode=>mode.id==='thought')!,Date.parse('2027-01-10T20:00:00Z')),'expired')
  assert.equal(seasonStatus(endgameModes.find(mode=>mode.id==='hotel')!,Date.parse('2027-01-04T00:00:00Z')),'review')
})
test('Invalid hero identifiers fail instead of silently shortening a party',()=>{
  assert.throws(()=>endgameHeroes('silver',['hugin']),/Unknown endgame hero/)
})

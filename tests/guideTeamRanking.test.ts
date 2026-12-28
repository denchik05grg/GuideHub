import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../src/catalog'
import {referenceTeams,teamKey} from '../src/guideTeamRanking'

test('Every Silver profile has multiple attributed reference examples with four unique heroes',()=>{
  const all=new Set<string>()
  for(const hero of catalog.silver.filter(c=>c.hero)){
    const rows=referenceTeams('silver',hero.hero!)
    assert.ok(rows.length>=2,hero.title);assert.equal(new Set(rows.map(r=>teamKey(r.members))).size,rows.length)
    for(let i=0;i<rows.length;i++){all.add(teamKey(rows[i].members));assert.equal(rows[i].members.length,4);assert.equal(new Set(rows[i].members.map(c=>c.hero)).size,4);assert.ok(rows[i].members.includes(hero));assert.ok(Number.isFinite(rows[i].referenceDps)&&rows[i].referenceDps!>0);if(i)assert.ok(rows[i-1].referenceDps!>=rows[i].referenceDps!)}
  }
  assert.equal(referenceTeams('silver','Золушка')[0].referenceDps,75189)
  assert.deepEqual(referenceTeams('nte','Наналли'),[])
  assert.equal(all.size,25)
})

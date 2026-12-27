import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../src/catalog'
import {nteProfiles,detectives} from '../src/libraryData'
import {ru,original} from '../src/ru'

test('Russian names cover every character, item and skill in both game catalogues',()=>{
  for(const game of ['nte','silver'] as const){
    for(const card of catalog[game].filter(c=>c.hero||c.category==='Снаряжение')){
      assert.doesNotMatch(ru(card.title),/[a-z]/,card.title)
      if(card.category==='Снаряжение')assert.equal(original(ru(card.title)),card.title)
    }
  }
  for(const profile of [...nteProfiles,...detectives]){
    for(const skill of profile.skills)assert.doesNotMatch(ru(skill),/[a-z]/,skill)
  }
})

test('Translated equipment instance names keep their canonical keys and numbers',()=>{
  assert.equal(ru('The Last Leaf #2'),'Последний лист #2')
  assert.equal(original(ru('The Last Leaf #2')),'The Last Leaf #2')
  assert.equal(ru("Tiger's Eye"),'Тигровый глаз')
  assert.equal(ru('Fluorescent Uranium'),'Флуоресцентный уран')
})

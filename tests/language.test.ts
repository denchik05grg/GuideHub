import test from 'node:test'
import assert from 'node:assert/strict'
import {t,setLanguage,getLanguage,numberLocale,registerNames} from '../src/i18n'
import {ru,original} from '../src/ru'
import {catalog,names} from '../src/catalog'

registerNames(Object.fromEntries(Object.entries(names).map(([ru,en])=>[en,ru])))

test('English covers game names, descriptions and composed catalogue labels',()=>{
  try{
    setLanguage('en')
    assert.equal(t('С какой игры начнём?'),'Which game shall we start with?')
    for(const game of ['nte','silver'] as const)for(const card of catalog[game]){
      assert.doesNotMatch(t(ru(card.title)),/[\u0400-\u04ff]/,card.title)
      assert.doesNotMatch(t(ru(card.text)),/[\u0400-\u04ff]/,card.text)
      if(card.description)assert.doesNotMatch(t(ru(card.description)),/[\u0400-\u04ff]/,card.title)
    }
  }finally{setLanguage('ru')}
})

test('Language switching preserves canonical item identifiers and structured values',()=>{
  const value={weapon:'The Last Leaf #2',hero:'Золушка',atk:1234.5}
  try{
    setLanguage('en')
    assert.equal(t(value),value)
    assert.equal(t(ru(value.weapon)),value.weapon)
    assert.equal(original(t(ru(value.weapon))),value.weapon)
    assert.equal(t(value.hero),'Cinderella')
    assert.equal(numberLocale(),'en-US')
    setLanguage('ru')
    assert.equal(t('Золушка'),'Золушка')
    assert.equal(ru(value.weapon),'Последний лист #2')
    assert.equal(numberLocale(),'ru-RU')
    assert.equal(getLanguage(),'ru')
  }finally{setLanguage('ru')}
})

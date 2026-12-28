import test from 'node:test'
import assert from 'node:assert/strict'
import {backup,empty,profileSchema,type Profile} from '../src/model'
import {catalog} from '../src/catalog'
import {equipmentOptions,guideEquipment} from '../src/TeamEquipment'
import {applyBuildPreset,deleteBuildPreset,saveBuildPreset} from '../src/presetStore'

const guide=catalog.silver.find(g=>g.detective?.slug==='cinderella')!
const gear=guideEquipment(guide)
const merge=(p:Profile,part:Partial<Profile>)=>profileSchema.parse({...p,...part})

test('Presets round-trip in backups and leave legacy profiles and unrelated data intact',()=>{
  const original=empty(),before=structuredClone(original)
  assert.deepEqual(backup.parse({version:1,game:'silver',profile:original}).profile,original)
  const next=merge(original,saveBuildPreset(original,'silver',guide,'Боссы',{...gear,weaponRank:3},'boss'))
  assert.deepEqual(original,before);assert.deepEqual(next.config,original.config);assert.deepEqual(next.gear,original.gear)
  assert.equal(next.buildPresets?.[0].name,'Боссы');assert.equal(next.loadouts?.[guide.hero!].weaponRank,3)
  assert.deepEqual(backup.parse(JSON.parse(JSON.stringify({version:1,game:'silver',profile:next}))).profile,next)
})
test('Named variants switch actual equipment and update the same preset without duplicates',()=>{
  let p=merge(empty(),saveBuildPreset(empty(),'silver',guide,'Боссы',gear,'boss'))
  const other={weapon:equipmentOptions('silver',guide,'weapon').at(-1)!.title,set:equipmentOptions('silver',guide,'set').at(-1)!.title,weaponRank:4}
  p=merge(p,saveBuildPreset(p,'silver',guide,'Зачистка',other,'clear'))
  p=merge(p,applyBuildPreset(p,'silver',guide,'boss'));assert.equal(p.loadouts?.[guide.hero!].weapon,gear.weapon)
  const revision=p.loadouts?.[guide.hero!].presetRevision;p=merge(p,applyBuildPreset(p,'silver',guide,'boss'));assert.notEqual(p.loadouts?.[guide.hero!].presetRevision,revision)
  p=merge(p,saveBuildPreset(p,'silver',guide,'  БОССЫ  ',other,'new-id'));assert.equal(p.buildPresets?.length,2);assert.equal(p.buildPresets?.[0].id,'boss');assert.equal(p.loadouts?.[guide.hero!].weaponRank,4)
})
test('Presets reject incompatible equipment, invalid names and broken backup references',()=>{
  assert.throws(()=>saveBuildPreset(empty(),'silver',guide,' ',gear))
  assert.throws(()=>saveBuildPreset(empty(),'silver',guide,'x'.repeat(81),gear))
  assert.throws(()=>saveBuildPreset(empty(),'silver',guide,'bad',{...gear,weapon:'Not a weapon'}))
  assert.throws(()=>saveBuildPreset(empty(),'silver',guide,'bad',{...gear,weaponRank:6}))
  const p=merge(empty(),saveBuildPreset(empty(),'silver',guide,'Боссы',gear,'boss'))
  assert.equal(profileSchema.safeParse({...p,buildPresets:[...p.buildPresets!,p.buildPresets![0]]}).success,false)
  assert.equal(profileSchema.safeParse({...p,loadouts:{[guide.hero!]:{...gear,presetId:'missing'}}}).success,false)
  assert.throws(()=>applyBuildPreset(p,'silver',catalog.silver.find(g=>g.hero&&g.hero!==guide.hero)!,'boss'))
  assert.throws(()=>applyBuildPreset(p,'nte',catalog.nte.find(g=>g.hero)!,'boss'))
})
test('Deleting a preset preserves equipped items and presets for other heroes',()=>{
  let p=merge(empty(),saveBuildPreset(empty(),'silver',guide,'Боссы',gear,'boss'))
  const other=catalog.silver.find(g=>g.hero&&g.hero!==guide.hero)!
  p=merge(p,saveBuildPreset(p,'silver',other,'Боссы',guideEquipment(other),'other'))
  const before=structuredClone(p),next=merge(p,deleteBuildPreset(p,'boss'))
  assert.deepEqual(p,before);assert.deepEqual(next.loadouts?.[guide.hero!],{...gear,weaponRank:1})
  assert.equal(next.buildPresets?.length,1);assert.deepEqual(next.loadouts?.[other.hero!],p.loadouts?.[other.hero!])
})

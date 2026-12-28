import type {Game,Guide} from './catalog'
import {buildPresetSchema,type BuildPreset,type Profile} from './model'
import {equipmentOptions,type EquipmentSelection} from './TeamEquipment'

export const presetNameKey=(name:string)=>name.trim().toLowerCase()
export function presetCompatible(game:Game,guide:Guide,value:Pick<BuildPreset,'hero'|'weapon'|'set'>){
  return value.hero===guide.hero&&equipmentOptions(game,guide,'weapon').some(item=>item.title===value.weapon)&&equipmentOptions(game,guide,'set').some(item=>item.title===value.set)
}
export function applyBuildPreset(p:Profile,game:Game,guide:Guide,id:string):Partial<Profile>{
  const preset=p.buildPresets?.find(b=>b.id===id&&b.hero===guide.hero)
  if(!preset||!presetCompatible(game,guide,preset))throw new Error('Предметы пресета не подходят этому герою.')
  return {loadouts:{...p.loadouts,[preset.hero]:{weapon:preset.weapon,set:preset.set,weaponRank:preset.weaponRank,presetId:preset.id,presetRevision:((p.loadouts?.[preset.hero]?.presetRevision??0)+1)%1e7}}}
}
export function saveBuildPreset(p:Profile,game:Game,guide:Guide,name:string,value:EquipmentSelection,id:string=crypto.randomUUID()):Partial<Profile>{
  const parsed=buildPresetSchema.safeParse({...value,id,hero:guide.hero,name,weaponRank:value.weaponRank??1})
  if(!parsed.success)throw new Error('Укажи название от 1 до 80 символов и корректную сборку.')
  const draft=parsed.data
  if(!presetCompatible(game,guide,draft))throw new Error('Предметы пресета не подходят этому герою.')
  const previous=p.buildPresets??[],existing=previous.find(b=>b.hero===guide.hero&&presetNameKey(b.name)===presetNameKey(name))
  if(!existing&&previous.length>=200)throw new Error('Можно сохранить до 200 пресетов. Удали ненужные.')
  const preset={...draft,id:existing?.id??id},buildPresets=existing?previous.map(b=>b.id===existing.id?preset:b):[...previous,preset]
  return {buildPresets,...applyBuildPreset({...p,buildPresets},game,guide,preset.id)}
}
export function deleteBuildPreset(p:Profile,id:string):Partial<Profile>{
  const loadouts={...p.loadouts}
  for(const [hero,value] of Object.entries(loadouts))if(value.presetId===id){const equipment={...value};delete equipment.presetId;delete equipment.presetRevision;loadouts[hero]=equipment}
  return {buildPresets:p.buildPresets?.filter(b=>b.id!==id)??[],loadouts}
}

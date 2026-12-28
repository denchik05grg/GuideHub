import {z} from 'zod'
import {roles, type Game} from './catalog'
import {combatSchema,actionKinds} from './combat'
import {worldMapSchema} from './mapData'
import {seasonIds} from './seasonDamage'

const name=z.string().trim().min(1).max(80)
const n=z.number().nonnegative().max(1e7)
export const triggerKinds=['basic','skill','ultimate','tactical','hpSpent','hurt','receiveShield'] as const
export const heroSchema=z.object({name,level:n.int().min(1).max(999),copies:n.int().max(999),role:z.enum(roles)})
export const gearSchema=z.object({
  hero:name, weapon:name, set:name, atk:n.positive(), chance:n.max(100), crit:n, bonus:n,
  locked:z.boolean(), id:name, hp:n.optional(),def:n.optional(),baseAtk:n.optional(),baseHp:n.optional(),baseDef:n.optional(),charge:n.optional(),weaponRank:n.int().min(1).max(5).optional(),
})
const action=z.object({label:name,time:n,cd:n,ratio:n,hits:n.int().positive(),buff:n,kind:z.enum(Object.keys(actionKinds) as [keyof typeof actionKinds,...(keyof typeof actionKinds)[]]).optional(),scale:z.enum(['atk','hp','def']).optional(),flat:n.optional(),atkFlat:n.optional(),baseAttackBonus:n.max(1000).optional(),trigger:z.enum(triggerKinds).optional(),attackType:z.enum(['basic','skill','ultimate','tactical']).optional(),recipient:name.optional(),damageElement:z.string().trim().min(1).max(20).optional(),statusSeconds:n.positive().max(3600).optional(),hitInterval:n.max(3600).optional()})
const config=z.object({seconds:n.positive(),defense:n.max(100),resist:z.number().min(-100).max(100),actions:z.array(action).min(1).max(60),combat:combatSchema.optional()})
const goal=z.object({title:name, gain:n, days:n.positive(), pulls:n.int(), kind:z.enum(['Герой','Дубликат','Оружие','Прокачка'])})
export const teamEffectSchema=z.object({
  label:name,source:name,target:z.string().max(80),start:n,end:n,
  bonus:n.max(1000),crit:n.max(1000),chance:n.max(100),penetration:n.max(100),ignore:n.max(100),
  attack:n.max(1000).optional(),resonanceChance:n.max(1000).optional(),resonanceCrit:n.max(1000).optional(),preset:z.string().max(80).optional()
}).refine(e=>e.end>e.start)
export type TeamEffect=z.infer<typeof teamEffectSchema>
export const buildPresetSchema=z.object({id:name,hero:name,name,weapon:name,set:name,weaponRank:n.int().min(1).max(5).default(1)})
export type BuildPreset=z.infer<typeof buildPresetSchema>
export const profileSchema=z.object({
  worldMap:worldMapSchema.optional(),
  favorites:z.array(z.string().max(200)).max(500),heroes:z.array(heroSchema).max(150),gear:z.array(gearSchema).max(500),
  config, rotations:z.record(z.string(),config).optional(),teamEffects:z.array(teamEffectSchema).max(100).optional(),
  loadouts:z.record(z.string(),z.object({weapon:z.string().trim().max(80),set:z.string().trim().max(80),weaponRank:z.number().int().min(1).max(5).optional(),presetId:name.optional(),presetRevision:n.int().optional()})).optional(),
  buildPresets:z.array(buildPresetSchema).max(200).optional(),
  teamSimulation:z.object({equipmentEffects:z.boolean(),unbuffedStats:z.boolean(),boss:z.boolean().default(false),affected:z.boolean().default(false),season:z.enum(seasonIds).optional()}).optional(),
  budget:n.int(), goals:z.array(goal).max(500)
}).refine(p=>new Set(p.heroes.map(h=>h.name)).size===p.heroes.length &&
  new Set(p.gear.map(g=>g.id)).size===p.gear.length && p.gear.every(g=>p.heroes.some(h=>h.name===g.hero)) &&
  new Set((p.buildPresets??[]).map(b=>b.id)).size===(p.buildPresets?.length??0) &&
  new Set((p.buildPresets??[]).map(b=>JSON.stringify([b.hero,b.name.toLowerCase()]))).size===(p.buildPresets?.length??0) &&
  Object.entries(p.loadouts??{}).every(([hero,v])=>!v.presetId||p.buildPresets?.some(b=>b.id===v.presetId&&b.hero===hero)) &&
  (['weapon','set','hero'] as const).every(field=>{
    const locked=p.gear.filter(g=>g.locked).map(g=>g[field])
    return new Set(locked).size===locked.length
  }))
export const backup=z.object({version:z.literal(1),game:z.enum(['nte','silver']),profile:profileSchema})
export type Hero=z.infer<typeof heroSchema>
export type Gear=z.infer<typeof gearSchema>
export type Profile=z.infer<typeof profileSchema>
export type Config=Profile['config']
export type Goal=Profile['goals'][number]
export type Editor={game:Game,p:Profile,patch:(part:Partial<Profile>)=>void}
export function empty():Profile {
  return {heroes:[],gear:[],favorites:[],goals:[],budget:0,
    config:{seconds:10,defense:0,resist:0,actions:[{label:'Удар',time:0,cd:0,ratio:100,hits:1,buff:0}]}}
}

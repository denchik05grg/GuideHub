import {type Game,type Guide} from './catalog'
import {guideEquipment,equipmentOptions} from './TeamEquipment'
import {copy,type Copy} from './endgameData'

// Priorities, not final stat totals or a seasonal damage optimum.
const silverPriorities:Record<string,Copy>={
  detective:copy('АТК%, бонус Гравитас, шанс крита','ATK%, Gravitas DMG, CRIT Rate'),
  cinderella:copy('АТК%, бонус Игнис, крит. урон','ATK%, Ignis DMG, CRIT DMG'),
  rex:copy('АТК%, бонус Фульмен, крит резонанса','ATK%, Fulmen DMG, Resonance CRIT'),
  alf:copy('АТК%, крит резонанса','ATK%, Resonance CRIT'),
  tinsley:copy('АТК%, бонус Альба, урон пробития','ATK%, Alba DMG, Break DMG'),
  'captain-kaboom':copy('АТК%, урон пробития','ATK%, Break DMG'),
  susan:copy('Заряд ульты, АТК%','Ultimate Charge Efficiency, ATK%'),
  gratia:copy('Заряд ульты, АТК%; HP% для щита','Ultimate Charge Efficiency, ATK%; HP% for shields'),
  firtho:copy('HP%, заряд ульты','HP%, Ultimate Charge Efficiency'),
  feys:copy('Защита%, АТК%','DEF%, ATK%'),
  argos:copy('Заряд ульты','Ultimate Charge Efficiency'),
  'cynthia-ii':copy('Заряд ульты','Ultimate Charge Efficiency'),
  morgane:copy('Заряд ульты','Ultimate Charge Efficiency'),
  grimm:copy('Заряд ульты','Ultimate Charge Efficiency'),
}
export const endgameBuildSources={
  sets:{title:'Prydwen · Cartridge icons',url:'https://www.prydwen.gg/neverness-to-everness/guides/modules-cartridge'},
  silver:{title:'Tooltip.GG · Stats',url:'https://tooltip.gg/silver-palace/guides/stats/'},
  shield:{title:'Silvernia · Shields',url:'https://silvernia.dev/en/guides/support-levels/'},
  charge:{title:'Mobalytics · Shinku Charge',url:'https://mobalytics.gg/neverness-to-everness/teams/shinku-charge-team-blossom-remora'},
  haniel:{title:'Prydwen · Haniel',url:'https://www.prydwen.gg/neverness-to-everness/characters/haniel'},
  nitsa:{title:'Prydwen · Nitsa',url:'https://www.prydwen.gg/neverness-to-everness/characters/nitsa'},
}
const setArt:Record<string,number>={'Crimson: Twin Butterflies':1,"Devil's Blood: Curse":2,Diabolos:3,'Fireflies and the Forest':4,'Lost Radiance':6,'Shadow Creed':8,'Speedy Hedgehog':9,'Street Boxer':10}
export function endgameBuild(game:Game,hero:Guide,members:Guide[],modeId:string){
  const selection=guideEquipment(hero),slug=hero.esper?.slug??hero.detective?.slug
  const has=(id:string)=>members.some(member=>member.esper?.slug===id)
  let note:Copy|undefined,source:{title:string;url:string}|undefined
  if(game==='nte'&&slug==='zero'&&has('hathor')&&(has('shinku')||has('chiz'))){
    selection.set='Speedy Hedgehog';source=endgameBuildSources.charge
    note=copy('Носитель командного бафа: после ульты.','Team buff holder: trigger with Ultimate.')
  }
  if(game==='nte'&&slug==='iroi'&&(has('zero')||has('elyms'))){
    selection.set='Shadow Creed';source=endgameBuildSources.charge
    note=copy('Адаптация: командный сет уже у Зеро или Элимс; АТК усиливает лечение Ирои.','Adaptation: Zero or Elyms already holds the team set; ATK improves Iroi’s healing.')
  }
  if(game==='nte'&&slug==='haniel'&&has('sakiri')){
    selection.set="Devil's Blood: Curse";source=endgameBuildSources.haniel
    note=copy('Командный сет оставлен Сакири. Альтернатива из гайда для личного урона Ханиэль.','Sakiri keeps the team set. A guide alternative for Haniel’s personal damage.')
  }
  const set=equipmentOptions(game,hero,'set').find(item=>item.title===selection.set)
  const weapon=equipmentOptions(game,hero,'weapon').find(item=>item.title===selection.weapon)
  return {
    weapon:weapon?.title==='E8=Q#'?{...weapon,art:'nte-e8-q'}:weapon,
    set:set&&game==='nte'&&setArt[set.title]?{...set,art:'nte-set-'+setArt[set.title]}:set,
    priorities:slug?silverPriorities[slug]:undefined,
    note,source,hotel:modeId==='hotel',
  }
}

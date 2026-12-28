import {catalog,type Game,type Guide} from './catalog'
export const teamKey=(members:Guide[])=>JSON.stringify(members.map(c=>c.hero).sort())
export type GuideTeam={members:Guide[];title:string;referenceDps?:number}
export const teamReference={url:'https://www.silverpalacemeta.com/team-builder',checked:'2026-12-26',seconds:50,version:'1.0',group:'silver-1.0-p0-r1-normal-one-target',detective:'https://www.silverpalacemeta.com/characters/munin'}
// Curated numerical examples, not the source's complete ranking. P0, R1, normal swaps, one boss.
// Munin is the Gravitas/Hero Detective represented by "detective" in the existing catalogue.
const silverExamples:[number,string[]][]=[
  [75189,['cinderella','gratia','cynthia-ii','red-rose']],
  [72423,['cinderella','firtho','red-rose','cynthia-ii']],
  [68579,['cinderella','feys','red-rose','cynthia-ii']],
  [65209,['detective','susan','red-rose','cynthia-ii']],
  [63325,['alf','morgane','red-rose','cynthia-ii']],
  [55768,['cinderella','gratia','cynthia-ii','morgane']],
  [52684,['cinderella','firtho','cynthia-ii','gucia']],
  [51792,['tinsley','gucia','morgane','cynthia-ii']],
  [49931,['cinderella','cordelia','argos','cynthia-ii']],
  [47410,['cinderella','cordelia','susan','gratia']],
  [46833,['alf','grimm','gucia','cynthia-ii']],
  [44593,['cordelia','lorin','red-rose','cynthia-ii']],
  [44077,['cordelia','captain-kaboom','red-rose','cynthia-ii']],
  [43307,['rex','gratia','grimm','cynthia-ii']],
  [41619,['rex','grimm','cynthia-ii','firtho']],
  [40210,['captain-kaboom','grimm','red-rose','cynthia-ii']],
  [40137,['captain-kaboom','skink','red-rose','cynthia-ii']],
  [34976,['cordelia','cynthia-ii','grimm','gucia']],
  [34848,['red-rose','cordelia','detective','cynthia-ii']],
  [33951,['captain-kaboom','skink','grimm','cynthia-ii']],
  [33373,['bentham','argos','red-rose','cynthia-ii']],
  [33052,['bentham','tinsley','cynthia-ii','red-rose']],
  [30715,['lorin','grimm','cynthia-ii','argos']],
  [27627,['bentham','argos','cynthia-ii','firtho']],
  [21587,['bentham','lorin','rex','feys']],
]
export function referenceTeams(game:Game,target:string):GuideTeam[]{
  if(game!=='silver')return []
  return silverExamples.map(([referenceDps,slugs])=>({referenceDps,title:'Silver Palace Meta',members:slugs.map(slug=>catalog.silver.find(c=>c.detective?.slug===slug)!)}))
    .filter(row=>row.members.every(Boolean)&&row.members.some(c=>c.hero===target)).sort((a,b)=>b.referenceDps-a.referenceDps)
}

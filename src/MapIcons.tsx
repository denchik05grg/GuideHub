import {Archive,Gift,Phone,RadioTower,Navigation,Leaf,Skull,StickyNote,Gem,Check,Vault,Mail,Package,Puzzle,ScrollText} from 'lucide-react'
import type {MapMarker} from './mapData'

const icons={chest:Archive,gift:Gift,phone:Phone,tower:RadioTower,teleport:Navigation,resource:Leaf,boss:Skull,note:StickyNote,collectible:Gem,check:Check,safe:Vault,mail:Mail,package:Package,challenge:Puzzle,quest:ScrollText}
export type MapSymbol=keyof typeof icons
export const symbolColors:Record<MapSymbol,string>={chest:'#f5c56b',gift:'#f5c56b',phone:'#6bdcdb',tower:'#8cafff',teleport:'#7ecfff',resource:'#8cdb93',boss:'#ff969e',note:'#d4adff',collectible:'#aaa5ff',check:'#83d8ac',safe:'#f5c56b',mail:'#e7ba8c',package:'#f2d39b',challenge:'#7bcbe0',quest:'#d4adff'}
export function markerSymbol(pin:MapMarker):MapSymbol{
  if(pin.kind==='chest'&&(pin.symbol==='safe'||pin.symbol==='mail'))return pin.symbol
  if(pin.kind==='collectible'&&pin.symbol==='package')return 'package'
  if(pin.kind==='chest'&&(pin.symbol==='gift'||pin.id.startsWith('maante:gift-21-')))return 'gift'
  if(pin.kind==='teleport'){
    if(pin.symbol==='phone'||(!pin.symbol&&/^(Телефонная будка|Phone Booth) #\d+$/.test(pin.title)))return 'phone'
    if(pin.symbol==='tower'||(!pin.symbol&&/^(Башня|Tower) #\d+$/.test(pin.title)))return 'tower'
  }
  return pin.kind
}
export function MapObjectIcon({name,size=18}:{name:MapSymbol;size?:number}){
  const Icon=icons[name]
  return <Icon size={size} color={symbolColors[name]} aria-hidden="true" className="map-object-icon"/>
}
export function MapIconDefinitions(){
  return <defs>{Object.entries(icons).map(([name,Icon])=><symbol key={name} id={'gh-map-icon-'+name} viewBox="0 0 24 24"><Icon width={24} height={24}/></symbol>)}</defs>
}
export function MapMarkerGraphic({pin,radius,selected}:{pin:MapMarker;radius:number;selected:boolean}){
  const name=markerSymbol(pin),color=symbolColors[name]
  return <g data-icon={name} data-found={pin.found} style={{color}}>
    {selected&&<circle r={radius*1.2} fill="none" stroke={color} strokeWidth={radius*.09} pointerEvents="none"/>}
    <circle className="map-marker-disc" r={radius} fill={pin.found?'#172a29':'#101925'} stroke={selected?'#fff':color} strokeWidth={radius*.12}/>
    <use href={'#gh-map-icon-'+name} x={-radius*.65} y={-radius*.65} width={radius*1.3} height={radius*1.3} opacity={pin.found ? .55 : 1} pointerEvents="none"/>
    {pin.found&&<g transform={`translate(${radius*.72} ${radius*.72})`} pointerEvents="none"><circle r={radius*.43} fill={symbolColors.check} stroke="#101925" strokeWidth={radius*.1}/><use href="#gh-map-icon-check" x={-radius*.32} y={-radius*.32} width={radius*.64} height={radius*.64} style={{color:'#10241c'}}/></g>}
  </g>
}

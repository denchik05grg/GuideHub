import type {MapMarker,WorldMap} from './mapData'

export function gatheringTitle(pin:MapMarker){
  const suffix=pin.id.startsWith('gucia:')?' · '+pin.id.slice(6):''
  const title=suffix&&pin.title.endsWith(suffix)?pin.title.slice(0,-suffix.length):pin.title
  return title.replace(/\s*#\d+$/,'').trim()
}

export function gatheringGroup(pin:MapMarker){
  if(pin.kind!=='resource'&&pin.kind!=='collectible'&&!(pin.kind==='chest'&&pin.symbol==='gift'))return ''
  return pin.kind+'|'+gatheringTitle(pin)
}

export function gatheringPath(pins:MapMarker[],size:Pick<WorldMap,'width'|'height'>,origin?:Pick<MapMarker,'x'|'y'>){
  const pending=pins.filter(p=>!p.found),path:MapMarker[]=[]
  let current=origin??pending[0]
  while(pending.length&&current){
    let best=0,min=Infinity
    for(let i=0;i<pending.length;i++){
      const pin=pending[i]
      const distance=((pin.x-current.x)*size.width)**2+((pin.y-current.y)*size.height)**2
      if(pin===origin&&!path.length){best=i;break}
      if(distance<min){best=i;min=distance}
    }
    const next=pending.splice(best,1)[0]
    path.push(next)
    current=next
  }
  return path
}

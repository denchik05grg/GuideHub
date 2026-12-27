import {z} from 'zod'
import data from '../public/maps/silver/locations.json'
import {worldMapSchema,markerKinds,type WorldMap,type MapMarker} from './mapData'
import {t,registerNames} from './i18n'

export const silverMapId='silvernia-schematic-2026-12' as const
export const silverMapRevision='dcf0e7e87e89793ce8ba7c2fa4d2e11be8b2d69c'
export const silverMapSource='https://github.com/Mercynuonuo/gucia-library-map/tree/'+silverMapRevision
export const silverBackdropUrl='https://raw.githubusercontent.com/Mercynuonuo/gucia-library-map/'+silverMapRevision+'/assets/map.webp'
registerNames(Object.fromEntries([...data.regions,...Object.values(data.types)].map(p=>[p.english,p.name])))
registerNames({'Silvernia · district schematic':'Сильверния · схема районов'})
const normalized=z.number().finite().min(0).max(1)
const sourceSchema=z.object({revision:z.literal(silverMapRevision),width:z.literal(6144),height:z.literal(4096),notice:z.string().max(2000),
  regions:z.array(z.object({id:z.string().min(1).max(100),name:z.string().min(1).max(120),points:z.array(z.tuple([normalized,normalized])).min(3).max(500)})).min(1).max(64),
  types:z.record(z.string(),z.object({name:z.string().min(1).max(100),kind:z.enum(markerKinds),symbol:z.enum(['safe','mail','package']).optional()})),
  markers:z.array(z.object({id:z.string().min(1).max(80),type:z.string(),x:normalized,y:normalized,region:z.string().optional()})).max(10000)
})
const emptyImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aun0AAAAASUVORK5CYII='
export function buildSilverMap(raw:unknown,current?:WorldMap):WorldMap{
  const pack=sourceSchema.parse(raw),regions=new Map(pack.regions.map(p=>[p.id,p.name]))
  const markers:MapMarker[]=pack.markers.map(p=>{
    const type=Object.hasOwn(pack.types,p.type)?pack.types[p.type]:undefined
    if(!type||(p.region&&!regions.has(p.region)))throw new Error('Invalid Silver Palace marker data')
    return {id:'gucia:'+p.id,kind:type.kind,symbol:type.symbol,x:p.x,y:p.y,title:type.name+' · '+p.id,note:'',found:false,region:p.region?regions.get(p.region):undefined}
  })
  if(current?.base===silverMapId){
    const old=new Map(current.markers.map(p=>[p.id,p])),known=new Set(markers.map(p=>p.id))
    for(let i=0;i<markers.length;i++)markers[i]=old.get(markers[i].id)??markers[i]
    markers.push(...current.markers.filter(p=>!known.has(p.id)))
  }
  return worldMapSchema.parse({id:silverMapId,base:silverMapId,name:'Сильверния · схема районов',width:6144,height:4096,image:current?.base===silverMapId?current.image:emptyImage,
    localBackdrop:current?.base===silverMapId&&current.localBackdrop,areas:pack.regions,markers,
    credits:{author:'Gucia Library / Hyperlayer',revision:silverMapRevision,license:'Source attribution notice',text:pack.notice,notice:'Published coordinate data and district boundaries. GuideHub working translations and original schematic. Game artwork is not included.'}})
}
export const loadSilverMap=(current?:WorldMap)=>buildSilverMap(data,current)
export const hasSilverBackdrop=(map:WorldMap)=>map.base===silverMapId&&map.image!==emptyImage

export function SilverMapBackground({map,fontSize}:{map:WorldMap;fontSize:number}){
  const colors=['#253b43','#3c3428','#393049','#293e35','#343543','#3b2e32']
  return <g className="silver-map-schematic">
    <defs><pattern id="silver-map-grid" width="128" height="128" patternUnits="userSpaceOnUse"><path d="M128 0H0V128" fill="none" stroke="#d7c6a9" strokeOpacity=".06" strokeWidth="2"/></pattern></defs>
    <rect width={map.width} height={map.height} fill="#101721"/><rect width={map.width} height={map.height} fill="url(#silver-map-grid)"/>
    {map.areas?.map((area,index)=>{
      const x=area.points.reduce((s,p)=>s+p[0],0)/area.points.length*map.width,y=area.points.reduce((s,p)=>s+p[1],0)/area.points.length*map.height
      return <g key={area.id}><polygon points={area.points.map(p=>`${p[0]*map.width},${p[1]*map.height}`).join(' ')} fill={colors[index%colors.length]} stroke="#d7c6a9" strokeOpacity=".55" strokeWidth="1.25" vectorEffect="non-scaling-stroke"/><text x={x} y={y} fontSize={fontSize} textAnchor="middle" dominantBaseline="middle" fill="#e6dccb" fillOpacity=".8" pointerEvents="none">{t(area.name)}</text></g>
    })}
  </g>
}

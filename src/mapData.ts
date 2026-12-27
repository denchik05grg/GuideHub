import {z} from 'zod'
import type {Game} from './catalog'

export const markerKinds=['chest','teleport','resource','boss','note','collectible','challenge','quest'] as const
export const markerLabels:Record<typeof markerKinds[number],string>={chest:'Сундук',teleport:'Телепорт',resource:'Ресурс',boss:'Босс',note:'Заметка',collectible:'Коллекционный предмет',challenge:'Испытание',quest:'Задание'}
const id=z.string().min(1).max(100)
const coordinate=z.number().finite().min(0).max(1)
export const mapMarkerSchema=z.object({id,kind:z.enum(markerKinds),x:coordinate,y:coordinate,
  title:z.string().max(120),note:z.string().max(2000),found:z.boolean(),region:z.string().max(120).optional(),symbol:z.enum(['gift','phone','tower','safe','mail','package']).optional(),layer:id.optional()})
const mapImage=z.string().max(12*1024*1024).regex(/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/)
const floorSchema=z.object({id,name:z.string().min(1).max(120),region:z.string().min(1).max(120),width:z.number().int().min(1).max(20000),height:z.number().int().min(1).max(20000),image:mapImage.optional(),localBackdrop:z.boolean().optional()}).refine(f=>f.width*f.height<=40_000_000)
const areaSchema=z.object({id,name:z.string().min(1).max(120),points:z.array(z.tuple([coordinate,coordinate])).min(3).max(500)})
export const worldMapSchema=z.object({id,name:z.string().min(1).max(200),
  width:z.number().int().min(1).max(20000),height:z.number().int().min(1).max(20000),
  image:mapImage,
  markers:z.array(mapMarkerSchema).max(10000),base:z.enum(['nte-hethereau-2026-06','silvernia-schematic-2026-12']).optional(),
  areas:z.array(areaSchema).max(64).optional(),localBackdrop:z.boolean().optional(),floors:z.array(floorSchema).max(64).optional(),
  credits:z.object({author:z.string().max(200),revision:z.string().max(100),license:z.enum(['AGPL-3.0','Source attribution notice']),text:z.string().min(1).max(40000),notice:z.string().max(1000)}).refine(c=>c.license!=='AGPL-3.0'||c.text.length>=1000).optional()
}).refine(m=>m.width*m.height<=40_000_000&&new Set(m.markers.map(p=>p.id)).size===m.markers.length&&(!m.areas||new Set(m.areas.map(p=>p.id)).size===m.areas.length)&&
  (!m.base||(!!m.credits&&(m.base==='nte-hethereau-2026-06'?m.width===5632&&m.height===5632:m.width===6144&&m.height===4096&&!!m.areas?.length)))&&
  (!m.floors?.length||(m.base==='silvernia-schematic-2026-12'&&new Set(m.floors.map(f=>f.id)).size===m.floors.length))&&m.markers.every(p=>!p.layer||m.floors?.some(f=>f.id===p.layer)))
export type WorldMap=z.infer<typeof worldMapSchema>
export type MapMarker=z.infer<typeof mapMarkerSchema>
export const mapLayerMarkers=(markers:MapMarker[],layer='')=>markers.filter(p=>(p.layer??'')===layer)
export const markerRegion=(pin:MapMarker)=>pin.region?.trim()||'Район не уточнён'
export function mapRegionStats(markers:MapMarker[]){
  const groups=new Map<string,{region:string;total:number;found:number;percent:number}>()
  for(const pin of markers){
    const region=markerRegion(pin),group=groups.get(region)??{region,total:0,found:0,percent:0}
    group.total++;if(pin.found)group.found++;groups.set(region,group)
  }
  return [...groups.values()].map(p=>({...p,percent:Math.round(p.found*100/p.total)})).sort((a,b)=>a.region.localeCompare(b.region))
}
const progressSchema=z.object({kind:z.literal('guidehub-map-progress'),version:z.literal(1),
  game:z.enum(['nte','silver']),mapId:id,found:z.array(id).max(10000)})
const mapExportSchema=z.object({kind:z.literal('guidehub-map'),version:z.literal(1),game:z.enum(['nte','silver']),map:worldMapSchema})

export function exportMap(game:Game,map:WorldMap){return {kind:'guidehub-map' as const,version:1 as const,game,map}}
export function exportMapProgress(game:Game,map:WorldMap){return {kind:'guidehub-map-progress' as const,version:1 as const,game,mapId:map.id,found:map.markers.filter(p=>p.found).map(p=>p.id)}}
export function importMapData(value:unknown,game:Game,current?:WorldMap):{map:WorldMap;mode:'map'|'progress';unknown:number}{
  const progress=progressSchema.safeParse(value)
  if(progress.success){
    const data=progress.data
    if(data.game!==game)throw new Error('Этот файл относится к другой игре.')
    if(!current||current.id!==data.mapId)throw new Error('Прогресс относится к другой карте. Сначала импортируй полную карту.')
    const found=new Set(data.found),known=new Set(current.markers.map(p=>p.id))
    return {mode:'progress',unknown:[...found].filter(id=>!known.has(id)).length,
      map:{...current,markers:current.markers.map(p=>({...p,found:p.found||found.has(p.id)}))}}
  }
  const result=mapExportSchema.safeParse(value)
  if(!result.success)throw new Error('Не удалось прочитать карту. Поддерживаются файлы экспорта GuideHub.')
  if(result.data.game!==game)throw new Error('Этот файл относится к другой игре.')
  if(result.data.map.base&&(result.data.map.base==='nte-hethereau-2026-06'?'nte':'silver')!==game)throw new Error('Этот файл относится к другой игре.')
  return {map:result.data.map,mode:'map',unknown:0}
}

export function mapPosition(x:number,y:number,width:number,height:number){
  if(![x,y,width,height].every(Number.isFinite)||width<=0||height<=0||x<0||y<0||x>width||y>height)return undefined
  return {x:x/width,y:y/height}
}

export function nearestUnfoundMarkers(markers:MapMarker[],origin:MapMarker,size:Pick<WorldMap,'width'|'height'>,limit=5):MapMarker[]{
  if(!Number.isFinite(size.width)||!Number.isFinite(size.height)||size.width<=0||size.height<=0||!Number.isFinite(limit)||limit<=0)return []
  return markers.filter(p=>p.id!==origin.id&&!p.found&&(p.layer??'')===(origin.layer??'')).map(pin=>({pin,distance:Math.hypot((pin.x-origin.x)*size.width,(pin.y-origin.y)*size.height)}))
    .sort((a,b)=>a.distance-b.distance||a.pin.id.localeCompare(b.pin.id)).slice(0,Math.floor(limit)).map(p=>p.pin)
}

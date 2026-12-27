import {z} from 'zod'
import {worldMapSchema,type WorldMap,type MapMarker} from './mapData'

export const nteMapId='nte-hethereau-2026-06' as const
export const nteMapRevision='d166a6e1c04b92833dd2652087afc0692d1a18ca'
export const nteMapSource='https://github.com/Maa-NTE/MaaNTE-Map/tree/'+nteMapRevision
const emptyImage='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aun0AAAAASUVORK5CYII='
const point=z.object({id:z.string().min(1).max(80),x:z.number().finite(),y:z.number().finite(),district:z.string().max(120)})
const sourceSchema=z.object({revision:z.literal(nteMapRevision),licenseText:z.string().min(1000).max(40000),notice:z.string().max(1000),groups:z.object({
  'gift-21':z.array(point).max(1000),'oracle-stone':z.array(point).max(1000),phonebooth:z.array(point).max(1000),tower:z.array(point).max(1000)
})})
const calibrationSchema=z.object({previousFrames:z.array(z.object({coordinateFrame:z.string(),sourceWidth:z.number().positive(),points:z.array(z.object({raw:z.array(z.number().finite()).min(2),map:z.array(z.number().finite()).length(2)})).length(3)}))})
type Anchor={raw:number[];map:number[]}

// Use the three published anchors for the older licensed base, rather than the expanded map's frame.
export function mapCoordinates(x:number,y:number,anchors:Anchor[],size:number){
  const [p,a,b]=anchors,dx=a.raw[0]-p.raw[0],dy=a.raw[1]-p.raw[1],ex=b.raw[0]-p.raw[0],ey=b.raw[1]-p.raw[1]
  const determinant=dx*ey-dy*ex
  if(!Number.isFinite(determinant)||Math.abs(determinant)<1e-9)throw new Error('Invalid map calibration')
  const u=((x-p.raw[0])*ey-(y-p.raw[1])*ex)/determinant,v=(dx*(y-p.raw[1])-dy*(x-p.raw[0]))/determinant
  return {x:(p.map[0]+u*(a.map[0]-p.map[0])+v*(b.map[0]-p.map[0]))/size,y:(p.map[1]+u*(a.map[1]-p.map[1])+v*(b.map[1]-p.map[1]))/size}
}

// Prepare coordinates for the expanded frame. Activating its artwork is a separate step.
export function reprojectNteMarkers(current:WorldMap,calibration:unknown):MapMarker[]{
  const map=worldMapSchema.parse(current)
  if(map.base!==nteMapId)throw new Error('Expected the legacy NTE map')
  const frameData=calibrationSchema.extend({coordinateFrame:z.literal('map-2026-08'),sourceWidth:z.literal(13056),sourceHeight:z.literal(13056),
    worldBounds:z.object({center:z.object({x:z.number().finite(),y:z.number().finite()}),size:z.object({x:z.number().finite().positive(),y:z.number().finite().positive()})})
  }).parse(calibration)
  const legacy=frameData.previousFrames.find(f=>f.coordinateFrame==='map-2026-06')
  if(!legacy||legacy.sourceWidth!==11264)throw new Error('Invalid map calibration')
  const inverse=legacy.points.map(p=>({raw:p.map,map:p.raw})),bounds=frameData.worldBounds
  return map.markers.map(pin=>{
    const world=mapCoordinates(pin.x*legacy.sourceWidth,pin.y*legacy.sourceWidth,inverse,1)
    const x=.5+(world.x-bounds.center.x)/bounds.size.x,y=.5+(world.y-bounds.center.y)/bounds.size.y
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1||y<0||y>1)throw new Error('Marker is outside the expanded map')
    return {...pin,x,y}
  })
}

const groups:Record<string,{kind:MapMarker['kind'];title:string;symbol?:MapMarker['symbol']}>={
  'gift-21':{kind:'chest',title:'Подарок «21»',symbol:'gift'},'oracle-stone':{kind:'collectible',title:'Камень Оракула'},
  phonebooth:{kind:'teleport',title:'Телефонная будка',symbol:'phone'},tower:{kind:'teleport',title:'Башня',symbol:'tower'}
}
const regions:Record<string,string>={
  '向阳岛':'Солнечный остров','米格尔区':'Мигель','米尔格':'Мигель','新赫兰德区':'Новый Херланд','新赫兰德':'Новый Херланд',
  '绘空町':'Квартал Хуэйкун','未闻浦':'Неслыханные берега','桥间地':'Междумостье','泊暮区':'Сумеречный район','全地图':'Район не уточнён'
}
export function buildNteMap(raw:unknown,calibration:unknown,current?:WorldMap){
  const data=sourceSchema.parse(raw),frame=calibrationSchema.parse(calibration).previousFrames.find(f=>f.coordinateFrame==='map-2026-06')
  if(!frame||frame.sourceWidth!==11264)throw new Error('Invalid map calibration')
  const markers:MapMarker[]=[];let skipped=0
  for(const [key,points] of Object.entries(data.groups))for(const [index,p] of points.entries()){
    const position=mapCoordinates(p.x,p.y,frame.points,frame.sourceWidth)
    if(position.x<0||position.x>1||position.y<0||position.y>1){skipped++;continue}
    markers.push({id:'maante:'+p.id,kind:groups[key].kind,symbol:groups[key].symbol,...position,title:groups[key].title+' #'+String(index+1).padStart(3,'0'),note:'',found:false,region:regions[p.district]??'Район не уточнён'})
  }
  if(current?.base===nteMapId){
    const previous=new Map(current.markers.map(p=>[p.id,p]))
    for(let i=0;i<markers.length;i++){const old=previous.get(markers[i].id);if(old)markers[i]={...markers[i],...old,symbol:old.symbol??markers[i].symbol}}
    const known=new Set(markers.map(p=>p.id));markers.push(...current.markers.filter(p=>!known.has(p.id)))
  }
  return {map:worldMapSchema.parse({id:nteMapId,base:nteMapId,name:'Этеро · база 2026-06',width:5632,height:5632,image:emptyImage,markers,
    credits:{author:'MaaNTE-Map contributors',revision:nteMapRevision,license:'AGPL-3.0',text:data.licenseText,notice:data.notice}}),skipped}
}
export async function loadNteMap(current?:WorldMap){
  const root=import.meta.env.BASE_URL+'maps/nte/'
  const [data,calibration]=await Promise.all(['locations.json','calibration.json'].map(async file=>{
    const response=await fetch(root+file);if(!response.ok)throw new Error('Не удалось загрузить карту. Попробуй ещё раз.');return response.json() as Promise<unknown>
  }))
  return buildNteMap(data,calibration,current)
}

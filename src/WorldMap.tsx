import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {MapPin,Plus,Minus,Maximize,RotateCcw,Upload,Download,Check,Trash2,Camera,ArrowRight} from 'lucide-react'
import {t,registerNames} from './i18n'
import type {Editor} from './model'
import {markerKinds,markerLabels,worldMapSchema,exportMap,exportMapProgress,importMapData,mapPosition,markerRegion,mapRegionStats,mapLayerMarkers,nearestUnfoundMarkers,type MapMarker} from './mapData'
import {gatheringGroup,gatheringPath,gatheringTitle} from './gatheringPath'
import {NteBackdrop} from './NteBackdrop'
import {loadNteMap,nteMapSource} from './nteMap'
import {MapObjectIcon,MapIconDefinitions,MapMarkerGraphic,markerSymbol} from './MapIcons'
import {MapPointGuide,hasChestGuide} from './MapPointGuide'
import {loadSilverMap,silverMapId,silverMapSource,silverBackdropForLayer,SilverMapBackground,SilverFloorBackground,hasSilverBackdrop} from './silverMap'

registerNames({
  'Expanded online map':'Расширенная онлайн-карта','Local map · June 2026':'Локальная карта · июнь 2026',
  'Collection route':'Маршрут сбора','Choose a collectible':'Выбери диковинку','Start here':'Начать отсюда',
  'Show route':'Показать маршрут','Collected → next':'Собрано → дальше','Skip point':'Пропустить точку',
  'Finish route':'Закончить маршрут','Route complete':'Маршрут пройден','Remaining':'Осталось',
  'Select a district and a resource. The line connects points directly, ignoring roads and obstacles.':'Выбери район и ресурс. Линия соединяет точки по прямой без учёта дорог и препятствий.',
  'Add markers of type Resource with the same name to create another route.':'Чтобы добавить свой маршрут, поставь точки типа «Ресурс» с одинаковым названием.',
})
registerNames({
  'World map':'Карта мира','Your map, markers and exploration progress':'Своя карта, точки и прогресс исследования',
  'Chest':'Сундук','Teleporter':'Телепорт','Resource':'Ресурс','Boss':'Босс','Note':'Заметка',
  'Upload map image':'Загрузить изображение карты','Import map / progress':'Импорт карты / прогресса',
  'Download map':'Скачать карту','Download progress':'Скачать прогресс','Add marker':'Добавить точку',
  'Cancel placement':'Отменить добавление','Click the map to place a marker.':'Нажми на карту, чтобы поставить точку.',
  'Upload a map screenshot':'Загрузи скриншот карты','Use a PNG, JPEG or WebP image from the game.':'Подойдёт изображение карты из игры в PNG, JPEG или WebP.',
  'No built-in location database yet. Add your own markers or import a GuideHub map.':'Готовой базы точек пока нет. Добавляй свои точки или импортируй карту GuideHub.',
  'Found':'Найдено','Hide found':'Скрыть найденное','Search markers':'Поиск точек','No matching markers.':'Подходящих точек нет.',
  'Select a marker on the map or in the list.':'Выбери точку на карте или в списке.',
  'Marker name':'Название точки','Marker type':'Тип точки','Notes':'Описание','Save marker':'Сохранить точку',
  'Mark as found':'Отметить найденным','Mark as not found':'Отметить ненайденным','Delete marker':'Удалить точку',
  'Delete this marker?':'Удалить эту точку?','Replace the current map? Export it first to keep your markers.':'Заменить текущую карту? Скачай её копию, чтобы сохранить точки.',
  'Map image loaded.':'Изображение карты загружено.','Map imported.':'Карта импортирована.','Progress imported. Existing marks were preserved.':'Прогресс импортирован. Прежние отметки сохранены.',
  'Some imported marker IDs are not on this map.':'Часть импортированных точек отсутствует на этой карте.',
  'This file belongs to another game.':'Этот файл относится к другой игре.',
  'This progress belongs to another map. Import the complete map first.':'Прогресс относится к другой карте. Сначала импортируй полную карту.',
  'Could not read this map. Only GuideHub exports are supported.':'Не удалось прочитать карту. Поддерживаются файлы экспорта GuideHub.',
  'Choose a PNG, JPEG or WebP file up to 8 MB.':'Выбери PNG, JPEG или WebP размером до 8 МБ.',
  'The image is too large. Maximum: 40 million pixels.':'Изображение слишком большое. Максимум — 40 миллионов пикселей.',
  'Could not open the image.':'Не удалось открыть изображение.','The file is too large. Maximum: 20 MB.':'Файл слишком большой. Максимум — 20 МБ.',
  'The image dimensions do not match this map.':'Размеры изображения не совпадают с картой.',
  'Local progress only. Automatic game account sync is not connected.':'Прогресс хранится на этом устройстве. Автосинхронизация с игрой не подключена.',
  'Drag to pan; use the wheel or zoom buttons.':'Перетаскивай карту; масштаб меняется колесом или кнопками.',
  'Zoom in':'Приблизить','Zoom out':'Отдалить','Fit map':'Показать всю карту','Fullscreen':'На весь экран',
  'Open Hethereau map':'Открыть карту Этеро','Refresh location database':'Обновить базу точек',
  'Could not load the map. Try again.':'Не удалось загрузить карту. Попробуй ещё раз.',
  'Community map loaded.':'Карта сообщества загружена.','Some points are outside this older base and were omitted.':'Часть точек находится за пределами старой основы и не добавлена.',
  'Community data; not verified in the current game version.':'Данные сообщества; не проверены в текущей версии игры.',
  'Base: June 2026. New areas are not included.':'Основа: июнь 2026. Новые территории не включены.',
  'Source and original data':'Источник и исходные данные','Data and tiles license':'Лицензия данных и тайлов',
  'Unofficial fan map. Game assets belong to Hotta Studio / Perfect World Games.':'Неофициальная фанатская карта. Игровые материалы принадлежат Hotta Studio / Perfect World Games.',
  'Location names are working translations.':'Названия мест — рабочий перевод.',
  'Floor, access requirements and photos have not been verified for this marker.':'Этаж, условия доступа и фото для этой точки пока не проверены.',
  'Region':'Район','Collectible':'Коллекционный предмет','Gift from 21':'Подарок «21»','Oracle Stone':'Камень Оракула','Phone Booth':'Телефонная будка','Tower':'Башня',
  'Hethereau · June 2026 base':'Этеро · база 2026-06','Sunny Island':'Солнечный остров','Miguel':'Мигель','New Herland':'Новый Херланд','Huikong Quarter':'Квартал Хуэйкун','Unheard Shores':'Неслыханные берега','Bridge District':'Междумостье','Dusk District':'Сумеречный район','Unspecified district':'Район не уточнён',
  'Drag to pan; pinch or use the zoom controls.':'Перетаскивай карту; масштаб меняется двумя пальцами или кнопками.',
  'All districts':'Все районы','Progress by district':'Прогресс по районам','Show district':'Показать район',
  'Progress covers all GuideHub markers in the district. It is not the in-game exploration percentage.':'Прогресс считается по всем точкам GuideHub в районе. Это не процент исследования в игре.',
  'Open Silver Palace schematic':'Открыть схему Silver Palace','Challenge':'Испытание','Quest':'Задание',
  'This is a district schematic, not a street map. Indoor and provisional source markers are excluded.':'Это схема районов, а не карта улиц. Внутренние и непроверенные точки источника исключены.',
  'Chest markers are shown initially. Enable other object types in the filters.':'Сначала показаны сундуки. Другие типы объектов включаются в фильтрах.',
  'Silver Palace schematic loaded.':'Схема Silver Palace загружена.',
  'Add backdrop (6144 × 4096)':'Добавить подложку (6144 × 4096)','Show schematic':'Показать схему','Show my backdrop':'Показать мою подложку',
  'Silver Palace needs a full 6144 × 4096 map in the same projection; a cropped screenshot will not align.':'Для Silver Palace нужна полная карта 6144 × 4096 в той же проекции; обрезанный скриншот не совпадёт с точками.',
  'Backdrop added locally. Markers and progress were preserved; check their alignment.':'Подложка добавлена локально. Точки и прогресс сохранены; проверь их совмещение.',
  'GuideHub original district schematic; coordinates by Hyperlayer.':'Оригинальная схема районов GuideHub; координаты Hyperlayer.',
  'Source attribution notice':'Условия атрибуции источника',
  'Game names and game-related rights belong to Elementa / Silver Studio.':'Игровые названия и права на игровые материалы принадлежат Elementa / Silver Studio.',
  'Surface dataset marker; not verified in the game.':'Точка наземного набора источника; не проверена в игре.',
  'Download backdrop to this device':'Загрузить подложку на устройство',
  'The image is downloaded directly from GitHub and stored in this browser.':'Изображение загружается напрямую с GitHub и сохраняется в этом браузере.',
  'Nearby uncollected markers':'Ближайшие несобранные точки','Collected → next':'Собрано → следующая','Go to next marker':'К следующей точке','Go to marker':'Перейти к точке',
  'Ordered by straight-line distance on the same layer, using current filters. This is not a walking route.':'Порядок по прямой в том же слое, с учётом фильтров. Это не пешеходный маршрут.',
  'No other uncollected markers match the current filters.':'В текущих фильтрах больше нет других несобранных точек.',
  'Layer':'Слой','Surface':'Поверхность','Download floor plan to this device':'Загрузить план этажа на устройство',
  'No floor plan is loaded. Markers use this floor’s coordinates; download its plan to see the layout.':'План этажа не загружен. Точки показаны в его координатах; загрузи план, чтобы видеть помещения.',
  'The floor plan is hidden. Show your backdrop to see the layout.':'План этажа скрыт. Включи подложку, чтобы видеть помещения.',
  'A full image with the selected layer’s dimensions and projection is required.':'Нужно полное изображение выбранного слоя с теми же размерами и проекцией.',
  'Add backdrop':'Добавить подложку',
  'Underground source marker; not verified in game.':'Точка подземного набора источника; не проверена в игре.',
  'GuideHub progress for this district and layer, not the in-game exploration percentage.':'Прогресс считается по всем точкам GuideHub в районе и выбранном слое. Это не процент исследования в игре.',
  'Provisional source markers are excluded. Surface and underground levels are counted separately.':'Предварительные точки источника исключены. Поверхность и подземные уровни считаются отдельно.',
  'This is a district schematic, not a street map.':'Это схема районов, а не карта улиц.',
  'Search results across all districts and layers':'Результаты поиска по всем районам и слоям',
  'Object type and Hide found filters still apply.':'Фильтры типов и скрытие найденного учитываются.',
  'Open Silver Palace map':'Открыть карту Silver Palace',
  'Loading map…':'Загружаем карту…',
  'Map not loaded':'Карта не загружена',
  'Map not loaded. Check your connection and retry.':'Карта не загружена. Проверь интернет и повтори загрузку.',
  'Retry map download':'Повторить загрузку карты',
  'The city map and floor plans download automatically and are saved on this device.':'Карта города и планы этажей загружаются автоматически и сохраняются на этом устройстве.',
})
type View={x:number;y:number;width:number;height:number}

function download(value:unknown,name:string){
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a')
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function readImage(file:File):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Не удалось открыть изображение.'));reader.readAsDataURL(file)})}

export function WorldMap({game,p,patch}:Editor){
  const map=p.worldMap,svg=useRef<SVGSVGElement>(null),canvas=useRef<HTMLDivElement>(null)
  const mapRef=useRef(map);mapRef.current=map
  const mounted=useRef(true),drag=useRef<{pointerId:number;x:number;y:number;view:View;inverse:DOMMatrix;moved:boolean;markerId?:string}|undefined>(undefined)
  const viewRef=useRef<View>({x:0,y:0,width:1000,height:700}),frame=useRef<number|undefined>(undefined)
  const [view,renderView]=useState<View>(viewRef.current)
  const touches=useRef(new Map<number,{x:number;y:number}>()),pinch=useRef<{distance:number;view:View;anchor:DOMPoint;inverse:DOMMatrix}|undefined>(undefined),suppressClick=useRef(false)
  const [adding,setAdding]=useState(false),[selected,select]=useState(''),[query,search]=useState(''),[hideFound,hide]=useState(false)
  const [kinds,setKinds]=useState<string[]>(()=>p.worldMap?.base===silverMapId?['chest']:[...markerKinds]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  const [canvasSize,resizeCanvas]=useState({width:0,height:0})
  const [withPhoto,filterPhoto]=useState(false)
  const [expanded,setExpanded]=useState(true)
  const [route,setRoute]=useState<{group:string;ids:string[]}>()
  const [selectedRegion,setRegion]=useState('')
  const [selectedLayer,setLayer]=useState('')
  const searchTarget=useRef<MapMarker|undefined>(undefined)
  const backdropAttempts=useRef(new Set<string>())
  const floor=map?.base===silverMapId?map.floors?.find(f=>f.id===selectedLayer):undefined,layer=floor?.id??''
  const dimensions={width:floor?.width??map?.width??1000,height:floor?.height??map?.height??700}
  const backdropAvailable=!!map&&hasSilverBackdrop(map,layer),backdropShown=floor?!!floor.image&&floor.localBackdrop!==false:!!map?.localBackdrop
  const marker=map?.markers.find(p=>p.id===selected&&(p.layer??'')===layer)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(frame.current!==undefined)cancelAnimationFrame(frame.current)}},[])
  function paintView(){
    const next=viewRef.current
    svg.current?.setAttribute('viewBox',`${next.x} ${next.y} ${next.width} ${next.height}`)
  }
  function setView(update:View|((old:View)=>View)){
    if(frame.current!==undefined){cancelAnimationFrame(frame.current);frame.current=undefined}
    viewRef.current=typeof update==='function'?update(viewRef.current):update
    paintView();renderView(viewRef.current)
  }
  function panView(next:View){
    viewRef.current=next
    if(frame.current===undefined)frame.current=requestAnimationFrame(()=>{frame.current=undefined;paintView()})
  }
  function finishPan(){setView(viewRef.current)}
  function clearMapSelection(){
    const selection=window.getSelection()
    if(selection&&!selection.isCollapsed&&((selection.anchorNode&&svg.current?.contains(selection.anchorNode))||(selection.focusNode&&svg.current?.contains(selection.focusNode))))selection.removeAllRanges()
  }
  const fit=()=>{if(map)setView({x:0,y:0,...dimensions})}
  useEffect(()=>{
    fit()
    const target=searchTarget.current;searchTarget.current=undefined
    if(target&&(target.layer??'')===layer)focusMarker(target);else select('')
    setRoute(undefined)
    setAdding(false);setRegion('')
  },[map?.id,layer,dimensions.width,dimensions.height])
  useEffect(()=>{setLayer('')},[map?.id])
  useEffect(()=>{
    if(map?.base===silverMapId&&!map.floors?.length)patch({worldMap:loadSilverMap(map)})
  },[map?.id,map?.floors?.length])
  useEffect(()=>{
    if(map?.base!==silverMapId)return
    const key=map.id+':'+layer
    if(backdropAvailable){backdropAttempts.current.delete(key);return}
    if(busy||backdropAttempts.current.has(key))return
    backdropAttempts.current.add(key)
    void downloadSilverBackdrop()
  },[map?.id,layer,backdropAvailable,busy])
  useEffect(()=>{
    const el=svg.current;if(!el)return
    const observer=new ResizeObserver(([entry])=>{const {width,height}=entry.contentRect;resizeCanvas(old=>old.width===width&&old.height===height?old:{width,height})})
    observer.observe(el);return()=>observer.disconnect()
  },[map?.id])
  function zoom(factor:number,anchor?:{x:number;y:number}){
    if(!map)return
    setView(old=>{const width=Math.max(dimensions.width/16,Math.min(dimensions.width*2,old.width*factor)),ratio=width/old.width
      const point=anchor??{x:old.x+old.width/2,y:old.y+old.height/2}
      return {x:point.x-(point.x-old.x)*ratio,y:point.y-(point.y-old.y)*ratio,width,height:old.height*ratio}})
  }
  function svgPoint(clientX:number,clientY:number){
    const matrix=svg.current?.getScreenCTM()
    if(!matrix)return undefined
    return new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse())
  }
  useEffect(()=>{
    const el=svg.current;if(!el||!map)return
    const wheel=(event:WheelEvent)=>{event.preventDefault();zoom(Math.exp(Math.max(-200,Math.min(200,event.deltaY))*.003),svgPoint(event.clientX,event.clientY))}
    el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)
  },[map?.id,layer,dimensions.width,dimensions.height])
  useEffect(()=>{
    const el=svg.current;if(!el)return
    const preventSelection=(event:Event)=>event.preventDefault()
    el.addEventListener('selectstart',preventSelection)
    return()=>el.removeEventListener('selectstart',preventSelection)
  },[map?.id])
  async function image(file?:File,targetLayer=layer){
    if(!file)return
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){setMessage('Выбери PNG, JPEG или WebP размером до 8 МБ.');return}
    const silverBackdrop=map?.base===silverMapId
    const targetFloor=map?.floors?.find(f=>f.id===targetLayer),expected=targetFloor??map
    if(targetLayer&&!targetFloor)return
    if(map&&!silverBackdrop&&!confirm(t('Заменить текущую карту? Скачай её копию, чтобы сохранить точки.')))return
    setBusy(true)
    try{
      const bitmap=await createImageBitmap(file),width=bitmap.width,height=bitmap.height;bitmap.close()
      if(width*height>40_000_000||width>20000||height>20000)throw new Error('Изображение слишком большое. Максимум — 40 миллионов пикселей.')
      if(silverBackdrop&&expected&&(width!==expected.width||height!==expected.height))throw new Error(t('Нужно полное изображение выбранного слоя с теми же размерами и проекцией.')+` (${expected.width} × ${expected.height})`)
      const data=await readImage(file)
      if(mounted.current){
        if(silverBackdrop&&map){
          const latest=mapRef.current;if(latest?.base!==silverMapId||latest.id!==map.id)return
          if(targetLayer&&!latest.floors?.some(f=>f.id===targetLayer))return
          patch({worldMap:worldMapSchema.parse(targetLayer?{...latest,floors:latest.floors?.map(f=>f.id===targetLayer?{...f,image:data,localBackdrop:true}:f)}:{...latest,image:data,localBackdrop:true})});setMessage('Подложка добавлена локально. Точки и прогресс сохранены; проверь их совмещение.')
        }
        else{patch({worldMap:worldMapSchema.parse({id:crypto.randomUUID(),name:file.name.slice(0,200),width,height,image:data,markers:[]})});setMessage('Изображение карты загружено.')}
      }
    }catch(error){if(mounted.current)setMessage(error instanceof Error?error.message:'Не удалось открыть изображение.')}
    finally{if(mounted.current)setBusy(false)}
  }
  async function importFile(file?:File){
    if(!file)return
    if(file.size>20*1024*1024){setMessage('Файл слишком большой. Максимум — 20 МБ.');return}
    setBusy(true)
    try{
      const imported=importMapData(JSON.parse(await file.text()),game,map)
      if(imported.mode==='map'){
        const images=[...(!imported.map.base||hasSilverBackdrop(imported.map)?[imported.map]:[]),...(imported.map.floors??[]).filter(f=>f.image)]
        for(const entry of images){
          const response=await fetch(entry.image!),bitmap=await createImageBitmap(await response.blob())
          const valid=bitmap.width===entry.width&&bitmap.height===entry.height;bitmap.close()
          if(!valid)throw new Error('Размеры изображения не совпадают с картой.')
        }
      }
      if(!mounted.current)return
      if(imported.mode==='map'&&map&&!confirm(t('Заменить текущую карту? Скачай её копию, чтобы сохранить точки.')))return
      patch({worldMap:imported.map});setMessage(imported.unknown?'Часть импортированных точек отсутствует на этой карте.':imported.mode==='progress'?'Прогресс импортирован. Прежние отметки сохранены.':'Карта импортирована.')
    }catch(error){if(mounted.current)setMessage(error instanceof Error&&!String(error.message).includes('JSON')?error.message:'Не удалось прочитать карту. Поддерживаются файлы экспорта GuideHub.')}
    finally{if(mounted.current)setBusy(false)}
  }
  async function openNte(){
    if(busy)return
    if(map&&!map.base&&!confirm(t('Заменить текущую карту? Скачай её копию, чтобы сохранить точки.')))return
    setBusy(true)
    try{const result=await loadNteMap(map);if(mounted.current){patch({worldMap:result.map});setMessage(result.skipped?'Часть точек находится за пределами старой основы и не добавлена.':'Карта сообщества загружена.')}}
    catch{if(mounted.current)setMessage('Не удалось загрузить карту. Попробуй ещё раз.')}
    finally{if(mounted.current)setBusy(false)}
  }
  function openSilver(){
    if(busy)return
    if(map&&map.base!==silverMapId&&!confirm(t('Заменить текущую карту? Скачай её копию, чтобы сохранить точки.')))return
    try{patch({worldMap:loadSilverMap(map)});setKinds(layer?[...markerKinds]:['chest']);setMessage('')}
    catch{setMessage('Не удалось загрузить карту. Попробуй ещё раз.')}
  }
  async function downloadSilverBackdrop(){
    if(busy||map?.base!==silverMapId)return
    const targetLayer=layer,url=silverBackdropForLayer(targetLayer)
    if(!url)return
    setBusy(true)
    try{
      const request=(address:string)=>fetch(address,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
      const primary=await request(url).catch(()=>undefined)
      const response=primary?.ok?primary:await request(url.replace('https://raw.githubusercontent.com/Mercynuonuo/gucia-library-map/','https://cdn.jsdelivr.net/gh/Mercynuonuo/gucia-library-map@'))
      if(!response.ok||Number(response.headers.get('content-length'))>8*1024*1024)throw new Error('Не удалось загрузить карту. Попробуй ещё раз.')
      const blob=await response.blob()
      if(blob.size>8*1024*1024)throw new Error('Выбери PNG, JPEG или WebP размером до 8 МБ.')
      await image(new File([blob],'silver-source.webp',{type:'image/webp'}),targetLayer)
    }catch{setMessage('Не удалось загрузить карту. Попробуй ещё раз.')}
    finally{if(mounted.current)setBusy(false)}
  }
  function changeMarker(values:Partial<MapMarker>){if(map&&marker)patch({worldMap:{...map,markers:map.markers.map(p=>p.id===marker.id?{...p,...values}:p)}})}
  function markerFormValues(form:HTMLFormElement){
    const data=new FormData(form),title=String(data.get('title')).trim(),original=marker?.title??''
    return {title:title===(map?.base?t(original):original).trim()?original:title,kind:data.get('kind') as MapMarker['kind'],note:String(data.get('note')).trim()}
  }
  function focusMarker(pin:MapMarker,zoomFactor=4){select(pin.id);if(map)setView(old=>{const width=Math.min(old.width,dimensions.width/zoomFactor),height=old.height*width/old.width;return {x:pin.x*dimensions.width-width/2,y:pin.y*dimensions.height-height/2,width,height}})}
  function openSearchMarker(pin:MapMarker){
    setRoute(undefined);setRegion('')
    if((pin.layer??'')===layer)focusMarker(pin)
    else{searchTarget.current=pin;setLayer(pin.layer??'')}
    canvas.current?.scrollIntoView({block:'nearest'})
  }
  function collectAndNext(form:HTMLFormElement|null){
    if(!map||!marker||!nearby.length)return
    const next=nearby[0],updated:MapMarker={...marker,...(form?markerFormValues(form):{}),found:true}
    patch({worldMap:{...map,markers:map.markers.map(p=>p.id===marker.id?updated:p)}})
    focusMarker(next)
  }
  function chooseRegion(next:string){setRoute(undefined);setRegion(next);select('')}
  function showRegion(){
    if(!map||!region)return
    const pins=layerPins.filter(p=>markerRegion(p)===region)
    fitPins(pins)
  }
  function fitPins(pins:MapMarker[]){
    if(!pins.length)return
    const xs=pins.map(p=>p.x*dimensions.width),ys=pins.map(p=>p.y*dimensions.height),left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys)
    const aspect=viewRef.current.width/viewRef.current.height,width=Math.max(dimensions.width/16,(right-left)*1.2,(bottom-top)*1.2*aspect),height=width/aspect
    setView({x:(left+right-width)/2,y:(top+bottom-height)/2,width,height})
  }
  function down(event:PointerEvent<SVGSVGElement>){
    if(!map||event.button!==0)return
    event.preventDefault()
    clearMapSelection()
    if(!touches.current.size)suppressClick.current=false
    touches.current.set(event.pointerId,{x:event.clientX,y:event.clientY})
    if(touches.current.size===2){
      finishPan()
      const [a,b]=[...touches.current.values()],inverse=svg.current?.getScreenCTM()?.inverse()
      if(inverse){pinch.current={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),view:{...viewRef.current},anchor:new DOMPoint((a.x+b.x)/2,(a.y+b.y)/2).matrixTransform(inverse),inverse};drag.current=undefined;suppressClick.current=true}
      event.currentTarget.setPointerCapture(event.pointerId);return
    }
    const inverse=event.currentTarget.getScreenCTM()?.inverse()
    if(!inverse)return
    event.currentTarget.setPointerCapture(event.pointerId)
    const markerId=(event.target as Element).closest('[data-marker]')?.getAttribute('data-marker')??undefined
    drag.current={pointerId:event.pointerId,x:event.clientX,y:event.clientY,view:{...viewRef.current},inverse,moved:false,markerId}
  }
  function move(event:PointerEvent<SVGSVGElement>){
    if(!map)return
    if(touches.current.has(event.pointerId))touches.current.set(event.pointerId,{x:event.clientX,y:event.clientY})
    const gesture=pinch.current
    if(gesture&&touches.current.size===2){
      const [a,b]=[...touches.current.values()],width=Math.max(dimensions.width/16,Math.min(dimensions.width*2,gesture.view.width*gesture.distance/Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))))
      const center=new DOMPoint((a.x+b.x)/2,(a.y+b.y)/2).matrixTransform(gesture.inverse),ratio=width/gesture.view.width
      setView({x:gesture.anchor.x-(center.x-gesture.view.x)*ratio,y:gesture.anchor.y-(center.y-gesture.view.y)*ratio,width,height:gesture.view.height*ratio});return
    }
    const d=drag.current;if(!d||d.pointerId!==event.pointerId)return
    const dx=event.clientX-d.x,dy=event.clientY-d.y
    if(Math.hypot(dx,dy)>5)d.moved=true
    if(d.moved){
      suppressClick.current=true
      clearMapSelection()
      const start=new DOMPoint(d.x,d.y).matrixTransform(d.inverse),point=new DOMPoint(event.clientX,event.clientY).matrixTransform(d.inverse)
      panView({...d.view,x:d.view.x-(point.x-start.x),y:d.view.y-(point.y-start.y)})
    }
  }
  function up(event:PointerEvent<SVGSVGElement>){
    finishPan()
    touches.current.delete(event.pointerId)
    if(pinch.current){pinch.current=undefined;drag.current=undefined;return}
    const d=drag.current;drag.current=undefined
    if(d&&!d.moved&&d.markerId&&!suppressClick.current){select(d.markerId);return}
    if(!d||d.moved||!map||!adding||suppressClick.current||busy||map.markers.length>=10000)return
    const point=svgPoint(event.clientX,event.clientY),position=point&&mapPosition(point.x,point.y,dimensions.width,dimensions.height)
    if(!position)return
    const marker:MapMarker={id:crypto.randomUUID(),kind:'chest',...position,title:'',note:'',found:false,region:region||floor?.region,layer:layer||undefined}
    patch({worldMap:{...map,markers:[...map.markers,marker]}});select(marker.id);setAdding(false)
  }
  const photoGuides=game==='nte'&&map?.base==='nte-hethereau-2026-06'
  const layerPins=mapLayerMarkers(map?.markers??[],layer)
  const filterKinds=markerKinds.filter(kind=>(kind!=='challenge'&&kind!=='quest')||layerPins.some(p=>p.kind===kind))
  const regions=mapRegionStats(layerPins),region=regions.some(p=>p.region===selectedRegion)?selectedRegion:''
  const regionPins=layerPins.filter(p=>!region||markerRegion(p)===region)
  const found=regionPins.filter(p=>p.found).length
  const term=query.trim().toLowerCase(),globalSearch=!route&&map?.base===silverMapId&&!!term
  const matches=(pin:MapMarker)=>kinds.includes(pin.kind)&&(!hideFound||!pin.found)&&(!photoGuides||!withPhoto||hasChestGuide(pin.id))&&[pin.title,map?.base?t(pin.title):'',pin.note,markerLabels[pin.kind],t(markerLabels[pin.kind])].join(' ').toLowerCase().includes(term)
  const groups=new Map<string,MapMarker[]>()
  for(const pin of regionPins){
    const group=gatheringGroup(pin)
    if(!group)continue
    if(!groups.has(group))groups.set(group,[])
    groups.get(group)!.push(pin)
  }
  const byId=new Map(route?regionPins.map(pin=>[pin.id,pin] as const):[])
  const stops=(route?.ids??[]).map(id=>byId.get(id)).filter((pin):pin is MapMarker=>!!pin&&!pin.found&&gatheringGroup(pin)===route?.group)
  const routePin=route?groups.get(route.group)?.[0]:undefined
  const current=stops[0]
  const startRoute=(key:string,origin?:MapMarker)=>{
    const pins=groups.get(key)??[]
    if(!key||!pins.length){setRoute(undefined);select('');return}
    const view=viewRef.current
    const center={x:(view.x+view.width/2)/dimensions.width,y:(view.y+view.height/2)/dimensions.height}
    const path=gatheringPath(pins,dimensions,origin??center)
    setRoute({group:key,ids:path.map(pin=>pin.id)})
    setAdding(false)
    if(path.length){focusMarker(path[0],12);canvas.current?.scrollIntoView({block:'nearest'})}else select('')
  }
  function advanceRoute(collect:boolean){
    if(!map||!current||!route)return
    if(collect)patch({worldMap:{...map,markers:map.markers.map(pin=>pin.id===current.id?{...pin,found:true}:pin)}})
    else setRoute({...route,ids:[...stops.slice(1).map(pin=>pin.id),current.id]})
    if(stops[1])focusMarker(stops[1],12);else select('')
  }
  const numbers=new Map(stops.map((pin,i)=>[pin.id,i+1]))
  const visible=route?stops:regionPins.filter(matches),listPins=globalSearch?map.markers.filter(matches):visible
  const nearby=map?.base===silverMapId&&marker?nearestUnfoundMarkers(visible,marker,dimensions):[]
  const radius=12*Math.max(view.width/(canvasSize.width||700),view.height/(canvasSize.height||650))
  return <section className="world-map">
    <div className="title"><div><h1>{t('Карта мира')}</h1><p>{t('Своя карта, точки и прогресс исследования')}</p></div></div>
    <div className="actions world-map-tools">
      {game==='nte'&&<button className="primary" disabled={busy} onClick={()=>void openNte()}>{t(map?.base?'Обновить базу точек':'Открыть карту Этеро')}</button>}
      {game==='silver'&&<button className="primary" disabled={busy} onClick={openSilver}>{t(map?.base===silverMapId?'Обновить базу точек':'Открыть карту Silver Palace')}</button>}
      <label className="soft world-map-upload"><Upload size={16}/>{map?.base===silverMapId?`${t('Добавить подложку')} (${dimensions.width} × ${dimensions.height})`:t('Загрузить изображение карты')}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{void image(e.target.files?.[0]);e.target.value=''}}/></label>
      {map&&backdropAvailable&&<button type="button" className="soft" onClick={()=>patch({worldMap:floor?{...map,floors:map.floors?.map(f=>f.id===layer?{...f,localBackdrop:!backdropShown}:f)}:{...map,localBackdrop:!backdropShown}})}>{t(backdropShown?'Показать схему':'Показать мою подложку')}</button>}
      {map?.base===silverMapId&&!backdropAvailable&&<button type="button" className="soft" disabled={busy} onClick={()=>void downloadSilverBackdrop()}><Download size={16}/>{t(busy?'Загружаем карту…':'Повторить загрузку карты')}</button>}
      <label className="soft world-map-upload"><Upload size={16}/>{t('Импорт карты / прогресса')}<input type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>
      {map&&<><button className="soft" disabled={busy} onClick={()=>download(exportMap(game,map),'GuideHub-'+game+'-map.json')}><Download size={16}/>{t('Скачать карту')}</button>
      <button className="soft" disabled={busy} onClick={()=>download(exportMapProgress(game,map),'GuideHub-'+game+'-progress.json')}>{t('Скачать прогресс')}</button></>}
    </div>
    {message&&<p role="status">{t(message)}</p>}
    {!map?<div className="card empty-guide"><MapPin size={32}/><h2>{t(game==='nte'?'Открыть карту Этеро':'Открыть карту Silver Palace')}</h2><p>{t(game==='silver'?'Карта города и планы этажей загружаются автоматически и сохраняются на этом устройстве.':'Подойдёт изображение карты из игры в PNG, JPEG или WebP.')}</p></div>:<>
      {map.base==='nte-hethereau-2026-06'&&<p className="world-map-note"><label><input type="checkbox" checked={expanded} onChange={e=>setExpanded(e.target.checked)}/> {t('Расширенная онлайн-карта')}</label> · {expanded?<a href="https://github.com/Maa-NTE/MapSource" target="_blank" rel="noreferrer">MaaNTE MapSource</a>:t('Локальная карта · июнь 2026')} · {t('Данные сообщества; не проверены в текущей версии игры.')} {t('Названия мест — рабочий перевод.')}</p>}
      {map.base===silverMapId&&<p className="world-map-note">{!backdropShown&&t(!backdropAvailable?busy?'Загружаем карту…':'Карта не загружена. Проверь интернет и повтори загрузку.':floor?'План этажа скрыт. Включи подложку, чтобы видеть помещения.':'Это схема районов, а не карта улиц.')} {t('Предварительные точки источника исключены. Поверхность и подземные уровни считаются отдельно.')} {!floor&&t('Сначала показаны сундуки. Другие типы объектов включаются в фильтрах.')} {t('Названия мест — рабочий перевод.')} {!backdropAvailable&&t('Карта города и планы этажей загружаются автоматически и сохраняются на этом устройстве.')}</p>}
      <div className="world-map-filters">
        {map.base===silverMapId&&<label>{t('Слой')}<select aria-label={t('Слой')} className="map-layer-select" value={layer} onChange={e=>{setLayer(e.target.value);setKinds(e.target.value?[...markerKinds]:['chest'])}}><option value="">{t('Поверхность')}</option>{map.floors?.map(f=><option key={f.id} value={f.id}>{t(f.name)}</option>)}</select></label>}
        <input type="search" disabled={!!route} value={route?'':query} onChange={e=>search(e.target.value)} aria-label={t('Поиск точек')} placeholder={t('Поиск точек')}/>
        <label>{t('Район')}<select className="map-region-select" value={region} onChange={e=>chooseRegion(e.target.value)}><option value="">{t('Все районы')}</option>{regions.map(p=><option key={p.region} value={p.region}>{t(p.region)}</option>)}</select></label>
        {region&&<button type="button" className="soft" onClick={showRegion}><MapPin size={16}/>{t('Показать район')}</button>}
        {filterKinds.map(kind=><label key={kind}><input type="checkbox" disabled={!!route} checked={route?route.group.startsWith(kind+'|'):kinds.includes(kind)} onChange={e=>setKinds(e.target.checked?[...kinds,kind]:kinds.filter(k=>k!==kind))}/><MapObjectIcon name={kind}/>{t(markerLabels[kind])}</label>)}
        <label><input type="checkbox" disabled={!!route} checked={!!route||hideFound} onChange={e=>hide(e.target.checked)}/>{t('Скрыть найденное')}</label>
        {photoGuides&&<label><input type="checkbox" disabled={!!route} checked={!route&&withPhoto} onChange={e=>filterPhoto(e.target.checked)}/><Camera size={16}/>{t('С фото')}</label>}
      </div>
      {(game==='nte'||groups.size>0)&&<div className="gather-route">
        <details className="gather-picker">
          <summary>{t('Маршрут сбора')} · {routePin
            ?<><MapObjectIcon name={markerSymbol(routePin)}/>{t(gatheringTitle(routePin)||markerLabels[routePin.kind])}</>
            :t('Выбери диковинку')}</summary>
          <div>{[...groups].map(([key,pins])=>{
            const first=pins[0],remaining=pins.filter(pin=>!pin.found).length
            return <button type="button" key={key} disabled={!remaining||map.base===silverMapId&&!backdropAvailable}
              aria-pressed={route?.group===key} onClick={event=>{
                event.currentTarget.closest('details')!.open=false
                startRoute(key,marker)
              }}>
              <MapObjectIcon name={markerSymbol(first)} size={22}/>
              <span>{t(gatheringTitle(first)||markerLabels[first.kind])}</span>
              <small>{remaining}/{pins.length}</small>
            </button>
          })}</div>
        </details>
        {marker&&gatheringGroup(marker)&&!marker.found&&<button className="soft" onClick={()=>startRoute(gatheringGroup(marker),marker)}>{t('Начать отсюда')}</button>}
        {current&&<button className="soft" onClick={()=>fitPins(stops)}>{t('Показать маршрут')}</button>}
        {route&&<button className="soft" onClick={()=>startRoute('')}>{t('Закончить маршрут')}</button>}
        <small>{t('Выбери район и ресурс. Линия соединяет точки по прямой без учёта дорог и препятствий.')} {t('Чтобы добавить свой маршрут, поставь точки типа «Ресурс» с одинаковым названием.')}</small>
      </div>}
      <div className="world-map-summary"><b>{floor?t(floor.name):map.base===silverMapId?t('Сильверния'):map.base?t(map.name):map.name}</b><span>{region&&<>{t(region)} · </>}{t('Найдено')}: {found} / {regionPins.length}</span></div>
      {!!regions.length&&<details className="map-region-progress"><summary>{t('Прогресс по районам')}</summary><p className="world-map-note">{t('Прогресс считается по всем точкам GuideHub в районе и выбранном слое. Это не процент исследования в игре.')}</p><div className="map-region-grid">
        {regions.map(p=><button type="button" className="map-region-card" key={p.region} aria-pressed={region===p.region} onClick={()=>chooseRegion(p.region)}><b>{t(p.region)}</b><span>{t('Найдено')}: {p.found} / {p.total} · {p.percent}%</span><progress max={p.total} value={p.found} aria-label={t(p.region)}/></button>)}
      </div></details>}
      <div className="world-map-layout">
        <div className="world-map-canvas" ref={canvas} aria-busy={map.base===silverMapId&&!backdropAvailable&&busy}>
          <div className="world-map-controls">
            <button aria-label={t('Приблизить')} onClick={()=>zoom(.8)}><Plus size={19}/></button><button aria-label={t('Отдалить')} onClick={()=>zoom(1.25)}><Minus size={19}/></button>
            <button aria-label={t('Показать всю карту')} onClick={fit}><RotateCcw size={18}/></button>
            <button aria-label={t('На весь экран')} onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void canvas.current?.requestFullscreen().catch(()=>{})}}><Maximize size={18}/></button>
            <button aria-pressed={adding} onClick={()=>{setRoute(undefined);setAdding(!adding)}}>{t(adding?'Отменить добавление':'Добавить точку')}</button>
          </div>
          <svg ref={svg} role="group" aria-label={map.name} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} className={adding?'placing':''}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onDragStart={e=>e.preventDefault()} onPointerCancel={()=>{finishPan();drag.current=undefined;pinch.current=undefined;touches.current.clear()}}>
            <MapIconDefinitions/>
            {map.base==='nte-hethereau-2026-06'?<NteBackdrop expanded={expanded} view={view} size={canvasSize} fallback={()=>setExpanded(false)}/> :map.base===silverMapId&&!backdropAvailable?<SilverFloorBackground {...dimensions} name={busy?'Загружаем карту…':'Карта не загружена'} fontSize={radius*1.15}/>:floor?backdropShown?<image href={floor.image} x={0} y={0} {...dimensions}/>:<SilverFloorBackground {...dimensions} name={floor.name} fontSize={radius*1.15}/>:map.base===silverMapId&&!map.localBackdrop?<SilverMapBackground map={map} fontSize={radius*1.15}/>:<image href={map.image} x={0} y={0} width={map.width} height={map.height}/>}
            {(map.base!==silverMapId||backdropAvailable)&&stops.length>1&&<g pointerEvents="none" fill="none" strokeLinejoin="round" strokeLinecap="round">
              {['#151424','#ffdb74'].map((stroke,i)=><polyline key={stroke} points={stops.map(pin=>[pin.x*dimensions.width,pin.y*dimensions.height].join(',')).join(' ')} stroke={stroke} strokeWidth={i?3:6} vectorEffect="non-scaling-stroke"/>)}
            </g>}
            {(map.base!==silverMapId||backdropAvailable)&&visible.map(pin=><g key={pin.id} data-marker={pin.id} transform={`translate(${pin.x*dimensions.width} ${pin.y*dimensions.height})`} role="button" tabIndex={0} aria-label={(pin.title?(map.base?t(pin.title):pin.title):t(markerLabels[pin.kind]))+(pin.found?' · '+t('Найдено'):'')}
              onClick={e=>{e.stopPropagation();if(!suppressClick.current)select(pin.id)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(pin.id)}}}>
              <title>{pin.title?(map.base?t(pin.title):pin.title):t(markerLabels[pin.kind])}</title><MapMarkerGraphic pin={pin} radius={radius} selected={selected===pin.id}/>
              {route&&<g pointerEvents="none" transform={`translate(0 ${-radius*1.35})`}><circle r={radius*.84} fill={pin===current?'#ffdb74':'#191927'} stroke="#ffdb74" strokeWidth={radius*.1}/><text y={radius*.34} textAnchor="middle" fontSize={radius*.95} fontWeight={800} fill={pin===current?'#151424':'white'}>{numbers.get(pin.id)}</text></g>}
            </g>)}
          </svg>
          {route&&<div className="gather-controls"><b aria-live="polite">{current?<>{t('Осталось')} · {stops.length}</>:t('Маршрут пройден')}</b>
            {current&&<><button className="soft" onClick={()=>focusMarker(current,12)}>{t(current.title||markerLabels[current.kind])}</button>
            {stops.length>1&&<button className="soft" onClick={()=>advanceRoute(false)}>{t('Пропустить точку')}</button>}
            <button className="primary" onClick={()=>advanceRoute(true)}><Check size={16}/>{t('Собрано → дальше')}</button></>}
            <button className="soft" aria-label={t('Закончить маршрут')} onClick={()=>startRoute('')}>×</button></div>}
          {!route&&<small className="world-map-hint">{t(adding?'Нажми на карту, чтобы поставить точку.':'Перетаскивай карту; масштаб меняется двумя пальцами или кнопками.')}</small>}
        </div>
        <aside className="world-map-panel card">
          {marker?<form key={marker.id} onSubmit={e=>{e.preventDefault();changeMarker(markerFormValues(e.currentTarget))}}>
            {map.base&&marker.id.startsWith('maante:')&&<div className="world-map-note"><b>{t(marker.title)}</b><p>{t('Район')}: {t(marker.region??'Район не уточнён')}</p>{!hasChestGuide(marker.id)&&<p>{t('Этаж, условия доступа и фото для этой точки пока не проверены.')}</p>}</div>}
            {map.base===silverMapId&&marker.id.startsWith('gucia:')&&<div className="world-map-note"><b>{t(marker.title)}</b><p>{t('Район')}: {t(marker.region??'Район не уточнён')}</p>{floor&&<p>{t(floor.name)}</p>}<p>{t(floor?'Точка подземного набора источника; не проверена в игре.':'Точка наземного набора источника; не проверена в игре.')}</p></div>}
            {photoGuides&&markerSymbol(marker)==='gift'&&<MapPointGuide key={marker.id} id={marker.id}/>}
            <label>{t('Название точки')}<input name="title" maxLength={120} defaultValue={map.base?t(marker.title):marker.title} placeholder={t(markerLabels[marker.kind])}/></label>
            <label>{t('Тип точки')}<select name="kind" defaultValue={marker.kind}>{markerKinds.map(kind=><option key={kind} value={kind}>{t(markerLabels[kind])}</option>)}</select></label>
            <label>{t('Описание')}<textarea name="note" aria-label={t('Описание')} maxLength={2000} defaultValue={marker.note}/></label>
            <button className="soft" type="submit">{t('Сохранить точку')}</button>
            <button className={marker.found?'soft':'primary'} type="button" onClick={()=>changeMarker({found:!marker.found})}><Check size={16}/>{t(marker.found?'Отметить ненайденным':'Отметить найденным')}</button>
            {map.base===silverMapId&&nearby.length>0&&<button className="primary" type="button" onClick={e=>collectAndNext(e.currentTarget.form)}><ArrowRight size={16}/>{t(marker.found?'К следующей точке':'Собрано → следующая')}</button>}
            <button className="soft" type="button" onClick={()=>{if(confirm(t('Удалить эту точку?'))){patch({worldMap:{...map,markers:map.markers.filter(p=>p.id!==marker.id)}});select('')}}}><Trash2 size={16}/>{t('Удалить точку')}</button>
          </form>:<p>{t('Выбери точку на карте или в списке.')}</p>}
          {map.base===silverMapId&&marker&&<section className="world-map-nearby"><h3>{t('Ближайшие несобранные точки')}</h3><p className="world-map-note">{t('Порядок по прямой в том же слое, с учётом фильтров. Это не пешеходный маршрут.')}</p>
            {nearby.length?nearby.map(pin=><button className="soft" type="button" key={pin.id} data-nearby={pin.id} aria-label={t('Перейти к точке')+': '+t(pin.title||markerLabels[pin.kind])} onClick={()=>focusMarker(pin)}><MapObjectIcon name={markerSymbol(pin)}/><span>{t(pin.title||markerLabels[pin.kind])}</span><ArrowRight size={14}/></button>):<p className="world-map-note">{t('В текущих фильтрах больше нет других несобранных точек.')}</p>}
          </section>}
          {globalSearch&&<p className="world-map-note" aria-live="polite">{t('Результаты поиска по всем районам и слоям')}: {listPins.length}. {t('Фильтры типов и скрытие найденного учитываются.')}</p>}
          <div className="world-map-list">{!listPins.length&&<p>{t('Подходящих точек нет.')}</p>}{listPins.map(pin=><button className="soft" key={pin.id} aria-pressed={pin.id===selected} onClick={()=>globalSearch?openSearchMarker(pin):focusMarker(pin)}><MapObjectIcon name={markerSymbol(pin)}/><span className="map-search-label">{pin.title?(map.base?t(pin.title):pin.title):t(markerLabels[pin.kind])}{globalSearch&&<small>{t(map.floors?.find(f=>f.id===pin.layer)?.name??'Поверхность')} · {t(markerRegion(pin))}</small>}</span>{photoGuides&&hasChestGuide(pin.id)&&<Camera size={14} className="map-photo-badge" aria-label={t('Фото места')}/>} {pin.found&&<Check size={14} className="map-list-found"/>}</button>)}</div>
        </aside>
      </div>
    </>}
    {map?.base==='nte-hethereau-2026-06'&&<p className="world-map-note">MaaNTE-Map · AGPL-3.0 · <a href={nteMapSource} target="_blank" rel="noreferrer">{t('Источник и исходные данные')}</a> · <a href={import.meta.env.BASE_URL+'maps/nte/LICENSE-AGPL-3.0.txt'} target="_blank" rel="noreferrer">{t('Лицензия данных и тайлов')}</a><br/>{t('Неофициальная фанатская карта. Игровые материалы принадлежат Hotta Studio / Perfect World Games.')}</p>}
    {map?.base===silverMapId&&<p className="world-map-note">{t('Оригинальная схема районов GuideHub; координаты Hyperlayer.')} <a href={silverMapSource} target="_blank" rel="noreferrer">{t('Источник и исходные данные')}</a> · <a href={import.meta.env.BASE_URL+'maps/silver/ATTRIBUTION.txt'} target="_blank" rel="noreferrer">{t('Условия атрибуции источника')}</a><br/>{t('Игровые названия и права на игровые материалы принадлежат Elementa / Silver Studio.')}</p>}
    <p className="world-map-note">{t('Прогресс хранится на этом устройстве. Автосинхронизация с игрой не подключена.')}</p>
  </section>
}

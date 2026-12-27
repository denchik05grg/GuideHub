import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {MapPin,Plus,Minus,Maximize,RotateCcw,Upload,Download,Check,Trash2} from 'lucide-react'
import {t,registerNames} from './i18n'
import type {Editor} from './model'
import {markerKinds,markerLabels,worldMapSchema,exportMap,exportMapProgress,importMapData,mapPosition,type MapMarker} from './mapData'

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
})
const colors={chest:'#e9be66',teleport:'#6fc4ef',resource:'#80c987',boss:'#ed8585',note:'#c2a2ed'}
type View={x:number;y:number;width:number;height:number}

function download(value:unknown,name:string){
  const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a')
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function readImage(file:File):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Не удалось открыть изображение.'));reader.readAsDataURL(file)})}

export function WorldMap({game,p,patch}:Editor){
  const map=p.worldMap,svg=useRef<SVGSVGElement>(null),canvas=useRef<HTMLDivElement>(null)
  const mounted=useRef(true),drag=useRef<{x:number;y:number;view:View;scale:number;moved:boolean}|undefined>(undefined)
  const [view,setView]=useState<View>({x:0,y:0,width:1000,height:700}),viewRef=useRef(view);viewRef.current=view
  const [adding,setAdding]=useState(false),[selected,select]=useState(''),[query,search]=useState(''),[hideFound,hide]=useState(false)
  const [kinds,setKinds]=useState<string[]>([...markerKinds]),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
  const marker=map?.markers.find(p=>p.id===selected)
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false}},[])
  const fit=()=>{if(map)setView({x:0,y:0,width:map.width,height:map.height})}
  useEffect(()=>{fit();select('');setAdding(false)},[map?.id])
  function zoom(factor:number,anchor?:{x:number;y:number}){
    if(!map)return
    setView(old=>{const width=Math.max(map.width/16,Math.min(map.width*2,old.width*factor)),ratio=width/old.width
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
  },[map?.id])
  async function image(file?:File){
    if(!file)return
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>8*1024*1024){setMessage('Выбери PNG, JPEG или WebP размером до 8 МБ.');return}
    if(map&&!confirm(t('Заменить текущую карту? Скачай её копию, чтобы сохранить точки.')))return
    setBusy(true)
    try{
      const bitmap=await createImageBitmap(file),width=bitmap.width,height=bitmap.height;bitmap.close()
      if(width*height>40_000_000||width>20000||height>20000)throw new Error('Изображение слишком большое. Максимум — 40 миллионов пикселей.')
      const data=await readImage(file)
      if(mounted.current){patch({worldMap:worldMapSchema.parse({id:crypto.randomUUID(),name:file.name.slice(0,200),width,height,image:data,markers:[]})});setMessage('Изображение карты загружено.')}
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
        const response=await fetch(imported.map.image),bitmap=await createImageBitmap(await response.blob())
        const valid=bitmap.width===imported.map.width&&bitmap.height===imported.map.height;bitmap.close()
        if(!valid)throw new Error('Размеры изображения не совпадают с картой.')
      }
      if(!mounted.current)return
      if(imported.mode==='map'&&map&&!confirm(t('Заменить текущую карту? Скачай её копию, чтобы сохранить точки.')))return
      patch({worldMap:imported.map});setMessage(imported.unknown?'Часть импортированных точек отсутствует на этой карте.':imported.mode==='progress'?'Прогресс импортирован. Прежние отметки сохранены.':'Карта импортирована.')
    }catch(error){if(mounted.current)setMessage(error instanceof Error&&!String(error.message).includes('JSON')?error.message:'Не удалось прочитать карту. Поддерживаются файлы экспорта GuideHub.')}
    finally{if(mounted.current)setBusy(false)}
  }
  function changeMarker(values:Partial<MapMarker>){if(map&&marker)patch({worldMap:{...map,markers:map.markers.map(p=>p.id===marker.id?{...p,...values}:p)}})}
  function down(event:PointerEvent<SVGSVGElement>){
    if(!map||event.button!==0||(event.target as Element).closest('[data-marker]'))return
    event.currentTarget.setPointerCapture(event.pointerId)
    const rect=event.currentTarget.getBoundingClientRect()
    drag.current={x:event.clientX,y:event.clientY,view:{...view},scale:Math.min(rect.width/view.width,rect.height/view.height),moved:false}
  }
  function move(event:PointerEvent<SVGSVGElement>){
    const d=drag.current;if(!d)return
    const dx=event.clientX-d.x,dy=event.clientY-d.y
    if(Math.hypot(dx,dy)>5)d.moved=true
    if(d.moved)setView({...d.view,x:d.view.x-dx/d.scale,y:d.view.y-dy/d.scale})
  }
  function up(event:PointerEvent<SVGSVGElement>){
    const d=drag.current;drag.current=undefined
    if(!d||d.moved||!map||!adding)return
    const point=svgPoint(event.clientX,event.clientY),position=point&&mapPosition(point.x,point.y,map.width,map.height)
    if(!position)return
    const marker:MapMarker={id:crypto.randomUUID(),kind:'chest',...position,title:'',note:'',found:false}
    patch({worldMap:{...map,markers:[...map.markers,marker]}});select(marker.id);setAdding(false)
  }
  const visible=map?.markers.filter(p=>kinds.includes(p.kind)&&(!hideFound||!p.found)&&(p.title+' '+p.note+' '+t(markerLabels[p.kind])).toLowerCase().includes(query.trim().toLowerCase()))??[]
  const radius=view.width/70
  return <section className="world-map">
    <div className="title"><div><h1>{t('Карта мира')}</h1><p>{t('Своя карта, точки и прогресс исследования')}</p></div></div>
    <div className="actions world-map-tools">
      <label className="soft world-map-upload"><Upload size={16}/>{t('Загрузить изображение карты')}<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{void image(e.target.files?.[0]);e.target.value=''}}/></label>
      <label className="soft world-map-upload"><Upload size={16}/>{t('Импорт карты / прогресса')}<input type="file" accept="application/json,.json" disabled={busy} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>
      {map&&<><button className="soft" disabled={busy} onClick={()=>download(exportMap(game,map),'GuideHub-'+game+'-map.json')}><Download size={16}/>{t('Скачать карту')}</button>
      <button className="soft" disabled={busy} onClick={()=>download(exportMapProgress(game,map),'GuideHub-'+game+'-progress.json')}>{t('Скачать прогресс')}</button></>}
    </div>
    {message&&<p role="status">{t(message)}</p>}
    {!map?<div className="card empty-guide"><MapPin size={32}/><h2>{t('Загрузи скриншот карты')}</h2><p>{t('Подойдёт изображение карты из игры в PNG, JPEG или WebP.')}</p><p>{t('Готовой базы точек пока нет. Добавляй свои точки или импортируй карту GuideHub.')}</p></div>:<>
      <div className="world-map-filters">
        <input type="search" value={query} onChange={e=>search(e.target.value)} aria-label={t('Поиск точек')} placeholder={t('Поиск точек')}/>
        {markerKinds.map(kind=><label key={kind}><input type="checkbox" checked={kinds.includes(kind)} onChange={e=>setKinds(e.target.checked?[...kinds,kind]:kinds.filter(k=>k!==kind))}/><span style={{color:colors[kind]}}>●</span>{t(markerLabels[kind])}</label>)}
        <label><input type="checkbox" checked={hideFound} onChange={e=>hide(e.target.checked)}/>{t('Скрыть найденное')}</label>
      </div>
      <div className="world-map-summary"><b>{map.name}</b><span>{t('Найдено')}: {map.markers.filter(p=>p.found).length} / {map.markers.length}</span></div>
      <div className="world-map-layout">
        <div className="world-map-canvas" ref={canvas}>
          <div className="world-map-controls">
            <button aria-label={t('Приблизить')} onClick={()=>zoom(.8)}><Plus size={19}/></button><button aria-label={t('Отдалить')} onClick={()=>zoom(1.25)}><Minus size={19}/></button>
            <button aria-label={t('Показать всю карту')} onClick={fit}><RotateCcw size={18}/></button>
            <button aria-label={t('На весь экран')} onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void canvas.current?.requestFullscreen().catch(()=>{})}}><Maximize size={18}/></button>
            <button aria-pressed={adding} onClick={()=>setAdding(!adding)}>{t(adding?'Отменить добавление':'Добавить точку')}</button>
          </div>
          <svg ref={svg} role="group" aria-label={map.name} viewBox={`${view.x} ${view.y} ${view.width} ${view.height}`} className={adding?'placing':''}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={()=>{drag.current=undefined}}>
            <image href={map.image} x={0} y={0} width={map.width} height={map.height}/>
            {visible.map(pin=><g key={pin.id} data-marker={pin.id} role="button" tabIndex={0} aria-label={(pin.title||t(markerLabels[pin.kind]))+(pin.found?' · '+t('Найдено'):'')}
              onClick={e=>{e.stopPropagation();select(pin.id)}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(pin.id)}}}>
              <circle cx={pin.x*map.width} cy={pin.y*map.height} r={radius} fill={pin.found?'#29343a':colors[pin.kind]} stroke={selected===pin.id?'white':'#10131c'} strokeWidth={radius*.15}/>
              <text x={pin.x*map.width} y={pin.y*map.height} textAnchor="middle" dominantBaseline="central" fontSize={radius*1.1} fill={pin.found?'#b6d2c3':'#11151d'} pointerEvents="none">{pin.found?'✓':markerKinds.indexOf(pin.kind)+1}</text>
            </g>)}
          </svg>
          <small className="world-map-hint">{t(adding?'Нажми на карту, чтобы поставить точку.':'Перетаскивай карту; масштаб меняется колесом или кнопками.')}</small>
        </div>
        <aside className="world-map-panel card">
          {marker?<form key={marker.id} onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);changeMarker({title:String(f.get('title')).trim(),kind:f.get('kind') as MapMarker['kind'],note:String(f.get('note')).trim()})}}>
            <label>{t('Название точки')}<input name="title" maxLength={120} defaultValue={marker.title} placeholder={t(markerLabels[marker.kind])}/></label>
            <label>{t('Тип точки')}<select name="kind" defaultValue={marker.kind}>{markerKinds.map(kind=><option key={kind} value={kind}>{t(markerLabels[kind])}</option>)}</select></label>
            <label>{t('Описание')}<textarea name="note" maxLength={2000} defaultValue={marker.note}/></label>
            <button className="soft" type="submit">{t('Сохранить точку')}</button>
            <button className={marker.found?'soft':'primary'} type="button" onClick={()=>changeMarker({found:!marker.found})}><Check size={16}/>{t(marker.found?'Отметить ненайденным':'Отметить найденным')}</button>
            <button className="soft" type="button" onClick={()=>{if(confirm(t('Удалить эту точку?'))){patch({worldMap:{...map,markers:map.markers.filter(p=>p.id!==marker.id)}});select('')}}}><Trash2 size={16}/>{t('Удалить точку')}</button>
          </form>:<p>{t('Выбери точку на карте или в списке.')}</p>}
          <div className="world-map-list">{!visible.length&&<p>{t('Подходящих точек нет.')}</p>}{visible.map(pin=><button className="soft" key={pin.id} aria-pressed={pin.id===selected} onClick={()=>select(pin.id)}><span style={{color:colors[pin.kind]}}>{pin.found?'✓':'●'}</span>{pin.title||t(markerLabels[pin.kind])}</button>)}</div>
        </aside>
      </div>
    </>}
    <p className="world-map-note">{t('Прогресс хранится на этом устройстве. Автосинхронизация с игрой не подключена.')}</p>
  </section>
}

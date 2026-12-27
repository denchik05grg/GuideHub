import {useEffect,useRef,useState,type FormEvent} from 'react'
import {Images,Plus,Trash2,X} from 'lucide-react'
import {catalog,games,names,roster} from './catalog'
import {blankGear,mergeScreens,parseScreens,type Candidate} from './scan'
import type {Editor} from './model'

const blankHero={name:'',level:'',copies:''}
const stats=[['atk','Атака'],['chance','Шанс крита, %'],['crit','Доп. крит. урон, %'],['bonus','Бонус урона, %']] as const

function Preview({file}:{file:File}){
  const [src,setSrc]=useState('')
  useEffect(()=>{
    const url=URL.createObjectURL(file)
    setSrc(url)
    return ()=>URL.revokeObjectURL(url)
  },[file])
  return src?<img src={src} alt={file.name}/>:null
}
import {ru} from './ru'
export function ScanImport({game,p,patch,done}:Editor&{done:(name:string,msg:string)=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  const job=useRef<AbortController|null>(null)
  const [multiple,rosterMode]=useState(false)
  const [progress,update]=useState('')
  const [error,fail]=useState('')
  const [rows,setRows]=useState<Candidate[]>([])
  const [gear,equip]=useState(blankGear)
  const [withGear,include]=useState(false)
  const [totalCrit,setTotalCrit]=useState(false)
  const [review,show]=useState<{files:File[];texts:string[]}>()
  useEffect(()=>()=>job.current?.abort(),[])
  function reset(){
    job.current?.abort()
    show(undefined);fail('');update('');setRows([]);equip(blankGear);include(false);setTotalCrit(false)
  }
  async function scan(files:File[]){
    if(!files.length)return
    reset()
    if(files.length>8||files.some(f=>!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15*1024*1024)){
      fail('Выбери до 8 изображений PNG, JPG или WebP, каждое до 15 МБ.');return
    }
    const controller=new AbortController()
    job.current=controller
    update('Подготовка распознавания…')
    try{
      const {recognize}=await import('./ocr')
      const texts=await recognize(files,controller.signal,update)
      if(controller.signal.aborted)return
      const {heroes,single,gear}=parseScreens(game,texts)
      setRows(multiple?(heroes.length?heroes:[blankHero]):[single])
      equip({...gear,weapon:ru(gear.weapon),set:ru(gear.set)})
      include(!multiple&&Object.values(gear).some(Boolean))
      show({files,texts})
    }catch{
      if(!controller.signal.aborted)fail('Не удалось прочитать снимки. Проверь формат и попробуй загрузить одно изображение.')
    }finally{if(!controller.signal.aborted)update('')}
  }
  function save(event:FormEvent){
    event.preventDefault()
    try{
      const next=mergeScreens(game,p,rows,withGear?gear:undefined,totalCrit)
      patch(next)
      done(rows[0].name,'Проверено героев · '+rows.length+(withGear?(next.gear.length>p.gear.length?' · Комплект добавлен':' · Такой комплект уже есть'):''))
      dialog.current?.close()
    }catch(e){fail(e instanceof Error?e.message:'Проверь данные.')}
  }
  const weaponLabel=game==='nte'?'Дуга':'Мотив'
  return <>
    <button className="soft" onClick={()=>dialog.current?.showModal()}><Images size={17}/>Добавить по скриншоту</button>
    <dialog ref={dialog} className="scan" aria-label="Импорт скриншотов" onClose={reset}>
      <div className="card">
        <button className="mark" aria-label="Закрыть импорт" onClick={()=>dialog.current?.close()}><X size={18}/></button>
        <span className="kicker">{games[game].label}</span>
        <h2>{review?'Проверь результат':'Импорт скриншотов'}</h2>
        {!review&&!progress&&<>
          <p>Распознавание работает на устройстве. Снимки не отправляются и не сохраняются в профиле.</p>
          <div className="actions">{['Герой и экипировка','Список героев'].map((s,i)=>
            <button key={s} className="soft" aria-pressed={multiple===!!i} onClick={()=>rosterMode(!!i)}>{s}</button>)}</div>
          <p>{multiple?'Выбери экраны со списком имён. По одним портретам герои не распознаются.':'Выбери снимки одного героя. Покажи имя, уровень, названия предметов и итоговые характеристики. Обрежь лишнее, если текст мелкий.'}</p>
          <button className="primary" onClick={()=>dialog.current?.querySelector('input')?.click()}><Images size={18}/>Выбрать снимки</button>
          <input hidden type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e=>{
            const files=Array.from(e.target.files??[]);e.target.value='';void scan(files)
          }}/>
          <small>До 8 снимков · PNG, JPG, WebP · Русский и английский</small>
        </>}
        {progress&&<><p role="status">{progress}</p><button className="soft" onClick={reset}>Отменить</button></>}
        {review&&<form onSubmit={save} onChange={()=>fail('')}>
          <details><summary>Снимки и распознанный текст · {review.files.length}</summary>
            {review.files.map((file,i)=><div key={i}><Preview file={file}/><pre>{review.texts[i]||'Текст не найден'}</pre></div>)}
          </details>
          {!rows.some(h=>h.name)&&<p>Не удалось однозначно определить героя. Выбери имя вручную.</p>}
          <p>Пустые поля сохранят прежние значения. Для нового героя по умолчанию уровень 1 и 0 дубликатов.</p>
          {rows.map((row,i)=>{
            const old=p.heroes.find(h=>h.name===row.name)
            const edit=(key:keyof Candidate,value:string)=>setRows(rows.map((r,j)=>j===i?{...r,[key]:value}:r))
            return <div className="scan-row" key={i}>
              <label>Герой{old?' · уже есть':''}<select required value={row.name} onChange={e=>edit('name',e.target.value)}>
                <option value="">Выбери героя</option>
                {Object.keys(roster[game]).map(name=><option key={name} value={name}>{name} · {names[name]}</option>)}
              </select></label>
              <label>Уровень<input type="number" min="1" max="999" placeholder={String(old?.level??1)} value={row.level} onChange={e=>edit('level',e.target.value)}/></label>
              <label>Дубликаты<input type="number" min="0" max="999" placeholder={String(old?.copies??0)} value={row.copies} onChange={e=>edit('copies',e.target.value)}/></label>
              {multiple&&<button type="button" aria-label={'Исключить '+row.name} onClick={()=>setRows(rows.filter((_,j)=>j!==i))}><Trash2 size={16}/></button>}
            </div>
          })}
          {multiple?<button type="button" className="soft" onClick={()=>setRows([...rows,blankHero])}><Plus size={16}/>Ещё герой</button>:
            <label className="scan-gear"><input type="checkbox" checked={withGear} onChange={e=>include(e.target.checked)}/>Добавить комплект</label>}
          {withGear&&<>
            <p>Проверь итоговую атаку и проценты. Для отсутствующего бонуса введи 0.</p>
            <div className="fields">
              {(['weapon','set'] as const).map(key=><label key={key}>{key==='weapon'?weaponLabel:'Сет'}
                <input required maxLength={80} value={gear[key]} list={'scan-'+key} onChange={e=>equip({...gear,[key]:e.target.value})}/>
                <datalist id={'scan-'+key}>{catalog[game].filter(c=>key==='weapon'?c.type||c.item?.kind==='motives':c.set||c.item?.kind==='implements').map(c=><option key={c.path} value={ru(c.title)}/>)}</datalist>
              </label>)}
              {stats.map(([key,label])=><label key={key}>{key==='crit'&&totalCrit?'Полный крит. урон, %':label}<input required type="number" min={key==='atk'?1:key==='crit'&&totalCrit?100:0} max={key==='chance'?100:1e7} step="any" value={gear[key]} onChange={e=>equip({...gear,[key]:e.target.value})}/></label>)}
            </div>
            <label className="scan-gear"><input type="checkbox" checked={totalCrit} onChange={e=>setTotalCrit(e.target.checked)}/>На скриншоте полный крит. урон (вычесть 100%)</label>
          </>}
          {error&&<p role="alert">{error}</p>}
          <div className="actions"><button className="primary" disabled={!rows.length}>Подтвердить импорт</button><button type="button" className="soft" onClick={reset}>Другие снимки</button></div>
        </form>}
        {!review&&error&&<p role="alert">{error}</p>}
      </div>
    </dialog>
  </>
}

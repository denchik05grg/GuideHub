import {t as i18nText} from './i18n'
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
  return src?<img src={src} alt={i18nText(file.name)}/>:null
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
    <button className="soft" onClick={()=>dialog.current?.showModal()}><Images size={17}/>{i18nText("Добавить по скриншоту")}</button>
    <dialog ref={dialog} className="scan" aria-label={i18nText("Импорт скриншотов")} onClose={reset}>
      <div className="card">
        <button className="mark" aria-label={i18nText("Закрыть импорт")} onClick={()=>dialog.current?.close()}><X size={18}/></button>
        <span className="kicker">{i18nText(games[game].label)}</span>
        <h2>{i18nText(review?'Проверь результат':'Импорт скриншотов')}</h2>
        {i18nText(!review&&!progress&&<>
          <p>{i18nText("Распознавание работает на устройстве. Снимки не отправляются и не сохраняются в профиле.")}</p>
          <div className="actions">{i18nText(['Герой и экипировка','Список героев'].map((s,i)=>
            <button key={s} className="soft" aria-pressed={multiple===!!i} onClick={()=>rosterMode(!!i)}>{i18nText(s)}</button>))}</div>
          <p>{i18nText(multiple?'Выбери экраны со списком имён. По одним портретам герои не распознаются.':'Выбери снимки одного героя. Покажи имя, уровень, названия предметов и итоговые характеристики. Обрежь лишнее, если текст мелкий.')}</p>
          <button className="primary" onClick={()=>dialog.current?.querySelector('input')?.click()}><Images size={18}/>{i18nText("Выбрать снимки")}</button>
          <input hidden type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={e=>{
            const files=Array.from(e.target.files??[]);e.target.value='';void scan(files)
          }}/>
          <small>{i18nText("До 8 снимков · PNG, JPG, WebP · Русский и английский")}</small>
        </>)}
        {i18nText(progress&&<><p role="status">{i18nText(progress)}</p><button className="soft" onClick={reset}>{i18nText("Отменить")}</button></>)}
        {i18nText(review&&<form onSubmit={save} onChange={()=>fail('')}>
          <details><summary>{i18nText("Снимки и распознанный текст · ")}{i18nText(review.files.length)}</summary>
            {i18nText(review.files.map((file,i)=><div key={i}><Preview file={file}/><pre>{i18nText(review.texts[i]||'Текст не найден')}</pre></div>))}
          </details>
          {i18nText(!rows.some(h=>h.name)&&<p>{i18nText("Не удалось однозначно определить героя. Выбери имя вручную.")}</p>)}
          <p>{i18nText("Пустые поля сохранят прежние значения. Для нового героя по умолчанию уровень 1 и 0 дубликатов.")}</p>
          {i18nText(rows.map((row,i)=>{
            const old=p.heroes.find(h=>h.name===row.name)
            const edit=(key:keyof Candidate,value:string)=>setRows(rows.map((r,j)=>j===i?{...r,[key]:value}:r))
            return <div className="scan-row" key={i}>
              <label>{i18nText("Герой")}{i18nText(old?' · уже есть':'')}<select required value={row.name} onChange={e=>edit('name',e.target.value)}>
                <option value="">{i18nText("Выбери героя")}</option>
                {i18nText(Object.keys(roster[game]).map(name=><option key={name} value={name}>{i18nText(name)}</option>))}
              </select></label>
              <label>{i18nText("Уровень")}<input type="number" min="1" max="999" placeholder={i18nText(String(old?.level??1))} value={row.level} onChange={e=>edit('level',e.target.value)}/></label>
              <label>{i18nText("Дубликаты")}<input type="number" min="0" max="999" placeholder={i18nText(String(old?.copies??0))} value={row.copies} onChange={e=>edit('copies',e.target.value)}/></label>
              {i18nText(multiple&&<button type="button" aria-label={i18nText('Исключить '+row.name)} onClick={()=>setRows(rows.filter((_,j)=>j!==i))}><Trash2 size={16}/></button>)}
            </div>
          }))}
          {i18nText(multiple?<button type="button" className="soft" onClick={()=>setRows([...rows,blankHero])}><Plus size={16}/>{i18nText("Ещё герой")}</button>:
            <label className="scan-gear"><input type="checkbox" checked={withGear} onChange={e=>include(e.target.checked)}/>{i18nText("Добавить комплект")}</label>)}
          {i18nText(withGear&&<>
            <p>{i18nText("Проверь итоговую атаку и проценты. Для отсутствующего бонуса введи 0.")}</p>
            <div className="fields">
              {i18nText((['weapon','set'] as const).map(key=><label key={key}>{i18nText(key==='weapon'?weaponLabel:'Сет')}
                <input required maxLength={80} value={gear[key]} list={'scan-'+key} onChange={e=>equip({...gear,[key]:e.target.value})}/>
                <datalist id={'scan-'+key}>{i18nText(catalog[game].filter(c=>key==='weapon'?c.type||c.item?.kind==='motives':c.set||c.item?.kind==='implements').map(c=><option key={c.path} value={ru(c.title)}/>))}</datalist>
              </label>))}
              {i18nText(stats.map(([key,label])=><label key={key}>{i18nText(key==='crit'&&totalCrit?'Полный крит. урон, %':label)}<input required type="number" min={key==='atk'?1:key==='crit'&&totalCrit?100:0} max={key==='chance'?100:1e7} step="any" value={gear[key]} onChange={e=>equip({...gear,[key]:e.target.value})}/></label>))}
            </div>
            <label className="scan-gear"><input type="checkbox" checked={totalCrit} onChange={e=>setTotalCrit(e.target.checked)}/>{i18nText("На скриншоте полный крит. урон (вычесть 100%)")}</label>
          </>)}
          {i18nText(error&&<p role="alert">{i18nText(error)}</p>)}
          <div className="actions"><button className="primary" disabled={!rows.length}>{i18nText("Подтвердить импорт")}</button><button type="button" className="soft" onClick={reset}>{i18nText("Другие снимки")}</button></div>
        </form>)}
        {i18nText(!review&&error&&<p role="alert">{i18nText(error)}</p>)}
      </div>
    </dialog>
  </>
}

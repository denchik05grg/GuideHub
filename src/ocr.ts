import {createWorker,OEM,PSM,type Page} from 'tesseract.js'

// В интерфейсе игры названия характеристик и значения часто разделены большим пробелом.
function lines(page:Page){
  const parts=page.blocks?.flatMap(b=>b.paragraphs.flatMap(p=>p.lines))??[]
  if(!parts.length)return page.text
  const center=(box:typeof parts[number]['bbox'])=>(box.y0+box.y1)/2
  const rows:typeof parts[]=[]
  for(const part of parts.sort((a,b)=>center(a.bbox)-center(b.bbox))){
    const row=rows.at(-1)
    if(row&&center(part.bbox)-center(row[0].bbox)<(part.bbox.y1-part.bbox.y0)*0.55)row.push(part)
    else rows.push([part])
  }
  return rows.map(row=>row.sort((a,b)=>a.bbox.x0-b.bbox.x0).map(p=>p.text.trim()).join('   ')).join('\n')
}

async function prepare(file:File){
  const source=await createImageBitmap(file)
  try{
    const canvas=document.createElement('canvas')
    const scale=Math.min(2,2300/Math.max(source.width,source.height))
    canvas.width=Math.max(1,Math.round(source.width*scale))
    canvas.height=Math.max(1,Math.round(source.height*scale))
    const ctx=canvas.getContext('2d')!
    ctx.drawImage(source,0,0,canvas.width,canvas.height)
    const image=ctx.getImageData(0,0,canvas.width,canvas.height)
    const data=image.data
    let light=0
    for(let i=0;i<data.length;i+=64)light+=data[i+1]
    const dark=light<128*Math.ceil(data.length/64)
    for(let i=0;i<data.length;i+=4){
      const gray=(data[i]*3+data[i+1]*6+data[i+2])/10
      data[i]=data[i+1]=data[i+2]=((dark?255-gray:gray)-128)*1.45+128
    }
    ctx.putImageData(image,0,0)
    return canvas
  }finally{source.close()}
}

export async function recognize(files:File[],signal:AbortSignal,update:(s:string)=>void){
  signal.throwIfAborted()
  let current=0
  const langPath=new URL(import.meta.env.BASE_URL+'ocr',location.origin).href
  const worker=await new Promise<import('tesseract.js').Worker>((resolve,reject)=>{
    createWorker('eng+rus',OEM.LSTM_ONLY,{
      langPath,workerPath:langPath+'/worker.min.js',corePath:langPath+'/tesseract-core-lstm.wasm.js',
      workerBlobURL:false,cacheMethod:'none',errorHandler:reject,
      logger:m=>{
        if(m.status==='recognizing text'&&!signal.aborted)update('Снимок '+current+' из '+files.length+' · '+Math.round(100*m.progress)+'%')
      }
    }).then(resolve,reject)
  })
  let stopped=false
  const stop=()=>{
    if(!stopped)void worker.terminate()
    stopped=true
  }
  try{
    signal.throwIfAborted()
    signal.addEventListener('abort',stop,{once:true})
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT})
    const results:string[]=[]
    for(const file of files){
      current++
      const canvas=await prepare(file)
      signal.throwIfAborted()
      const {data}=await worker.recognize(canvas,{}, {blocks:true,text:true})
      results.push(lines(data))
      canvas.width=canvas.height=1
    }
    return results
  }finally{
    signal.removeEventListener('abort',stop)
    stop()
  }
}

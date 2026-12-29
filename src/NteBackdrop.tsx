import {useEffect,useState} from 'react'
import {mapCoordinates} from './nteMap'


type Size={width:number;height:number}
type Props={expanded:boolean;view:Size&{x:number;y:number};size:Size;fallback:()=>void}
type Frame={previousFrames:{coordinateFrame:string;points:{raw:number[];map:number[]}[]}[];worldBounds:{center:{x:number;y:number};size:{x:number;y:number}}}

// Draw the expanded tiles in the saved coordinate system so imports and custom pins stay aligned.
function placement(frame:Frame){
  const anchors=frame.previousFrames.find(f=>f.coordinateFrame==='map-2026-06')!.points
  const {center,size}=frame.worldBounds
  const point=(x:number,y:number)=>mapCoordinates(center.x+(x-.5)*size.x,center.y+(y-.5)*size.y,anchors,2)
  const o=point(0,0),a=point(1,0),b=point(0,1)
  if(a.x<=o.x||b.y<=o.y||![o.x,o.y,a.x,a.y,b.x,b.y].every(Number.isFinite))throw Error('Invalid frame')
  return {x:o.x,y:o.y,width:a.x-o.x,height:b.y-o.y,transform:'matrix('+[a.x-o.x,a.y-o.y,b.x-o.x,b.y-o.y,o.x,o.y].join(' ')+')'}
}

export function NteBackdrop({expanded,view,size,fallback}:Props){
  const [frame,setFrame]=useState<ReturnType<typeof placement>>()
  const root=import.meta.env.BASE_URL+'maps/nte/'
  useEffect(()=>{
    if(!expanded||frame)return
    const abort=new AbortController()
    fetch(root+'calibration.json',{signal:abort.signal}).then(r=>r.json()).then(data=>setFrame(placement(data)))
      .catch(()=>{if(!abort.signal.aborted)fallback()})
    return ()=>abort.abort()
  },[expanded,frame,root])
  const local=Array.from({length:121},(_,i)=>{
    const x=Math.floor(i/11),y=i%11
    return <image key={i} href={root+'tiles/'+x+'/'+y+'.jpg'} x={x*512} y={y*512} width={512} height={512}/>
  })
  if(!expanded||!frame)return <>{local}</>
  const scale=Math.max(view.width/(size.width||700),view.height/(size.height||650))
  const zoom=scale<1.6?-1:scale<4?-2:-3
  const tiles=(z:number)=>{
    const count=51*2**z,step=1/count
    const width=scale*(size.width||700),height=scale*(size.height||650)
    const x0=view.x+(view.width-width)/2,y0=view.y+(view.height-height)/2
    const result=[]
    for(let x=0;x<count;x++)for(let y=0;y<count;y++){
      const left=frame.x+x*step*frame.width,top=frame.y+y*step*frame.height
      if(z!==-3&&(left>x0+width+300||top>y0+height+300||left+step*frame.width<x0-300||top+step*frame.height<y0-300))continue
      const href='https://map.maante.org/mapsource-tiles/'+z+'/'+x+'/'+y+'.jpg'
      result.push(<image key={href} href={href} x={x*step} y={y*step} width={step} height={step} preserveAspectRatio="none" onError={z===-3?fallback:undefined}/>)
    }
    return result
  }
  return <><g>{local}</g><g pointerEvents="none" transform={frame.transform}>{tiles(-3)}{zoom!==-3&&tiles(zoom)}</g></>
}

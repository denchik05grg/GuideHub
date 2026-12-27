import {t as i18nText} from './i18n'
// Индекс способности в профиле и границы главы в секундах.
type Chapter=[index:number,start:number,end:number]
const videos:Record<string,[string,Chapter[]]>={
  cinderella:['_X1WVhyVZPg',[[0,111,168],[1,168,209],[2,209,267],[3,267,285],[4,285,314]]],
  'red-rose':['_X1WVhyVZPg',[[0,437,485],[1,485,544],[2,544,581],[3,581,613],[4,613,700]]],
  mint:['VbYM1l336W8',[[0,6,15],[6,15,33],[4,33,47],[5,47,64]]],
  nanally:['VbYM1l336W8',[[0,70,95],[7,95,106],[5,106,127],[6,127,140]]],
  sakiri:['VbYM1l336W8',[[0,146,160],[7,160,167],[4,167,174],[6,174,187]]],
  zero:['VbYM1l336W8',[[0,192,209],[3,209,222]]],
  exe:['0m_z9wG3utw',[[0,273,317],[4,317,349]]]
}
export function SkillVideo({slug,index,title}:{slug:string;index:number;title:string}){
  const video=videos[slug]
  const chapter=video?.[1].find(([i])=>i===index)
  if(!chapter)return null
  const [,start,end]=chapter
  return <div className="skill-video">
    <iframe key={slug+index} title={i18nText(title)} loading="lazy"
      src={'https://www.youtube-nocookie.com/embed/'+video[0]+'?start='+start+'&end='+end+'&playsinline=1'}
      referrerPolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>
  </div>
}

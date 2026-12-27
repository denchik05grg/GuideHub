import {t as i18nText} from './i18n'
const rand = (i:number) => Math.abs(Math.sin(i*134.5+31)*753.54)%1
const series = (n:number) => Array.from({length:n},(_,i)=>i)

function Tower({x,y,w}:{x:number;y:number;w:number}) {
  return <g transform={`translate(${x} ${y})`}>
    <path d={`M0 290V0L${w/2} ${-w*1.55} ${w} 0V290Z`} fill="#181932"/>
    <path d={`M0 0L${w/2} ${-w*1.55}V${-w*1.9}M0 1H${w}M0 6H${w}`} stroke="#b6b8df" fill="none"/>
    {i18nText(series(4).map(i=><path key={i} d={`M${w*.33} ${30+i*30}v-14l${w*.17} -6 ${w*.17} 6v14`} fill="#e9cfa5" opacity={.35+rand(x+i)*.6}/>))}
  </g>
}

export function Scene({silver}:{silver:boolean}) {
  return <svg className="scene" viewBox="0 0 780 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stopColor={silver?'#171631':'#301252'}/><stop offset=".55" stopColor={silver?'#8588b4':'#ec508b'}/>
        <stop offset="1" stopColor={silver?'#f1d5ca':'#ffbe69'}/>
      </linearGradient>
      <linearGradient id="sun" x2="0" y2="1"><stop stopColor={silver?'#fff':'#fff3af'}/><stop offset="1" stopColor={silver?'#cccff7':'#ff787e'}/></linearGradient>
      <pattern id="windows" width="10" height="9" patternUnits="userSpaceOnUse"><path d="M2 2h4" stroke="#d7c2ff" strokeWidth="2"/></pattern>
    </defs>
    <rect width="780" height="300" fill="url(#sky)"/>
    {i18nText(series(80).map(i=><circle key={i} cx={rand(i)*780} cy={rand(i+90)*170} r={rand(i+111)+.25} fill="white" opacity={rand(i+7)}/>))}
    <circle cx="524" cy="124" r="104" fill="url(#sun)" opacity=".09"/>
    <circle cx="524" cy="124" r="87" fill="url(#sun)"/>
    {i18nText(silver?<g>
      <circle cx="524" cy="124" r="114" fill="none" stroke="#fff" opacity=".28"/>
      {i18nText(series(3).map(i=><path key={i} transform={`translate(0 ${i*25})`} d="M0 120L180 46 255 120 319 97 420 177 485 137 581 195 711 88 780 124V300H0Z" fill={['#747398','#5e6088','#393d63'][i]}/>))}
      <path d="M310 300V177C427 211 521 185 598 145V300H560V212Q520 160 479 232V300H463V232Q415 189 376 237V300Z" fill="#1b1d38" fillRule="evenodd"/>
      {i18nText([[325,178,24],[379,169,19],[562,135,31],[626,114,34],[646,143,24],[586,97,40],[673,182,35],[717,130,20]].map(([x,y,w])=><Tower key={x} x={x} y={y} w={w}/>))}
      {i18nText(series(42).map(i=><path key={i} d="M0 0L-12 48 -6 46 -22 89 22 89 6 46 12 48Z" transform={`translate(${200+i*15} ${192+rand(i)*61+Math.sin(i/4)*25}) scale(1 1.7)`} fill="#101324"/>))}
      {i18nText(series(6).map(i=><path key={i} transform={`translate(${412+i*20} ${68+rand(i)*36}) rotate(-18)`} d="M-9 0Q-4 -1 0 3Q2 -1 8 -2" stroke="#15172a" fill="none" strokeWidth="1.6"/>))}
    </g>:<g>
      {i18nText(series(9).map(i=><path key={i} d={`M436 ${119+i*10}h176`} stroke="#fa6a91" strokeWidth={i*.8+1}/>))}
      {i18nText(series(2).map(j=><g key={j} fill={j?'#361853':'#8a387d'}>
        {i18nText(series(26).map(i=>{
          const x=i*32+(j?13:0), y=87+rand(i+23*j)*106+58*j+Math.max(0,70-Math.abs(x-524))*.84
          return <g key={i}><rect x={x} y={y} width="36" height="240"/><rect x={x+3} y={y+4} width="29" height="130" fill="url(#windows)" opacity={rand(i)*.55}/></g>
        }))}
      </g>))}
      {i18nText([[279,85,50],[363,125,43],[635,66,61],[715,106,66],[402,204,44],[604,186,38]].map(([x,y,w],i)=><g key={x} transform={`translate(${x} ${y})`}>
        <path d={`M0 300V0H8V-15H${w-7}V0H${w}V300Z`} fill="#171632"/>
        <path d={`M15 -15v-32M21 -15v-20M0 0h${w}M0 5h${w}M0 11h${w}`} stroke={i%2?'#3efaff':'#ff569a'} strokeWidth="1.8"/>
        <rect x="8" y="24" width={w-13} height="170" fill="url(#windows)" opacity=".55"/>
        <rect x="-7" y="38" width="15" height="61" fill={i%2?'#ff3384':'#45edf4'}/>
        <path d="M-3 43H4V53H-3ZM-3 59H4V69H-3ZM-3 75H4V85H-3Z" fill="#171632"/>
      </g>))}
      <path d="M0 217L780 260V300H0Z" fill="#13132d"/>
      <path d="M0 214L780 253M0 220L780 259" stroke="#ff5d9e" strokeWidth="2"/>
      <path d="M302 0Q510 108 780 30M281 0Q496 125 780 44M524 0Q683 45 780 13" fill="none" stroke="#21132e" strokeWidth="2"/>
      <path d="M746 0V270M734 0V260M694 42H780M700 58H780M740 92L697 44" stroke="#141326" strokeWidth="6"/>
    </g>)}
  </svg>
}

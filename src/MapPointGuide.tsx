import {useRef} from 'react'
import {Camera,Maximize,X} from 'lucide-react'
import {t,registerNames} from './i18n'

registerNames({
  'With photo':'С фото','Location photo':'Фото места','Open location photo':'Открыть фото места','Close photo':'Закрыть фото',
  'Landmark':'Ориентир','Position':'Расположение','Opening condition':'Условие открытия','Community photo':'Фото сообщества',
  'Matched by coordinates; not checked in game.':'Сопоставлено по координатам; не проверено в игре.',
  'Open platform':'Открытая площадка','Rooftop':'Крыша','Street':'Улица','Passage between buildings':'Проход между зданиями',
  'Look for the bridge mural and ventilation equipment on the paved platform.':'Ищи граффити моста и вентиляцию на площадке с плиткой.',
  'Look for the bridge mural and a sign lying on the rooftop.':'Ищи граффити моста и лежащую на крыше вывеску.',
  'Follow the road to the long graffiti wall with scaffolding.':'Ищи длинную стену с граффити и строительными лесами вдоль дороги.',
  'Look in the passage beside the dark wall of a tall building.':'Проверь проход у тёмной стены высотного здания.',
  'The source marks this as a Bopp fight. Defeat the enemy and then collect the gift.':'В источнике отмечен бой с Боппом. Победи противника, затем забери подарок.',
  'General tips for Gift from 21':'Общие подсказки для подарков «21»',
  'These tips describe challenge types, not the verified condition of this particular marker.':'Это варианты испытаний, а не подтверждённое условие конкретной точки.',
  'Anomaly: approach the die and defeat the enemy that appears.':'Аномалия: подойди к кубу и победи появившегося противника.',
  'Paper planes: activate the nearby postbox, then shoot down the flying targets.':'Самолётики: активируй ближайший почтовый ящик, затем сбей летающие цели.',
  'Night challenge: try at night; enemies may need to be defeated together.':'Ночное испытание: попробуй ночью; врагов может потребоваться добить одновременно.',
  'After the challenge, interact with the gift. If it is missing, check above and below the map marker.':'После испытания взаимодействуй с подарком. Если его не видно, проверь пространство выше и ниже точки на карте.',
  'General guide sources':'Источники общих советов',
})

export const chestGuides:Record<string,{photo:string;landmark:string;position:string}>={
  'maante:gift-21-052':{photo:'gift21_1.webp',landmark:'Ищи граффити моста и вентиляцию на площадке с плиткой.',position:'Открытая площадка'},
  'maante:gift-21-065':{photo:'gift21_7.webp',landmark:'Ищи граффити моста и лежащую на крыше вывеску.',position:'Крыша'},
  'maante:gift-21-081':{photo:'gift21_5.webp',landmark:'Ищи длинную стену с граффити и строительными лесами вдоль дороги.',position:'Улица'},
  'maante:gift-21-054':{photo:'gift21_6.webp',landmark:'Проверь проход у тёмной стены высотного здания.',position:'Проход между зданиями'},
}
export const hasChestGuide=(id:string)=>Object.hasOwn(chestGuides,id)
const photoSource='https://github.com/LyraVoid/NTE-Compass/tree/3a140dee497a585ba982a192dc2c8d1e2fd4ad85'

export function MapPointGuide({id}:{id:string}){
  const dialog=useRef<HTMLDialogElement>(null),guide=hasChestGuide(id)?chestGuides[id]:undefined
  const root=import.meta.env.BASE_URL+'maps/nte/guide-photos/'
  return <section className="map-point-guide">
    {guide&&<>
      <button type="button" className="world-map-photo" aria-label={t('Открыть фото места')} onClick={()=>dialog.current?.showModal()}>
        <img src={root+guide.photo} alt={t(guide.landmark)} loading="lazy"/><span><Camera size={15}/>{t('Фото места')}<Maximize size={14}/></span>
      </button>
      <p className="world-map-note">{t('Фото сообщества')} · {t('Сопоставлено по координатам; не проверено в игре.')}</p>
      <dl><dt>{t('Расположение')}</dt><dd>{t(guide.position)}</dd><dt>{t('Ориентир')}</dt><dd>{t(guide.landmark)}</dd><dt>{t('Условие открытия')}</dt><dd>{t('В источнике отмечен бой с Боппом. Победи противника, затем забери подарок.')}</dd></dl>
      <p className="world-map-note"><a href={photoSource} target="_blank" rel="noreferrer">NTE Compass</a> · <a href={root+'LICENSE-AGPL-3.0.txt'} target="_blank" rel="noreferrer">AGPL-3.0</a></p>
      <dialog ref={dialog} className="world-map-photo-dialog" aria-label={t('Фото места')} onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>
        <button type="button" className="soft" onClick={()=>dialog.current?.close()}><X size={17}/>{t('Закрыть фото')}</button>
        <img src={root+guide.photo} alt={t(guide.landmark)}/><p>{t(guide.landmark)} · NTE Compass</p>
      </dialog>
    </>}
    <details><summary>{t('Общие подсказки для подарков «21»')}</summary>
      <p className="world-map-note">{t('Это варианты испытаний, а не подтверждённое условие конкретной точки.')}</p>
      <ul><li>{t('Аномалия: подойди к кубу и победи появившегося противника.')}</li><li>{t('Самолётики: активируй ближайший почтовый ящик, затем сбей летающие цели.')}</li><li>{t('Ночное испытание: попробуй ночью; врагов может потребоваться добить одновременно.')}</li></ul>
      <p>{t('После испытания взаимодействуй с подарком. Если его не видно, проверь пространство выше и ниже точки на карте.')}</p>
      <p className="world-map-note">{t('Источники общих советов')}: <a href="https://gamewith.net/nte/75403" target="_blank" rel="noreferrer">GameWith</a> · <a href="https://allthings.how/neverness-to-everness-gift-from-21-guide-nte-1-0/" target="_blank" rel="noreferrer">AllThingsHow</a></p>
    </details>
  </section>
}

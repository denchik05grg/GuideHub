import {t,type Language} from './i18n'

export function LanguageSwitch({value,change}:{value:Language;change:(value:Language)=>void}){
  return <div className="language-switch">
    <label htmlFor="interface-language">{t('Язык')}</label>
    <select id="interface-language" value={value} onChange={event=>change(event.target.value as Language)}>
      <option value="ru" lang="ru">Русский</option>
      <option value="en" lang="en">English</option>
    </select>
    {value==='en'&&<small>English descriptions include machine translations.</small>}
  </div>
}

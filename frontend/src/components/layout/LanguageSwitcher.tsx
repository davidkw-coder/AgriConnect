import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useLanguage, type AppLanguage } from '../../i18n/LanguageProvider'

interface LanguageSwitcherProps {
  className?: string
  triggerClassName?: string
}

export default function LanguageSwitcher({ className = '', triggerClassName = '' }: LanguageSwitcherProps) {
  const { language, setLanguage, t } = useLanguage()
  const [open, setOpen] = useState(false)

  const chooseLanguage = (nextLanguage: AppLanguage) => {
    setLanguage(nextLanguage)
    setOpen(false)
  }

  return (
    <div className={`language-switcher ${className}`}>
      <button type="button" className={`language-switcher-trigger ${triggerClassName}`} aria-label={t('Change language')} aria-expanded={open} onClick={() => setOpen(value => !value)}>
        {language.toUpperCase()} <ChevronDown size={12}/>
      </button>
      {open && <div className="language-switcher-menu" role="group" aria-label={t('Change language')}>
        <button type="button" aria-pressed={language === 'en'} onClick={() => chooseLanguage('en')}>English</button>
        <button type="button" aria-pressed={language === 'rw'} onClick={() => chooseLanguage('rw')}>Kinyarwanda</button>
      </div>}
    </div>
  )
}

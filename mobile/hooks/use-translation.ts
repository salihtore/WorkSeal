import { useLanguageStore, LanguageCode } from '@/lib/language-store';
import { TRANSLATIONS } from '@/constants/translations';

export function useTranslation() {
  const { language, setLanguage } = useLanguageStore();

  const t = (key: keyof typeof TRANSLATIONS.tr): string => {
    const dict = TRANSLATIONS[language] || TRANSLATIONS.tr;
    return dict[key] || TRANSLATIONS.tr[key] || (key as string);
  };

  return {
    t,
    language,
    setLanguage,
  };
}

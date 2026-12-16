import { useGameStore } from '../state/useGameStore';
import { LanguageCode, TRANSLATIONS, TranslationTree } from './translations';

export function useTranslation(): {
  t: TranslationTree;
  lang: LanguageCode;
  setLang: (lang: LanguageCode) => void;
} {
  const lang = useGameStore((s) => s.save.settings.language ?? 'en');
  const updateSettings = useGameStore((s) => s.updateSettings);

  return {
    t: TRANSLATIONS[lang] ?? TRANSLATIONS.en,
    lang,
    setLang: (next: LanguageCode) => updateSettings({ language: next }),
  };
}

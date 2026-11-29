import { useSQLiteContext } from 'expo-sqlite';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { exerciseText } from '@/data/text';
import { kvGet, kvSet } from '@/db/repo';
import type { ExerciseText, Lang } from '@/domain/types';

import en, { type StringKey, type Strings } from './en';
import hi from './hi';
import hinglish from './hinglish';

const TABLES: Record<Lang, Strings> = { en, hi, hinglish };

export const LANGUAGES: { id: Lang; label: string; sample: string }[] = [
  { id: 'en', label: 'English', sample: 'Keep your back straight.' },
  { id: 'hi', label: 'हिन्दी', sample: 'अपनी पीठ सीधी रखें।' },
  { id: 'hinglish', label: 'Hinglish', sample: 'Apni back straight rakho.' },
];

export type Params = Record<string, string | number>;
export type Translate = (key: StringKey, params?: Params) => string;

export function translate(lang: Lang, key: StringKey, params?: Params): string {
  const template = TABLES[lang][key] ?? en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match
  );
}

interface I18n {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: Translate;
  /** Localized instructions for an exercise. */
  ex: (exerciseId: string) => ExerciseText;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    kvGet(db, 'lang').then((saved) => {
      if (saved === 'en' || saved === 'hi' || saved === 'hinglish') setLangState(saved);
    });
  }, [db]);

  const value: I18n = {
    lang,
    setLang: (next) => {
      setLangState(next);
      kvSet(db, 'lang', next);
    },
    t: (key, params) => translate(lang, key, params),
    ex: (exerciseId) => exerciseText(exerciseId, lang),
  };
  return <I18nContext value={value}>{children}</I18nContext>;
}

export function useI18n(): I18n {
  const value = use(I18nContext);
  if (!value) throw new Error('useI18n must be used inside I18nProvider');
  return value;
}

export type { StringKey };

import type { ExerciseText, Lang } from '@/domain/types';

import en from './en';
import hi from './hi';
import hinglish from './hinglish';

const TABLE: Record<Lang, Record<string, ExerciseText>> = { en, hi, hinglish };

const MISSING: ExerciseText = { name: '', start: '', steps: [], form: '', mistakes: [] };

export function exerciseText(id: string, lang: Lang): ExerciseText {
  return TABLE[lang][id] ?? en[id] ?? { ...MISSING, name: id };
}

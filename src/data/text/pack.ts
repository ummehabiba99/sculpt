import type { ExerciseText } from '@/domain/types';

export type TextRow = [name: string, start: string, steps: string[], form: string, mistakes: string[]];

export function pack(rows: Record<string, TextRow>): Record<string, ExerciseText> {
  return Object.fromEntries(
    Object.entries(rows).map(([id, [name, start, steps, form, mistakes]]) => [
      id,
      { name, start, steps, form, mistakes },
    ])
  );
}

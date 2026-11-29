import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ExerciseFigure } from '@/components/exercise-animation';
import { Card, Chip, Field, Screen, Tag, Txt } from '@/components/ui';
import { Space } from '@/constants/theme';
import { EXERCISES, MUSCLES } from '@/data/exercises';
import type { Muscle } from '@/domain/types';
import { useI18n } from '@/i18n';

export default function ExerciseLibraryScreen() {
  const { t, ex: text } = useI18n();
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [query, setQuery] = useState('');

  const needle = query.trim().toLowerCase();
  const list = EXERCISES.filter(
    (e) =>
      (muscle === null || e.primary.includes(muscle) || e.secondary.includes(muscle)) &&
      (needle === '' || text(e.id).name.toLowerCase().includes(needle))
  );

  return (
    <Screen onBack={() => router.back()} title={t('exercise_library')}>
      <Field label={t('search_ph')} value={query} onChangeText={setQuery} autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Space.sm }}>
        <Chip label={t('all')} selected={muscle === null} onPress={() => setMuscle(null)} />
        {MUSCLES.map((m) => (
          <Chip key={m} label={t(`m_${m}`)} selected={muscle === m} onPress={() => setMuscle(m)} />
        ))}
      </ScrollView>
      {list.map((e) => (
        <Card
          key={e.id}
          onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: e.id } })}
          style={{ flexDirection: 'row', alignItems: 'center' }}>
          <ExerciseFigure anim={e.anim} width={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="h3">{text(e.id).name}</Txt>
            <Txt variant="small" color="dim">
              {e.primary.map((m) => t(`m_${m}`)).join(' · ')}
            </Txt>
            <Tag
              label={t(`diff_${e.difficulty}`)}
              color={e.difficulty === 1 ? 'success' : e.difficulty === 2 ? 'warn' : 'danger'}
            />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

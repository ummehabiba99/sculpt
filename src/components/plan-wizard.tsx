import { useState } from 'react';
import { View } from 'react-native';

import { Space } from '@/constants/theme';
import { ALL_EQUIPMENT } from '@/data/exercises';
import type { Diet, Equipment, Goal, Level, Limitation, Profile } from '@/domain/types';
import { LANGUAGES, useI18n } from '@/i18n';

import { WeekPreview } from './coach';
import { Bar, Button, Card, Chip, Choice, Screen, Stepper, styles, Txt, type IconName } from './ui';

const LEVELS: { id: Level; icon: IconName }[] = [
  { id: 'beginner', icon: 'leaf' },
  { id: 'intermediate', icon: 'fitness' },
  { id: 'advanced', icon: 'flame' },
];

// Lean & Toned comes first: it is the program the app is built around.
const GOALS: { id: Goal; icon: IconName }[] = [
  { id: 'recomp', icon: 'body' },
  { id: 'fat_loss', icon: 'trending-down' },
  { id: 'muscle_gain', icon: 'barbell' },
  { id: 'strength', icon: 'trophy' },
  { id: 'endurance', icon: 'pulse' },
  { id: 'general', icon: 'heart' },
];

const DIETS: Diet[] = ['veg', 'egg', 'nonveg'];

const HOME_EQUIPMENT = ALL_EQUIPMENT.filter((e) => e !== 'bodyweight');
const LIMITATIONS: Limitation[] = ['knee', 'back', 'shoulder'];

interface Props {
  initial: Profile;
  /** First-time setup also asks for language. */
  firstRun: boolean;
  onDone: (profile: Profile) => Promise<void>;
  onCancel?: () => void;
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: Space.sm }}>
      <Txt variant="tiny" color="dim">
        {title.toUpperCase()}
      </Txt>
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

/** Step-by-step questions that produce the profile a program is built from. */
export function PlanWizard({ initial, firstRun, onDone, onCancel }: Props) {
  const { t, lang, setLang } = useI18n();
  const [p, setP] = useState<Profile>(initial);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch });
  const toggle = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

  const pages: { title: string; body: React.ReactNode }[] = [];

  if (firstRun) {
    pages.push({
      title: t('ob_language_title'),
      body: LANGUAGES.map((l) => (
        <Choice key={l.id} title={l.label} description={l.sample} selected={lang === l.id} onPress={() => setLang(l.id)} />
      )),
    });
  }

  pages.push(
    {
      title: t('ob_level_title'),
      body: LEVELS.map((l) => (
        <Choice
          key={l.id}
          icon={l.icon}
          title={t(`level_${l.id}`)}
          description={t(`level_${l.id}_d`)}
          selected={p.level === l.id}
          onPress={() => set({ level: l.id })}
        />
      )),
    },
    {
      title: t('ob_goal_title'),
      body: GOALS.map((g) => (
        <Choice
          key={g.id}
          icon={g.icon}
          title={t(`goal_${g.id}`)}
          description={g.id === 'recomp' ? t('goal_recomp_d') : undefined}
          selected={p.goal === g.id}
          onPress={() => set({ goal: g.id })}
        />
      )),
    },
    {
      title: t('ob_schedule_title'),
      body: (
        <Card>
          <Group title={t('days_per_week')}>
            {([3, 4, 5, 6] as const).map((n) => (
              <Chip key={n} label={String(n)} selected={p.daysPerWeek === n} onPress={() => set({ daysPerWeek: n })} />
            ))}
          </Group>
          <WeekPreview profile={p} />
          <Group title={t('session_length')}>
            {([30, 45, 60, 90] as const).map((n) => (
              <Chip
                key={n}
                label={t('est_minutes', { n })}
                selected={p.sessionMinutes === n}
                onPress={() => set({ sessionMinutes: n })}
              />
            ))}
          </Group>
          <Group title={t('program_length')}>
            {([4, 8, 12] as const).map((n) => (
              <Chip key={n} label={t('weeks_n', { n })} selected={p.weeks === n} onPress={() => set({ weeks: n })} />
            ))}
          </Group>
        </Card>
      ),
    },
    {
      title: t('ob_place_title'),
      body: (
        <>
          <Choice icon="home" title={t('place_home')} selected={p.place === 'home'} onPress={() => set({ place: 'home' })} />
          <Choice icon="barbell" title={t('place_gym')} selected={p.place === 'gym'} onPress={() => set({ place: 'gym' })} />
          {p.place === 'home' ? (
            <Card>
              <Group title={t('equipment_title')}>
                {HOME_EQUIPMENT.map((e: Equipment) => (
                  <Chip
                    key={e}
                    label={t(`eq_${e}`)}
                    selected={p.equipment.includes(e)}
                    onPress={() => set({ equipment: toggle(p.equipment, e) })}
                  />
                ))}
              </Group>
              <Txt variant="small" color="dim">
                {t('home_note')}
              </Txt>
            </Card>
          ) : (
            <Txt variant="small" color="dim">
              {t('gym_note')}
            </Txt>
          )}
        </>
      ),
    },
    {
      title: t('ob_limits_title'),
      body: (
        <>
          <Txt color="dim">{t('ob_limits_sub')}</Txt>
          {LIMITATIONS.map((l) => (
            <Choice
              key={l}
              title={t(`limit_${l}`)}
              selected={p.limitations.includes(l)}
              onPress={() => set({ limitations: toggle(p.limitations, l) })}
            />
          ))}
        </>
      ),
    },
    {
      title: t('ob_body_title'),
      body: (
        <Card>
          <Group title={t('gender')}>
            {(['male', 'female', 'other'] as const).map((g) => (
              <Chip key={g} label={t(`gender_${g}`)} selected={p.gender === g} onPress={() => set({ gender: g })} />
            ))}
          </Group>
          <Group title={t('diet')}>
            {DIETS.map((d) => (
              <Chip key={d} label={t(`diet_${d}`)} selected={p.diet === d} onPress={() => set({ diet: d })} />
            ))}
          </Group>
          <Stepper label={t('age')} value={p.age} onChange={(age) => set({ age })} min={13} max={90} />
          <Stepper label={t('height')} value={p.heightCm} onChange={(heightCm) => set({ heightCm })} min={120} max={220} unit={t('cm')} />
          <Stepper
            label={t('weight')}
            value={p.weightKg}
            onChange={(weightKg) => set({ weightKg })}
            min={30}
            max={250}
            step={0.5}
            unit={t('kg')}
          />
          <Stepper
            label={t('target_weight')}
            value={p.targetWeightKg}
            onChange={(targetWeightKg) => set({ targetWeightKg })}
            min={30}
            max={250}
            step={0.5}
            unit={t('kg')}
          />
        </Card>
      ),
    }
  );

  const page = pages[step];
  const isLast = step === pages.length - 1;
  const back = step > 0 ? () => setStep(step - 1) : onCancel;

  const finish = async () => {
    setBusy(true);
    await onDone(p);
    setBusy(false);
  };

  return (
    <Screen
      title={page.title}
      subtitle={t('ob_step', { n: step + 1, total: pages.length })}
      onBack={back}
      footer={
        <>
          {isLast && !firstRun && (
            <Txt variant="small" color="dim" center>
              {t('plan_update_note')}
            </Txt>
          )}
          <Button
            big
            disabled={busy}
            label={isLast ? t(firstRun ? 'ob_create' : 'plan_update') : t('continue')}
            icon={isLast ? 'sparkles' : 'arrow-forward'}
            onPress={isLast ? finish : () => setStep(step + 1)}
          />
        </>
      }>
      <Bar value={(step + 1) / pages.length} />
      {page.body}
    </Screen>
  );
}

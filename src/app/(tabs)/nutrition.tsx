import { Ionicons } from '@expo/vector-icons';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { View } from 'react-native';

import { GuideLine, Tips } from '@/components/coach';
import { Bar, Button, Card, Chip, Empty, Field, IconButton, Ring, Screen, Section, Sheet, styles, Txt } from '@/components/ui';
import { Space, useColors, type ColorName } from '@/constants/theme';
import { FOOD_BY_ID, FOODS, type Food } from '@/data/foods';
import { addMeal, addWater, deleteMeal, getDaily, listBodyLogs, listSessions, mealsOn } from '@/db/repo';
import { clockTime, isoDate } from '@/domain/dates';
import { scaleMealPlan, type PlannedMeal } from '@/domain/meal-plan';
import { cycleShift, PROTEIN_FOCUS, todaysTargets } from '@/domain/nutrition';
import type { Diet } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useApp, useData } from '@/state/app';

const DIETS: Diet[] = ['veg', 'egg', 'nonveg'];
const oneDecimal = (n: number) => Math.round(n * 10) / 10;

const EMPTY_FORM = { name: '', calories: '', protein: '', carbs: '', fat: '' };
const number = (text: string) => Math.max(0, Number(text.replace(',', '.')) || 0);

function Macro({ label, eaten, target, color, unit }: { label: string; eaten: number; target: number; color: ColorName; unit: string }) {
  const { t } = useI18n();
  const left = Math.round(target - eaten);
  return (
    <View style={{ gap: 4 }}>
      <View style={[styles.row, { justifyContent: 'space-between' }]}>
        <Txt bold>{label}</Txt>
        <Txt variant="small" color="dim">
          {Math.round(eaten)} / {target} {unit} · {left >= 0 ? t('left_n', { n: left }) : t('over_n', { n: -left })}
        </Txt>
      </View>
      <Bar value={eaten / target} color={color} />
    </View>
  );
}

export default function NutritionScreen() {
  const c = useColors();
  const db = useSQLiteContext();
  const { t, lang } = useI18n();
  const { user, profile, touch, updateProfile } = useApp();
  const today = isoDate();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const data = useData(async (database, userId) => {
    const [meals, daily, body, recent] = await Promise.all([
      mealsOn(database, userId, today),
      getDaily(database, userId, today),
      listBodyLogs(database, userId),
      listSessions(database, userId, 5),
    ]);
    return { meals, daily, body, workedOutToday: recent.some((s) => s.date === today) };
  }, today);

  if (!user || !data) return <Screen title={t('nutrition_title')}>{null}</Screen>;

  // Targets follow the latest logged weight, body fat and waist, not just the numbers from setup.
  const { targets, trainingDay } = todaysTargets(profile, data.body, today, data.workedOutToday);
  const shift = cycleShift(profile.daysPerWeek);
  const adjust = profile.calorieAdjustKcal;
  const mealPlan = scaleMealPlan(profile.diet, targets);
  const describe = (meal: PlannedMeal) =>
    meal.items
      .map((i) => `${FOOD_BY_ID[i.foodId]?.name[lang] ?? i.foodId}${i.servings > 1 ? ` ×${i.servings}` : ''}`)
      .join(' · ');
  const eaten = data.meals.reduce(
    (sum, m) => ({
      calories: sum.calories + m.calories,
      protein: sum.protein + m.protein,
      carbs: sum.carbs + m.carbs,
      fat: sum.fat + m.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
  const caloriesLeft = Math.round(targets.calories - eaten.calories);
  const focusOnProtein = PROTEIN_FOCUS.includes(profile.goal);

  const run = async (write: () => Promise<void>) => {
    await write();
    touch();
  };
  const addFood = (food: Food) =>
    run(() => addMeal(db, user.id, { date: today, time: clockTime(), name: food.name[lang], calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat }));
  const addCustom = async () => {
    if (!form.name.trim()) return;
    await run(() =>
      addMeal(db, user.id, {
        date: today,
        time: clockTime(),
        name: form.name.trim(),
        calories: number(form.calories),
        protein: number(form.protein),
        carbs: number(form.carbs),
        fat: number(form.fat),
      })
    );
    setForm(EMPTY_FORM);
    setAdding(false);
  };
  const water = (ml: number) => run(() => addWater(db, user.id, today, ml));
  const logPlanned = (meal: PlannedMeal) =>
    run(() =>
      addMeal(db, user.id, {
        date: today,
        time: clockTime(),
        name: `${t(`meal_${meal.slot}`)}: ${describe(meal)}`,
        calories: Math.round(meal.calories),
        protein: oneDecimal(meal.protein),
        carbs: oneDecimal(meal.carbs),
        fat: oneDecimal(meal.fat),
      })
    );

  return (
    <Screen title={t('nutrition_title')}>
      <Card>
        <View style={styles.row}>
          <Ring value={eaten.calories / targets.calories} size={104} color="warn">
            <Txt variant="h2">{Math.abs(caloriesLeft)}</Txt>
            <Txt variant="tiny" color="dim">
              {caloriesLeft >= 0 ? t('left_n', { n: t('kcal') }) : t('over_n', { n: t('kcal') })}
            </Txt>
          </Ring>
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="tiny" color="dim">
              {t('calories').toUpperCase()}
            </Txt>
            <Txt variant="h2">
              {Math.round(eaten.calories)} / {targets.calories}
            </Txt>
            <Txt variant="small" color="dim">
              {t(`goal_${profile.goal}`)}
            </Txt>
          </View>
        </View>

        {/* Protein is the headline number for muscle-building and fat-loss goals. */}
        <View style={focusOnProtein ? { backgroundColor: c.cardAlt, borderRadius: 14, padding: Space.md, gap: Space.sm } : { gap: Space.sm }}>
          <Macro label={t('protein')} eaten={eaten.protein} target={targets.protein} color="protein" unit={t('g')} />
          {focusOnProtein && (
            <Txt variant="small" color="protein">
              {t('protein_focus', { goal: t(`goal_${profile.goal}`) })}
            </Txt>
          )}
        </View>
        <Macro label={t('carbs')} eaten={eaten.carbs} target={targets.carbs} color="steps" unit={t('g')} />
        <Macro label={t('fat')} eaten={eaten.fat} target={targets.fat} color="warn" unit={t('g')} />
        <View style={{ gap: Space.sm, borderTopWidth: 1, borderTopColor: c.border, paddingTop: Space.md }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Chip
              icon={profile.carbCycling ? 'checkmark' : 'swap-vertical'}
              label={t('carb_cycling')}
              selected={profile.carbCycling}
              onPress={() => updateProfile({ carbCycling: !profile.carbCycling })}
            />
            {profile.carbCycling && (
              <Txt variant="small" bold color="primary">
                {t(trainingDay ? 'training_day' : 'rest_day_today')}
              </Txt>
            )}
          </View>
          {profile.carbCycling && (
            <Txt variant="small" color="dim">
              {t('carb_cycling_d', { up: shift.up, down: shift.down })}
            </Txt>
          )}
          {profile.goal === 'recomp' && adjust !== 0 && (
            <Txt variant="small" color="dim">
              {t('calorie_adjust_note', { n: adjust > 0 ? `+${adjust}` : String(adjust) })}
            </Txt>
          )}
        </View>
      </Card>

      <Section title={t('water')} />
      <Card>
        <View style={[styles.row, { justifyContent: 'space-between' }]}>
          <View style={styles.row}>
            <Ionicons name="water" size={22} color={c.water} />
            <Txt variant="h2">
              {(data.daily.water_ml / 1000).toFixed(2)} / {(profile.waterGoalMl / 1000).toFixed(1)} L
            </Txt>
          </View>
          <IconButton icon="arrow-undo" onPress={() => water(-250)} />
        </View>
        <Bar value={data.daily.water_ml / profile.waterGoalMl} color="water" />
        <View style={styles.row}>
          <Button variant="secondary" icon="add" label={t('glass')} onPress={() => water(250)} style={{ flex: 1 }} />
          <Button variant="secondary" icon="add" label={t('bottle')} onPress={() => water(500)} style={{ flex: 1 }} />
        </View>
      </Card>

      <Section title={t('meals')} action={t('add_meal')} onAction={() => setAdding(true)} />
      <Card>
        {data.meals.length === 0 ? (
          <Empty icon="restaurant" text={t('no_meals')} />
        ) : (
          data.meals.map((meal) => (
            <View key={meal.id} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Txt bold>{meal.name}</Txt>
                <Txt variant="small" color="dim">
                  {meal.time} · {Math.round(meal.calories)} {t('kcal')} · {t('protein')} {Math.round(meal.protein)} {t('g')}
                </Txt>
              </View>
              <IconButton icon="trash" color="dim" onPress={() => run(() => deleteMeal(db, meal.id))} />
            </View>
          ))
        )}
        <Button icon="add" label={t('add_meal')} onPress={() => setAdding(true)} />
      </Card>

      <Section title={t('meal_plan')} />
      <Card>
        <Txt variant="small" color="dim">
          {t('meal_plan_sub', { kcal: targets.calories, protein: targets.protein })}
        </Txt>
        <View style={styles.wrap}>
          {DIETS.map((d) => (
            <Chip key={d} label={t(`diet_${d}`)} selected={profile.diet === d} onPress={() => updateProfile({ diet: d })} />
          ))}
        </View>
        {mealPlan.meals.map((meal) => (
          <View key={meal.slot} style={{ gap: 4, borderTopWidth: 1, borderTopColor: c.border, paddingTop: Space.md }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Txt bold>{t(`meal_${meal.slot}`)}</Txt>
                <Txt variant="small" color="dim">
                  {Math.round(meal.calories)} {t('kcal')} · {t('protein')} {Math.round(meal.protein)} {t('g')}
                </Txt>
              </View>
              <Chip icon="add" label={t('log_meal')} onPress={() => logPlanned(meal)} />
            </View>
            <Txt variant="small">{describe(meal)}</Txt>
          </View>
        ))}
        <View style={{ gap: 4, borderTopWidth: 1, borderTopColor: c.border, paddingTop: Space.md }}>
          <Txt variant="small" bold>
            {t('plan_totals', { kcal: Math.round(mealPlan.calories), protein: Math.round(mealPlan.protein) })}
          </Txt>
          <Txt variant="small" color="dim">
            {t('meal_plan_note')}
          </Txt>
        </View>
      </Card>

      <Section title={t('daily_habits')} />
      <Card>
        <GuideLine icon="leaf" color="steps" text={t('guide_fibre', { n: targets.fibre })} />
        <GuideLine icon="water" color="water" text={t('guide_water', { n: (profile.waterGoalMl / 1000).toFixed(1) })} />
        <GuideLine icon="moon" color="protein" text={t('guide_sleep')} />
      </Card>

      <Section title={t('coach_tips')} />
      <Tips keys={['tip_food_1', 'tip_food_2', 'tip_food_3', 'tip_food_4', 'tip_food_5', 'tip_food_6']} />

      <Sheet visible={adding} onClose={() => setAdding(false)} title={t('add_meal')}>
        <Txt variant="tiny" color="dim">
          {t('quick_add').toUpperCase()}
        </Txt>
        <View style={styles.wrap}>
          {FOODS.map((food) => (
            <Chip key={food.id} icon="add" label={`${food.name[lang]} · ${food.protein}${t('g')}`} onPress={() => addFood(food)} />
          ))}
        </View>
        <Field label={t('meal_name')} value={form.name} onChangeText={(name) => setForm({ ...form, name })} />
        <View style={styles.row}>
          <Field label={t('kcal')} value={form.calories} onChangeText={(calories) => setForm({ ...form, calories })} keyboardType="numeric" style={{ minWidth: 70 }} />
          <Field label={t('protein')} value={form.protein} onChangeText={(protein) => setForm({ ...form, protein })} keyboardType="numeric" style={{ minWidth: 70 }} />
          <Field label={t('carbs')} value={form.carbs} onChangeText={(carbs) => setForm({ ...form, carbs })} keyboardType="numeric" style={{ minWidth: 70 }} />
          <Field label={t('fat')} value={form.fat} onChangeText={(fat) => setForm({ ...form, fat })} keyboardType="numeric" style={{ minWidth: 70 }} />
        </View>
        <Button label={t('add')} icon="checkmark" onPress={addCustom} disabled={!form.name.trim()} />
      </Sheet>
    </Screen>
  );
}

import { FOOD_BY_ID } from '@/data/foods';
import { FLEX_FOODS, MEAL_PLANS, PROTEIN_BOOSTS, TOP_UP_FOODS, TRIM_FOODS, type MealSlot } from '@/data/meal-plans';

import type { Diet } from './types';

export interface Macros {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface PlannedItem {
  foodId: string;
  servings: number;
}

export interface PlannedMeal extends Macros {
  slot: MealSlot;
  items: PlannedItem[];
}

export interface MealPlan extends Macros {
  meals: PlannedMeal[];
}

/** Calories within this many kcal of the target count as on target. */
const TOLERANCE = 60;
/** Protein within this many grams of the target counts as on target. */
const PROTEIN_SLACK = 8;
/** Most servings a staple can grow by. Bananas and poha plates stop sooner than roti and rice. */
const MAX_EXTRA_SERVINGS: Record<string, number> = { banana: 1, poha: 1 };
const DEFAULT_EXTRA_SERVINGS = 2;

interface Entry extends PlannedItem {
  base: number;
}

function macrosOf(items: PlannedItem[]): Macros {
  return items.reduce(
    (sum, { foodId, servings }) => {
      const food = FOOD_BY_ID[foodId];
      if (!food) return sum;
      return {
        calories: sum.calories + food.calories * servings,
        protein: sum.protein + food.protein * servings,
        carbs: sum.carbs + food.carbs * servings,
        fat: sum.fat + food.fat * servings,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

const kcal = (foodId: string) => FOOD_BY_ID[foodId]?.calories ?? 0;

/**
 * Of the options that do not overshoot `gap` by much, the one changed least so far, so changes
 * spread across foods and meals. Among those, the one whose calories land closest to `gap`.
 */
function closest<T>(options: T[], caloriesOf: (option: T) => number, gap: number, changed: (option: T) => number = () => 0) {
  const fitting = options.filter((o) => caloriesOf(o) <= gap + TOLERANCE);
  return fitting.sort(
    (a, b) => changed(a) - changed(b) || Math.abs(gap - caloriesOf(a)) - Math.abs(gap - caloriesOf(b))
  )[0];
}

/**
 * Resizes the sample day for a diet to the user's calorie and protein targets.
 * Protein comes first: lean protein is added until the target is close. Then carb staples
 * (roti, rice, poha, banana) change one serving at a time until calories are close.
 */
export function scaleMealPlan(diet: Diet, target: { calories: number; protein: number }): MealPlan {
  const meals = MEAL_PLANS[diet].map((m) => ({
    slot: m.slot,
    items: m.items.map(([foodId, servings]): Entry => ({ foodId, servings, base: servings })),
  }));
  const all = () => meals.flatMap((m) => m.items);
  const totals = () => macrosOf(all());
  const add = (meal: (typeof meals)[number], foodId: string) => {
    const found = meal.items.find((i) => i.foodId === foodId);
    if (found) found.servings += 1;
    else meal.items.push({ foodId, servings: 1, base: 0 });
  };

  // Protein first: into the meal that suits the food and has the least protein so far.
  const boosts = PROTEIN_BOOSTS[diet];
  const leastProtein = (list: typeof meals) =>
    [...list].sort((a, b) => macrosOf(a.items).protein - macrosOf(b.items).protein)[0];
  for (let i = 0; i < 4 && totals().protein < target.protein - PROTEIN_SLACK; i++) {
    const [foodId, slots] = boosts[i % boosts.length];
    const suited = meals.filter((m) => slots.includes(m.slot));
    const meal = leastProtein(suited.length > 0 ? suited : meals.filter((m) => m.slot !== 'pre_workout'));
    add(meal, foodId);
  }

  for (let step = 0; step < 30; step++) {
    const gap = target.calories - totals().calories;
    if (Math.abs(gap) <= TOLERANCE) break;
    if (gap > 0) {
      const grow = closest(
        all().filter((e) => FLEX_FOODS.includes(e.foodId) && e.servings < e.base + (MAX_EXTRA_SERVINGS[e.foodId] ?? DEFAULT_EXTRA_SERVINGS)),
        (e) => kcal(e.foodId),
        gap,
        (e) => e.servings - e.base
      );
      if (grow) {
        grow.servings += 1;
        continue;
      }
      const last = meals[meals.length - 1];
      const extra = closest(
        TOP_UP_FOODS.filter((id) => (last.items.find((i) => i.foodId === id)?.servings ?? 0) < 2),
        kcal,
        gap
      );
      if (!extra) break;
      add(last, extra);
    } else {
      // Every meal keeps at least one food. The last roti, rice or poha of a meal goes only when nothing else fits.
      const trimmable = meals.flatMap((m) =>
        m.items.filter(
          (e) => TRIM_FOODS.includes(e.foodId) && e.servings > 0 && m.items.some((o) => o !== e && o.servings > 0)
        )
      );
      const keepsStaple = trimmable.filter((e) => !FLEX_FOODS.includes(e.foodId) || e.servings > 1);
      const pickFrom = (list: Entry[]) => closest(list, (e) => kcal(e.foodId), -gap, (e) => e.base - e.servings);
      const shrink = pickFrom(keepsStaple) ?? pickFrom(trimmable);
      if (!shrink) break;
      shrink.servings -= 1;
    }
  }

  const planned = meals
    .map((m) => {
      const items = m.items.filter((i) => i.servings > 0).map(({ foodId, servings }) => ({ foodId, servings }));
      return { slot: m.slot, items, ...macrosOf(items) };
    })
    .filter((m) => m.items.length > 0);
  return { meals: planned, ...macrosOf(planned.flatMap((m) => m.items)) };
}

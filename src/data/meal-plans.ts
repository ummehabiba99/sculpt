import type { Diet } from '@/domain/types';

export type MealSlot = 'breakfast' | 'lunch' | 'pre_workout' | 'snack' | 'dinner' | 'bedtime';

/** One meal as [food id, servings] pairs. Food ids come from `foods.ts`. */
export interface MealTemplate {
  slot: MealSlot;
  items: [foodId: string, servings: number][];
}

/**
 * Sample Indian days of about 2,000 kcal and 130 g protein, built from whole servings so every meal
 * can be logged with one tap. `scaleMealPlan` resizes them to the user's own targets.
 */
export const MEAL_PLANS: Record<Diet, MealTemplate[]> = {
  veg: [
    { slot: 'breakfast', items: [['moong_chilla', 2], ['hung_curd', 1]] },
    { slot: 'lunch', items: [['roti', 2], ['soya', 1], ['sabzi', 1], ['salad', 1], ['curd', 1], ['ghee_oil', 1]] },
    { slot: 'pre_workout', items: [['banana', 1], ['whey', 1]] },
    { slot: 'dinner', items: [['dal', 1], ['roti', 2], ['tofu', 1], ['salad', 1]] },
    { slot: 'bedtime', items: [['milk', 1]] },
  ],
  egg: [
    { slot: 'breakfast', items: [['egg', 2], ['egg_white', 3], ['roti', 2]] },
    { slot: 'lunch', items: [['rice', 1], ['soya', 1], ['sabzi', 1], ['salad', 1], ['curd', 1]] },
    { slot: 'pre_workout', items: [['banana', 1], ['whey', 1]] },
    { slot: 'snack', items: [['buttermilk', 1], ['guava', 1]] },
    { slot: 'dinner', items: [['egg', 2], ['dal', 1], ['roti', 2], ['salad', 1], ['ghee_oil', 1]] },
  ],
  nonveg: [
    { slot: 'breakfast', items: [['poha', 1], ['egg', 2], ['egg_white', 2]] },
    { slot: 'lunch', items: [['rice', 1], ['chicken_curry', 1], ['dal', 1], ['salad', 1]] },
    { slot: 'pre_workout', items: [['banana', 1], ['whey', 1]] },
    { slot: 'snack', items: [['hung_curd', 1], ['guava', 1]] },
    { slot: 'dinner', items: [['fish', 1], ['roti', 2], ['sabzi', 1], ['salad', 1]] },
  ],
};

/** Lean protein added, in this order, when the plan falls short of the protein target, and the meals each one suits. */
export const PROTEIN_BOOSTS: Record<Diet, [foodId: string, slots: MealSlot[]][]> = {
  veg: [
    ['hung_curd', ['breakfast', 'snack']],
    ['tofu', ['lunch', 'dinner']],
    ['sprouts', ['snack', 'breakfast']],
  ],
  egg: [
    ['egg_white', ['breakfast', 'dinner']],
    ['hung_curd', ['snack', 'breakfast']],
    ['sprouts', ['snack', 'lunch']],
  ],
  nonveg: [
    ['chicken', ['lunch', 'dinner']],
    ['egg_white', ['breakfast']],
    ['hung_curd', ['snack', 'breakfast']],
  ],
};

/** Carb staples that grow or shrink a plan one serving at a time. */
export const FLEX_FOODS = ['roti', 'rice', 'brown_rice', 'poha', 'banana'];

/** Extras that can come out of a plan when the calorie target is low. */
export const TRIM_FOODS = [...FLEX_FOODS, 'ghee_oil', 'milk', 'buttermilk', 'guava', 'apple', 'papaya'];

/** Added to the last meal for big calorie targets once the staples are maxed out. */
export const TOP_UP_FOODS = ['peanuts', 'milk', 'oats'];

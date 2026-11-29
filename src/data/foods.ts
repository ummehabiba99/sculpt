import type { Lang } from '@/domain/types';

export interface Food {
  id: string;
  name: Record<Lang, string>;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** Common Indian foods for one-tap logging. Values are typical per serving and approximate. */
export const FOODS: Food[] = [
  { id: 'roti', name: { en: 'Roti (1)', hi: 'रोटी (1)', hinglish: 'Roti (1)' }, calories: 120, protein: 3.5, carbs: 20, fat: 3 },
  { id: 'rice', name: { en: 'Rice (1 bowl)', hi: 'चावल (1 कटोरी)', hinglish: 'Chawal (1 katori)' }, calories: 195, protein: 4, carbs: 43, fat: 0.5 },
  { id: 'dal', name: { en: 'Dal (1 bowl)', hi: 'दाल (1 कटोरी)', hinglish: 'Dal (1 katori)' }, calories: 150, protein: 9, carbs: 20, fat: 4 },
  { id: 'paneer', name: { en: 'Paneer (100 g)', hi: 'पनीर (100 ग्राम)', hinglish: 'Paneer (100 g)' }, calories: 265, protein: 18, carbs: 4, fat: 20 },
  { id: 'egg', name: { en: 'Boiled egg (1)', hi: 'उबला अंडा (1)', hinglish: 'Boiled anda (1)' }, calories: 78, protein: 6, carbs: 0.6, fat: 5 },
  { id: 'chicken', name: { en: 'Chicken breast (100 g)', hi: 'चिकन ब्रेस्ट (100 ग्राम)', hinglish: 'Chicken breast (100 g)' }, calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { id: 'milk', name: { en: 'Milk (1 glass)', hi: 'दूध (1 गिलास)', hinglish: 'Doodh (1 glass)' }, calories: 150, protein: 8, carbs: 12, fat: 8 },
  { id: 'curd', name: { en: 'Curd (1 bowl)', hi: 'दही (1 कटोरी)', hinglish: 'Dahi (1 katori)' }, calories: 90, protein: 5, carbs: 7, fat: 5 },
  { id: 'whey', name: { en: 'Whey protein (1 scoop)', hi: 'व्हे प्रोटीन (1 स्कूप)', hinglish: 'Whey protein (1 scoop)' }, calories: 120, protein: 24, carbs: 3, fat: 1.5 },
  { id: 'soya', name: { en: 'Soya chunks (50 g)', hi: 'सोया चंक्स (50 ग्राम)', hinglish: 'Soya chunks (50 g)' }, calories: 172, protein: 26, carbs: 16.5, fat: 0.3 },
  { id: 'chana', name: { en: 'Boiled chana (1 bowl)', hi: 'उबले चने (1 कटोरी)', hinglish: 'Boiled chana (1 katori)' }, calories: 245, protein: 13, carbs: 40, fat: 4 },
  { id: 'rajma', name: { en: 'Rajma (1 bowl)', hi: 'राजमा (1 कटोरी)', hinglish: 'Rajma (1 katori)' }, calories: 190, protein: 13, carbs: 34, fat: 0.8 },
  { id: 'oats', name: { en: 'Oats (40 g)', hi: 'ओट्स (40 ग्राम)', hinglish: 'Oats (40 g)' }, calories: 150, protein: 5, carbs: 27, fat: 3 },
  { id: 'poha', name: { en: 'Poha (1 plate)', hi: 'पोहा (1 प्लेट)', hinglish: 'Poha (1 plate)' }, calories: 250, protein: 5, carbs: 45, fat: 6 },
  { id: 'idli', name: { en: 'Idli (2)', hi: 'इडली (2)', hinglish: 'Idli (2)' }, calories: 120, protein: 4, carbs: 24, fat: 0.6 },
  { id: 'dosa', name: { en: 'Plain dosa (1)', hi: 'सादा डोसा (1)', hinglish: 'Plain dosa (1)' }, calories: 135, protein: 3, carbs: 22, fat: 4 },
  { id: 'banana', name: { en: 'Banana (1)', hi: 'केला (1)', hinglish: 'Kela (1)' }, calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { id: 'peanuts', name: { en: 'Peanuts (30 g)', hi: 'मूंगफली (30 ग्राम)', hinglish: 'Moongfali (30 g)' }, calories: 170, protein: 7.5, carbs: 5, fat: 14.5 },
  { id: 'almonds', name: { en: 'Almonds (10)', hi: 'बादाम (10)', hinglish: 'Badam (10)' }, calories: 70, protein: 2.6, carbs: 2.4, fat: 6 },
  { id: 'moong_chilla', name: { en: 'Moong dal chilla (1)', hi: 'मूंग दाल चीला (1)', hinglish: 'Moong dal chilla (1)' }, calories: 130, protein: 7, carbs: 18, fat: 3 },
  { id: 'besan_chilla', name: { en: 'Besan chilla (1)', hi: 'बेसन चीला (1)', hinglish: 'Besan chilla (1)' }, calories: 170, protein: 8.5, carbs: 23, fat: 5 },
  { id: 'sprouts', name: { en: 'Sprouts salad (1 bowl)', hi: 'अंकुरित मूंग (1 कटोरी)', hinglish: 'Sprouts (1 katori)' }, calories: 140, protein: 10, carbs: 24, fat: 1 },
  { id: 'tofu', name: { en: 'Tofu (100 g)', hi: 'टोफू (100 ग्राम)', hinglish: 'Tofu (100 g)' }, calories: 145, protein: 16, carbs: 3, fat: 8 },
  { id: 'fish', name: { en: 'Fish, grilled (100 g)', hi: 'ग्रिल्ड मछली (100 ग्राम)', hinglish: 'Grilled machhli (100 g)' }, calories: 140, protein: 22, carbs: 2, fat: 5 },
  { id: 'chicken_curry', name: { en: 'Chicken curry (1 bowl)', hi: 'चिकन करी (1 कटोरी)', hinglish: 'Chicken curry (1 katori)' }, calories: 240, protein: 24, carbs: 6, fat: 13 },
  { id: 'egg_white', name: { en: 'Egg white (1)', hi: 'अंडे की सफेदी (1)', hinglish: 'Ande ki safedi (1)' }, calories: 17, protein: 3.6, carbs: 0.2, fat: 0.1 },
  { id: 'brown_rice', name: { en: 'Brown rice (1 bowl)', hi: 'ब्राउन राइस (1 कटोरी)', hinglish: 'Brown rice (1 katori)' }, calories: 185, protein: 4, carbs: 38, fat: 1.5 },
  { id: 'salad', name: { en: 'Salad (1 plate)', hi: 'सलाद (1 प्लेट)', hinglish: 'Salad (1 plate)' }, calories: 40, protein: 1.5, carbs: 8, fat: 0.3 },
  { id: 'sabzi', name: { en: 'Mixed veg sabzi (1 bowl)', hi: 'मिक्स वेज सब्ज़ी (1 कटोरी)', hinglish: 'Mix veg sabzi (1 katori)' }, calories: 110, protein: 3, carbs: 12, fat: 5.5 },
  { id: 'buttermilk', name: { en: 'Buttermilk (1 glass)', hi: 'छाछ (1 गिलास)', hinglish: 'Chaas (1 glass)' }, calories: 60, protein: 3, carbs: 5, fat: 3 },
  { id: 'hung_curd', name: { en: 'Hung curd (100 g)', hi: 'गाढ़ा दही (100 ग्राम)', hinglish: 'Hung curd (100 g)' }, calories: 90, protein: 9, carbs: 5, fat: 4 },
  { id: 'apple', name: { en: 'Apple (1)', hi: 'सेब (1)', hinglish: 'Seb (1)' }, calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { id: 'papaya', name: { en: 'Papaya (1 bowl)', hi: 'पपीता (1 कटोरी)', hinglish: 'Papita (1 katori)' }, calories: 65, protein: 0.7, carbs: 16, fat: 0.4 },
  { id: 'guava', name: { en: 'Guava (1)', hi: 'अमरूद (1)', hinglish: 'Amrood (1)' }, calories: 70, protein: 2.5, carbs: 14, fat: 1 },
  { id: 'roasted_chana', name: { en: 'Roasted chana (30 g)', hi: 'भुना चना (30 ग्राम)', hinglish: 'Bhuna chana (30 g)' }, calories: 110, protein: 6.5, carbs: 17, fat: 1.6 },
  { id: 'ghee_oil', name: { en: 'Ghee / oil (1 tsp)', hi: 'घी / तेल (1 छोटा चम्मच)', hinglish: 'Ghee / tel (1 chammach)' }, calories: 45, protein: 0, carbs: 0, fat: 5 },
];

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));

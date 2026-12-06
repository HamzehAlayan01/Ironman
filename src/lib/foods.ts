// Approximate values per usual portion (USDA-style averages; brands vary). MacroFactor stays the exact count —
// this is for knowing roughly, at a glance, what a food costs in carbs. Net carbs = carbs − fibre.

export type Food = {
  id: string;
  name: string;
  portion: string;
  grams: number; // grams (or ml) in that portion
  kcal: number;
  protein: number;
  fat: number;
  net: number; // net carbs
  group: "protein" | "dairy" | "veg" | "fat" | "sauce" | "local" | "trap";
  note?: string;
};

const F = (id: string, name: string, portion: string, grams: number, kcal: number, protein: number, fat: number, net: number, group: Food["group"], note?: string): Food => ({
  id, name, portion, grams, kcal, protein, fat, net, group, note,
});

export const FOODS: Food[] = [
  // protein
  F("chicken", "Chicken breast (raw)", "100 g", 100, 110, 23, 1.2, 0, "protein"),
  F("thigh", "Chicken thigh, boneless (raw)", "100 g", 100, 121, 19.7, 4.1, 0, "protein", "Cheaper and juicier than breast"),
  F("beef", "Ground beef 80/20 (raw)", "100 g", 100, 254, 17, 20, 0, "protein"),
  F("egg", "Egg", "1 large", 50, 72, 6.3, 4.8, 0.4, "protein"),
  F("tuna", "Tuna, canned in water", "1 can drained (~120 g)", 120, 140, 31, 1.2, 0, "protein", "Cheap protein, not fish-market prices"),
  F("whey", "Whey protein", "1 scoop (30 g)", 30, 120, 24, 1.5, 3, "protein"),
  F("shawarma", "Chicken shawarma meat (no bread)", "150 g", 150, 330, 34, 20, 4, "local", "Ask for it on a plate, no bread, no fries"),
  F("grill", "Mixed grill / shish tawook", "200 g", 200, 380, 52, 18, 3, "local"),
  // dairy
  F("labneh", "Labneh (full fat)", "2 tbsp (50 g)", 50, 80, 3, 7, 2, "dairy"),
  F("cream", "Cooking cream", "100 ml", 100, 200, 2.5, 20, 3, "dairy"),
  F("cottage", "Cottage cheese", "100 g", 100, 98, 11, 4.3, 3.4, "dairy"),
  F("halloumi", "Halloumi / akkawi", "50 g", 50, 160, 11, 13, 1, "dairy"),
  F("cheddar", "Cheddar / yellow cheese", "30 g", 30, 120, 7.5, 10, 0.4, "dairy"),
  F("butter", "Butter", "1 tbsp (14 g)", 14, 100, 0.1, 11.5, 0, "fat"),
  F("yogurt", "Plain yogurt (full fat)", "150 g", 150, 92, 5, 5, 7, "dairy", "Adds up fast — keep it to a few spoons"),
  F("milk", "Milk", "1 cup (250 ml)", 250, 150, 8, 8, 12, "trap", "Lactose is sugar — use cream or water in coffee"),
  // vegetables
  F("cucumber", "Cucumber", "1 medium (200 g)", 200, 30, 1.3, 0.2, 6, "veg"),
  F("lettuce", "Lettuce / greens", "2 cups (100 g)", 100, 15, 1.4, 0.2, 1.6, "veg"),
  F("spinach", "Spinach", "100 g", 100, 23, 2.9, 0.4, 1.4, "veg"),
  F("tomato", "Tomato", "1 medium (120 g)", 120, 22, 1.1, 0.2, 3.3, "veg"),
  F("onion", "Onion", "½ medium (55 g)", 55, 22, 0.6, 0.1, 4.2, "veg", "Sneaky: a whole onion is ~9 g"),
  F("pepper", "Bell pepper", "½ (60 g)", 60, 16, 0.5, 0.2, 2.8, "veg"),
  F("zucchini", "Zucchini (kousa)", "1 medium (200 g)", 200, 34, 2.4, 0.6, 4.2, "veg"),
  F("cauli", "Cauliflower", "100 g", 100, 25, 1.9, 0.3, 3, "veg", "Mash it or rice it instead of rice"),
  F("eggplant", "Eggplant", "100 g", 100, 25, 1, 0.2, 3, "veg"),
  F("mushroom", "Mushrooms", "100 g", 100, 22, 3.1, 0.3, 2.3, "veg"),
  F("avocado", "Avocado", "½ (100 g)", 100, 160, 2, 15, 2, "fat"),
  F("olives", "Olives", "10 (40 g)", 40, 46, 0.3, 4.3, 0.6, "fat"),
  F("pickles", "Pickles (cucumber)", "2 (60 g)", 60, 7, 0.2, 0.1, 1, "veg", "Salt helps on keto"),
  F("oil", "Olive oil", "1 tbsp (14 g)", 14, 119, 0, 13.5, 0, "fat"),
  // nuts and sauces
  F("tahini", "Tahini", "1 tbsp (15 g)", 15, 89, 2.6, 8, 1.7, "sauce"),
  F("paste", "Tomato paste", "1 tbsp (16 g)", 16, 13, 0.7, 0.1, 2.4, "sauce", "Fine in a recipe, adds up by the spoon"),
  F("almonds", "Almonds", "small handful (28 g)", 28, 164, 6, 14, 2.6, "fat", "A handful, not the bag"),
  F("walnuts", "Walnuts", "small handful (28 g)", 28, 185, 4.3, 18.5, 2, "fat"),
  F("cashews", "Cashews", "small handful (28 g)", 28, 157, 5, 12, 8, "trap", "The carb-heavy nut"),
  F("ketchup", "Ketchup", "1 tbsp", 17, 20, 0.2, 0, 4.5, "trap", "Mostly sugar"),
  F("garlicsauce", "Toum (garlic sauce)", "2 tbsp", 30, 180, 0.3, 20, 1, "sauce"),
  F("mayo", "Mayonnaise", "1 tbsp", 14, 94, 0.1, 10, 0.1, "sauce"),
  // local dishes
  F("hummus", "Hummus", "2 tbsp (30 g)", 30, 50, 2.4, 2.9, 2.6, "local", "Chickpeas — 2 tbsp, not the plate"),
  F("mutabal", "Mutabal (baba ghanoush)", "3 tbsp (50 g)", 50, 70, 1.5, 6, 3, "local"),
  F("fattoush", "Fattoush", "1 bowl", 200, 230, 3, 15, 18, "trap", "The fried bread is the carbs — ask without it"),
  F("tabbouleh", "Tabbouleh", "1 bowl", 150, 180, 2, 14, 10, "trap", "Bulgur — order a parsley-heavy one, small"),
  F("mansafmeat", "Mansaf meat + jameed (no rice)", "1 plate", 300, 600, 45, 44, 6, "local", "The rice and bread are the carbs"),
  F("falafel", "Falafel", "3 pieces", 51, 170, 7, 9, 14, "trap"),
  F("bread", "Arabic bread", "1 small loaf", 60, 165, 5.5, 0.7, 32, "trap"),
  F("rice", "Rice (cooked)", "1 cup (160 g)", 160, 205, 4.2, 0.4, 44, "trap"),
  F("potato", "Potatoes / fries", "medium portion", 150, 300, 3.5, 15, 36, "trap"),
  F("dates", "Dates", "3 dates", 24, 67, 0.4, 0, 17, "trap", "Ramadan iftar: one date if you must"),
  F("banana", "Banana", "1 medium", 118, 105, 1.3, 0.4, 24, "trap"),
  F("berries", "Strawberries", "1 cup (150 g)", 150, 48, 1, 0.5, 8, "veg", "The keto-friendly fruit, in small amounts"),
  F("juice", "Fruit juice", "1 glass", 250, 115, 1, 0.3, 26, "trap"),
  F("sugarcoffee", "Coffee with 1 tsp sugar", "1 cup", 240, 20, 0.3, 0, 4, "trap", "Each spoon of sugar is ~4 g"),
];

export const byId = (id: string) => {
  const f = FOODS.find((x) => x.id === id);
  if (!f) throw new Error(`unknown food ${id}`);
  return f;
};

/** Search by name, word starts first. */
export function searchFoods(q: string): Food[] {
  const s = q.trim().toLowerCase();
  if (!s) return FOODS;
  const words = s.split(/\s+/);
  return FOODS.filter((f) => words.every((w) => f.name.toLowerCase().includes(w) || (f.note ?? "").toLowerCase().includes(w))).sort(
    (a, b) => Number(!a.name.toLowerCase().startsWith(s)) - Number(!b.name.toLowerCase().startsWith(s)),
  );
}

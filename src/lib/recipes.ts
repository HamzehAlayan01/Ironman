// The recipe book for Saturday prep (6 Dec, his ask for options). Simple, mid budget, no fish, cooks in one pan or one
// tray and keeps 4 days in the fridge. His own two (butter chicken, his mom's kofta) plus new ones in the same spirit.
// Amounts are one box (one meal). Free things — spices, garlic, lemon, herbs — are listed, not counted.

import { byId } from "./foods.ts";

export type Ing = { food: string; grams: number; amount: string; drop?: boolean };
export type Recipe = {
  id: string;
  name: string;
  from: "yours" | "mom" | "new";
  kind: "main" | "side";
  minutes: number;
  ings: Ing[];
  free: string[]; // spices, garlic, lemon, herbs
  steps: string[];
  tip?: string;
};

const i = (food: string, grams: number, amount?: string, drop?: boolean): Ing => ({ food, grams, amount: amount ?? `${grams} g`, drop });

export const RECIPES: Recipe[] = [
  {
    id: "butter-chicken",
    name: "Butter chicken",
    from: "yours",
    kind: "main",
    minutes: 30,
    ings: [i("chicken", 350), i("cream", 100, "100 ml"), i("paste", 25, "1½ tbsp"), i("butter", 7, "½ tbsp")],
    free: ["garlic", "garam masala or curry", "paprika", "salt"],
    steps: [
      "Cube the chicken. Salt, paprika, garam masala or curry, garlic.",
      "Brown it in batches in the butter — a crowded pan steams instead of browns.",
      "All back in, add the tomato paste, stir 1 minute.",
      "Pour in the cream and a splash of water. Simmer 10 minutes.",
    ],
  },
  {
    id: "kofta-tahini",
    name: "Kofta bi tahini",
    from: "mom",
    kind: "main",
    minutes: 40,
    ings: [i("beef", 250), i("onion", 40, "⅓"), i("tahini", 30, "2 tbsp")],
    free: ["parsley", "lemon", "7-spice", "salt"],
    steps: [
      "Grate the onion and squeeze it dry. Mix with the beef, chopped parsley, salt, 7-spice.",
      "Press into a tray (or shape fingers). Bake 15 minutes at 220°C.",
      "Whisk tahini with lemon, water and salt until pourable. Pour over, back in 10 minutes.",
    ],
    tip: "Or your mom makes it and you skip this one.",
  },
  {
    id: "kofta-tomato",
    name: "Kofta bil banadoura",
    from: "mom",
    kind: "main",
    minutes: 45,
    ings: [i("beef", 250), i("onion", 40, "⅓"), i("tomato", 120, "1"), i("paste", 20, "1 tbsp")],
    free: ["parsley", "7-spice", "salt"],
    steps: [
      "Grate the onion and squeeze it dry. Mix with the beef, chopped parsley, salt, 7-spice.",
      "Press into a tray (or shape fingers). Bake 15 minutes at 220°C.",
      "Lay tomato slices on top, pour the paste thinned with water and salt over, back in 15–20 minutes.",
    ],
    tip: "Or your mom makes it and you skip this one.",
  },
  {
    id: "tawook",
    name: "Shish tawook",
    from: "new",
    kind: "main",
    minutes: 25,
    ings: [i("chicken", 350), i("yogurt", 40, "2 tbsp"), i("paste", 8, "½ tbsp"), i("oil", 7, "½ tbsp"), i("garlicsauce", 15, "1 tbsp")],
    free: ["garlic", "lemon", "paprika", "white pepper", "salt"],
    steps: [
      "Cube the chicken. Mix yogurt, tomato paste, oil, lemon juice, crushed garlic, paprika, salt.",
      "Coat the chicken and leave it overnight (30 minutes works too).",
      "Spread on a tray, 220°C for 18–20 minutes, the last 2 under the grill for colour.",
      "Box it with the toum in a small pot on the side.",
    ],
  },
  {
    id: "shawarma",
    name: "Chicken shawarma bowl",
    from: "new",
    kind: "main",
    minutes: 35,
    ings: [i("thigh", 300, "300 g"), i("oil", 10, "¾ tbsp"), i("pickles", 60, "2"), i("garlicsauce", 30, "2 tbsp")],
    free: ["cumin", "paprika", "cinnamon", "cardamom", "garlic", "lemon", "salt"],
    steps: [
      "Slice the thighs thin. Toss with oil, lemon, garlic and the spices.",
      "One layer on a tray, 220°C for 25 minutes, stir halfway.",
      "Last 3 minutes under the grill for the crispy edges.",
      "Box with pickles; toum on the side so it doesn't go watery.",
    ],
    tip: "The shawarma without the bread and the fries — same taste.",
  },
  {
    id: "musakhan",
    name: "Musakhan chicken, no bread",
    from: "new",
    kind: "main",
    minutes: 45,
    ings: [i("thigh", 300, "300 g"), i("onion", 110, "1 whole"), i("oil", 20, "1½ tbsp"), i("almonds", 10, "a few")],
    free: ["sumac (a lot)", "allspice", "salt"],
    steps: [
      "Slice the onions. Cook them slowly in the oil with sumac and salt, 15 minutes, until soft.",
      "Rub the thighs with sumac, allspice and salt. Roast at 220°C for 25 minutes.",
      "Pile the onions on the chicken, back in 5 minutes.",
      "Toast the almonds in a dry pan and scatter on top.",
    ],
    tip: "The onion is the carbs here (~8 g a box). Fine with a light side.",
  },
  {
    id: "mushroom-chicken",
    name: "Creamy garlic mushroom chicken",
    from: "new",
    kind: "main",
    minutes: 25,
    ings: [i("chicken", 350), i("mushroom", 150, "150 g"), i("cream", 80, "80 ml"), i("butter", 7, "½ tbsp")],
    free: ["garlic", "thyme or oregano", "black pepper", "salt"],
    steps: [
      "Slice the chicken into strips, salt and pepper, sear in the butter. Out.",
      "Same pan: sliced mushrooms until brown, then lots of garlic for 1 minute.",
      "Cream in, thyme, simmer 3 minutes, chicken back in.",
    ],
    tip: "Butter chicken's cousin — same cream, no tomato.",
  },
  {
    id: "fajita",
    name: "Chicken fajita skillet",
    from: "new",
    kind: "main",
    minutes: 20,
    ings: [i("chicken", 350), i("pepper", 120, "1"), i("onion", 40, "⅓"), i("cheddar", 30, "30 g"), i("oil", 7, "½ tbsp")],
    free: ["paprika", "cumin", "garlic powder", "chili", "salt"],
    steps: [
      "Chicken in strips, spices on. Hot pan, oil, sear until browned.",
      "Peppers and onion in, 4 minutes — still a bit crunchy.",
      "Cheese over the top, lid on for a minute to melt.",
    ],
  },
  {
    id: "burger-bowl",
    name: "Burger bowl, no bun",
    from: "new",
    kind: "main",
    minutes: 20,
    ings: [i("beef", 250), i("cheddar", 30, "1 slice"), i("pickles", 60, "2"), i("tomato", 60, "½"), i("mayo", 14, "1 tbsp, as the sauce")],
    free: ["salt", "black pepper", "paprika", "pickle juice"],
    steps: [
      "Two thin patties per box. Salt and pepper just before cooking.",
      "Very hot dry pan, 3–4 minutes a side. Cheese on for the last minute.",
      "Sauce: mayo, a splash of pickle juice, paprika.",
      "Box with pickles and tomato; sauce on the side.",
    ],
  },
  {
    id: "kousa-beef",
    name: "Beef & kousa skillet",
    from: "new",
    kind: "main",
    minutes: 25,
    ings: [i("beef", 250), i("zucchini", 200, "1"), i("onion", 30, "¼"), i("paste", 16, "1 tbsp")],
    free: ["garlic", "7-spice", "dried mint", "salt"],
    steps: [
      "Brown the beef with the onion, breaking it up.",
      "Kousa in half-moons, in with the garlic, 5 minutes.",
      "Tomato paste, 7-spice, a splash of water, simmer 5 minutes. Dried mint at the end.",
    ],
    tip: "Stuffed kousa's taste without the rice or the coring.",
  },
  // sides — one goes with every box
  {
    id: "salad",
    name: "Green salad",
    from: "yours",
    kind: "side",
    minutes: 5,
    ings: [i("lettuce", 100, "2 cups"), i("cucumber", 100, "½", true)],
    free: ["lemon", "salt"],
    steps: ["Wash and chop on Saturday, keep dry in a box with a paper towel.", "Dress on the day (the olive oil is counted in the extras)."],
  },
  {
    id: "greens",
    name: "Just greens (lightest)",
    from: "new",
    kind: "side",
    minutes: 5,
    ings: [i("lettuce", 100, "2 cups"), i("pickles", 60, "2")],
    free: ["lemon", "salt"],
    steps: ["Lettuce or rocca, pickles on the side. For tight carb weeks."],
  },
  {
    id: "zahra",
    name: "Roasted cauliflower + tahini",
    from: "new",
    kind: "side",
    minutes: 30,
    ings: [i("cauli", 150, "150 g"), i("tahini", 15, "1 tbsp"), i("oil", 7, "½ tbsp")],
    free: ["cumin", "lemon", "salt"],
    steps: ["Florets, oil, cumin, salt. 220°C for 25 minutes until browned at the edges.", "Tahini thinned with lemon and water on the side."],
    tip: "Zahra — ~6 g carbs a box, so pair it with lighter mains.",
  },
  {
    id: "kousa",
    name: "Garlic kousa",
    from: "new",
    kind: "side",
    minutes: 10,
    ings: [i("zucchini", 150, "¾"), i("oil", 7, "½ tbsp")],
    free: ["garlic", "dried mint", "salt"],
    steps: ["Half-moons, hot pan with the oil, 4 minutes. Garlic and dried mint for the last minute."],
  },
];

export const recipe = (id: string) => RECIPES.find((r) => r.id === id) ?? RECIPES[0];
export const MAINS = RECIPES.filter((r) => r.kind === "main");
export const SIDES = RECIPES.filter((r) => r.kind === "side");

/** Per-box numbers (drop-able items included). */
export function boxMacros(r: Recipe) {
  const t = { kcal: 0, protein: 0, fat: 0, net: 0 };
  for (const g of r.ings) {
    const f = byId(g.food);
    const k = g.grams / f.grams;
    t.kcal += f.kcal * k;
    t.protein += f.protein * k;
    t.fat += f.fat * k;
    t.net += f.net * k;
  }
  return { kcal: Math.round(t.kcal), protein: Math.round(t.protein), fat: Math.round(t.fat), net: Math.round(t.net * 10) / 10 };
}

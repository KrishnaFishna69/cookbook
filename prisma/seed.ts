import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const HALF_RATINGS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

const NOTE_POOL = [
  "Doubled the garlic — perfect.",
  "Served with rice; will make again.",
  "Cut salt by half next time.",
  "Family favorite now.",
  "Added extra acid at the end.",
  "Used plant-based swap; still great.",
  "Freezer-friendly batch.",
  "Guests asked for the link.",
  "Subs worked: still balanced.",
  "Next time: more spice.",
  "Sauce came out better than expected.",
  "Needed more crunch — fixed with a quick topping.",
  "Tried a different protein; still loved it.",
  "Comfort food win.",
  "Great weeknight rhythm.",
];

const FIRST_NAMES = [
  "Alex",
  "Jordan",
  "Sam",
  "Riley",
  "Casey",
  "Morgan",
  "Quinn",
  "Avery",
  "Skyler",
  "Reese",
  "Taylor",
  "Cameron",
  "Jamie",
  "Drew",
  "Parker",
  "Emerson",
  "Sydney",
  "Rowan",
  "Logan",
  "Blake",
];

const LAST_NAMES = [
  "Nguyen",
  "Patel",
  "Garcia",
  "Okonkwo",
  "Silva",
  "Kim",
  "Cohen",
  "Hernandez",
  "Schmidt",
  "Andersson",
  "Murphy",
  "Chen",
  "Sato",
  "Nyerere",
  "Kowalski",
  "Johnson",
  "Brown",
  "Martin",
  "Walker",
  "Taylor",
];

const LIST_BASE = [
  "Weeknight rotation",
  "Meal prep",
  "Comfort food",
  "Brunch ideas",
  "High protein",
  "Taco night",
  "Slow cooker",
  "One-pot",
  "Vegetarian lean",
  "Quick & easy",
];

const PROTEINS = [
  "chicken thighs",
  "chicken breast",
  "salmon fillet",
  "firm tofu",
  "beef strips",
  "shrimp",
  "pork shoulder",
  "turkey cutlets",
  "lamb chops",
  "chickpeas",
  "white fish",
  "ground turkey",
  "ground beef",
];

const VEG = [
  "broccoli",
  "snap peas",
  "kale",
  "zucchini",
  "eggplant",
  "carrots",
  "green beans",
  "bell pepper",
  "bok choy",
  "cauliflower",
  "mushrooms",
  "spinach",
  "cabbage",
];

const STARCHES = [
  "rice",
  "pasta",
  "potatoes",
  "couscous",
  "quinoa",
  "tortillas",
  "noodles",
  "gnocchi",
  "bread",
];

type Cuisine = {
  name: string;
  accents: string[];
  sauces: string[];
  spices: string[];
};

const CUISINES: Cuisine[] = [
  {
    name: "Mediterranean",
    accents: ["lemon", "feta", "oregano", "olives", "tomato", "basil"],
    sauces: ["olive oil", "garlic-lemon sauce", "tomato herb sauce"],
    spices: ["black pepper", "sea salt", "chili flakes"],
  },
  {
    name: "Thai",
    accents: ["lime", "basil", "cilantro", "coconut milk", "fish sauce"],
    sauces: ["green curry paste", "sweet chili sauce"],
    spices: ["cumin", "lemongrass", "garlic"],
  },
  {
    name: "Mexican",
    accents: ["lime", "cilantro", "salsa", "jalapeno", "cumin"],
    sauces: ["chipotle crema", "tomatillo salsa"],
    spices: ["paprika", "oregano", "black pepper"],
  },
  {
    name: "Italian",
    accents: ["parmesan", "basil", "garlic", "lemon", "tomato", "oregano"],
    sauces: ["marinara", "alfredo", "pesto"],
    spices: ["black pepper", "chili flakes", "sea salt"],
  },
  {
    name: "Korean-ish",
    accents: ["gochujang", "sesame oil", "green onion", "soy sauce", "ginger"],
    sauces: ["soy ginger glaze", "bulgogi sauce"],
    spices: ["garlic", "black pepper", "rice vinegar"],
  },
  {
    name: "Indian",
    accents: ["garam masala", "lime", "coconut milk", "cumin", "coriander"],
    sauces: ["tomato cream sauce", "butter sauce", "lentil masala"],
    spices: ["turmeric", "paprika", "black pepper"],
  },
];

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

// Simple deterministic RNG (LCG).
function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function pick<T>(rng: () => number, arr: T[]) {
  return arr[Math.floor(rng() * arr.length)];
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function main() {
  console.log("Clearing existing data…");
  await prisma.recipeListItem.deleteMany();
  await prisma.recipeList.deleteMany();
  await prisma.reviewPhoto.deleteMany();
  await prisma.reviewRepeat.deleteMany();
  await prisma.review.deleteMany();
  await prisma.recipe.deleteMany();
  await prisma.session.deleteMany();
  await prisma.account.deleteMany();
  await prisma.verificationToken.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);

  const USER_COUNT = 180;
  const recipeCount = 200;
  const rng = makeRng(1337);

  const usersData = Array.from({ length: USER_COUNT }, (_, i) => ({
    email: `cook${String(i + 1).padStart(3, "0")}@demo.test`,
    name: `${pick(rng, FIRST_NAMES)} ${pick(rng, LAST_NAMES)}`,
    passwordHash,
  }));

  await prisma.user.createMany({ data: usersData });
  const users = await prisma.user.findMany({ orderBy: { email: "asc" } });
  console.log(`Created ${users.length} users (password: password123)`);

  const recipes: {
    url: string;
    title: string;
    author: string;
    cookTime: string;
    ingredients: string[];
  }[] = [];

  for (let i = 0; i < recipeCount; i++) {
    const cuisine = CUISINES[i % CUISINES.length];
    const protein = pick(rng, PROTEINS);
    const veg = pick(rng, VEG);
    const starch = pick(rng, STARCHES);
    const accent1 = pick(rng, cuisine.accents);
    const accent2 = pick(rng, cuisine.accents);
    const sauce = pick(rng, cuisine.sauces);
    const spice = pick(rng, cuisine.spices);

    const prepMin = 15 + Math.floor(rng() * 95);
    const cookTime =
      prepMin >= 60
        ? `PT${Math.floor(prepMin / 60)}H${prepMin % 60}M`
        : `PT${prepMin}M`;

    const titleBase = `${cuisine.name} ${protein.split(" ")[0]} ${starch} & ${veg}`;
    const title = `${cuisine.name} ${pick(rng, [
      "Skillet",
      "Bowl",
      "Stew",
      "Curry",
      "Bake",
      "Skewer",
      "Stir-fry",
    ])}: ${titleBase}`;

    const ingredients = Array.from(
      new Set([
        protein,
        veg,
        "onion",
        "garlic",
        pick(rng, ["olive oil", "butter", "sesame oil"]),
        "salt",
        spice,
        sauce,
        accent1,
        accent2,
        starch,
      ])
    );

    const url = `https://example.com/recipes/demo-${String(i + 1).padStart(
      3,
      "0"
    )}-${slugify(titleBase)}`;

    recipes.push({
      url,
      title,
      author: "Demo Kitchen Collective",
      cookTime,
      ingredients,
    });
  }

  await prisma.recipe.createMany({
    data: recipes.map((r) => ({
      url: r.url,
      title: r.title,
      scrapedTitle: r.title,
      scrapedAuthor: r.author,
      scrapedCookTime: r.cookTime,
      scrapedSource: "example.com",
      scrapedAt: new Date(),
      ingredientsJson: JSON.stringify(r.ingredients),
    })),
  });

  const recipeRows = await prisma.recipe.findMany({ orderBy: { url: "asc" } });
  console.log(`Created ${recipeRows.length} recipes`);

  // 1–15 reviews per recipe (total across all users).
  type ReviewSeedRow = {
    userId: string;
    recipeId: string;
    rating: number;
    notes: string;
    createdAt: Date;
  };
  const reviewSeedRows: ReviewSeedRow[] = [];

  for (const recipe of recipeRows) {
    const count = 1 + Math.floor(rng() * 15); // 1..15
    const shuffled = [...users].sort(() => rng() - 0.5);
    const chosen = shuffled.slice(0, Math.min(count, users.length));

    for (const user of chosen) {
      const rating = HALF_RATINGS[Math.floor(rng() * HALF_RATINGS.length)];
      const createdAt = new Date(Date.now() - Math.floor(rng() * 420) * 86400000);
      reviewSeedRows.push({
        userId: user.id,
        recipeId: recipe.id,
        rating,
        notes: NOTE_POOL[Math.floor(rng() * NOTE_POOL.length)],
        createdAt,
      });
    }
  }

  for (const part of chunk(reviewSeedRows, 500)) {
    await prisma.review.createMany({ data: part });
  }
  console.log(`Created ${reviewSeedRows.length} reviews`);

  // 3 lists per user; add a subset of their reviews into each list.
  const listRows: { userId: string; name: string }[] = [];
  for (const [idx, user] of users.entries()) {
    for (let j = 0; j < 3; j++) {
      listRows.push({
        userId: user.id,
        name: `${LIST_BASE[(idx + j) % LIST_BASE.length]} — ${j + 1}`,
      });
    }
  }
  await prisma.recipeList.createMany({ data: listRows });
  const allLists = await prisma.recipeList.findMany();

  const reviewsByUser = new Map<string, { id: string }[]>();
  const allReviews = await prisma.review.findMany({ select: { id: true, userId: true } });
  for (const r of allReviews) {
    const arr = reviewsByUser.get(r.userId) || [];
    arr.push({ id: r.id });
    reviewsByUser.set(r.userId, arr);
  }

  const listItemRows: { listId: string; reviewId: string }[] = [];
  for (const l of allLists) {
    const owned = reviewsByUser.get(l.userId) || [];
    const size = 4 + Math.floor(rng() * 14);
    const subset = [...owned].sort(() => rng() - 0.5).slice(0, Math.min(size, owned.length));
    for (const rr of subset) {
      listItemRows.push({ listId: l.id, reviewId: rr.id });
    }
  }

  for (const part of chunk(listItemRows, 700)) {
    await prisma.recipeListItem.createMany({ data: part });
  }
  console.log(`Created ${listRows.length} lists and ${listItemRows.length} list items.`);

  // Made-again events for some reviews.
  const repeatRows: { reviewId: string }[] = [];
  for (const r of allReviews) {
    // ~30% of reviews get 1–3 repeats
    if (rng() < 0.3) {
      const times = 1 + Math.floor(rng() * 3);
      for (let t = 0; t < times; t++) repeatRows.push({ reviewId: r.id });
    }
  }
  for (const part of chunk(repeatRows, 500)) {
    if (part.length === 0) continue;
    await prisma.reviewRepeat.createMany({ data: part });
  }
  console.log(`Created ${repeatRows.length} made-again events.`);

  console.log("Done.");
  console.log("Example login: cook001@demo.test / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


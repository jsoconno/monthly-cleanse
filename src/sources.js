// Recipe attribution for the two-person base recipes, indexed like plan.recipes. Checked against the
// publisher's pages on 2026-12-27. This says where a recipe comes from and
// how it differs. It does not endorse any health claim made by the source.
//
// kind:
//   published  same quantities as the published recipe (optional items left out,
//              or a value picked from a published range)
//   scaled     the published recipe multiplied for two people
//   adapted    based on the published recipe with an estimate or substitution
//   inspired   built from a serving idea; quantities are this app's own
//   none       no matching published recipe was found; no link is shown
export const sources = [
  {kind: 'scaled', title: 'Lemon Water', note: 'Published as ½ lemon in 16 oz water per glass.'},
  {kind: 'scaled', title: 'Celery Juice', note: 'Published as one bunch per person.'},
  {kind: 'scaled', title: 'Cucumber Juice', note: 'Published as two large cucumbers per person.'},
  {kind: 'none'},
  {kind: 'none'},
  {kind: 'scaled', title: 'Turmeric Ginger Shots', note: 'Half the published batch, which serves 2–4. Amounts per shot are unchanged.'},
  {kind: 'scaled', title: 'Heavy Metal Detox Smoothie', note: 'Published as one serving, doubled here. Optional liquid is left to taste.'},
  {kind: 'scaled', title: 'Banana Cherry Smoothie', note: 'Published as one serving, doubled here. Optional barley grass juice powder is left out.'},
  {kind: 'scaled', title: 'Banana Berry Spice Smoothie', note: 'Published as one serving, doubled here. Optional nutmeg is left out.'},
  {kind: 'published', title: 'Cantaloupe Smoothie', note: 'Published to serve 2. Optional honey is left out.'},
  {kind: 'published', title: 'Honey Berries', note: 'Uses 2 tbsp honey, the low end of the published 2–3 tbsp.'},
  {kind: 'published', title: 'Mojito Fruit Salad', note: 'Published to serve 1–2.'},
  {kind: 'adapted', title: 'Layered Fruit Salad', note: 'The published juice of ½ lime is estimated as 1 tbsp.'},
  {kind: 'none'},
  {kind: 'published', title: 'Banana Salad', note: 'Uses the low end of the published ranges, with romaine as the greens. Optional onion, cucumber and celery are left out.'},
  {kind: 'published', title: 'Strawberry Banana Salad', note: 'Published to serve 2. Uses the orange and honey dressing. Optional basil is left out.'},
  {kind: 'scaled', title: 'Cucumber Noodles With Bruschetta Topping', note: 'Published as one serving, doubled here. Optional red pepper flakes are left out.'},
  {kind: 'published', title: 'Kale Apple Salad', note: 'Published to serve 3–4. Here one batch is shared by two.'},
  {kind: 'published', title: 'Green Crunch Salad', note: 'Renamed here. Uses the low end of the pumpkin seed range. Optional salt and pepper are left out.'},
  {kind: 'published', title: 'Burrito Bowl', note: 'Published to serve 2. Uses the mashed avocado option.'},
  {kind: 'published', title: 'Spinach Soup', note: 'Published to serve 4. Here one batch is shared by two.'},
  {kind: 'scaled', title: 'Banana Lettuce Boats', note: 'Published to serve 1–2, doubled here. Optional raisins and spice are left out.'},
  {kind: 'inspired', title: 'Medical Medium 28-Day Cleanse', note: 'The guide suggests mango, cucumber, cilantro, garlic and celery on cucumber boats but gives no recipe. This version uses romaine.'},
  {kind: 'published', title: 'Fries With Three Dipping Sauces', note: 'Published to serve 2. Uses 5 of the 4–5 potatoes.'},
  {kind: 'published', title: 'Fries With Three Dipping Sauces', note: 'The ketchup from this recipe, with the lemon juice in teaspoons.'},
  {kind: 'published', title: 'Fries With Three Dipping Sauces', note: 'The honey mustard from this recipe, with tablespoons shown as teaspoons.'},
  {kind: 'published', title: 'Fries With Three Dipping Sauces', note: 'The pesto from this recipe. Uses 5 of the 4–5 cherry tomatoes.'},
  {kind: 'published', title: 'Healing Broth', note: 'Uses 8 cloves for the published 1 bulb (6–8 cloves). Optional mushrooms and tomatoes are left out.'},
  {kind: 'published', title: 'Sweet Potato Tortilla Soup', note: 'Published to serve 2. Uses the low end of the chipotle range.'},
  {kind: 'published', title: 'Estonian Stew', note: 'Published to serve 2–3. Optional mushrooms are left out.'},
  {kind: 'published', title: 'Cauliflower Potato Mash', note: 'Published to serve 2–3. Uses 5 of the 4–5 potatoes.'},
  {kind: 'none'},
]

// Describes the two-person version, never the scaled amounts.
export const sourceLabel = {
  published: 'The two-person version uses the published amounts.',
  scaled: 'The two-person version scales the published recipe.',
  adapted: 'The two-person version adapts the published recipe.',
  inspired: 'Inspired by this source. The amounts are this app’s own.',
}

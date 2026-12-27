// Scalable versions of every instruction that mentions an amount.
// Rendering any template for two people reproduces the original text exactly
// (checked in scale.test.js), so existing checklist progress keeps its keys.
// See src/scale.js for the token syntax.

// Recipe methods, indexed like plan.recipes.
export const methods = [
  'Squeeze {f:half a lemon} into {one:each of |}{q:two glasses} of water, {f:16 fl oz} apiece.',
  'Wash and trim the stalks. Juice {f:one bunch} per person and serve fresh. Yield varies by bunch and juicer.',
  'Rinse and cut to fit the juicer. Juice {f:two large cucumbers} per person.',
  'Core the apples. Roughly chop all {f:three} ingredients, juice together and split evenly.',
  'Core the apples and peel the lemon. Alternate greens with cucumber and apples in the juicer. The range for {q:two} is {q:8–12 cups} greens. Add {q:2 inches} fresh ginger if desired.',
  'Juice each separately. For each glass use {f:3 tbsp} orange juice, {f:2 tsp} ginger juice, {f:1 tsp} turmeric juice and {f:½ tsp} garlic juice. The produce quantities are estimates. Measure the juice before mixing.',
  'Juice the oranges. {one:Divide everything equally between|Blend everything in} {q:two blender runs}. Blend until smooth, adding water to thin as needed. {one:This makes {f:one} full recipe each.|This makes {f:one} full recipe.}',
  'Pit the dates. Blend the fruit with {q:2 cups} water until the cherries are smooth.',
  'Blend with {q:3 cups} water and {q:½ tsp} cinnamon. {one:Divide into|This makes} {q:two large smoothies}.',
  'Remove the rind and seeds. Blend the flesh with {q:1 cup} ice, {q:½ tsp} cinnamon and {q:½ tsp} alcohol-free vanilla extract.',
  'Halve the strawberries. Gently toss all {f:four} berries with the honey and {one:divide between|serve in} {q:two bowls}.',
  'Halve the grapes, slice the other fruit and chop the mint. Whisk the honey with the lime juice. Toss just before serving.',
  'Cut the fruit into similar pieces. Layer in clear bowls and finish with lime. Share {f:one} batch, which yields {q:two} to {q:three} portions.',
  'Slice the apples and onion thinly. Toss with the greens and raisins just before lunch.',
  'Tear the lettuce and top with banana slices and dulse. Whisk the juice with honey and drizzle over the salad.',
  'Slice the fruit over the spinach. Use the orange and honey dressing, tossing lightly just before eating.',
  'Spiralize the cucumbers. Dice the tomatoes and onion, mince the garlic and chop the basil. Combine the topping with lemon and honey, then spoon over the noodles.',
  'Remove the tough stems. Massage kale with avocado, honey, lemon and {q:½ tsp} each of salt and pepper. Fold in chopped apples, pecans and cranberries. Share at lunch.',
  'Chop the greens and vegetables. Blend avocado, lemon, garlic, honey, {q:½ tsp} mustard powder and {q:¼ cup} water. Dress to taste and scatter the seeds on top.',
  'Pulse cauliflower to rice size. Toss with {q:½ tsp} each cumin and paprika, {q:¼ tsp} cayenne and {q:2 tbsp} cilantro. Dice tomatoes and mix with minced garlic, onion, remaining cilantro and {q:2 tbsp} lime juice. Mash avocado with {q:1 tbsp} lime juice. Layer over romaine and finish with the last {last:1 tbsp} of lime juice.',
  'Blend the tomatoes, celery and garlic with the orange juice. Feed in the spinach gradually. Blend in basil and avocado. Serve immediately. {f:One} pint of tomatoes equals {f:two} cups. {one:Divide between|Serve in} {q:two dinner bowls}.',
  'Blend pitted dates with lemon juice and {q:10 tbsp} water. Halve each banana lengthwise. Place {f:one half} on each leaf and drizzle with date caramel. Allow {f:six} boats each.',
  'Finely dice mango, cucumber, tomatoes and celery. Mix with chopped cilantro and minced garlic. Spoon into the leaves at the table.',
  'Heat the oven to {f:430°F}. Cut even fries and spread in {f:one} layer on {q:two parchment-lined trays}. Bake {f:30–40} minutes, turning halfway. Make ketchup, honey mustard and pesto while they bake.',
  'Whisk together with {q:¼ tsp} each onion powder, garlic powder, dried oregano and cayenne.',
  'Finely grate the garlic and stir into the honey and lemon with {q:¾ tsp} mustard powder and {q:⅛ tsp} ground turmeric.',
  'Pulse everything together in a small blender. Stop while the herbs still have some texture.',
  'Chop the vegetables and herbs. Add {q:8 cups} water, bring to a gentle boil and simmer for about an hour. Strain and measure before portioning. Use water to make up any shortfall.',
  'Soften onion and garlic for {f:3–5} minutes. Add chopped tomatoes, broth, paste, syrup, {q:¼ tsp} chipotle and {q:1 tsp} each cumin, coriander and paprika. Simmer covered for {f:20} minutes. Add sweet potato and lime, cook {f:10–15} minutes until tender and top with cilantro.',
  'Soften onion and carrot for {f:3–5} minutes. Add potatoes and broth. Simmer covered for {f:10} minutes and uncovered for {f:5}. Add shredded cabbage for {f:2–3} minutes. Stir in chopped herbs.',
  'Steam chopped potatoes and cauliflower until fork-tender. Mash with {q:2 tsp} each of garlic and onion powders. Sprinkle with {q:½ tsp} paprika and chopped parsley.',
  'Soften onion, minced garlic and chopped ginger with a splash of broth. Stir in {q:1 tsp} each cumin and coriander, {q:½–1 tsp} red pepper flakes, {q:½ tsp} turmeric and {q:2 tsp} curry powder. Add florets and remaining broth. Simmer until tender, about {f:15–20} minutes. Blend, stir in honey and lemon, then garnish with cilantro. {f:One} batch serves {q:one} or {q:two}.',
]

// Equipment lines that change with the batch size. Others are shown as written.
export const tools = {23: 'Oven and {q:two trays}'}

// Weekly broth notes, indexed like plan.weeks.
export const broth = [
  'On Sunday make broth and use {q:2 cups} in the soup. Cool the rest in shallow containers and refrigerate within {f:2} hours, then freeze {q:2½ cups} for week {f:2} in a reusable freezer-safe container, leaving headspace.',
  'Thaw {q:2½ cups} of week {f:1} broth in the fridge on Saturday night.',
  'On Sunday make broth. Cool it in shallow containers and refrigerate within {f:2} hours, then freeze {q:3 cups} for week {f:4} in a reusable freezer-safe container, leaving headspace. Serve the mash separately.',
  'Thaw {q:3 cups} of week {f:3} broth in the fridge on Saturday night.',
]

// Prep checklists. Each task is [key, template]. Saved progress is stored under
// the key, so it never changes while a task keeps its meaning. Tasks from the
// first release use their original two-person wording as the key; new tasks use
// a 'v2:' key so old ticks never mark them done. Retired keys are listed in
// retiredPrepKeys. Reserved produce rounds up to whole items.
export const prep = [
  {
    'Smoothie bananas': [
      ['v2:tray-freeze-bananas',
        'Peel {q:28} bananas and cut each into {f:4} pieces. Freeze them in a single layer on a lined tray until solid, then move them to reusable airtight freezer containers. Each morning’s smoothie takes {f:8} pieces per person. They may darken a little.'],
    ],
    'Monday to Wednesday': [
      ['Group 2 celery bunches for Monday, 4 large cucumbers for Tuesday, and 4 apples, 2 cucumbers and 8 celery sticks for Wednesday. Juice fresh.',
        'Group {c:2 celery bunches} for Monday, {c:4 large cucumbers} for Tuesday, and {c:4 apples}, {c:2 cucumbers} and {c:8 celery sticks} for Wednesday. Juice fresh each day.'],
      ['Set aside three berry bowls. Each takes a cup each of strawberries, blueberries, raspberries and blackberries. Rinse and add honey at serving.',
        'Set aside {f:three} berry bowls in reusable containers. Each takes {q:a cup} each of strawberries, blueberries, raspberries and blackberries. Keep them unwashed, then rinse and add honey when serving.'],
      ['Reserve 12 romaine leaves, 6 bananas and 12 dates for Tuesday’s boats. Make date caramel on Monday.',
        'Set aside {c:12 romaine leaves}, {c:6 bananas} and {c:12 dates} for Tuesday’s boats.'],
      ['v2:date-caramel-monday',
        'On Monday evening, blend the {c:12 dates}, pitted, with {q:4 tsp} lemon juice and {q:10 tbsp} water for Tuesday’s boats. Refrigerate the caramel covered.'],
      ['For each of two soup nights set aside 4 cups spinach, 2 cups grape tomatoes, 1 celery stick, 1 garlic clove, an orange and 2 basil leaves. Add half an avocado and blend fresh.',
        'For each of {f:two} soup nights, set aside {q:4 cups} spinach, {q:2 cups} grape tomatoes, {c:1 celery stick}, {c:1 garlic clove}, {c:an orange} and {c:2 basil leaves}. Add {q:half an avocado} and blend just before eating.'],
    ],
  },
  {
    'Thursday to Sunday': [
      ['Keep four days of smoothie packs frozen. Check the remaining herbs before shopping.',
        'Check there are enough frozen banana pieces for Thursday to Sunday, {f:8} per person each morning. Check your herbs before shopping.'],
      ['Portion two more berry bowls. Keep weekend fruit whole until serving.',
        'Set aside {f:two} more berry bowls the same way. Keep weekend fruit whole until serving.'],
      ['Set aside greens for Thursday juice, 12 romaine leaves for mango boats and 5 large potatoes for Friday.',
        'Set aside greens for Thursday’s juice, {c:12 romaine leaves} for the mango boats and {c:5 large potatoes} for Friday.'],
      ['Reserve 4 cups spinach for Saturday soup and 1 cup for Friday pesto.',
        'Set aside {q:4 cups} spinach for Saturday’s soup and {q:1 cup} for Friday’s pesto.'],
      ['v2:friday-sauces-thursday',
        'If you like, make Friday’s ketchup and honey mustard on Thursday evening and refrigerate them covered. Make the pesto fresh on Friday, as the basil darkens.'],
      ['v2:saturday-soup-set',
        'For Saturday’s spinach soup, also set aside {q:2 cups} grape tomatoes, {c:1 celery stick}, {c:1 garlic clove}, {c:an orange} and {c:2 basil leaves}. Add {q:half an avocado} and blend just before eating.'],
      'BROTH',
      'SUNDAY_SOUP',
    ],
  },
]

// Optional Saturday cooking for the Sunday dinners that reheat well, by week.
// Shown in Wednesday prep as SUNDAY_SOUP with key 'v2:sunday-soup-saturday'.
// Cooling, holding and reheating follow USDA FSIS leftovers guidance. Week 1's
// tortilla soup uses that day's broth and week 3's mash is quick, so both stay fresh.
export const sundaySoupAhead = [
  null,
  'If you like, cook Sunday’s Estonian stew on Saturday evening, up to adding the cabbage, and thaw the broth on Friday night instead. Cool it in shallow containers and refrigerate within {f:2} hours. On Sunday, reheat it until steaming hot ({f:165°F}), then add the cabbage and herbs.',
  null,
  'If you like, cook and blend Sunday’s curried cauliflower soup on Saturday evening, and thaw the broth on Friday night instead. Cool it in shallow containers and refrigerate within {f:2} hours. On Sunday, reheat it until steaming hot ({f:165°F}), then stir in the honey, lemon and cilantro.',
]

// Keys of tasks no longer shown. Tests confirm they are never reused.
export const retiredPrepKeys = [
  'Label 14 individual bags. Freeze 2 peeled bananas and 2 cups wild blueberries in each. Use two bags each morning.',
  'Keep cilantro and oranges fresh. Reserve separate fruit for the afternoon blends.',
]

// Plan sidebar tips, one per weekday. BROTH is replaced by the week’s broth note.
export const tips = [
  'Blend and refrigerate the date caramel for tomorrow’s banana boats.',
  'Set aside {c:4 apples}, {c:2 medium cucumbers} and {c:8 celery sticks} for tomorrow’s juice.',
  'Restock after dinner, then check there are enough frozen banana pieces for Thursday to Sunday.',
  'Save {c:five large potatoes} for Friday fries. If you like, make the ketchup and honey mustard tonight.',
  'Check the weekend fruit and reserve {q:four cups} of spinach for tomorrow’s soup.',
  'BROTH',
  'LAST',
]
export const lastTip = ['Check next week’s shopping list before you go.', 'Check your pantry. To start again, reset progress in Settings.']

// Introductions for the Sunday, Wednesday and Monthly bulk shopping lists.
export const tripNotes = [
  'For Monday to Wednesday, including {q:28 bananas} to freeze for the week’s smoothies. Frozen fruit and pantry goods are on Monthly bulk.',
  'Shop after dinner on Wednesday for Thursday to Sunday. Smoothie bananas are already frozen.',
  'Frozen fruit and pantry staples for {f:four} weeks. Check what you have first. Seasonings, fresh ginger and turmeric are not listed.',
]

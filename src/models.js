// Reusable 3D category models for the recipe dialog.
// A model is illustrative: it shows the kind of dish, not the exact recipe.
// Every recipe has a model; similar dishes share one only when they look alike.
// Files live in public/models; editable sources and credits are in 3d-source.
// Posters in public/models/posters are still renders of each model for the
// recipe cards, made with the viewer's lighting and camera so the grid needs no WebGL.
// Bowls open with a higher, overhead-leaning view so the soup surface and
// garnish show; smoothies keep a shallower view so the glass and straw read.
const BOWL_VIEW = '35deg 62deg auto'
const GLASS_VIEW = '35deg 72deg auto'
const PLATE_VIEW = '35deg 58deg auto'
const RAMEKIN_VIEW = '35deg 60deg auto'

export const models = {
  salad: {
    file: 'salad.glb',
    poster: 'salad.webp',
    orbit: BOWL_VIEW,
    alt: '3D model of green salad with tomatoes in a white bowl.',
    credit: {
      title: 'Salad Bowl', author: 'Jarlan Perez', license: 'CC BY 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
      via: 'Poly Pizza', sourceUrl: 'https://poly.pizza/m/9lnNCNuF5w0',
      changes: 'Removed seven crouton-like cubes and fifteen white dressing strips. Deepened the leaf green. Separated the bowl, greens and tomatoes into editable meshes and centered the model at the base of the bowl. Retained the original low-poly surfaces.',
    },
  },
  soupGreen: {
    file: 'soup-green.glb',
    poster: 'soup-green.webp',
    orbit: BOWL_VIEW,
    alt: '3D model of green soup with basil leaves in a white bowl.',
    credit: {original: true},
  },
  soupYellow: {
    file: 'soup-yellow.glb',
    poster: 'soup-yellow.webp',
    orbit: BOWL_VIEW,
    alt: '3D model of yellow soup with red pepper flakes in a white bowl.',
    credit: {original: true},
  },
  ...Object.fromEntries([['Berry', 'deep purple berry'], ['Pink', 'pink berry'], ['Gold', 'golden orange'], ['Green', 'green']].map(([name, color]) => [
    'smoothie' + name,
    {
      file: `smoothie-${name.toLowerCase()}.glb`,
      poster: name === 'Green' ? null : `smoothie-${name.toLowerCase()}.webp`, // green is unused
      orbit: GLASS_VIEW,
      alt: `3D model of ${color} smoothie in a glass with a striped straw.`,
      credit: {
        title: 'Juice', author: 'Poly by Google', license: 'CC BY 3.0',
        licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
        via: 'Poly Pizza', sourceUrl: 'https://poly.pizza/m/f9zLzhRRkZg',
        changes: 'Retained and resized the tapered tumbler, centered its base and adjusted glass transparency and rim. Removed the citrus wheel. Rebuilt the liquid as a fuller opaque smoothie with a rippled foam surface and bubbles. Added a hollow striped straw. All four versions share geometry and vary in drink and foam colors.',
      },
    },
  ])),
}

const JUICE = {
  title: 'Juice', author: 'Poly by Google', license: 'CC BY 3.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  via: 'Poly Pizza', sourceUrl: 'https://poly.pizza/m/f9zLzhRRkZg',
  changes: 'Built from the Monthly Cleanse smoothie tumbler, which retains and resizes the original tapered tumbler with its base centered and its glass transparency and rim adjusted. Removed the foam and straw and cut the liquid flat to a juice level. Recolored the liquid for each drink and added a modeled garnish: a lemon slice, celery stalk, parsley sprig, cucumber slice or apple slice. The shots scale the tumbler and liquid down into two short glasses.',
}
const ORIGINAL = {original: true}
const more = (file, alt, orbit, credit = ORIGINAL) => ({file: file + '.glb', poster: file + '.webp', alt, orbit, credit})
Object.assign(models, {
  waterLemon: more('water-lemon', '3D model of a glass of lemon water with a lemon slice on the rim.', GLASS_VIEW, JUICE),
  juiceCelery: more('juice-celery', '3D model of green celery juice with a celery stalk.', GLASS_VIEW, JUICE),
  juiceGreens: more('juice-greens', '3D model of dark green juice with a parsley sprig.', GLASS_VIEW, JUICE),
  juiceCucumber: more('juice-cucumber', '3D model of light green cucumber juice with a cucumber slice on the rim.', GLASS_VIEW, JUICE),
  juiceApple: more('juice-apple-sliced', '3D model of pale green juice with an apple slice on the rim.', GLASS_VIEW, JUICE),
  shots: more('shots', '3D model of two golden turmeric ginger shots.', GLASS_VIEW, JUICE),
  broth: more('broth', '3D model of golden broth with carrot coins and parsley in a white bowl.', BOWL_VIEW),
  soupTortilla: more('soup-tortilla', '3D model of red tomato soup with sweet potato cubes and cilantro in a white bowl.', BOWL_VIEW),
  stew: more('stew', '3D model of chunky stew with potato, carrot, cabbage and dill in a white bowl.', BOWL_VIEW),
  mash: more('mash-garnished', '3D model of creamy mash with parsley and paprika in a white bowl.', BOWL_VIEW),
  fruitBerries: more('fruit-berries-bowl', '3D model of a bowl of strawberries, raspberries, blueberries and blackberries with honey.', PLATE_VIEW),
  fruitMojito: more('fruit-mojito-bowl', '3D model of a bowl of grapes, strawberries, peach slices and mint with a lime wedge.', PLATE_VIEW),
  fruitLayered: more('fruit-layered-pieces', '3D model of layered papaya, strawberry, mango, blueberry and kiwi in a glass dish.', '35deg 66deg auto'),
  burritoBowl: more('burrito-bowl-full', '3D model of a burrito bowl with cauliflower rice, salsa, avocado and romaine.', '35deg 55deg auto'),
  cucumberNoodles: more('cucumber-noodles', '3D model of cucumber noodles topped with diced tomato and basil on a plate.', PLATE_VIEW),
  boatsBanana: more('boats-banana', '3D model of romaine boats filled with banana halves and date caramel.', PLATE_VIEW),
  boatsMango: more('boats-mango', '3D model of romaine boats filled with mango salsa.', PLATE_VIEW),
  fries: more('fries', '3D model of fries on a plate with three dips.', PLATE_VIEW),
  dipKetchup: more('dip-ketchup', '3D model of a ramekin of ketchup.', RAMEKIN_VIEW),
  dipMustard: more('dip-mustard', '3D model of a ramekin of honey mustard.', RAMEKIN_VIEW),
  dipPesto: more('dip-pesto', '3D model of a ramekin of pesto.', RAMEKIN_VIEW),
})

// Recipe name → model key. Keyed by exact recipe name, not array position, so
// reordering recipes can't attach the wrong model. Unlisted recipes have no model.
export const recipeModels = {
  'Heavy Metal Detox Smoothie': 'smoothieBerry', // wild blueberries: deep purple
  'Banana cherry smoothie': 'smoothiePink', // cherries: red-pink
  'Banana berry smoothie': 'smoothiePink', // strawberries and raspberries: pink
  'Vanilla cinnamon cantaloupe smoothie': 'smoothieGold', // cantaloupe: orange
  'Apple salad': 'salad',
  'Banana salad': 'salad',
  'Strawberry banana salad': 'salad',
  'Massaged kale and apple salad': 'salad',
  'Greens with avocado dressing': 'salad',
  'Spinach soup': 'soupGreen',
  'Curried cauliflower soup': 'soupYellow',
  'Lemon water': 'waterLemon',
  'Straight celery juice': 'juiceCelery',
  'Cucumber juice': 'juiceCucumber',
  'Apple, celery and cucumber juice': 'juiceApple',
  'Apples and greens juice': 'juiceGreens',
  'Turmeric ginger shots': 'shots',
  'Honey berries': 'fruitBerries',
  'Mojito fruit': 'fruitMojito',
  'Layered fruit': 'fruitLayered',
  'Cucumber noodles with bruschetta': 'cucumberNoodles',
  'Burrito bowl': 'burritoBowl',
  'Banana lettuce boats with date caramel': 'boatsBanana',
  'Mango salsa romaine boats': 'boatsMango',
  'Friday fries': 'fries',
  'Ketchup': 'dipKetchup',
  'Honey mustard': 'dipMustard',
  'Pesto': 'dipPesto',
  'Healing broth': 'broth',
  'Sweet potato tortilla soup': 'soupTortilla',
  'Estonian stew': 'stew',
  'Cauliflower potato mash': 'mash',
}

export const modelFor = recipe => (recipe && Object.hasOwn(recipeModels, recipe.name) ? models[recipeModels[recipe.name]] : null)

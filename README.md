# Monthly Cleanse

[Open the four-week planner](https://jsoconno.github.io/monthly-cleanse/)

Plan 28 days of meals for 1–8 people (two by default). Choose a day, open any meal to see its recipe, or search all 32 recipes by ingredient. The people control scales recipes, shopping lists, prep tasks and tips, and the sun/moon button switches between light and dark themes. Use **Shop → Monthly bulk** first, then check off the Sunday groceries for Monday–Wednesday and the Wednesday restock for Thursday–Sunday. **Prep** groups make-ahead tasks by shopping trip.

## Run locally

Install Git, Make, Node.js 24 (or 22.13+) and npm. Clone once:

```sh
git clone https://github.com/jsoconno/monthly-cleanse.git
cd monthly-cleanse
make
```

Already in the project? Just run **`make`**. It installs locked dependencies on first use or when the manifest changes, then starts Vite. Open [127.0.0.1:5173](http://127.0.0.1:5173/) and leave the terminal running. Stop with Ctrl+C. Without Make, run `npm ci` and `npm run dev`.

## Test and deploy

- `make test` checks recipe coverage, meal rotation, shopping quantities, scaling at 1–8 people for every week and shopping trip, and saved-progress loading.
- `make build` creates the static site in `dist/`. Run `npm exec vite preview` to preview that build.
- To check manually, open a recipe, tick a meal, change the number of people and the theme, reload, switch weeks, and try a shopping checklist. Settings lets you set a Monday start date, choose a theme or clear progress.
- Push to `main` to run [the Pages workflow](https://github.com/jsoconno/monthly-cleanse/actions/workflows/pages.yml). It runs tests, builds the app and deploys only `dist/`. For a fork, choose GitHub Actions as the source under Settings → Pages.

## Data and privacy

React, Vite, Tailwind and shadcn/ui, set in DM Sans. Menu indexes in `src/plan.js` are zero-based. Keep shopping amounts in sync when editing.

`src/plan.js` stays the two-person source of truth. `src/scale.js` scales it with exact fractions: two people reproduce the original text exactly, whole produce is rounded up on shopping lists for other counts (the exact need is shown underneath), and volumes stay exact. Instructions that mention amounts live as templates in `src/copy.js`, where every number is marked as scaled or fixed (per glass, per person, per bag, days, times). The tests reject any unmarked number. Cooking times are not scaled.

`src/sources.js` records how each recipe relates to its published source (checked December 2026). Four recipes have no matching published recipe and show no link. No sign-in, tracking scripts or app backend. Progress, the number of people, theme, current section and shopping/prep view are stored in browser local storage under the original key, so progress saved by earlier versions still loads. Two-person checklists keep their original progress, and other counts get separate checklists. Nothing syncs across devices or between the local and deployed sites.

Recipes are independent adaptations with links to published Medical Medium sources where available. Sources are credited for attribution only. Their health claims are not verified here, and scaled amounts are this planner's arithmetic, not the publisher's. No affiliation or endorsement. This is a kitchen organizer, not medical advice or a claim that a cleanse removes toxins. Adjust portions and nutrition for your needs.

## Prep and storage

Prep batches only work that saves effort at the meal itself, and leaves food fresh where quality needs it. Tasks scale with the number of people. Tasks kept from the first release keep their saved progress, and new tasks start unticked.

- **Smoothie bananas, every Sunday.** Peeled, quartered, frozen in a single layer on a tray, then packed into reusable airtight containers. This follows the [CSU Extension tray method](https://pueblo.extension.colostate.edu/programs/family-consumer-science/nww-fruitfreezing/), which notes that untreated fruit may darken. NCHFP's [frozen storage times](https://nchfp.uga.edu/how/freeze/freeze-general-information/how-long-can-i-store-frozen-foods/) give fruit 8–12 months at 0°F for quality, well beyond a week.
- **Smoothies and juices** are blended fresh each time, as the recipes say.
- **Berry bowls** are portioned unwashed and rinsed when served. FDA's [Selecting and Serving Produce Safely](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely) advises washing produce under running water before eating and keeping perishable produce at 40°F or below.
- **Date caramel** is made Monday evening for Tuesday and kept covered in the fridge. The one-night hold is a quality choice. No published shelf life covers this mixture.
- **Ketchup and honey mustard** may be made Thursday evening for Friday. This overnight hold is a quality and handling choice, not a validated shelf life. Neither sauce has oil, so NCHFP's [garlic-in-oil](https://nchfp.uga.edu/how/freeze/vegetable/freezing-garlic-in-oil/) and [pesto](https://nchfp.uga.edu/how/freeze/vegetable/freezing-pesto/) guidance, written for oil-based mixtures, is not applied. The pesto stays fresh because its basil darkens.
- **Spinach soup** stays fresh. Its ingredients are set aside, and the avocado goes in at serving. No source covers holding this raw blended soup, and blending takes only minutes.
- **Healing broth** is cooled in shallow containers, refrigerated within 2 hours, frozen for the next week in reusable containers and thawed in the fridge, following USDA FSIS [Leftovers and Food Safety](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/leftovers-and-food-safety). FSIS gives cooked leftovers 3–4 days refrigerated, and frozen time is about quality.
- **Estonian stew (week 2) and curried cauliflower soup (week 4)** may be cooked Saturday evening and reheated to 165°F on Sunday, under the same FSIS guidance. Their cabbage, herbs, honey, lemon and cilantro go in on Sunday, and their broth thaws Friday night instead. Week 1's tortilla soup stays fresh because its broth is made that same day and its sweet potato would overcook when reheated. Week 3's mash is quick.

## Acknowledgements

Only works whose licenses require credit or a notice are listed. The other 3D models were made for Monthly Cleanse in Blender.

### 3D models (CC BY 3.0)

- [“Salad Bowl”](https://poly.pizza/m/9lnNCNuF5w0) by Jarlan Perez, via Poly Pizza, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Used for the salad model and card image. Modified: removed seven crouton-like cubes and fifteen white dressing strips, deepened the leaf green, separated the bowl, greens and tomatoes into editable meshes and centered the model at the base of the bowl.
- [“Juice”](https://poly.pizza/m/f9zLzhRRkZg) by Poly by Google, via Poly Pizza, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Used for the smoothie and other drink models and card images. Modified: kept and resized the tapered tumbler, adjusted the glass, removed the citrus wheel, and rebuilt the liquid. Smoothies add foam, bubbles and a striped straw. The other drinks use a flat juice level with a modeled garnish, and the shots scale the glass down into two short glasses.

Full change notes are in `3d-source/salad-attribution.txt`, `3d-source/smoothie-attribution.txt` and `3d-source/juice-attribution.txt`.

### Software and fonts in the site

The site bundles open-source packages and the DM Sans font. Their required copyright notices and license texts, along with the model credits above, are in [THIRD-PARTY-NOTICES.txt](public/THIRD-PARTY-NOTICES.txt). It is deployed with the site at [jsoconno.github.io/monthly-cleanse/THIRD-PARTY-NOTICES.txt](https://jsoconno.github.io/monthly-cleanse/THIRD-PARTY-NOTICES.txt).

After adding or upgrading a dependency, regenerate the file from a fresh build with source maps. The build goes into a new empty folder made by `mktemp -d`, so `--emptyOutDir` never clears an existing one.

```sh
dir="$(mktemp -d)"
npx vite build --outDir "$dir" --emptyOutDir --sourcemap
node scripts/third-party-notices.mjs "$dir" --force
node scripts/check-notices.mjs "$dir"
```

The `--force` flag intentionally replaces the existing generated notices file. The check confirms the file matches that build exactly.

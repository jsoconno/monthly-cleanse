# Monthly Cleanse

[Open the four-week planner](https://jsoconno.github.io/monthly-cleanse/)

Plan 28 days of meals for two. Choose a day, open any meal to see its recipe, or search all 32 recipes by ingredient. Use **Shop → Monthly bulk** first, then check off the Sunday groceries for Monday–Wednesday and the Wednesday restock for Thursday–Sunday. **Prep** groups make-ahead tasks by shopping trip.

## Run locally

Install Git, Make, Node.js 24 (or 22.13+) and npm. Clone once:

```sh
git clone https://github.com/jsoconno/monthly-cleanse.git
cd monthly-cleanse
make
```

Already in the project? Just run **`make`**. It installs locked dependencies on first use or when the manifest changes, then starts Vite. Open [127.0.0.1:5173](http://127.0.0.1:5173/) and leave the terminal running. Stop with Ctrl+C. Without Make, run `npm ci` and `npm run dev`.

## Test and deploy

- `make test` checks recipe coverage, meal rotation and shopping quantities.
- `make build` creates the static site in `dist/`. Run `npm exec vite preview` to preview that build.
- To check manually, open a recipe, tick a meal, reload, switch weeks, and try a shopping checklist. Settings lets you set a Monday start date or clear progress.
- Push to `main` to run [the Pages workflow](https://github.com/jsoconno/monthly-cleanse/actions/workflows/pages.yml). It runs tests, builds the app and deploys only `dist/`. For a fork, choose GitHub Actions as the source under Settings → Pages.

## Data and privacy

React, Vite, Tailwind and shadcn/ui. Menu indexes in `src/plan.js` are zero-based. Keep shopping amounts in sync when editing. No sign-in, tracking scripts or app backend. Progress is stored in browser local storage and stays separate across devices and between the local and deployed sites.

Recipes are independent adaptations for two with links to published Medical Medium sources where available. No affiliation or endorsement. This is a kitchen organizer, not medical advice or a claim that a cleanse removes toxins. Adjust portions and nutrition for your needs.

The shadcn/ui components include their [MIT notice](SHADCN-LICENSE.md).

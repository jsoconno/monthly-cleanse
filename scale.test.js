import test from 'node:test'
import assert from 'node:assert/strict'
import plan from './src/plan.js'
import {ingredient, buyLine, render, unmarked, scaleText, parse, MIN_PEOPLE, MAX_PEOPLE} from './src/scale.js'
import {methods, tools, broth, prep, sundaySoupAhead, retiredPrepKeys, tips, lastTip, tripNotes} from './src/copy.js'
import {makeAhead} from './src/makeahead.js'
import {sources} from './src/sources.js'
import {load, save, normalize, checkKey, STORAGE_KEY} from './src/storage.js'

const {recipes, weeks, stock} = plan
const COUNTS = [1, 2, 3, 4, 5, 6, 7, 8]
const shopLines = weeks.flatMap(w => w.shop.flatMap(t => Object.values(t).flat()))
const stockLines = Object.values(stock).flat()
const prepTasks = prep.flatMap(g => Object.values(g).flat()).filter(t => Array.isArray(t))
const prepTemplates = prepTasks.map(([, tpl]) => tpl)
const allTemplates = [...methods, ...Object.values(tools), ...broth, ...prepTemplates, ...sundaySoupAhead.filter(Boolean), ...Object.values(makeAhead), ...tips.filter(t => t !== 'BROTH' && t !== 'LAST'), ...lastTip, ...tripNotes]

// Prep text as it appeared in the first release. Saved prep progress is keyed
// by this exact wording, so kept tasks must use it as their key forever.
const ORIGINAL_PREP = [
  {'Freezer packs': ['Label 14 individual bags. Freeze 2 peeled bananas and 2 cups wild blueberries in each. Use two bags each morning.', 'Keep cilantro and oranges fresh. Reserve separate fruit for the afternoon blends.'],
    'Monday to Wednesday': ['Group 2 celery bunches for Monday, 4 large cucumbers for Tuesday, and 4 apples, 2 cucumbers and 8 celery sticks for Wednesday. Juice fresh.', 'Set aside three berry bowls. Each takes a cup each of strawberries, blueberries, raspberries and blackberries. Rinse and add honey at serving.', 'Reserve 12 romaine leaves, 6 bananas and 12 dates for Tuesday’s boats. Make date caramel on Monday.', 'For each of two soup nights set aside 4 cups spinach, 2 cups grape tomatoes, 1 celery stick, 1 garlic clove, an orange and 2 basil leaves. Add half an avocado and blend fresh.']},
  {'Thursday to Sunday': ['Keep four days of smoothie packs frozen. Check the remaining herbs before shopping.', 'Portion two more berry bowls. Keep weekend fruit whole until serving.', 'Set aside greens for Thursday juice, 12 romaine leaves for mango boats and 5 large potatoes for Friday.', 'Reserve 4 cups spinach for Saturday soup and 1 cup for Friday pesto.', 'BROTH']},
]

// Reads a rendered amount back as a number to check the arithmetic.
const GLYPH = {'½': .5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': .25, '¾': .75, '⅙': 1 / 6, '⅚': 5 / 6, '⅛': .125, '⅜': .375, '⅝': .625, '⅞': .875}
const num = s => { const m = s.match(/^(\d+)?([½⅓⅔¼¾⅙⅚⅛⅜⅝⅞])?/); return +(m[1] || 0) + (GLYPH[m[2]] || 0) }
const TSP = {cup: 48, cups: 48, tbsp: 3, tsp: 1}
const inTeaspoons = text => text.split(' + ').reduce((sum, part) => sum + (part.startsWith('a pinch') ? 1 / 16 : num(part) * TSP[part.split(' ')[1]]), 0)
const close = (a, b) => Math.abs(a - b) < 1e-9
const exactOf = (line, n) => { const q = parse(line); return q.lo.n / q.lo.d * n / 2 }

test('Two people reproduce every original quantity and instruction exactly', () => {
  for (const r of recipes) for (const x of r.ingredients) assert.equal(ingredient(x, 2), x)
  for (const line of [...shopLines, ...stockLines]) assert.deepEqual([buyLine(line, 2).text, buyLine(line, 2).need], [line, null])
  methods.forEach((t, i) => assert.equal(render(t, 2), recipes[i].method, `method ${i}`))
  assert.equal(render(tools[23], 2), recipes[23].tool)
  // Broth notes now add cooling guidance, but keep every amount and week from the original.
  broth.forEach((t, i) => { for (const part of weeks[i].broth.match(/\d[\d½]* cups|week \d|Saturday night|Serve the mash separately/g)) assert.ok(render(t, 2).includes(part), part) })
})

// Broth notes from the first release (git 98b8857), copied as literals so the
// broth checklist keys are checked against an independent baseline.
const ORIGINAL_BROTH = [
  'On Sunday make broth. Use 2 cups in the soup and freeze 2½ cups for week 2.',
  'Thaw 2½ cups of week 1 broth in the fridge on Saturday night.',
  'On Sunday make broth and freeze 3 cups for week 4. Serve the mash separately.',
  'Thaw 3 cups of week 3 broth in the fridge on Saturday night.',
]

// The key the previous release computed for a prep task: prefix + the task's
// two-person text (+ "@n" for other counts). The broth task used the week's broth note.
const previousKey = (w, p, original, n) => checkKey('prep' + w + p, original, n)

const KEPT = ORIGINAL_PREP.flatMap(g => Object.values(g).flat()).filter(t => t !== 'BROTH' && !retiredPrepKeys.includes(t))
const NEW_KEYS = ['v2:tray-freeze-bananas', 'v2:date-caramel-monday', 'v2:friday-sauces-thursday', 'v2:saturday-soup-set', 'v2:sunday-soup-saturday']
// Every key a week's prep day shows, as the app builds them.
const keysFor = (w, p) => Object.values(prep[p]).flat().flatMap(item =>
  item === 'BROTH' ? [weeks[w].broth] : item === 'SUNDAY_SOUP' ? (sundaySoupAhead[w] ? ['v2:sunday-soup-saturday'] : []) : [item[0]])

test('Kept prep tasks keep their first-release keys in every week, prep day and count', () => {
  const shown = new Set(prepTasks.map(([k]) => k))
  assert.equal(KEPT.length, 8)
  for (const k of KEPT) assert.ok(shown.has(k), 'kept task still shown: ' + k.slice(0, 40))
  for (const [w] of weeks.entries()) for (const p of [0, 1]) {
    const original = ORIGINAL_PREP[p], keys = keysFor(w, p)
    for (const k of Object.values(original).flat().map(t => t === 'BROTH' ? ORIGINAL_BROTH[w] : t).filter(t => !retiredPrepKeys.includes(t)))
      for (const n of COUNTS) assert.ok(keys.map(x => checkKey('prep' + w + p, x, n)).includes(previousKey(w, p, k, n)), `week ${w + 1} day ${p} keeps ${k.slice(0, 30)} at ${n}`)
  }
  weeks.forEach((w, i) => assert.equal(w.broth, ORIGINAL_BROTH[i], 'broth keys rely on this'))
})

test('Retired tasks are gone and new tasks never reuse an old key', () => {
  const allOld = ORIGINAL_PREP.flatMap(g => Object.values(g).flat())
  assert.deepEqual(retiredPrepKeys, [allOld[0], allOld[1]])
  for (const [w] of weeks.entries()) for (const p of [0, 1]) {
    const keys = keysFor(w, p)
    assert.equal(new Set(keys).size, keys.length, 'keys are unique within a prep day')
    for (const k of retiredPrepKeys) assert.ok(!keys.includes(k))
    for (const k of keys.filter(k => k.startsWith('v2:'))) { assert.ok(NEW_KEYS.includes(k), k); assert.ok(!allOld.includes(k)) }
  }
  // Sunday prep: bananas, date caramel and the four kept tasks. Wednesday: four kept, two new, broth, plus Saturday soup in weeks 2 and 4.
  assert.deepEqual(weeks.map((_, w) => [keysFor(w, 0).length, keysFor(w, 1).length]), [[6, 7], [6, 8], [6, 7], [6, 8]])
  assert.deepEqual(weeks.map((_, w) => keysFor(w, 1).includes('v2:sunday-soup-saturday')), [false, true, false, true])
})

test('New prep tasks render with correct counts at 1, 2 and 4 people', () => {
  const task = key => prepTasks.find(([k]) => k === key)[1]
  const bananas = task('v2:tray-freeze-bananas')
  for (const [n, count] of [[1, 14], [2, 28], [4, 56]])
    assert.equal(render(bananas, n), `Peel ${count} bananas and cut each into 4 pieces. Freeze them in a single layer on a lined tray until solid, then move them to reusable airtight freezer containers. Each morning’s smoothie takes 8 pieces per person. They may darken a little.`)
  // 2 bananas per person per morning × 7 mornings = 14 per person, matching the Sunday shop.
  for (const n of [1, 2, 4]) assert.ok(render(tripNotes[0], n).includes(`including ${14 * n} bananas to freeze`))
  const caramel = task('v2:date-caramel-monday')
  assert.equal(render(caramel, 1), 'On Monday evening, blend the 6 dates, pitted, with 2 tsp lemon juice and 5 tbsp water for Tuesday’s boats. Refrigerate the caramel covered.')
  assert.equal(render(caramel, 2), 'On Monday evening, blend the 12 dates, pitted, with 4 tsp lemon juice and 10 tbsp water for Tuesday’s boats. Refrigerate the caramel covered.')
  assert.equal(render(caramel, 4), 'On Monday evening, blend the 24 dates, pitted, with 8 tsp lemon juice and 20 tbsp water for Tuesday’s boats. Refrigerate the caramel covered.')
  // The caramel quantities match the recipe at every count.
  const boats = plan.recipes.find(r => r.name === 'Banana lettuce boats with date caramel')
  for (const n of [1, 2, 4]) assert.ok(render(caramel, n).includes(ingredient('4 tsp lemon juice', n)) && render(caramel, n).includes(scaleText('10 tbsp', n)) && boats.method.includes('10 tbsp water'))
  const soup = task('v2:saturday-soup-set')
  assert.equal(render(soup, 1), 'For Saturday’s spinach soup, also set aside 1 cup grape tomatoes, 1 celery stick, 1 garlic clove, an orange and 1 basil leaf. Add ¼ avocado and blend just before eating.')
  assert.equal(render(soup, 4), 'For Saturday’s spinach soup, also set aside 4 cups grape tomatoes, 2 celery sticks, 2 garlic cloves, two oranges and 4 basil leaves. Add an avocado and blend just before eating.')
  assert.match(render(task('v2:friday-sauces-thursday'), 4), /ketchup and honey mustard on Thursday evening.*Make the pesto fresh on Friday/)
  assert.match(render(sundaySoupAhead[1], 1), /Estonian stew on Saturday evening.*thaw the broth on Friday night.*refrigerate within 2 hours.*165°F/)
  assert.match(render(sundaySoupAhead[3], 4), /curried cauliflower soup on Saturday evening.*thaw the broth on Friday night.*refrigerate within 2 hours.*165°F/)
  assert.equal(sundaySoupAhead[0], null, 'week 1 tortilla soup stays fresh')
  assert.equal(sundaySoupAhead[2], null, 'week 3 mash stays fresh')
  for (const n of [1, 2, 4]) for (const t of [...prepTemplates, ...broth, ...sundaySoupAhead.filter(Boolean), ...tripNotes, ...tips.filter(t => t !== 'BROTH' && t !== 'LAST')]) assert.doesNotMatch(render(t, n), /[—{}]/)
})

test('Plan tips agree with the revised prep', () => {
  const shown = [...tips.filter(t => t !== 'BROTH' && t !== 'LAST'), ...lastTip].map(t => render(t, 2)).join(' ')
  assert.doesNotMatch(shown, /smoothie packs|bags/)
  assert.equal(render(tips[2], 4), 'Restock after dinner, then check there are enough frozen banana pieces for Thursday to Sunday.')
  assert.equal(render(tips[0], 2), 'Blend and refrigerate the date caramel for tomorrow’s banana boats.')
  assert.match(render(tips[3], 2), /make the ketchup and honey mustard tonight/)
})

test('Make-ahead notes exist only for recipes with a prep task, and smoothies stay fresh', () => {
  for (const name of Object.keys(makeAhead)) assert.ok(plan.recipes.some(r => r.name === name), name)
  assert.match(makeAhead['Heavy Metal Detox Smoothie'], /Blend fresh each time/)
  for (const name of ['Spinach soup', 'Sweet potato tortilla soup', 'Pesto', 'Cauliflower potato mash', 'Banana cherry smoothie', 'Banana berry smoothie']) assert.equal(makeAhead[name], undefined, name + ' stays fresh')
  for (const r of plan.recipes) if (/\bsmoothie\b/i.test(r.name)) assert.doesNotMatch(makeAhead[r.name] || '', /blend (it|them) (on|the night|ahead)/i)
})

test('Every number in every instruction is marked as scaled or fixed', () => {
  assert.equal(methods.length, recipes.length)
  for (const t of allTemplates) assert.deepEqual(unmarked(t), [], t)
})

test('Every string renders at every supported count, and bad input is refused', () => {
  for (const n of COUNTS) {
    for (const r of recipes) for (const x of r.ingredients) assert.ok(ingredient(x, n))
    for (const t of allTemplates) assert.doesNotMatch(render(t, n), /[{}]/)
    for (const line of [...shopLines, ...stockLines]) assert.ok(buyLine(line, n).text)
  }
  assert.throws(() => ingredient('1 lemon', 0))
  assert.throws(() => ingredient('1 lemon', MAX_PEOPLE + 1))
  assert.throws(() => parse('3 widgets'), /No plural rule/)
})

test('Scaled amounts equal the two-person amount × people ÷ 2 across all recipes, weeks and trips', () => {
  for (const n of COUNTS) for (const line of [...recipes.flatMap(r => r.ingredients), ...shopLines, ...stockLines]) {
    const q = parse(line), expected = exactOf(line, n), out = ingredient(line, n)
    if (TSP[q.unit]) assert.ok(close(inTeaspoons(out), expected * TSP[q.unit]), `${line} ×${n} → ${out}`)
    else assert.ok(close(num(out), expected), `${line} ×${n} → ${out}`)
  }
})

test('Shopping: whole items round up for other counts, volumes stay exact', () => {
  for (const n of COUNTS.filter(n => n !== 2)) for (const line of [...shopLines, ...stockLines]) {
    const b = buyLine(line, n), q = parse(line), exact = exactOf(line, n)
    if (!q.unit || q.unit === 'bunch') {
      assert.equal(b.value, Math.ceil(exact - 1e-9), line)
      assert.equal(b.need === null, Number.isInteger(exact), line)
    } else {
      assert.equal(b.need, null, line)
      assert.equal(b.text, ingredient(line, n))
    }
  }
  assert.deepEqual(buyLine('2½ avocados', 3), {text: '4 avocados', need: '3¾ avocados', value: 4, exact: 3.75})
  assert.equal(buyLine('16½ garlic cloves', 1).text, '9 garlic cloves')
  assert.equal(buyLine('⅞ cup cilantro', 1).text, '7 tbsp cilantro')
  assert.deepEqual([buyLine('1 cantaloupe', 1).text, buyLine('1 cantaloupe', 1).need], ['1 cantaloupe', '½ cantaloupe'])
})

test('Banana and apple totals scale for every week and count', () => {
  for (const n of COUNTS) for (const w of weeks) {
    const lines = suffix => w.shop.flatMap(t => Object.values(t).flat()).filter(s => s.endsWith(' ' + suffix))
    assert.equal(lines('bananas').reduce((t, s) => t + exactOf(s, n), 0), 31 * n)
    assert.equal(lines('red apples').reduce((t, s) => t + exactOf(s, n), 0), 11 * n)
    assert.ok(lines('bananas').reduce((t, s) => t + buyLine(s, n).value, 0) >= 31 * n)
  }
})

test('Frozen smoothie bananas scale with people; pieces per person stay fixed', () => {
  const t = prep[0]['Smoothie bananas'][0][1]
  assert.match(render(t, 3), /^Peel 42 bananas and cut each into 4 pieces\..*takes 8 pieces per person/)
  assert.match(render(t, 6), /^Peel 84 bananas and cut each into 4 pieces\..*takes 8 pieces per person/)
  assert.equal(render(tripNotes[0], 3), 'For Monday to Wednesday, including 42 bananas to freeze for the week’s smoothies. Frozen fruit and pantry goods are on Monthly bulk.')
})

test('Lemon water scales the number of glasses, not what goes in each', () => {
  assert.equal(render(methods[0], 4), 'Squeeze half a lemon into each of four glasses of water, 16 fl oz apiece.')
  assert.equal(render(methods[0], 1), 'Squeeze half a lemon into one glass of water, 16 fl oz apiece.')
  assert.equal(ingredient('1 lemon', 4), '2 lemons')
  assert.equal(ingredient('1 lemon', 3), '1½ lemons')
  assert.equal(ingredient('1 lemon', 1), '½ lemon')
})

test('Schedule counts stay fixed while per-batch and per-person amounts behave correctly', () => {
  const berries = prep[0]['Monday to Wednesday'][1][1]
  assert.equal(render(berries, 1), 'Set aside three berry bowls in reusable containers. Each takes half a cup each of strawberries, blueberries, raspberries and blackberries. Keep them unwashed, then rinse and add honey when serving.')
  assert.equal(render(berries, 3), 'Set aside three berry bowls in reusable containers. Each takes 1½ cups each of strawberries, blueberries, raspberries and blackberries. Keep them unwashed, then rinse and add honey when serving.')
  const soupNights = prepTasks.find(([k]) => k.startsWith('For each of two soup nights'))[1]
  assert.equal(render(soupNights, 3), 'For each of two soup nights, set aside 6 cups spinach, 3 cups grape tomatoes, 2 celery sticks, 2 garlic cloves, two oranges and 3 basil leaves. Add ¾ avocado and blend just before eating.')
  assert.match(render(prep[1]['Thursday to Sunday'][0][1], 5), /^Check there are enough frozen banana pieces for Thursday to Sunday, 8 per person/)
  assert.match(render(prep[1]['Thursday to Sunday'][1][1], 5), /^Set aside two more berry bowls/)
  assert.match(render(broth[0], 4), /use 4 cups in the soup\..*freeze 5 cups for week 2/)
  assert.match(render(tips[3], 3), /^Save eight large potatoes for Friday fries\./)
  assert.equal(render(methods[5], 4), recipes[5].method, 'per-glass shot measures do not scale')
  assert.equal(render(methods[1], 6), recipes[1].method, 'per-person celery juice does not scale')
  assert.equal(render(methods[2], 1), recipes[2].method, 'per-person cucumber juice does not scale')
  assert.match(render(methods[21], 3), /Place one half on each leaf.*Allow six boats each\./)
  assert.match(render(methods[23], 3), /on three parchment-lined trays\. Bake 30–40 minutes/)
  assert.equal(render(tools[23], 4), 'Oven and four trays')
})

test('Awkward fractions become measurable amounts', () => {
  assert.equal(ingredient('⅜ cup cilantro', 1), '3 tbsp cilantro')
  assert.equal(ingredient('⅜ cup cilantro', 3), '½ cup + 1 tbsp cilantro')
  assert.equal(ingredient('⅓ cup scallions', 1), '2 tbsp + 2 tsp scallions')
  assert.equal(ingredient('1½ tbsp lime juice', 3), '2 tbsp + ¾ tsp lime juice')
  assert.equal(scaleText('⅛ tsp', 1), 'a pinch (1/16 tsp)')
  assert.equal(scaleText('⅛ tsp', 3), '⅛ tsp + a pinch (1/16 tsp)')
  assert.equal(ingredient('½ avocado', 1), '¼ avocado')
  assert.equal(scaleText('8–12 cups', 3), '12–18 cups')
  assert.match(render(methods[19], 1), /finish with the last ½ tbsp of lime juice/)
})

test('Every linked recipe has an attribution; unlinked recipes are marked as such', () => {
  assert.equal(sources.length, recipes.length)
  recipes.forEach((r, i) => {
    assert.equal(sources[i].kind === 'none', !r.link, r.name)
    if (r.link) assert.ok(sources[i].title && sources[i].note, r.name)
  })
})

function fakeStore(initial = {}) {
  const data = {...initial}
  return {getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v) }, data}
}

test('Stored progress from the first release loads unchanged', () => {
  const old = {checks: {'3-0': true, 'trip00Fruit & citrus': true, 'trip008 red apples': true}, date: '2026-12-07', day: 3}
  const s = load(fakeStore({[STORAGE_KEY]: JSON.stringify(old)}))
  assert.deepEqual([s.checks, s.date, s.day, s.people, s.theme], [old.checks, old.date, 3, 2, null])
  // Two-person checklist keys are the original keys, so old ticks still apply.
  assert.equal(checkKey('trip00', '8 red apples', 2), 'trip008 red apples')
  assert.equal(checkKey('trip00', '8 red apples', 3), 'trip008 red apples@3')
})

test('Leaving and returning keeps people, theme, tab, trip and checks', () => {
  const store = fakeStore()
  const state = {checks: {'0-1': true, 'month72 Medjool dates@4': true}, date: '', day: 9, people: 4, theme: 'dark', tab: 1, trip: 2, prep: 1}
  assert.equal(save(store, state), true)
  assert.deepEqual(load(store), state)
  // Fields this version doesn't know about survive a save.
  store.setItem(STORAGE_KEY, JSON.stringify({...state, future: 1}))
  save(store, {...state, people: 5})
  assert.equal(JSON.parse(store.data[STORAGE_KEY]).future, 1)
  assert.equal(load(store).people, 5)
})

test('Bad or missing storage falls back safely', () => {
  assert.deepEqual(normalize(null).checks, {})
  assert.equal(load({getItem: () => '{not json'}).people, 2)
  assert.equal(load({getItem: () => { throw new Error('blocked') }}).day, 0)
  const s = normalize({people: 99, theme: 'neon', day: 40, tab: 7, date: 'soon', checks: []})
  assert.deepEqual([s.people, s.theme, s.day, s.tab, s.date, s.checks], [2, null, 0, 0, '', {}])
  assert.equal(save({getItem: () => null, setItem: () => { throw new Error('quota') }}, {}), false)
  assert.equal(normalize({people: MIN_PEOPLE}).people, 1)
})

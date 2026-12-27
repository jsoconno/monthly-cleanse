import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
import plan from './src/plan.js'
import {models, recipeModels, modelFor} from './src/models.js'

const names = plan.recipes.map(r => r.name)
const glbJson = file => { const b = readFileSync('public/models/' + file); return JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))) }

const MAPPING = {
  'Lemon water': 'water-lemon.glb',
  'Straight celery juice': 'juice-celery.glb',
  'Cucumber juice': 'juice-cucumber.glb',
  'Apple, celery and cucumber juice': 'juice-apple-sliced.glb',
  'Apples and greens juice': 'juice-greens.glb',
  'Turmeric ginger shots': 'shots.glb',
  'Heavy Metal Detox Smoothie': 'smoothie-berry.glb',
  'Banana cherry smoothie': 'smoothie-pink.glb',
  'Banana berry smoothie': 'smoothie-pink.glb',
  'Vanilla cinnamon cantaloupe smoothie': 'smoothie-gold.glb',
  'Honey berries': 'fruit-berries-bowl.glb',
  'Mojito fruit': 'fruit-mojito-bowl.glb',
  'Layered fruit': 'fruit-layered-pieces.glb',
  'Apple salad': 'salad.glb',
  'Banana salad': 'salad.glb',
  'Strawberry banana salad': 'salad.glb',
  'Cucumber noodles with bruschetta': 'cucumber-noodles.glb',
  'Massaged kale and apple salad': 'salad.glb',
  'Greens with avocado dressing': 'salad.glb',
  'Burrito bowl': 'burrito-bowl-full.glb',
  'Spinach soup': 'soup-green.glb',
  'Banana lettuce boats with date caramel': 'boats-banana.glb',
  'Mango salsa romaine boats': 'boats-mango.glb',
  'Friday fries': 'fries.glb',
  'Ketchup': 'dip-ketchup.glb',
  'Honey mustard': 'dip-mustard.glb',
  'Pesto': 'dip-pesto.glb',
  'Healing broth': 'broth.glb',
  'Sweet potato tortilla soup': 'soup-tortilla.glb',
  'Estonian stew': 'stew.glb',
  'Cauliflower potato mash': 'mash-garnished.glb',
  'Curried cauliflower soup': 'soup-yellow.glb',
}

test('Every recipe maps by name to its agreed model', () => {
  for (const name of Object.keys(recipeModels)) assert.ok(names.includes(name), `No recipe named "${name}"`)
  assert.deepEqual(Object.fromEntries(plan.recipes.map(r => [r.name, modelFor(r)?.file])), MAPPING)
  assert.equal(modelFor({name: 'Not a recipe'}), null)
  assert.equal(modelFor({name: 'toString'}), null)
})

test('Only genuinely similar dishes share a model', () => {
  const byFile = {}
  for (const [name, file] of Object.entries(MAPPING)) (byFile[file] ??= []).push(name)
  assert.deepEqual(Object.fromEntries(Object.entries(byFile).filter(([, v]) => v.length > 1)), {
    'smoothie-pink.glb': ['Banana cherry smoothie', 'Banana berry smoothie'],
    'salad.glb': ['Apple salad', 'Banana salad', 'Strawberry banana salad', 'Massaged kale and apple salad', 'Greens with avocado dressing'],
  })
})

test('Every runtime-referenced model, poster and editable source exists', () => {
  const runtime = Object.values(models)
  assert.equal(runtime.length, 28)
  for (const m of runtime) {
    assert.ok(existsSync('public/models/' + m.file), m.file)
    assert.ok(existsSync('3d-source/' + m.file.replace('.glb', '.blend')), m.file + ' source')
    if (m.poster) assert.ok(existsSync('public/models/posters/' + m.poster), m.poster)
  }
  // Every recipe's model has a poster; only the unmapped green smoothie has none.
  assert.deepEqual(runtime.filter(m => !m.poster).map(m => m.file), ['smoothie-green.glb'])
  // The CC BY originals and their attribution files ship with the sources.
  for (const f of ['Juice by Poly by Google - f9zLzhRRkZg.glb', 'Salad Bowl by Jarlan Perez - 9lnNCNuF5w0.glb', 'salad-attribution.txt', 'smoothie-attribution.txt', 'juice-attribution.txt', 'salad-poly-adapted.blend'])
    assert.ok(existsSync('3d-source/' + f), f)
})

test('CC-BY credits match the attribution files and the GLB copyright fields', () => {
  for (const [key, file] of [['salad', 'salad-attribution.txt'], ['smoothieBerry', 'smoothie-attribution.txt']]) {
    const text = readFileSync('3d-source/' + file, 'utf8')
    const c = models[key].credit
    assert.ok(text.startsWith(`${c.title} by ${c.author} [CC-BY] (${c.licenseUrl}) via ${c.via} (${c.sourceUrl})`), file)
    assert.ok(text.replace(/\s+/g, ' ').includes(c.changes), `${file} change notice`)
    assert.equal(c.license, 'CC BY 3.0')
  }
  for (const m of Object.values(models).filter(m => !m.credit.original))
    assert.ok(glbJson(m.file).asset.copyright.includes(m.credit.sourceUrl), m.file)
  for (const key of ['soupGreen', 'soupYellow', 'broth', 'soupTortilla', 'stew', 'mash', 'fruitBerries', 'fruitMojito', 'fruitLayered', 'burritoBowl', 'cucumberNoodles', 'boatsBanana', 'boatsMango', 'fries', 'dipKetchup', 'dipMustard', 'dipPesto'])
    assert.deepEqual(models[key].credit, {original: true}, key)
  // Every drink reuses the smoothie glass, so each carries the Juice credit and its change notice.
  const juiceText = readFileSync('3d-source/juice-attribution.txt', 'utf8').replace(/\s+/g, ' ')
  for (const key of ['waterLemon', 'juiceCelery', 'juiceGreens', 'juiceCucumber', 'juiceApple', 'shots']) {
    const c = models[key].credit
    assert.deepEqual([c.title, c.author, c.license, c.sourceUrl, c.licenseUrl], ['Juice', 'Poly by Google', 'CC BY 3.0', 'https://poly.pizza/m/f9zLzhRRkZg', 'https://creativecommons.org/licenses/by/3.0/'], key)
    assert.ok(juiceText.startsWith('Juice by Poly by Google [CC-BY] (https://creativecommons.org/licenses/by/3.0/) via Poly Pizza (https://poly.pizza/m/f9zLzhRRkZg)'))
    assert.ok(juiceText.includes(c.changes), key + ' change notice matches juice-attribution.txt')
  }
})

test('Model files are plain glTF that need no extra decoders', () => {
  for (const m of Object.values(models)) {
    const j = glbJson(m.file)
    assert.equal(j.asset.version, '2.0')
    assert.equal(j.extensionsRequired, undefined, m.file)
    assert.ok(readFileSync('public/models/' + m.file).length < 500_000, `${m.file} stays small`)
  }
})

test('Bowls open overhead; glasses keep a shallower view for the straw or garnish', () => {
  for (const key of ['salad', 'soupGreen', 'soupYellow', 'broth', 'soupTortilla', 'stew', 'mash']) assert.equal(models[key].orbit, '35deg 62deg auto', key)
  for (const key of ['smoothieBerry', 'smoothiePink', 'smoothieGold', 'smoothieGreen', 'waterLemon', 'juiceCelery', 'juiceGreens', 'juiceCucumber', 'juiceApple', 'shots']) assert.equal(models[key].orbit, '35deg 72deg auto', key)
})

test('Card posters exist for every recipe that has a model', () => {
  for (const r of plan.recipes) {
    const m = modelFor(r)
    if (!m) continue
    assert.ok(m.poster, `${r.name} needs a poster`)
    const b = readFileSync('public/models/posters/' + m.poster)
    assert.equal(b.toString('ascii', 0, 4) + b.toString('ascii', 8, 12), 'RIFFWEBP', m.poster)
    assert.ok(b.length < 60_000, `${m.poster} stays small`)
  }
})

test('README acknowledges every CC BY model with source, license and changes', () => {
  const readme = readFileSync('README.md', 'utf8')
  assert.ok(readme.includes('## Acknowledgements'))
  for (const key of ['salad', 'smoothieBerry']) {
    const c = models[key].credit
    for (const part of [`[“${c.title}”](${c.sourceUrl}) by ${c.author}`, `[${c.license}](${c.licenseUrl})`]) assert.ok(readme.includes(part), part)
  }
  for (const f of ['salad-attribution.txt', 'smoothie-attribution.txt', 'juice-attribution.txt']) assert.ok(readme.includes('3d-source/' + f), f)
  const cc = new Set(Object.values(models).filter(m => !m.credit.original).map(m => m.credit.sourceUrl))
  assert.deepEqual([...cc].sort(), ['https://poly.pizza/m/9lnNCNuF5w0', 'https://poly.pizza/m/f9zLzhRRkZg'])
})

// Spot check only. Full coverage needs a fresh build: scripts/check-notices.mjs.
test('Notices include model credits, sample shipped packages, and no stale versions', () => {
  const notices = readFileSync('public/THIRD-PARTY-NOTICES.txt', 'utf8')
  for (const f of ['salad-attribution.txt', 'smoothie-attribution.txt', 'juice-attribution.txt'])
    assert.ok(notices.includes(readFileSync('3d-source/' + f, 'utf8').trim()), f)
  assert.ok(notices.includes(readFileSync('SHADCN-LICENSE.md', 'utf8').trim()), 'shadcn/ui notice')
  for (const name of ['react', '@google/model-viewer', 'three', 'lit-html', 'lucide-react', 'class-variance-authority', 'tailwindcss', '@fontsource-variable/dm-sans', '@radix-ui/react-dialog']) {
    const v = JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')).version
    assert.ok(notices.includes(`${name}@${v}`), `${name}@${v}`)
  }
  for (const [, name, v] of notices.matchAll(/(?:^|, )((?:@[\w.-]+\/)?[\w.-]+)@(\d[\w.-]*)/gm))
    assert.equal(JSON.parse(readFileSync(`node_modules/${name}/package.json`, 'utf8')).version, v, `${name} version is current`)
})

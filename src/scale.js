// Scales two-person quantities to any number of people with exact fractions.
// The source data stays in two-person form; nothing here guesses. Any phrase
// that cannot be parsed or rendered cleanly throws, and the tests cover every
// string in the plan at several counts.

export const BASE_PEOPLE = 2
export const MIN_PEOPLE = 1
export const MAX_PEOPLE = 8

const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a))
const rat = (n, d = 1) => {
  if (!Number.isInteger(n) || !Number.isInteger(d) || d === 0) throw new Error(`Bad fraction ${n}/${d}`)
  const g = gcd(n, d) || 1
  return {n: (d < 0 ? -n : n) / g, d: Math.abs(d) / g}
}
const mul = (a, b) => rat(a.n * b.n, a.d * b.d)
const sub = (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d)
const val = r => r.n / r.d
const eq = (a, b) => a.n === b.n && a.d === b.d
const floorTo = (r, step) => mul(rat(Math.floor(val(r) / val(step) + 1e-9)), step)
const ceilTo = (r, step) => mul(rat(Math.ceil(val(r) / val(step) - 1e-9)), step)

export const factor = people => {
  if (!Number.isInteger(people) || people < MIN_PEOPLE || people > MAX_PEOPLE) throw new Error(`People must be ${MIN_PEOPLE}–${MAX_PEOPLE}`)
  return rat(people, BASE_PEOPLE)
}

const GLYPHS = {'½': [1, 2], '⅓': [1, 3], '⅔': [2, 3], '¼': [1, 4], '¾': [3, 4], '⅙': [1, 6], '⅚': [5, 6], '⅛': [1, 8], '⅜': [3, 8], '⅝': [5, 8], '⅞': [7, 8]}
const GLYPH_OF = Object.fromEntries(Object.entries(GLYPHS).map(([g, [n, d]]) => [n + '/' + d, g]))
const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')

// Singular and plural forms for every counted noun and unit in the plan.
const NOUNS = {apple: 'apples', banana: 'bananas', cantaloupe: 'cantaloupes', carrot: 'carrots', cauliflower: 'cauliflowers', orange: 'oranges', onion: 'onions', cucumber: 'cucumbers', potato: 'potatoes', stick: 'sticks', clove: 'cloves', leaf: 'leaves', date: 'dates', tomato: 'tomatoes', lemon: 'lemons', avocado: 'avocados', bag: 'bags', glass: 'glasses', run: 'runs', bowl: 'bowls', smoothie: 'smoothies', tray: 'trays', bunch: 'bunches', pack: 'packs'}
const SINGULAR = Object.fromEntries(Object.entries(NOUNS).map(([s, p]) => [p, s]))
const UNITS = {cup: 'cups', inch: 'inches', bunch: 'bunches', tbsp: 'tbsp', tsp: 'tsp', oz: 'oz', 'fl oz': 'fl oz'}
const UNIT_OF = Object.fromEntries(Object.entries(UNITS).flatMap(([s, p]) => [[s, s], [p, s]]))

// Denominators that can be measured directly with standard cups, spoons or by eye.
const OK = {cup: [1, 2, 3, 4, 8], tbsp: [1, 2], tsp: [1, 2, 4, 8], oz: [1, 2, 4], 'fl oz': [1, 2, 4], inch: [1, 2, 4], bunch: [1, 2, 4], count: [1, 2, 4]}

function number(r, unit) {
  if (r.n < 0) throw new Error('Negative quantity')
  if (!OK[unit].includes(r.d)) throw new Error(`Cannot show ${r.n}/${r.d} ${unit} cleanly`)
  const whole = Math.floor(r.n / r.d), rem = r.n % r.d
  if (!rem) return String(whole)
  return (whole || '') + GLYPH_OF[rat(rem, r.d).n + '/' + rat(rem, r.d).d]
}

function parseNumber(s) {
  const m = s.match(/^(\d+)?([½⅓⅔¼¾⅙⅚⅛⅜⅝⅞])?/)
  if (!m[0]) return null
  let r = rat(+(m[1] || 0))
  if (m[2]) { const [n, d] = GLYPHS[m[2]]; r = rat(r.n * d + n, d) }
  return {r, len: m[0].length}
}

// Parses "2½ cups diced potatoes", "8–12 cups", "half an avocado", "two glasses".
export function parse(phrase) {
  const text = phrase.trim()
  let lo, hi = null, style = 'digit', article = null, rest
  const art = text.match(/^(half )?(a|an)\b ?/)
  const word = text.match(new RegExp(`^(${WORDS.slice(1).join('|')})\\b ?`, 'i'))
  if (art) {
    style = 'article'; article = art[2]; lo = art[1] ? rat(1, 2) : rat(1); rest = text.slice(art[0].length)
  } else if (word) {
    style = /^[A-Z]/.test(word[1]) ? 'Word' : 'word'
    lo = rat(WORDS.indexOf(word[1].toLowerCase())); rest = text.slice(word[0].length)
  } else {
    const a = parseNumber(text)
    if (!a) throw new Error(`No quantity in "${phrase}"`)
    lo = a.r; rest = text.slice(a.len)
    if (rest.startsWith('–')) {
      const b = parseNumber(rest.slice(1))
      if (!b) throw new Error(`Bad range in "${phrase}"`)
      hi = b.r; rest = rest.slice(1 + b.len)
    }
    rest = rest.replace(/^ /, '')
  }
  const two = rest.split(' ').slice(0, 2).join(' '), one = rest.split(' ')[0]
  let unit = null, noun = rest
  if (UNIT_OF[two] && two.includes(' ')) { unit = UNIT_OF[two]; noun = rest.slice(two.length).trim() }
  else if (UNIT_OF[one] && !(one.startsWith('bunch') && !noun.slice(one.length).trim())) { unit = UNIT_OF[one]; noun = rest.slice(one.length).trim() }
  if (!unit && noun) {
    const last = noun.split(' ').pop()
    if (!NOUNS[last] && !SINGULAR[last]) throw new Error(`No plural rule for "${last}" in "${phrase}"`)
  }
  return {lo, hi, style, article, unit, noun}
}

const plural = (word, many) => many ? (NOUNS[word] || word) : (SINGULAR[word] || word)
function nounFor(noun, many) {
  if (!noun) return ''
  const words = noun.split(' ')
  words.push(plural(words.pop(), many))
  return words.join(' ')
}

function spelled(r, q, kind) {
  // Keep words where the source used words and the result is whole.
  if (q.style === 'article') {
    if (eq(r, rat(1))) return q.article
    if (eq(r, rat(1, 2))) return 'half ' + q.article
  }
  if ((q.style === 'word' || q.style === 'Word' || q.style === 'article') && r.d === 1 && r.n < WORDS.length) {
    const w = WORDS[r.n]
    return q.style === 'Word' ? w[0].toUpperCase() + w.slice(1) : w
  }
  return number(r, kind)
}

function amount(r, q, noun) {
  const unit = q.unit
  if (!unit) {
    const head = spelled(r, q, 'count')
    return [head, nounFor(noun, val(r) > 1)].filter(Boolean).join(' ')
  }
  const tail = noun ? ' ' + noun : ''
  if (unit === 'cup' && !OK.cup.includes(r.d)) {
    // Split awkward cup fractions into a measurable cup amount plus spoons;
    // under ½ cup, spoons alone are simpler (7 tbsp, not ¼ cup + 3 tbsp).
    const cups = val(r) < 0.5 ? rat(0) : floorTo(r, rat(1, 4))
    const tsp = mul(sub(r, cups), rat(48))
    const tbsp = Math.floor(val(tsp) + 1e-9) >= 3 ? Math.floor(val(tsp) / 3 + 1e-9) : 0
    const rest = sub(tsp, rat(tbsp * 3))
    const parts = []
    if (cups.n) parts.push(`${number(cups, 'cup')} ${val(cups) > 1 ? 'cups' : 'cup'}`)
    if (tbsp) parts.push(`${tbsp} tbsp`)
    if (rest.n) parts.push(`${number(rest, 'tsp')} tsp`)
    return parts.join(' + ') + tail
  }
  if (unit === 'tbsp' && !OK.tbsp.includes(r.d)) {
    const whole = floorTo(r, rat(1))
    const tsp = mul(sub(r, whole), rat(3))
    return [whole.n ? `${whole.n} tbsp` : '', `${number(tsp, 'tsp')} tsp`].filter(Boolean).join(' + ') + tail
  }
  if (unit === 'tsp' && r.d === 16) {
    // Sixteenths of a teaspoon: an eighth-teaspoon amount plus one pinch (1/16 tsp).
    const spoon = floorTo(r, rat(1, 8))
    return (spoon.n ? `${number(spoon, 'tsp')} tsp + ` : '') + 'a pinch (1/16 tsp)' + tail
  }
  const head = spelled(r, q, unit)
  const name = q.article && head.startsWith('half') ? unit : val(r) > 1 ? UNITS[unit] : unit
  return `${head} ${name}${tail}`
}

function rangeText(lo, hi, q) {
  const unit = q.unit || 'count'
  const many = val(hi) > 1
  const name = q.unit ? ' ' + (many ? UNITS[q.unit] : q.unit) : ''
  return `${number(lo, unit)}–${number(hi, unit)}${name}${q.noun ? ' ' + nounFor(q.noun, many) : ''}`
}

// Exact scaled amount for recipes and instructions.
export function scaleText(phrase, people, mode = 'exact') {
  const q = parse(phrase), f = factor(people)
  if (q.hi) {
    if (mode !== 'exact') throw new Error(`Cannot round a range: "${phrase}"`)
    return rangeText(mul(q.lo, f), mul(q.hi, f), q)
  }
  let r = mul(q.lo, f)
  if (mode === 'ceil') r = ceilTo(r, rat(1))
  return amount(r, q, q.noun)
}

export const ingredient = (line, people) => scaleText(line, people)

// Shopping line. For two people the source line is returned unchanged,
// partial produce included. For other counts, items bought whole (produce,
// cloves, leaves, bunches) round up and keep the exact need as a note;
// volumes and weights stay exact.
export function buyLine(line, people) {
  const q = parse(line), f = factor(people)
  if (q.hi) throw new Error(`Shopping range not supported: "${line}"`)
  const exact = mul(q.lo, f), text = amount(exact, q, q.noun)
  if (people === BASE_PEOPLE || !WHOLE.has(q.unit)) return {text, need: null, value: val(exact)}
  const buy = ceilTo(exact, rat(1))
  return {text: amount(buy, q, q.noun), need: eq(buy, exact) ? null : text, value: val(buy), exact: val(exact)}
}
const WHOLE = new Set([null, 'bunch'])

// Templates mark every number: {q:…} scales exactly, {c:…} scales and rounds
// up to whole items, {f:…} is fixed (per person, per glass, times, temperatures),
// {last:…} drops a leading 1, and {one:many|solo} picks wording for one person.
const TOKEN = /\{(q|c|f|last|one):([^{}]*)\}/
export function render(template, people) {
  let s = template, m
  while ((m = s.match(TOKEN))) {
    const [all, kind, body] = m
    let out
    if (kind === 'q') out = scaleText(body, people)
    else if (kind === 'c') out = scaleText(body, people, 'ceil')
    else if (kind === 'f') out = body
    else if (kind === 'one') { const [many, solo] = body.split('|'); out = people === 1 ? solo : many }
    else { const t = scaleText(body, people); out = t.startsWith('1 ') ? t.slice(2) : t }
    s = s.replace(all, out)
  }
  if (/[{}]/.test(s)) throw new Error(`Unclosed token in "${template}"`)
  return s
}

// Numbers left outside tokens would be shown unscaled, so the tests reject them.
export function unmarked(template) {
  let s = template, m
  while ((m = s.match(TOKEN))) s = s.replace(m[0], m[1] === 'one' ? m[2].replace('|', ' ') : '')
  return s.match(/\d|[½⅓⅔¼¾⅙⅚⅛⅜⅝⅞]|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|half|dozen|pair|couple)\b/gi) || []
}

export const peopleLabel = n => `${n} ${n === 1 ? 'person' : 'people'}`
export const peopleWord = n => (n < WORDS.length ? WORDS[n] : String(n))

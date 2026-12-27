import {useState, useEffect, useMemo, useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {CalendarDays, ShoppingBasket, CookingPot, BookOpen, ChefHat, Settings2, ChevronRight, ArrowUpRight, Search, Printer, ArrowRight, Sun, Moon, Minus, Plus, Users, Info, UtensilsCrossed} from 'lucide-react'
import {Button} from './ui/button'
import {Checkbox} from './ui/checkbox'
import {Tabs, TabsList, TabsTrigger} from './ui/tabs'
import {Progress} from './ui/progress'
import {Dialog, DialogContent, DialogTitle, DialogDescription} from './ui/dialog'
import {Card, CardHeader, CardTitle, CardDescription, CardContent} from './ui/card'
import {Badge} from './ui/badge'
import {Input} from './ui/input'
import {Label} from './ui/label'
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from './ui/select'
import {cn} from './utils'
import plan from './plan'
import {ingredient, buyLine, render, peopleLabel, BASE_PEOPLE, MIN_PEOPLE, MAX_PEOPLE} from './scale'
import {methods, tools, broth, prep as prepTemplates, sundaySoupAhead, tips, lastTip, tripNotes} from './copy'
import {sources, sourceLabel} from './sources'
import {modelFor} from './models'
import {makeAhead} from './makeahead'
import {ModelView} from './ModelView'
import {load, save, checkKey} from './storage'
import './styles.css'

const {weeks, recipes, stock} = plan
const days = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
const tabs = [['Plan', CalendarDays], ['Shop', ShoppingBasket], ['Prep', CookingPot], ['Recipes', BookOpen]]
const times = ['6:30 am', '7:00 am', '7:00 am', '7:00 am', '7:00 am', '7:10 am', '7:30 am', '3:00 pm', '3:00 pm', '3:00 pm', '10:00 am', '10:00 am', '10:00 am']
const slot = i => times[i] || (i < 20 ? '12:30 pm' : i === 27 ? 'Prep first' : '6:30 pm')
const pad = i => String(i + 1).padStart(2, '0')

function browserStore() { try { return window.localStorage } catch { return null } }
const store = browserStore()
const initial = load(store || {getItem: () => null})
function since(date) {
  const t = new Date()
  return Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.parse(date)) / 86400000)
}
const clampDay = n => Math.min(27, Math.max(0, n))
const prefersDark = () => !!window.matchMedia?.('(prefers-color-scheme: dark)').matches
const dateOf = (date, n) => new Date(Date.parse(date) + n * 86400000)

function Switch({items, index, change}) {
  return <Tabs value={String(index)} onValueChange={v => change(+v)}>
    <TabsList className="w-full rounded-xl p-1 group-data-[orientation=horizontal]/tabs:h-[3.375rem] sm:group-data-[orientation=horizontal]/tabs:h-10">
      {items.map((s, i) => <TabsTrigger className="rounded-lg text-sm" key={s} value={String(i)}>{s}</TabsTrigger>)}
    </TabsList>
  </Tabs>
}

function People({value, change, className}) {
  return <div role="group" aria-label="Number of people" className={cn('inline-flex items-center rounded-lg bg-secondary text-secondary-foreground', className)}>
    <Button variant="ghost" size="icon-touch" aria-label="Fewer people" disabled={value <= MIN_PEOPLE} onClick={() => change(value - 1)}><Minus /></Button>
    <span className="flex min-w-24 items-center justify-center gap-1.5 px-1 text-sm font-medium tabular-nums" aria-live="polite">
      <Users className="size-4 text-muted-foreground" aria-hidden="true" />{peopleLabel(value)}
    </span>
    <Button variant="ghost" size="icon-touch" aria-label="More people" disabled={value >= MAX_PEOPLE} onClick={() => change(value + 1)}><Plus /></Button>
  </div>
}

function Eyebrow({className, ...props}) {
  return <p className={cn('text-sm font-medium text-muted-foreground', className)} {...props} />
}

function App() {
  const [checks, setChecks] = useState(initial.checks)
  const [date, setDate] = useState(initial.date)
  const [day, setDay] = useState(initial.date ? clampDay(since(initial.date)) : initial.day)
  const sameDay = day === initial.day
  const [tab, setTab] = useState(initial.tab)
  // The dialog keeps its content while closing so the exit animation shows the same view.
  const [modal, setModal] = useState(null), [dialogOpen, setDialogOpen] = useState(false)
  const [query, search] = useState('')
  const [saved, setSaved] = useState(!!store)
  const [people, setPeople] = useState(initial.people)
  const [theme, setTheme] = useState(initial.theme)
  const [systemDark, setSystemDark] = useState(prefersDark)
  const [dateError, setDateError] = useState('')
  const w = Math.floor(day / 7), d = day % 7, week = weeks[w], list = week.days[d]
  const [trip, setTrip] = useState(sameDay && initial.trip !== undefined ? initial.trip : d > 2 ? 1 : 0)
  const [prep, setPrep] = useState(sameDay && initial.prep !== undefined ? initial.prep : d > 2 ? 1 : 0)
  const heading = useRef(null), dayButtons = useRef([]), opener = useRef(null)
  const open = v => { opener.current = document.activeElement; setModal(v); setDialogOpen(true) }
  const close = () => { setDialogOpen(false); setDateError('') }
  const dark = theme ? theme === 'dark' : systemDark

  useEffect(() => {
    if (store) setSaved(save(store, {checks, date, day, people, theme, tab, trip, prep}))
  }, [checks, date, day, people, theme, tab, trip, prep])
  useEffect(() => { document.documentElement.classList.toggle('dark', dark) }, [dark])
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!m) return
    const on = e => setSystemDark(e.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])

  const toggle = k => setChecks(c => ({...c, [k]: !c[k]}))
  const go = t => {
    setTab(t); window.scrollTo(0, 0)
    requestAnimationFrame(() => heading.current?.focus({preventScroll: true}))
  }
  function choose(n) { setDay(n); setTrip(n % 7 > 2 ? 1 : 0); setPrep(n % 7 > 2 ? 1 : 0) }

  const scaled = useMemo(() => recipes.map((r, i) => ({
    ingredients: r.ingredients.map(x => ingredient(x, people)),
    method: render(methods[i], people),
    tool: tools[i] ? render(tools[i], people) : r.tool,
  })), [people])

  const batch = trip === 2 ? stock : week.shop[trip]
  const ns = trip === 2 ? 'month' : 'trip' + w + trip
  const prepPrefix = 'prep' + w + prep
  const groups = tab === 1
    ? Object.entries(batch).map(([group, lines]) => [group, lines.map(line => {
      const b = buyLine(line, people)
      return {key: checkKey(ns, line, people), text: b.text, need: b.need}
    })])
    : Object.entries(prepTemplates[prep]).map(([group, items]) => [group, items.flatMap(item => {
      // Progress is keyed by each task's stable key (the broth note's key is the week's broth text).
      if (item === 'SUNDAY_SOUP' && !sundaySoupAhead[w]) return []
      const [original, tpl] = item === 'BROTH' ? [week.broth, broth[w]] : item === 'SUNDAY_SOUP' ? ['v2:sunday-soup-saturday', sundaySoupAhead[w]] : item
      return [{key: checkKey(prepPrefix, original, people), text: render(tpl, people)}]
    })])
  const keys = tab === 0 ? list.map(i => day + '-' + i) : groups.flatMap(([, items]) => items.map(x => x.key))
  const done = keys.filter(k => checks[k]).length
  const r = recipes[modal], rs = scaled[modal]
  const tip = tips[d] === 'BROTH' ? render(broth[w], people) : tips[d] === 'LAST' ? lastTip[w === 3 ? 1 : 0] : render(tips[d], people)
  const title = [days[d], 'Shopping list', 'Prep', 'Recipes'][tab]
  const matches = recipes.map((x, i) => [x, i]).filter(([x]) => [x.name, ...x.ingredients].join(' ').toLowerCase().includes(query.toLowerCase().trim()))
  const dayLabel = i => date ? dateOf(date, 7 * w + i).toLocaleDateString(undefined, {weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC'}) : `${days[i]}, day ${w * 7 + i + 1}`

  function moveDay(e) {
    const step = {ArrowLeft: -1, ArrowRight: 1, Home: -d, End: 6 - d}[e.key]
    if (step === undefined) return
    e.preventDefault()
    const n = (d + step + 7) % 7
    choose(w * 7 + n)
    dayButtons.current[n]?.focus()
  }

  function changeDate(v) {
    if (v && new Date(v).getUTCDay() !== 1) { setDateError('Choose a Monday. The shopping schedule starts on Mondays.'); return }
    setDateError(''); setDate(v); choose(v ? clampDay(since(v)) : 0)
  }

  const weekSelect = <Select value={String(w)} onValueChange={v => choose(+v * 7 + d)}>
    <SelectTrigger aria-label="Week" className="min-w-28"><SelectValue /></SelectTrigger>
    <SelectContent>{weeks.map((_, i) => <SelectItem key={i} value={String(i)}>Week {i + 1}</SelectItem>)}</SelectContent>
  </Select>
  const printButton = label => <Button variant="secondary" size="touch" onClick={() => window.print()}><Printer />{label}</Button>

  return <>
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground">Skip to content</a>
    <header className="sticky top-0 z-30 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-4 sm:h-16 sm:px-6">
        <button className="-ml-1 flex items-center gap-2.5 rounded-md p-1 text-base font-semibold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60" onClick={() => go(0)}>
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><ChefHat className="size-4.5" aria-hidden="true" /></span>
          Monthly Cleanse
        </button>
        <nav aria-label="Sections" className="ml-6 hidden items-center gap-1 sm:flex">
          {tabs.map(([label, Icon], i) => <button key={label} aria-current={i === tab ? 'page' : undefined} onClick={() => go(i)}
            className={cn('flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60', i === tab && 'bg-secondary text-foreground')}>
            <Icon className="size-4" aria-hidden="true" />{label}
          </button>)}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon-touch" aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'} onClick={() => setTheme(dark ? 'light' : 'dark')}>
            {dark ? <Sun /> : <Moon />}
          </Button>
          <Button variant="ghost" size="icon-touch" aria-label="Settings" title="Settings" onClick={() => open('settings')}><Settings2 /></Button>
        </div>
      </div>
    </header>

    <nav aria-label="Sections" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md sm:hidden">
      <div className="grid grid-cols-4">
        {tabs.map(([label, Icon], i) => <button key={label} aria-current={i === tab ? 'page' : undefined} onClick={() => go(i)}
          className={cn('group flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/60', i === tab && 'text-foreground')}>
          <span className={cn('grid h-8 w-14 place-items-center rounded-full transition-colors', i === tab && 'bg-secondary')}><Icon className="size-5" aria-hidden="true" /></span>
          {label}
        </button>)}
      </div>
    </nav>

    <main id="main" className="mx-auto max-w-5xl px-4 pb-28 sm:px-6 sm:pb-16">
      {!saved && <p role="status" className="mt-4 rounded-lg bg-secondary px-4 py-3 text-sm">This browser can’t save progress. It will be lost when you close this tab.</p>}

      <div className="flex flex-col gap-4 pt-6 pb-5 sm:flex-row sm:items-end sm:justify-between sm:pt-10 sm:pb-6">
        <div className="space-y-1">
          <Eyebrow>{tab === 3 ? `${recipes.length} recipes · ${peopleLabel(people)}` : `Week ${w + 1} of 4${tab === 0 ? ` · Day ${day + 1}` : ''}`}</Eyebrow>
          <h1 ref={heading} tabIndex={-1} className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          {tab !== 3 && weekSelect}
          <People value={people} change={setPeople} />
          {tab === 3 && printButton('Print')}
        </div>
      </div>

      {tab === 0 && <>
        <div role="group" aria-label="Day" className="mb-5 grid grid-cols-7 gap-1.5 sm:mb-6 sm:gap-2" onKeyDown={moveDay}>
          {days.map((s, i) => <button key={s} ref={el => { dayButtons.current[i] = el }} aria-pressed={i === d} aria-label={dayLabel(i)} tabIndex={i === d ? 0 : -1} onClick={() => choose(w * 7 + i)}
            className={cn('flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl bg-card outline-none transition-colors hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/60 sm:h-[4.5rem]', i === d && 'bg-primary text-primary-foreground hover:bg-primary')}>
            <span className={cn('text-[13px] font-medium', i === d ? 'text-primary-foreground/80' : 'text-muted-foreground')}>{s.slice(0, 3)}</span>
            <span className="text-lg leading-none font-semibold tabular-nums sm:text-xl">{date ? dateOf(date, 7 * w + i).getUTCDate() : w * 7 + i + 1}</span>
          </button>)}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr] lg:gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Menu</CardTitle>
              <CardDescription>{done} of {keys.length} done</CardDescription>
            </CardHeader>
            <CardContent>
              <Progress aria-label="Meals done" value={done / keys.length * 100} className="h-1.5" />
              <ul className="mt-2 divide-y divide-border">
                {[...list].sort((a, b) => (b === 27) - (a === 27)).map(i => {
                  const k = day + '-' + i, on = !!checks[k]
                  return <li key={i} className="flex items-center gap-3 sm:gap-4">
                    <Checkbox aria-label={'Complete ' + recipes[i].name} checked={on} onCheckedChange={() => toggle(k)} />
                    <button onClick={() => open(i)} className="-mr-2 flex min-h-16 flex-1 items-center gap-3 rounded-lg py-2 pr-2 text-left outline-none transition-colors hover:text-foreground/80 focus-visible:ring-[3px] focus-visible:ring-ring/60">
                      <span className="flex flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
                        <span className="text-[13px] text-muted-foreground tabular-nums sm:w-20 sm:text-sm">{slot(i)}</span>
                        <span className={cn('text-[15px] font-medium sm:text-base', on && 'text-muted-foreground line-through')}>{recipes[i].name}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </button>
                  </li>
                })}
              </ul>
            </CardContent>
          </Card>

          <aside className="grid gap-4 lg:gap-6">
            <Card className="no-print gap-0 overflow-hidden pt-0 sm:pt-0">
              <img src="./breakfast.jpg" alt="Honey berries, fresh citrus and blueberry smoothies" className="aspect-[2/1] w-full object-cover" />
              <CardHeader className="pt-5">
                <CardTitle className="text-lg">Before you cook</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 pt-2">
                <p className="text-[15px] text-muted-foreground">Check the Monthly bulk list first. Then shop on Sunday and Wednesday.</p>
                <Button size="touch" onClick={() => { setTrip(d >= 2 ? 1 : 0); go(1) }}>Shopping list <ArrowRight /></Button>
              </CardContent>
            </Card>
            <Card className="no-print">
              <CardHeader>
                <Eyebrow>Looking ahead</Eyebrow>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-[15px]">{tip}</p>
                <Button variant="secondary" size="touch" onClick={() => { setPrep(d >= 2 ? 1 : 0); go(2) }}>Prep tasks</Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </>}

      {tab === 3 && <>
        <div className="no-print relative">
          <Label htmlFor="recipe-search" className="sr-only">Search recipes or ingredients</Label>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input id="recipe-search" type="search" value={query} placeholder="Search recipes or ingredients" onChange={e => search(e.target.value)} className="h-12 rounded-xl pl-10 text-base sm:h-11" />
        </div>
        <p className="mt-3 text-sm text-muted-foreground" aria-live="polite">{matches.length ? `${matches.length} ${matches.length === 1 ? 'recipe' : 'recipes'}` : 'No recipes match.'}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map(([x, i]) => <button key={i} onClick={() => open(i)}
            className="group flex items-center gap-4 rounded-2xl bg-card p-4 text-left outline-none transition-colors hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/60 sm:p-5">
            <Thumb key={modelFor(x)?.poster || "none"} recipe={x} />
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className="text-base leading-snug font-semibold [overflow-wrap:anywhere]">{x.name}</span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                {scaled[i].tool}
                <Badge variant="secondary" className="bg-background text-[13px] font-medium tabular-nums group-hover:bg-card">{x.mins} min</Badge>
              </span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>)}
        </div>
      </>}

      {(tab === 1 || tab === 2) && <>
        <Switch items={tab === 1 ? ['Sunday', 'Wednesday', 'Monthly bulk'] : ['Sunday', 'Wednesday']} index={tab === 1 ? trip : prep} change={tab === 1 ? setTrip : setPrep} />
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="space-y-2 text-[15px]">
            {tab === 1 && <p>{render(tripNotes[trip], people)}</p>}
            {tab === 2 && <p className="text-muted-foreground">Blend smoothies and juices fresh each time. Keep prepped produce covered in the fridge at 40°F (4°C) or below.</p>}
            {tab === 1 && trip !== 2 && <p className="text-muted-foreground">Measured juices are extra to the whole fruit. {people === BASE_PEOPLE
              ? 'Round partial produce up and subtract leftovers.'
              : 'Whole produce is rounded up, with the exact amount below. Subtract leftovers.'}</p>}
          </div>
          <div className="no-print shrink-0">{printButton('Print')}</div>
        </div>

        <Card className="mt-5 py-4 sm:py-4">
          <CardContent className="flex items-center gap-4">
            <span className="text-sm font-medium whitespace-nowrap tabular-nums">{done} of {keys.length}</span>
            <Progress aria-label="Checklist progress" value={done / keys.length * 100} className="h-1.5" />
          </CardContent>
        </Card>

        <div className="print-groups mt-4 grid items-start gap-4 md:grid-cols-2">
          {groups.map(([group, items]) => {
            const ticked = items.filter(x => checks[x.key]).length
            return <section key={group} className="rounded-2xl bg-card px-5 pt-4 pb-2 sm:px-6 sm:pt-5" aria-labelledby={'g-' + group}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 id={'g-' + group} className="text-base font-semibold">{group}</h2>
                <span className="text-sm text-muted-foreground tabular-nums">{ticked}/{items.length}</span>
              </div>
              <ul className="mt-1 divide-y divide-border">
                {items.map(x => <li key={x.key}>
                  <label className="flex min-h-13 items-start gap-3.5 py-3">
                    <Checkbox className="mt-0.5" checked={!!checks[x.key]} onCheckedChange={() => toggle(x.key)} />
                    <span className="flex-1 text-[15px] leading-snug">
                      <span className={cn(checks[x.key] && 'text-muted-foreground line-through')}>{x.text}</span>
                      {x.need && <span className="mt-0.5 block text-[13px] text-muted-foreground">Needs {x.need}</span>}
                    </span>
                  </label>
                </li>)}
              </ul>
            </section>
          })}
        </div>
        <Button className="no-print mt-2" variant="ghost" size="touch" onClick={() => { if (confirm('Clear this checklist?')) setChecks(Object.fromEntries(Object.entries(checks).filter(([k]) => !keys.includes(k)))) }}>Clear checklist</Button>
      </>}

      <footer className="mt-12 space-y-2 border-t border-border pt-6 text-sm text-muted-foreground">
        <p>Independent meal planner inspired by Medical Medium. Adjust meals to your nutritional needs.</p>
        <p>Sources are credited for their recipes only. Recipe names don’t prove health benefits. We haven’t verified health claims on linked sites.</p>
        <p><a className="font-medium text-foreground underline" href="https://github.com/jsoconno/monthly-cleanse#acknowledgements">Acknowledgements</a> · <a className="font-medium text-foreground underline" href="https://github.com/jsoconno/monthly-cleanse">GitHub</a></p>
      </footer>
    </main>

    <Dialog open={dialogOpen} onOpenChange={v => { if (!v) close() }}>
      <DialogContent onCloseAutoFocus={e => { const el = opener.current; if (el?.isConnected) { e.preventDefault(); el.focus() } }} className="max-h-[90dvh] gap-5 overflow-y-auto p-5 sm:max-w-xl sm:p-6">
        {r ? <>
          <div className="space-y-2 pr-10">
            <Eyebrow>Recipe {pad(modal)}</Eyebrow>
            <DialogTitle className="text-2xl leading-tight font-semibold tracking-tight">{r.name}</DialogTitle>
            <DialogDescription className="text-[15px]">For {peopleLabel(people)} · About {r.mins} minutes · {rs.tool}</DialogDescription>
          </div>
          {modelFor(r) && <ModelView key={modelFor(r).file} model={modelFor(r)} dark={dark} className="no-print" />}
          {people !== BASE_PEOPLE && <p className="flex gap-2.5 rounded-xl bg-secondary p-3.5 text-sm">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Scaled from two people. Times are for two, so larger batches may take longer or need cooking in rounds.</span>
          </p>}
          <section className="space-y-2.5">
            <h3 className="text-sm font-semibold">Ingredients</h3>
            <ul className="grid gap-x-6 gap-y-2 rounded-xl bg-card p-4 text-[15px] sm:grid-cols-2">{rs.ingredients.map((x, j) => <li key={j}>{x}</li>)}</ul>
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Method</h3>
            <p className="text-[15px] leading-relaxed">{rs.method}</p>
          </section>
          {makeAhead[r.name] && <section className="space-y-2">
            <h3 className="text-sm font-semibold">Make ahead</h3>
            <p className="text-[15px] leading-relaxed">{render(makeAhead[r.name], people)}</p>
          </section>}
          <Source recipe={r} source={sources[modal]} people={people} />
          <div className="no-print">{printButton('Print recipe')}</div>
        </> : <>
          <div className="space-y-2 pr-10">
            <DialogTitle className="text-xl font-semibold tracking-tight">Settings</DialogTitle>
            <DialogDescription>Saved in this browser only. Nothing syncs across devices.</DialogDescription>
          </div>
          <section className="space-y-2.5">
            <h3 className="text-sm font-medium">People</h3>
            <People value={people} change={setPeople} />
            <p className="text-sm text-muted-foreground">Shopping, prep and recipes scale to this number. Each count keeps its own shopping and prep checks.</p>
          </section>
          <section className="space-y-2.5">
            <Label htmlFor="start-date">Start Monday</Label>
            <Input id="start-date" type="date" className="w-full sm:w-56" value={date} aria-invalid={!!dateError} aria-describedby="start-help" onChange={e => changeDate(e.target.value)} />
            {dateError && <p role="alert" className="text-sm font-medium text-destructive">{dateError}</p>}
            <p id="start-help" className="text-sm text-muted-foreground">Opens the plan to today each visit. Leave blank to browse by day number.</p>
          </section>
          <section className="space-y-2.5">
            <h3 className="text-sm font-medium" id="theme-label">Theme</h3>
            <div role="group" aria-labelledby="theme-label" className="inline-flex rounded-lg bg-secondary p-1">
              {[['light', 'Light', Sun], ['dark', 'Dark', Moon], [null, 'System', Settings2]].map(([value, label, Icon]) =>
                <button key={label} aria-pressed={theme === value} onClick={() => setTheme(value)}
                  className={cn('flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/60 sm:h-8', theme === value && 'bg-background text-foreground')}>
                  <Icon className="size-4" aria-hidden="true" />{label}
                </button>)}
            </div>
          </section>
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-between">
            <Button variant="ghost" size="touch" className="text-destructive hover:text-destructive" onClick={() => { if (confirm('Clear all checks and the start date in this browser?')) { setChecks({}); setDate(''); choose(0); go(0); close() } }}>Reset all progress</Button>
            <Button size="touch" onClick={close}>Done</Button>
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </>
}

// Card image. Recipes with a matching model show its still render; others show
// a neutral utensils icon rather than a picture of a dish they aren't.
const BASE = import.meta.env.BASE_URL
function Thumb({recipe}) {
  const model = modelFor(recipe)
  const [failed, setFailed] = useState(false)
  const tile = 'grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-background group-hover:bg-card sm:size-24'
  if (model?.poster && !failed) return <span className={tile}>
    <img src={BASE + 'models/posters/' + model.poster} alt="" width="96" height="96" loading="lazy" decoding="async" onError={() => setFailed(true)} className="size-full object-contain" />
  </span>
  return <span className={cn(tile, 'text-muted-foreground')} aria-hidden="true"><UtensilsCrossed className="size-6" /></span>
}

function Source({recipe, source, people}) {
  if (source.kind === 'none' || !recipe.link) return <p className="text-sm text-muted-foreground">No published source found.</p>
  return <section className="space-y-1.5 rounded-xl bg-card p-4 text-sm">
    <h3 className="font-semibold">Source</h3>
    <a className="inline-flex items-center gap-1 font-medium underline" href={recipe.link} target="_blank" rel="noreferrer">
      {source.title} on Medical Medium<ArrowUpRight className="size-4" aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span>
    </a>
    <p className="text-muted-foreground">{sourceLabel[source.kind]} {source.note}</p>
    {people !== BASE_PEOPLE && <p>Amounts for {peopleLabel(people)} are scaled by this app. The publisher has not reviewed them.</p>}
    <p className="text-[13px] text-muted-foreground">Credited for the recipe only, not as health advice.</p>
  </section>
}

createRoot(document.getElementById('root')).render(<App />)

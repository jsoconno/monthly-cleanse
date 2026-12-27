// Browser persistence. The key and the original fields (checks, date, day)
// are unchanged from the first release, so stored progress carries over.
// Newer fields are optional and validated on read.
import {BASE_PEOPLE, MIN_PEOPLE, MAX_PEOPLE} from './scale.js'

export const STORAGE_KEY = 'monthly-cleanse:v1'

const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : undefined)

export function normalize(raw) {
  const s = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const checks = s.checks && typeof s.checks === 'object' && !Array.isArray(s.checks) ? s.checks : {}
  return {
    checks,
    date: typeof s.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : '',
    day: int(s.day, 0, 27) ?? 0,
    people: int(s.people, MIN_PEOPLE, MAX_PEOPLE) ?? BASE_PEOPLE,
    theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : null,
    tab: int(s.tab, 0, 3) ?? 0,
    trip: int(s.trip, 0, 2),
    prep: int(s.prep, 0, 1),
  }
}

export function load(store) {
  try { return normalize(JSON.parse(store.getItem(STORAGE_KEY))) } catch { return normalize(null) }
}

// Returns false when storage is unavailable (private mode, quota, blocked).
export function save(store, state) {
  try {
    let previous = {}
    try { previous = JSON.parse(store.getItem(STORAGE_KEY)) || {} } catch {}
    // Keep unknown fields so a newer or older version's data is not lost.
    store.setItem(STORAGE_KEY, JSON.stringify({...previous, ...state}))
    return true
  } catch { return false }
}

// Checklist keys. Two people keep the original keys, so existing progress
// shows as before. Other counts get their own keys, because ticking "46 bananas"
// does not mean 69 are in the kitchen.
export const checkKey = (prefix, original, people) => prefix + original + (people === BASE_PEOPLE ? '' : '@' + people)

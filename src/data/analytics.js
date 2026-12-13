// Dummy analytics for the client demo: two branches, their cameras,
// and 31 days of hourly checks. Deterministic, so numbers stay the same on reload.

export const BRANCHES = [
  { id: 'makkah', name: 'Makkah', cameras: ['Prep line', 'Grill station', 'Cold kitchen', 'Bakery'] },
  { id: 'madinah', name: 'Madinah', cameras: ['Prep line', 'Fryer', 'Salad bar'] },
]

export const PERIODS = [
  { id: 'today', label: 'Today', days: [0], prev: [1] },
  { id: 'yesterday', label: 'Yesterday', days: [1], prev: [2] },
  { id: '7d', label: 'Last 7 days', days: range(0, 7), prev: range(7, 14) },
  { id: 'month', label: 'This month', days: range(0, 30), prev: range(30, 31) },
]

export const GEAR = [
  { id: 'glove', name: 'Gloves', color: '#257de0' },
  { id: 'mask', name: 'Masks', color: '#f47230' },
  { id: 'hair', name: 'Hair covers', color: '#00b894' },
]

const HOURS = range(6, 24) // kitchens open 6:00 to midnight
const NOW_HOUR = 13 // "today" so far, for the demo

function range(a, b) { return Array.from({ length: b - a }, (_, i) => a + i) }
function rng(seed) { let s = seed % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

// how sloppy each camera tends to be, per gear
const BIAS = {
  'makkah|Prep line': { glove: 1.6, mask: 1.0, hair: 0.8 },
  'makkah|Grill station': { glove: 0.9, mask: 1.4, hair: 1.5 },
  'makkah|Cold kitchen': { glove: 0.7, mask: 0.8, hair: 0.7 },
  'makkah|Bakery': { glove: 0.8, mask: 1.7, hair: 0.9 },
  'madinah|Prep line': { glove: 1.2, mask: 0.7, hair: 0.6 },
  'madinah|Fryer': { glove: 0.6, mask: 1.1, hair: 1.8 },
  'madinah|Salad bar': { glove: 1.4, mask: 0.6, hair: 0.5 },
}
const BASE = { glove: 0.06, mask: 0.08, hair: 0.04 } // share of minutes out of compliance

// rows: { branch, camera, day, hour, observed (person-minutes), miss: {glove,mask,hair} }
export const ROWS = (() => {
  const out = []
  let seed = 7
  for (const b of BRANCHES) {
    for (const cam of b.cameras) {
      const r = rng((seed += 101))
      const bias = BIAS[b.id + '|' + cam]
      for (let day = 0; day <= 31; day++) {
        // the last week has been improving a little
        const trend = 1 + Math.min(day, 14) * 0.025
        for (const hour of HOURS) {
          if (day === 0 && hour > NOW_HOUR) continue
          const rush = hour >= 12 && hour <= 14 ? 1.7 : hour >= 19 && hour <= 21 ? 1.5 : 1
          const people = Math.max(1, Math.round((2 + r() * 2) * (rush > 1 ? 1.3 : 1)))
          const observed = people * 60
          const miss = {}
          for (const g of ['glove', 'mask', 'hair']) {
            miss[g] = Math.round(observed * BASE[g] * bias[g] * rush * trend * (0.5 + r()))
          }
          out.push({ branch: b.id, camera: cam, day, hour, observed, miss })
        }
      }
    }
  }
  return out
})()

const pct = (miss, obs) => (obs ? Math.max(0, Math.min(100, 100 - (miss / obs) * 100)) : 100)

// minutes out of compliance turn into events: one problem per ~12 minutes
function events(miss) {
  return {
    noGlove: Math.round(miss.glove / 12),
    maskWrong: Math.round((miss.mask * 0.65) / 12),
    noMask: Math.round((miss.mask * 0.35) / 12),
    noHairnet: Math.round(miss.hair / 12),
  }
}

export function summarize(rows) {
  const obs = rows.reduce((s, r) => s + r.observed, 0)
  const m = { glove: 0, mask: 0, hair: 0 }
  rows.forEach((r) => { m.glove += r.miss.glove; m.mask += r.miss.mask; m.hair += r.miss.hair })
  const ev = events(m)
  return {
    observed: obs,
    staffHours: Math.round(obs / 60),
    overall: pct(m.glove + m.mask + m.hair, obs * 3),
    gear: { glove: pct(m.glove, obs), mask: pct(m.mask, obs), hair: pct(m.hair, obs) },
    byType: ev,
    problems: Object.values(ev).reduce((a, b) => a + b, 0),
  }
}

export function filterRows({ branch, camera, days }) {
  const set = new Set(days)
  return ROWS.filter((r) => set.has(r.day) && (branch === 'all' || r.branch === branch) && (camera === 'all' || r.camera === camera))
}

// trend points: by hour for a single day, by day otherwise (oldest first)
export function trend({ branch, camera, period }) {
  const p = PERIODS.find((x) => x.id === period)
  const rows = filterRows({ branch, camera, days: p.days })
  const byHour = p.days.length === 1
  const keys = byHour ? HOURS.filter((h) => !(p.days[0] === 0 && h > NOW_HOUR)) : [...p.days].reverse()
  return keys.map((k) => {
    const rs = rows.filter((r) => (byHour ? r.hour === k : r.day === k))
    const s = summarize(rs)
    return { key: k, label: byHour ? `${String(k).padStart(2, '0')}:00` : dayLabel(k), ...s.gear, problems: s.problems }
  })
}

export function byHourOfDay(rows) {
  return HOURS.map((h) => ({ hour: h, problems: summarize(rows.filter((r) => r.hour === h)).problems }))
}

export function dayLabel(d) {
  const t = new Date(2026, 11, 13) // demo "today"
  t.setDate(t.getDate() - d)
  return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

// recent alerts for the alert list (newest first)
const TYPES = ['noGlove', 'noGlove', 'maskWrong', 'maskWrong', 'noHairnet', 'noMask']
export const SEED_ALERTS = (() => {
  const r = rng(4242)
  const list = []
  let minutes = 2
  for (let i = 0; i < 24; i++) {
    const b = BRANCHES[Math.floor(r() * 2)]
    const cam = b.cameras[Math.floor(r() * b.cameras.length)]
    const t = new Date(2026, 11, 13, 13, 0, 0)
    t.setMinutes(t.getMinutes() - minutes)
    minutes += 3 + Math.floor(r() * 14)
    list.push({
      id: 'a' + i, branch: b.id, camera: cam, type: TYPES[Math.floor(r() * TYPES.length)],
      person: 'P' + (1 + Math.floor(r() * 4)), held: 3 + Math.floor(r() * 9), conf: 70 + Math.floor(r() * 28),
      time: t, videoId: 'v1', at: 9 + Math.floor(r() * 15), acked: i > 6 && r() > 0.5,
    })
  }
  return list
})()

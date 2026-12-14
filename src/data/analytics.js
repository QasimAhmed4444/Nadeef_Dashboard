// Dummy analytics for the client demo: cities > branches > cameras,
// 60 days of hourly checks. Deterministic, so numbers stay the same on reload.

// Real Karak Express branches (karakexpress.com/locations); cameras are placeholders for now.
export const CITIES = [
  {
    id: 'madinah', name: 'Madinah',
    branches: [
      { id: 'md-taiba', name: 'Taiba Center', cameras: 5 },
      { id: 'md-taqwa', name: 'Dar Al Taqwa', cameras: 5 },
      { id: 'md-rowdah', name: 'Rowdah', cameras: 5 },
      { id: 'md-ghamama', name: 'Ghamama', cameras: 5 },
      { id: 'md-badaah', name: "Bada'ah", cameras: 5 },
    ],
  },
  {
    id: 'makkah', name: 'Makkah',
    branches: [
      { id: 'mk-hira', name: 'Hira Cultural', cameras: 5 },
      { id: 'mk-noor', name: 'Jabal An Noor', cameras: 5 },
    ],
  },
]
export const BRANCHES = CITIES.flatMap((c) => c.branches.map((b) => ({ ...b, city: c.id, cityName: c.name })))
export const cameraNames = (branch) => Array.from({ length: branch.cameras }, (_, i) => `Camera ${i + 1}`)

export const PERIODS = [
  { id: 'today', label: 'Today', days: [0], prev: [1] },
  { id: 'yesterday', label: 'Yesterday', days: [1], prev: [2] },
  { id: '7d', label: 'Last 7 days', days: range(0, 7), prev: range(7, 14) },
  { id: 'month', label: 'This month', days: range(0, 30), prev: range(30, 60) },
]

export const GEAR = [
  { id: 'glove', name: 'Gloves', color: '#257de0' },
  { id: 'mask', name: 'Masks', color: '#f47230' },
  { id: 'hair', name: 'Hair covers', color: '#00b894' },
]

export const HOURS = range(6, 24)
export const NOW_HOUR = 13

function range(a, b) { return Array.from({ length: b - a }, (_, i) => a + i) }
function rng(seed) { let s = seed % 2147483647; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

const BASE = { glove: 0.06, mask: 0.08, hair: 0.04 }

export const ROWS = (() => {
  const out = []
  let seed = 11
  for (const b of BRANCHES) {
    for (const cam of cameraNames(b)) {
      const r = rng((seed += 131))
      const bias = { glove: 0.5 + r() * 1.3, mask: 0.5 + r() * 1.3, hair: 0.4 + r() * 1.3 }
      for (let day = 0; day < 60; day++) {
        const trend = 1 + Math.min(day, 14) * 0.025
        for (const hour of HOURS) {
          if (day === 0 && hour > NOW_HOUR) continue
          const rush = hour >= 12 && hour <= 14 ? 1.7 : hour >= 19 && hour <= 21 ? 1.5 : 1
          const people = Math.max(1, Math.round((2 + r() * 2) * (rush > 1 ? 1.3 : 1)))
          const observed = people * 60
          const miss = {}
          for (const g of ['glove', 'mask', 'hair']) miss[g] = Math.round(observed * BASE[g] * bias[g] * rush * trend * (0.5 + r()))
          out.push({ city: b.city, branch: b.id, camera: cam, day, hour, observed, miss })
        }
      }
    }
  }
  return out
})()

const pct = (miss, obs) => (obs ? Math.max(0, Math.min(100, 100 - (miss / obs) * 100)) : 100)
function events(miss) {
  return {
    noGlove: Math.round(miss.glove / 1000),
    maskWrong: Math.round((miss.mask * 0.65) / 1000),
    noMask: Math.round((miss.mask * 0.35) / 1000),
    noHairnet: Math.round(miss.hair / 1000),
  }
}

export function summarize(rows) {
  const obs = rows.reduce((s, r) => s + r.observed, 0)
  const m = { glove: 0, mask: 0, hair: 0 }
  rows.forEach((r) => { m.glove += r.miss.glove; m.mask += r.miss.mask; m.hair += r.miss.hair })
  const ev = events(m)
  return {
    overall: pct(m.glove + m.mask + m.hair, obs * 3),
    gear: { glove: pct(m.glove, obs), mask: pct(m.mask, obs), hair: pct(m.hair, obs) },
    byType: ev,
    problems: Object.values(ev).reduce((a, b) => a + b, 0),
  }
}

// f = { city, branch, camera } where each is an id/name or 'all'
export function filterRows(f, days) {
  const set = new Set(days)
  return ROWS.filter((r) => set.has(r.day) && (f.city === 'all' || r.city === f.city) && (f.branch === 'all' || r.branch === f.branch) && (f.camera === 'all' || r.camera === f.camera))
}

export function trend(f, period) {
  const p = PERIODS.find((x) => x.id === period)
  const rows = filterRows(f, p.days)
  const byHour = p.days.length === 1
  const keys = byHour ? HOURS.filter((h) => !(p.days[0] === 0 && h > NOW_HOUR)) : [...p.days].reverse()
  return keys.map((k) => {
    const s = summarize(rows.filter((r) => (byHour ? r.hour === k : r.day === k)))
    return { key: k, label: byHour ? `${String(k).padStart(2, '0')}:00` : dayLabel(k), overall: s.overall, ...s.gear, problems: s.problems }
  })
}

export function byHourOfDay(rows, period) {
  return HOURS.filter((h) => period !== 'today' || h <= NOW_HOUR).map((h) => ({ hour: h, label: `${h}:00`, problems: summarize(rows.filter((r) => r.hour === h)).problems }))
}

export function dayLabel(d) {
  const t = new Date(2026, 11, 13)
  t.setDate(t.getDate() - d)
  return t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

const TYPES = ['noGlove', 'noGlove', 'maskWrong', 'maskWrong', 'noHairnet', 'noMask']
export const SEED_ALERTS = (() => {
  const r = rng(4242)
  const list = []
  let minutes = 2
  for (let i = 0; i < 30; i++) {
    const b = BRANCHES[Math.floor(r() * BRANCHES.length)]
    const cams = cameraNames(b)
    list.push({
      id: 'a' + i, city: b.city, branch: b.id, camera: cams[Math.floor(r() * cams.length)],
      type: TYPES[Math.floor(r() * TYPES.length)], person: 'P' + (1 + Math.floor(r() * 4)),
      conf: 70 + Math.floor(r() * 28), minutesAgo: minutes, videoId: 'v1', at: 9 + Math.floor(r() * 15), acked: i > 6 && r() > 0.5,
    })
    minutes += 3 + Math.floor(r() * 14)
  }
  return list
})()

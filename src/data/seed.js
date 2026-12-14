// Dummy data for the Nadeef dashboard. Replace with real API calls later.

export const LABELS = {
  cap: { name: 'Cap', color: '#CA8A04', kind: 'good' },
  chefHat: { name: 'Chef hat', color: '#9CA3AF', kind: 'good' },
  glove: { name: 'Glove', color: '#16A34A', kind: 'good' },
  hairnet: { name: 'Hairnet', color: '#0D9488', kind: 'good' },
  mask: { name: 'Mask', color: '#2563EB', kind: 'good' },
  maskWrong: { name: 'Mask worn wrongly', color: '#D97706', kind: 'bad', text: '#94560A', bg: '#FEF3E2' },
  noGlove: { name: 'No glove', color: '#EA580C', kind: 'bad', text: '#B4410A', bg: '#FEF0E7' },
  noHairnet: { name: 'No hairnet', color: '#DB2777', kind: 'bad', text: '#A8175A', bg: '#FCE8F1' },
  noMask: { name: 'No mask', color: '#DC2626', kind: 'bad', text: '#B42318', bg: '#FDECEC' },
  unsure: { name: 'Hairnet (unsure)', color: '#8B5CF6', kind: 'unsure', text: '#5B3FC4', bg: '#EFE9FE' },
}

export const PROBLEM_TYPES = ['noGlove', 'maskWrong', 'noHairnet', 'noMask']

export const SAMPLE_VIDEO = './videos/karak-cooking.mp4'
export const VIEW_VIDEO = { cooking: './videos/karak-cooking.mp4', coldprep: './videos/karak-coldprep.mp4', wide: './videos/karak-wide.mp4' }

export const seedVideos = [
  { id: 'v1', view: 'cooking', name: 'VID_20261119_125818686_clip01.mp4', camera: 'Camera 1', branch: 'Taiba Center', uploaded: 'Today, 11:49 AM', daysAgo: 0, length: '0:30', status: 'ready', src: VIEW_VIDEO.cooking },
  { id: 'v2', view: 'coldprep', name: '20261109193529750_bcb7b70076ea43b781cd84c49d847765_GN67413.mp4', camera: 'Camera 1', branch: 'Dar Al Taqwa', uploaded: 'Yesterday, 4:11 AM', daysAgo: 1, length: '0:30', status: 'ready', src: VIEW_VIDEO.coldprep },
  { id: 'v3', view: 'wide', name: 'VID_20261119_155829766_clip01.mp4', camera: 'Camera 1', branch: 'Taiba Center', uploaded: 'Dec 11, 11:30 AM', daysAgo: 3, length: '0:30', status: 'ready', src: VIEW_VIDEO.wide },
  { id: 'v4', view: 'cooking', name: 'VID_20261210_190512_grill.mp4', camera: 'Camera 2', branch: 'Rowdah', uploaded: 'Dec 12, 7:05 PM', daysAgo: 2, length: '0:30', status: 'ready', src: VIEW_VIDEO.cooking },
  { id: 'v5', view: 'coldprep', name: 'VID_20261209_132201_cold.mp4', camera: 'Camera 3', branch: 'Hira Cultural', uploaded: 'Dec 5, 1:22 PM', daysAgo: 9, length: '0:30', status: 'ready', src: VIEW_VIDEO.coldprep },
  { id: 'v6', view: 'wide', name: 'VID_20261208_101544_pastry.mp4', camera: 'Camera 4', branch: 'Ghamama', uploaded: 'Nov 21, 10:15 AM', daysAgo: 23, length: '0:30', status: 'ready', src: VIEW_VIDEO.wide },
  { id: 'v7', view: 'cooking', name: 'VID_20261212_131004_clip02.mp4', camera: 'Camera 1', branch: 'Taiba Center', uploaded: 'Today, 1:12 AM', daysAgo: 0, length: '0:30', status: 'processing', progress: 64, src: VIEW_VIDEO.cooking },
  { id: 'v8', view: 'coldprep', name: 'VID_20261211_092211_clip01.mov', camera: 'Camera 1', branch: 'Taiba Center', uploaded: 'Yesterday, 9:24 AM', daysAgo: 1, length: '—', status: 'failed', src: VIEW_VIDEO.coldprep },
]

// Problems for the main sample video (v1): times line up with the boxes drawn in the player.
const handProblems = [
  { videoId: 'v1', start: 9, end: 13, type: 'noGlove', person: 'P2', conf: 81, status: 'New' },
  { videoId: 'v1', start: 14, end: 18, type: 'maskWrong', person: 'P1', conf: 74, status: 'New' },
  { videoId: 'v1', start: 21, end: 24, type: 'noGlove', person: 'P2', conf: 77, status: 'Confirmed' },
  { videoId: 'v2', start: 4, end: 8, type: 'noHairnet', person: 'P1', conf: 68, status: 'New' },
  { videoId: 'v2', start: 15, end: 19, type: 'noMask', person: 'P1', conf: 88, status: 'Confirmed' },
  { videoId: 'v3', start: 2, end: 7, type: 'noGlove', person: 'P2', conf: 92, status: 'Confirmed' },
  { videoId: 'v3', start: 18, end: 21, type: 'noHairnet', person: 'P2', conf: 61, status: 'Dismissed' },
  { videoId: 'v3', start: 25, end: 29, type: 'maskWrong', person: 'P1', conf: 70, status: 'New' },
]

// Deterministic extra problems so the totals look like a real week.
function rng(seed) {
  let s = seed
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280)
}
const r = rng(42)
const weighted = ['noGlove', 'noGlove', 'noGlove', 'maskWrong', 'maskWrong', 'noHairnet', 'noHairnet', 'noMask']
const extraVideos = ['v2', 'v3', 'v4', 'v4', 'v5', 'v6']
const extra = Array.from({ length: 34 }, () => {
  const start = Math.floor(r() * 25)
  return {
    videoId: extraVideos[Math.floor(r() * extraVideos.length)],
    start,
    end: start + 3 + Math.floor(r() * 3),
    type: weighted[Math.floor(r() * weighted.length)],
    person: 'P' + (1 + Math.floor(r() * 2)),
    conf: 60 + Math.floor(r() * 35),
    status: ['New', 'New', 'Confirmed', 'Dismissed'][Math.floor(r() * 4)],
  }
})

export const seedProblems = [...handProblems, ...extra].map((p, i) => ({ id: 'p' + (i + 1), ...p }))

export const seedReview = [
  { id: 'r1', videoId: 'v1', who: 'P2', guess: 'Hairnet (unsure)', conf: 52, at: 26 },
  { id: 'r2', videoId: 'v1', who: 'P2', guess: 'No glove', conf: 58, at: 11 },
  { id: 'r3', videoId: 'v1', who: 'P1', guess: 'Mask worn wrongly', conf: 55, at: 15 },
  { id: 'r4', videoId: 'v2', who: 'P1', guess: 'No hairnet', conf: 49, at: 6 },
  { id: 'r5', videoId: 'v2', who: 'P1', guess: 'No mask', conf: 57, at: 17 },
  { id: 'r6', videoId: 'v3', who: 'P2', guess: 'Hairnet (unsure)', conf: 50, at: 20 },
  { id: 'r7', videoId: 'v4', who: 'P1', guess: 'Glove', conf: 54, at: 5 },
]

export const seedAccuracy = {
  'rfdetr-small@9d87afcf9620': [
    ['cap', 40, 38, 1], ['chefHat', 22, 20, 0], ['glove', 64, 60, 2], ['hairnet', 35, 29, 4], ['mask', 48, 44, 2],
    ['maskWrong', 18, 9, 5], ['noGlove', 30, 26, 3], ['noHairnet', 14, 7, 6], ['noMask', 12, 6, 4],
  ],
  'rfdetr-small@1a2b3c4d5e6f': [
    ['cap', 30, 27, 2], ['chefHat', 18, 15, 1], ['glove', 50, 44, 3], ['hairnet', 28, 21, 5], ['mask', 40, 34, 3],
    ['maskWrong', 15, 6, 6], ['noGlove', 25, 19, 4], ['noHairnet', 10, 4, 6], ['noMask', 9, 4, 4],
  ],
}

export const seedCompanies = [
  {
    id: 'c1', name: 'Karak (test)',
    branches: [{ name: 'Taiba Center', cameras: [
      { name: 'Camera 1', area: 'Prep table' }, { name: 'Camera 2', area: 'Grill' },
      { name: 'Camera 3', area: 'Cold kitchen' }, { name: 'Camera 4', area: 'Pastry' },
    ] }],
    users: [{ email: 'manager@karak.test', role: 'Manager', status: 'Invited' }],
  },
  { id: 'c2', name: 'ventures supply', branches: [], users: [] },
]

export const seedAdmins = [
  { email: 'admin@nadeef.test', status: 'Active', you: true },
  { email: 'ops@vertexa.example', name: 'Sara Malik', status: 'Active' },
]

export const DEMO_LOGIN = { email: 'admin@nadeef.test', password: 'nadeef123' }

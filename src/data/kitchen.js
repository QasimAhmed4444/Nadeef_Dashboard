// The Karak kitchen photo (828 x 766) and the people in it.
// Live feeds, recordings and thumbnails all read from here.
export const IMG = { src: './live/kitchen.jpg', w: 828, h: 766 }

export const PEOPLE = [
  { id: 'A', body: [26, 220, 104, 150], head: [70, 238, 17], hands: [[44, 312]] },
  { id: 'B', body: [6, 410, 146, 300], head: [62, 434, 27], hands: [[24, 535]] },
  { id: 'C', body: [333, 290, 112, 168], head: [378, 310, 21], hands: [[346, 396]] },
  { id: 'D', body: [416, 160, 86, 212], head: [463, 176, 16], hands: [[486, 236]] },
  { id: 'E', body: [513, 230, 98, 224], head: [556, 247, 16], hands: [[596, 326]] },
  { id: 'F', body: [333, 463, 190, 300], head: [428, 492, 34], hands: [[466, 612], [496, 650]] },
  { id: 'G', body: [700, 416, 128, 226], head: [774, 440, 29], hands: [[812, 536]] },
]

// Camera views (x, y, w, h), all 16:9.
export const VIEWS = {
  wide: { area: 'Prep line', box: [0, 150, 828, 466] },
  coldprep: { area: 'Cold prep', box: [0, 190, 470, 264] },
  cooking: { area: 'Cooking line', box: [380, 130, 448, 252] },
  front: { area: 'Front prep', box: [250, 440, 480, 270] },
  pass: { area: 'Pass counter', box: [100, 250, 600, 338] },
  grill: { area: 'Grill station', box: [228, 160, 600, 338] },
}
export const VIEW_ORDER = ['wide', 'coldprep', 'cooking', 'front', 'grill', 'pass']

export function peopleIn(box) {
  const [x, y, w, h] = box
  return PEOPLE.filter((p) => p.head[0] > x + 6 && p.head[0] < x + w - 6 && p.head[1] > y + 6 && p.head[1] < y + h - 6)
}

export function gearBoxes(p) {
  const [hx, hy, r] = p.head
  return {
    hair: [hx - r * 0.95, hy - r * 1.2, r * 1.9, r * 0.95],
    mask: [hx - r * 0.7, hy + r * 0.3, r * 1.4, r * 0.8],
    glove: p.hands.map(([x, y]) => [x - r * 0.75, y - r * 0.6, r * 1.5, r * 1.2]),
  }
}

export const flipX = (b, mirror) => (mirror ? [IMG.w - b[0] - b[2], b[1], b[2], b[3]] : b)

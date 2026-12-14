// Puts the photo, logo and sample video into dist-single/index.html
// so the whole app is one file you can double-click.
import { readFileSync, writeFileSync } from 'node:fs'

const file = 'dist-single/index.html'
let html = readFileSync(file, 'utf8')
const media = [
  ['./kitchen-cctv.jpg', 'image/jpeg'],
  ['./client-logo.png', 'image/png'],
  ['./vertexa-logo.png', 'image/png'],
  ['./videos/karak-cooking.mp4', 'video/mp4'],
  ['./videos/karak-coldprep.mp4', 'video/mp4'],
  ['./videos/karak-wide.mp4', 'video/mp4'],
  ['./live/kitchen.jpg', 'image/jpeg'],
]
for (const [path, mime] of media) {
  const data = readFileSync('public/' + path.slice(2)).toString('base64')
  html = html.split(path).join(`data:${mime};base64,${data}`)
}
writeFileSync(file, html)
console.log('One-file app ready: dist-single/index.html')

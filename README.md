# Nadeef dashboard (frontend demo)

Kitchen hygiene dashboard: CCTV clips are checked for gloves, masks and hair covers, and managers see the problems.
This is a **clickable frontend** that runs on dummy data, with no backend yet.

## Run on localhost

You need Node.js 18 or newer.

```bash
git clone https://github.com/QasimAhmed4444/Nadeef_Dashboard.git
cd Nadeef_Dashboard
npm install
npm run dev
```

Open **http://localhost:5173**. The app always starts on the login page.

To show a client logo in the yellow login panel, add `public/client-logo.png`.

## One file, no install

```bash
npm run build:single
```

This makes `dist-single/index.html`: the whole app in one file. Double-click it to open it in a browser.

## Demo login

| Email | Password |
|---|---|
| admin@nadeef.test | nadeef123 |

The login page also has a "Fill it in for me" button.

## Pages

| Page | Route | What works |
|---|---|---|
| Sign in | `/login` | Kitchen CCTV photo, feature tiles, dummy login, error message, sign out from the sidebar |
| Overview | `/` | Today / 7 / 30 day switch, camera filter, KPIs, bars that open Problems, quick review |
| Videos | `/videos` | Search, camera filter, status tabs, delete (with confirm), retry failed, live "processing" progress |
| Watch video | `#/videos/:id` | Real playable video, boxes that follow the people, problem list that jumps to the moment, timeline seek, speed, layer toggles, confirm / dismiss, mark a box wrong, draw a missed box, CSV report |
| Problems | `/problems` | Type chips, date / camera / status filters, status change per row, pagination, CSV export |
| Review queue | `/review` | Pick the right label per box, progress bar, "All caught up" screen |
| Accuracy | `/accuracy` | Model switch, sort by weakest, per-label bars |
| Admin | `/admin` | Add company, add / edit camera, invite / remove user, add / disable administrator, reset password |
| Upload | `/videos/upload` | Drag and drop or choose a file (or the sample video), then it shows up in Videos as processing |

## Where things live

- `src/data/seed.js`: all the dummy data (videos, problems, review queue, accuracy, companies). Swap these for API calls later.
- `src/data/store.jsx`: app state and actions (login, delete video, change status…).
- `src/pages/`: one file per page.
- `public/videos/sample-kitchen.mp4`: a made-up 30-second sample clip used by every video.

Colours follow the app's rule: gear worn correctly in cool colours, problems in warm colours, unsure in purple.

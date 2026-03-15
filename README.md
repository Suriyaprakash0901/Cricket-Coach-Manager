# Cricket Coach Manager 🏏

React + Vite + sql.js app for managing cricket squad, matches, playing XI, stats & fantasy points.

![Cricket Coach Manager](https://via.placeholder.com/1200x600/0f1f0f/ffd700?text=Cricket+Coach+Manager)

## Features
- **Squad Management**: Add/edit players (role, styles, jersey)
- **Match Planning**: Create matches, select Playing XI (recommendations)
- **Stats Entry**: Batting/bowling stats per match w/ validation
- **Dashboards**: 5-tab analytics (career, vs opp, date/homeaway/pos filters, sortable, CSV export)
- **Fantasy Points**: Auto-calculated (batting SR/bonuses, bowling econ)
- **DB**: Browser SQLite (sql.js) → localStorage persist → .db export
- **Theme**: Dark cricket (gold/green/pitch)

## Quick Start (Local)

```bash
npm install
npm run dev
```
Open http://localhost:5173

## Deploy to Netlify (Free)
1. Push to GitHub repo
2. [netlify.com](https://netlify.com) → New site from Git → Connect repo
3. Build settings:
   - Build command: `npm run build`
   - Publish dir: `dist`
4. Deploy! SPA routing works (netlify.toml redirects)

## Database Transfer (GitHub/Netlify)
1. **Export**: Navbar → '💾 Export DB' → `cricket_coach.db`
2. **GitHub**: Upload .db to repo (gitignore optional)
3. **Deploy**: DB loads from localStorage on first visit (or import .db manually)
4. **Share**: Others download .db, open app → auto-import? Use browser devtools localStorage set.

## Sample Data
1. Squad → Add players
2. Matches → New → Select XI → Enter Stats
3. Dashboards → Filter/export

## Scripts
- `npm run dev`: Vite dev server
- `npm run build`: Production build (dist/)
- `npm run lint`: ESLint

## Tech Stack
- React 19 + Vite 5
- Tailwind CSS (custom cricket theme)
- sql.js (SQLite WASM)
- React Router SPA

## License
MIT

# geographyschool

React + TypeScript + Vite web app. Global rules live in `~/.agents/AGENTS.md`.

## Map
- `src/`: application source; `src/kit/map.ts` is the map kit for other sites.
- `public/`: static assets and data; `public/_headers` sets caching and CORS on Cloudflare Pages.
- `scripts/`: rebuild the data in `public/data`.
- `tests/`: test suite.
- `docs/map-kit.md`: the map kit guide.
- `PROJECT_OVERVIEW.md`: project architecture notes.

## Commands
- Dev server: `npm run dev`
- Tests: `npm test`
- Typecheck and build (site to `dist/`, kit to `dist/kit/`): `npm run build`
- Lint: `npm run lint`

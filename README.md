# Geography School

An interactive world map for geography teachers. It runs in the browser, needs no account or API key, and is
hosted for free on Cloudflare Pages.

- Three maps: political (light, made for outline and border work), satellite, and topographic (OpenTopoMap,
  with official national maps where they exist, cut at their borders).
- Globe or flat view, 3D relief and buildings, a latitude/longitude grid, borders and labels on or off, and the
  first-level regions of any country.
- Place search that works offline: countries, capitals, cities, and villages worldwide, in English, Bulgarian and
  Italian names. Streets and districts come from an online geocoder.
- A ruler (great-circle distance) and markers with a photo of the spot.
- English, Bulgarian and Italian interface.

## Map kit

The same map, without the teaching tools, for other people's sites: one script, `/kit/map.js`, built with the
site. See [docs/map-kit.md](docs/map-kit.md).

## Develop

```sh
npm install
npm run dev      # dev server
npm test         # unit tests (node --test)
npm run lint
npm run build    # typecheck, then the site into dist/ and the map kit into dist/kit/
```

Cloudflare Pages builds `npm run build` and serves `dist/`. Response headers (caching, CORS for the kit) are in
[public/_headers](public/_headers).

## Data

Everything the map needs that can be hosted here is in `public/`, built by the scripts in `scripts/`:

| Data | Built by | From |
| ---- | -------- | ---- |
| `data/omt/` low-zoom vector tiles (z0-z4) | `buildOverviewTiles.mjs` | OpenFreeMap (OpenStreetMap) |
| `data/countries.json` and country tints | `buildCountries.sh` | Natural Earth |
| `data/admin1/` country regions | `buildAdmin1.mjs` | geoBoundaries |
| `data/topo-masks/` national map borders | `buildTopoMasks.mjs` | geoBoundaries |
| `data/cities/`, `data/villages/` search places | `processGeoNames.cjs`, `processAllCountries.cjs`, `buildVillages.mjs`, `compactPlaces.cjs` | GeoNames |
| `fonts/glyphs/` map label fonts | | OpenFreeMap (Noto Sans) |

Map tiles above zoom 4, imagery and elevation come live from their providers. Their credits show in the map's
corner.

## Licences of the sources

- OpenStreetMap data (ODbL) via OpenFreeMap; GeoNames (CC BY 4.0); Natural Earth (public domain); geoBoundaries
  (per country).
- Satellite: EOxCloudless (CC BY-NC-SA, non-commercial) and Esri World Imagery (Esri's terms).
- Topographic: OpenTopoMap (CC BY-SA) and the national mapping agencies listed in
  `src/components/Map/mapMeta.ts`; elevation from Mapterhorn; 3D buildings from Overture Maps.

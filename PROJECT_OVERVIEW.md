# Geography School: how it is built

React 19 + TypeScript + Vite 8, MapLibre GL JS 6 for the map, FlexSearch for place search, framer-motion for UI
animation. No server: a static site on Cloudflare Pages.

## Layout

```
src/
  App.tsx                 app state (layer, language, overlays, tool); fetches the map chunk from the start
  components/Map/
    MapContainer.tsx      React shell around the map controller
    mapController.ts      owns the MapLibre map: basemaps, overlays, 3D, globe, ruler, markers, camera
    mapStyleDef.ts        the one MapLibre style holding all three basemaps; switching fades layers, not styles
    mapMeta.ts            style ids, credits, the national topographic maps
    omtProtocol.ts        omt:// vector tiles: z0-z4 from public/data/omt, z5+ live from OpenFreeMap
    satProtocol.ts        sat:// satellite tiles, demProtocol.ts dem:// elevation tiles
    topoClip.ts           topoclip:// national topographic maps cut at their borders (masks in topoMasks.ts)
    pmtilesProtocol.ts    Overture 3D buildings (PMTiles), loaded the first time 3D is on
    tileCache.ts          the in-memory tile cache and in-flight dedupe the protocols share
    prewarm.ts            starts the MapLibre worker and the first tiles while the map chunk downloads
    zoomBurst.ts          holds back optional work during fast wheel or pinch zooms
    satelliteBuildings.ts colours 3D buildings from the photo under them
    starfield.ts          the sky around the globe
  components/UI/          Overlay (all controls), TopBar, SearchBar, LayerMenu, RightStack, CoordinatesReadout
  kit/map.ts              the map kit for other sites (docs/map-kit.md)
  utils/
    searchEngine.ts       starts the search worker; searchWorker.ts holds the FlexSearch index
    site.ts               the origin the code came from, where data and fonts are fetched
    translations.ts       en / bg / it interface text
public/                   data, fonts, _headers (see README)
scripts/                  rebuild the data in public/
tests/                    node --test: style, tiles, masks, search maths, cache, geometry
```

## Decisions worth knowing

- One style for every basemap. Switching basemap changes layer visibility and opacity, so MapLibre never
  reloads the style and tiles already loaded stay.
- Custom tile protocols put every tile through one cache with in-flight dedupe, so the same tile is never
  fetched twice, and let the controller prefetch the destination of a fly-to or zoom step.
- Low zooms are served by this site (`public/data/omt`, ~20x smaller than OpenFreeMap's), which removes the
  external round trips from the first paint.
- Search builds its index in a worker from compact JSON; a country's villages load once the map is over it.
- Data and fonts are fetched from the origin the code came from (`src/utils/site.ts`), which is what lets the map
  kit run on other sites.

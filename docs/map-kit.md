# Map kit

The Geography School map as one script for your own site: our map style, the low-zoom tiles we host, tile
caching and prefetching, map labels in English, Bulgarian or Italian, a topographic map that switches to
official national maps where they exist, 3D relief and buildings, country region outlines, and offline place
search. No API key, no account, no server of your own.

In this guide `https://SITE` is the address of the Geography School site. Replace it with the real one.

## Quick start

```html
<div id="map" style="height: 500px"></div>
<script type="module">
  import { createMap } from 'https://SITE/kit/map.js';

  const kit = await createMap(document.getElementById('map'), {
    center: [23.32, 42.70], // [longitude, latitude]
    zoom: 6
  });
</script>
```

The container needs a height. `createMap` resolves once the map has loaded. Everything else (MapLibre, the
style, fonts, data, workers) loads from `https://SITE` by itself. Load it only from a `type="module"` script, or
with `import()` from your bundler's code.

## Options

| Option     | Values                                | Default                        |
| ---------- | ------------------------------------- | ------------------------------ |
| `style`    | `'political'`, `'topographic'`        | `'political'`                  |
| `language` | `'en'`, `'bg'`, `'it'` (map labels)   | `'en'`                         |
| `center`   | `[longitude, latitude]`               | over Europe, with a short zoom-in |
| `zoom`     | 1.2 to 18                             | 3 when `center` is given       |

## What `createMap` gives back

| Member                          | Does                                                                 |
| ------------------------------- | -------------------------------------------------------------------- |
| `map`                           | The [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/API/) map itself: your own layers, controls, events |
| `maplibre`                      | The MapLibre library the map runs on (version 6): `Marker`, `Popup`, `NavigationControl`, ... No need to add your own copy |
| `setStyle(style)`               | Switches between `'political'` and `'topographic'`                   |
| `setLanguage(language)`         | Label language                                                       |
| `setLabels(on)`                 | Shows or hides place labels                                          |
| `setBorders(on)`                | Shows or hides country and state borders                             |
| `showRegions(country)`          | Outlines one country's first-level regions (ISO 3166-1 alpha-3, like `'BGR'`); `null` hides them |
| `setTerrain3D(on)`              | Tilted 3D relief and buildings; drag with the right mouse button to turn and tilt |
| `flyTo(center, zoom)`           | Flies the camera there                                               |
| `search(query, onResults, limit = 8)` | Place search, see below                                        |
| `destroy()`                     | Removes the map and frees its memory                                 |

## Examples

A marker with a popup:

```js
const { Marker, Popup } = kit.maplibre;
new Marker({ color: '#e11d48' })
  .setLngLat([23.32, 42.70])
  .setPopup(new Popup().setText('Sofia'))
  .addTo(kit.map);
```

Many points are faster as a GeoJSON layer than as markers:

```js
kit.map.addSource('shops', {
  type: 'geojson',
  data: { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { name: 'Shop 1' }, geometry: { type: 'Point', coordinates: [23.32, 42.70] } }
  ] }
});
kit.map.addLayer({ id: 'shops', type: 'circle', source: 'shops',
  paint: { 'circle-radius': 7, 'circle-color': '#e11d48', 'circle-stroke-width': 2, 'circle-stroke-color': '#fff' } });
kit.map.on('click', 'shops', event => console.log(event.features[0].properties.name));
```

A search box:

```js
input.addEventListener('input', () => {
  kit.search(input.value, results => {
    list.replaceChildren(...results.map(place => {
      const item = document.createElement('li');
      item.textContent = `${place.name} (${place.type})`;
      item.onclick = () => kit.flyTo([place.lng, place.lat], place.zoom);
      return item;
    }));
  });
});
```

`onResults` can run several times for one query: first with what is already indexed, again as more places are
indexed (the villages of the country the map is over load once the map is zoomed in to 6 or more), and again
when streets and districts found online arrive. A newer search replaces the older one. Each result has `name`,
`type` (`country`, `capital`, `city`, `town`, `village`, `street`, `district`, `landmark`, ...), `lat`, `lng`,
`zoom` (a good zoom to show it), and where known `countryCode`, `population` and `context`.

React:

```jsx
function Map() {
  const ref = useRef(null);
  useEffect(() => {
    let kit, gone = false;
    import('https://SITE/kit/map.js')
      .then(({ createMap }) => createMap(ref.current, { zoom: 5, center: [15, 50] }))
      .then(made => (gone ? made.destroy() : (kit = made)));
    return () => { gone = true; kit?.destroy(); };
  }, []);
  return <div ref={ref} style={{ height: 500 }} />;
}
```

Vite and webpack may try to bundle a URL import: write it as `import(/* @vite-ignore */ url)` or
`import(/* webpackIgnore: true */ url)`.

## Credits and licences

The kit shows the credits the map sources ask for in the corner (the ⓘ button), and keeps them up to date as
the style and the national maps in view change. Keep that control on the map.

- Street map (`political`): OpenStreetMap data through [OpenFreeMap](https://openfreemap.org), free with no
  request limits, commercial use allowed.
- Topographic: [OpenTopoMap](https://opentopomap.org) (CC BY-SA) everywhere, with official national maps from
  zoom 9. Most national maps are open data (CC BY or similar). Belgium's map (NGI) is free for **non-commercial
  use only**.
- 3D relief: [Mapterhorn](https://mapterhorn.com/attribution). 3D buildings: [Overture Maps](https://overturemaps.org).
- Search: our own place data (GeoNames, Natural Earth) works offline. Streets and districts come from
  [Photon](https://photon.komoot.io), which asks for fair use and throttles heavy users.

There is no satellite view in the kit. The imagery our site uses (Esri, EOX) may not be passed on to other
apps.

## Good to know

- It is a free service run on free hosting: no uptime guarantee. If your app grows large, tell us first.
- One script URL, always the latest version: `https://SITE/kit/map.js` updates when the site does.
- First load is about 355 KB of JavaScript and CSS plus ~155 KB for the MapLibre worker (~510 KB gzip total) plus map data; the browser caches it.
- If your site sets a Content Security Policy, allow `https://SITE` in `script-src`, `style-src` and
  `connect-src`, the map sources above in `connect-src` and `img-src`, and `blob:` in `worker-src`.

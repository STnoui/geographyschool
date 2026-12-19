// The map kit: this site's map for other people's pages, without the teaching tools. Built to /kit/map.js
// (vite.kit.config.ts); docs/map-kit.md is the guide. Everything loads from this site, whatever page imports it.
// No satellite view: its imagery (Esri, EOX) is licensed for this site's non-commercial use only.
import type { Map as MapLibre } from 'maplibre-gl';
import type { MapLanguage } from '../components/Map/mapMeta';
import type { SearchResult } from '../utils/searchEngine';

export type { MapLanguage, SearchResult };
export type MapStyle = 'political' | 'topographic';

export interface MapOptions {
    style?: MapStyle;
    language?: MapLanguage;
    /** [longitude, latitude] */
    center?: [number, number];
    zoom?: number;
}

export interface KitMap {
    /** the MapLibre map itself, for markers, layers, controls and events */
    map: MapLibre;
    /** the MapLibre library the map runs on, for Marker, Popup and the controls */
    maplibre: typeof import('maplibre-gl');
    setStyle(style: MapStyle): void;
    setLanguage(language: MapLanguage): void;
    setLabels(on: boolean): void;
    setBorders(on: boolean): void;
    /** the first-level regions of one country (ISO 3166-1 alpha-3, like 'BGR'), or none */
    showRegions(country: string | null): void;
    /** tilted 3D relief and buildings */
    setTerrain3D(on: boolean): void;
    flyTo(center: [number, number], zoom: number): void;
    /** offline place search; onResults runs again as more places are indexed. A newer search replaces older ones */
    search(query: string, onResults: (results: SearchResult[]) => void, limit?: number): void;
    destroy(): void;
}

/** resolves once the map has loaded; the container needs a height */
export async function createMap(container: HTMLElement, options: MapOptions = {}): Promise<KitMap> {
    // loaded here, not imported above, so that the stylesheets come with them
    const [{ createMapController }, { credits }, { translations }, { createSearchClient }, maplibre] = await Promise.all([
        import('../components/Map/mapController'),
        import('../components/Map/mapMeta'),
        import('../utils/translations'),
        import('../utils/searchEngine'),
        import('maplibre-gl'),
        import('maplibre-gl/dist/maplibre-gl.css')
    ]);
    const searchClient = createSearchClient();
    let style: MapStyle = options.style ?? 'political';
    let language: MapLanguage = options.language ?? 'en';
    let topoMaps: string[] = [];
    let attribution: InstanceType<typeof maplibre.AttributionControl> | null = null;

    const view = options.center || options.zoom !== undefined ? { center: options.center ?? [20, 50], zoom: options.zoom ?? 3 } : undefined;
    return new Promise(resolve => {
        const controller = createMapController(container, {
            initialLang: language,
            initialView: view,
            text: () => translations[language],
            onTopoMaps: codes => {
                topoMaps = codes;
                showCredits();
            },
            onLoad: () => {
                controller.setBasemap(style);
                showCredits();
                resolve(kit);
            },
            // the kit has no ruler or marker tools
            onMeasure: () => {},
            onToolDone: () => {},
            onMeasureClear: () => {}
        });
        const { map } = controller;

        // the sources' licences ask for these credits; MapLibre's control takes them only when it is made
        const showCredits = () => {
            if (attribution) map.removeControl(attribution);
            const html = credits(style, topoMaps)
                .map(({ text, href }) => (href ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>` : text))
                .join('');
            attribution = new maplibre.AttributionControl({ compact: true, customAttribution: html });
            map.addControl(attribution);
        };

        const kit: KitMap = {
            map,
            maplibre,
            setStyle(next) {
                style = next;
                controller.setBasemap(next);
                showCredits();
            },
            setLanguage(next) {
                language = next;
                controller.setLanguage(next);
            },
            setLabels: controller.setLabels,
            setBorders: controller.setBorders,
            showRegions: controller.setAdminCountry,
            setTerrain3D: controller.setTerrain3D,
            flyTo: (center, zoom) => controller.flyTo(center, zoom),
            search: (query, onResults, limit = 8) => searchClient.search(query, limit, language, onResults),
            destroy: () => {
                searchClient.destroy();
                controller.destroy();
            }
        };
    });
}

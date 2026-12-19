// Offline place search. The index lives in a worker (searchWorker.ts): building it from
// megabytes of JSON used to freeze the page.
import searchWorkerUrl from './searchWorker.ts?worker&url';

export interface GeoLocation {
    id: string;
    name: string;
    nameAlt?: string;
    nameBg?: string;
    nameIt?: string;
    alternateNames?: string[];
    type: 'continent' | 'ocean' | 'country' | 'capital' | 'city' | 'town' | 'village' | 'landmark' | 'street' | 'district';
    /** where in the country it is (a street's quarter and city), for places found online */
    context?: string;
    countryCode?: string;
    lat: number;
    lng: number;
    population?: number;
    zoom: number;
}

export interface SearchResult extends GeoLocation {
    score: number;
}

export type SearchRequest =
    | { type: 'search'; client: number; id: number; query: string; limit: number; lang: string }
    | { type: 'close'; client: number }
    | { type: 'view'; lat: number; lng: number; zoom: number };

export type SearchResponse =
    | { type: 'ready' }
    | { type: 'failed'; message: string }
    | { type: 'results'; client: number; id: number; results: SearchResult[] };

/** browsers start a worker only from the page's own origin; ours, on another site (the map kit), starts from a stub that imports it */
function sameOriginWorkerUrl(url: string): string {
    const href = new URL(url, location.href).href;
    if (href.startsWith(`${location.origin}/`)) return url;
    return URL.createObjectURL(new Blob([`import ${JSON.stringify(href)};`], { type: 'text/javascript' }));
}

let worker: Worker | null = null;
let workerBlobUrl: string | null = null;
let ready: Promise<void> | null = null;
let latestId = 0;
let nextClientId = 1;
const clients = new Map<number, { id: number; callback: (results: SearchResult[]) => void }>();
// the map reports where it is before search starts; the worker gets the latest view when it does
let view: SearchRequest | null = null;

function resetWorker(failed: Worker | null) {
    if (worker === failed) {
        failed?.terminate();
        worker = null;
        ready = null;
        if (workerBlobUrl) {
            URL.revokeObjectURL(workerBlobUrl);
            workerBlobUrl = null;
        }
    }
}

/** starts the worker and resolves once the base index (countries, capitals, cities) is searchable */
export function initializeSearchEngine(): Promise<void> {
    ready ??= new Promise<void>((resolve, reject) => {
        const url = sameOriginWorkerUrl(searchWorkerUrl);
        if (url !== searchWorkerUrl && url.startsWith('blob:')) workerBlobUrl = url;
        let current: Worker;
        try {
            current = new Worker(url, { type: 'module' });
        } catch (error) {
            resetWorker(null);
            if (url !== searchWorkerUrl && url.startsWith('blob:')) URL.revokeObjectURL(url);
            workerBlobUrl = null;
            reject(error instanceof Error ? error : new Error(String(error)));
            return;
        }
        worker = current;
        let settled = false;
        const fail = (message: string) => {
            if (settled) return;
            settled = true;
            resetWorker(current);
            reject(new Error(message));
        };
        if (view) current.postMessage(view);
        current.onerror = event => fail(event.message || 'Search worker failed to load');
        current.onmessage = (event: MessageEvent<SearchResponse>) => {
            const message = event.data;
            if (message.type === 'ready') {
                settled = true;
                resolve();
            } else if (message.type === 'failed') {
                fail(message.message);
            } else {
                const entry = clients.get(message.client);
                if (entry && entry.id === message.id) entry.callback(message.results);
            }
        };
    });
    return ready;
}

function runSearch(
    client: number,
    query: string,
    limit: number,
    lang: string,
    callback: (results: SearchResult[]) => void,
    onError?: (error: unknown) => void,
) {
    const id = ++latestId;
    clients.set(client, { id, callback });
    void initializeSearchEngine().then(
        () => {
            if (clients.get(client)?.id === id) {
                worker?.postMessage({ type: 'search', client, id, query, limit, lang } satisfies SearchRequest);
            }
        },
        error => {
            if (clients.get(client)?.id === id && onError) onError(error);
            else console.error('[search]', error);
        },
    );
}

/**
 * Results arrive through the callback at once from what is indexed, and again each time more
 * data is indexed (the city tiers at startup, the villages of the country in view) and when the
 * streets and quarters found online arrive. A newer search cancels older ones.
 */
export function searchPlaces(
    query: string,
    limit: number,
    lang: string,
    callback: (results: SearchResult[]) => void,
    onError?: (error: unknown) => void,
) {
    runSearch(0, query, limit, lang, callback, onError);
}

/** isolated search handle for map kit instances so multiple maps on one page do not overwrite each other */
export function createSearchClient() {
    const client = nextClientId++;
    return {
        search: (query: string, limit: number, lang: string, callback: (results: SearchResult[]) => void, onError?: (error: unknown) => void) =>
            runSearch(client, query, limit, lang, callback, onError),
        destroy: () => {
            clients.delete(client);
            worker?.postMessage({ type: 'close', client } satisfies SearchRequest);
        },
    };
}

/** tells the worker where the map is, so a search can include the villages of that country */
export function setSearchView(lat: number, lng: number, zoom: number) {
    view = { type: 'view', lat, lng, zoom };
    worker?.postMessage(view);
}

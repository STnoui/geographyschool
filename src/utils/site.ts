// the origin that served this code holds the site's data and fonts: the page's own origin in the app, ours when the
// map kit (src/kit/map.ts) runs on someone else's page. URLs are joined as strings because new URL() would
// percent-encode the {fontstack} and {range} placeholders of MapLibre's templates.
export const SITE = new URL(import.meta.url).origin;

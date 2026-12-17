declare module "virtual:kumo-registry" {
  const registry: unknown;
  export default registry;
}

declare module "virtual:world-geojson" {
  const geoJson: import("@kumo-effect/kumo").MapGeoJson | null;
  export default geoJson;
}

declare const __KUMO_VERSION__: string;

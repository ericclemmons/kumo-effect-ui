declare module "virtual:kumo-registry" {
  const registry: unknown;
  export default registry;
}

declare module "virtual:kumo-colors" {
  export interface ColorToken {
    readonly name: string;
    readonly light: string;
    readonly dark: string;
    readonly lightHex: string | null;
    readonly darkHex: string | null;
    readonly theme: string;
    readonly tokenType: "semantic" | "global" | "override";
  }
  export const kumoColors: ReadonlyArray<ColorToken>;
}

declare module "virtual:world-geojson" {
  const geoJson: import("@kumo-effect/kumo").MapGeoJson | null;
  export default geoJson;
}

declare const __KUMO_VERSION__: string;

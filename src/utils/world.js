import { feature } from "topojson-client";
import countries10 from "../data/countries-10m.json";
import { nameToIso3 } from "./iso3Converter.jsx";

function buildWorld() {
    const world = feature(countries10, countries10.objects.countries);
    world.features.forEach((f, i) => {
        f.id = i;
        f.properties.iso3 = nameToIso3(f.properties.name);
        if (f.properties.name === "Russia") {
            f.geometry.coordinates = f.geometry.coordinates.map(polygon =>
                polygon.map(ring => ring.map(([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat])),
            );
        }
    });
    return world;
}

export const WORLD = buildWorld();
export const ID_BY_NAME = new Map(WORLD.features.map(f => [f.properties.name, f.id]));
export const COUNTRY_NAMES = [...ID_BY_NAME.keys()].sort((a, b) => a.localeCompare(b));

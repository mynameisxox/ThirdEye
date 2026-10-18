import { getJSON } from "./api.js";
import { getAircraftName } from "./aircraft.js";

function featureCollection(features) {
    return { type: "FeatureCollection", features };
}

function point(lon, lat, properties) {
    return { type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] }, properties };
}

export async function fetchAircraft(signal) {
    const { ac = [], updated_at } = await getJSON("/proxy/military", { signal });
    return {
        updatedAt: updated_at,
        collection: featureCollection(ac.map(a => point(a.lon, a.lat, {
            id:           a.hex,
            callsign:     (a.flight || "").trim() || null,
            registration: a.r || null,
            type:         a.t || null,
            model:        getAircraftName(a.t, a.desc),
            operator:     a.ownOp || null,
            altitude:     a.alt_baro ?? null,
            speed:        a.gs != null ? Math.round(a.gs) : null,
            bearing:      a.track ?? a.true_heading ?? 0,
            squawk:       a.squawk || null,
            stale:        Boolean(a.stale),
            source:       a.source || null,
        }))),
    };
}

export async function fetchVessels(signal) {
    const { vessels = [], updated_at, connected } = await getJSON("/proxy/naval", { signal });
    return {
        updatedAt: updated_at,
        connected,
        collection: featureCollection(vessels.map(v => point(v.lon, v.lat, {
            id:          v.mmsi,
            name:        v.name || null,
            callsign:    v.callsign || null,
            destination: v.destination || null,
            category:    v.category ?? "military",
            match:       v.match ?? null,
            status:      v.status ?? null,
            speed:       v.speed ?? null,
            heading:     v.heading ?? 0,
            seenAt:      v.seen_at ?? null,
        }))),
    };
}

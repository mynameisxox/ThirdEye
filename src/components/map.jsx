import { useEffect, useLayoutEffect, useRef, useState } from "react";
import maplibregl, { GlobeControl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { WORLD, ID_BY_NAME } from "../utils/world.js";
import { MIN_DISPLAYED_INDEX, tensionFillExpression, tensionLevel } from "../utils/tension.js";
import { registerMapIcons } from "../utils/mapIcons.js";

const EMPTY = { type: "FeatureCollection", features: [] };
const ENTITY_LAYERS = ["military-aircraft", "naval-vessels"];

function addEntityLayers(map) {
    map.addSource("naval", { type: "geojson", data: EMPTY });
    map.addSource("military", { type: "geojson", data: EMPTY });

    const symbol = {
        "icon-size": 1,
        "icon-rotation-alignment": "map",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
        "visibility": "none",
    };

    map.addLayer({
        id: "naval-vessels", type: "symbol", source: "naval",
        layout: {
            ...symbol,
            "icon-image": ["match", ["get", "category"], "law_enforcement", "ship-enforcement", "ship-military"],
            "icon-rotate": ["get", "heading"],
        },
    });
    map.addLayer({
        id: "military-aircraft", type: "symbol", source: "military",
        layout: {
            ...symbol,
            "icon-image": ["case", ["get", "stale"], "plane-stale", "plane"],
            "icon-rotate": ["get", "bearing"],
        },
    });
}

export default function MapView({
    tension,
    aircraft,
    vessels,
    showAircraft,
    showNaval,
    selectedCountry,
    onCountrySelect,
    onEntitySelect,
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const handlers = useRef({ onCountrySelect, onEntitySelect });
    const tensionRef = useRef(tension);
    const [ready, setReady] = useState(false);
    const [hover, setHover] = useState(null);

    useLayoutEffect(() => {
        handlers.current = { onCountrySelect, onEntitySelect };
        tensionRef.current = tension;
    });

    useEffect(() => {
        let disposed = false;
        const map = new maplibregl.Map({
            container: containerRef.current,
            style: "/style-black.json",
            center: [20, 25],
            zoom: containerRef.current.clientWidth < 640 ? 1.2 : 2.2,
            attributionControl: { compact: true },
            dragRotate: false,
            touchPitch: false,
            renderWorldCopies: false,
        });
        mapRef.current = map;
        map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
        map.addControl(new GlobeControl(), "bottom-right");

        let hoveredId = null;
        const setHovered = (id) => {
            if (hoveredId !== null) map.setFeatureState({ source: "countries", id: hoveredId }, { hover: false });
            hoveredId = id;
            if (id !== null) map.setFeatureState({ source: "countries", id }, { hover: true });
        };

        map.on("load", async () => {
            map.setProjection({ type: "globe" });
            map.addSource("countries", { type: "geojson", data: WORLD });
            map.addLayer({
                id: "countries-fill", type: "fill", source: "countries",
                paint: { "fill-color": tensionFillExpression(0.45) },
            }, "place_country_major");
            map.addLayer({
                id: "countries-outline", type: "line", source: "countries",
                paint: {
                    "line-color": "#ffba00",
                    "line-width": ["case", ["boolean", ["feature-state", "selected"], false], 1.5, 1],
                    "line-opacity": [
                        "case",
                        ["boolean", ["feature-state", "selected"], false], 0.9,
                        ["boolean", ["feature-state", "hover"], false], 0.4,
                        0,
                    ],
                },
            }, "place_country_major");

            await registerMapIcons(map);
            if (disposed) return;
            addEntityLayers(map);

            map.on("mousemove", "countries-fill", (e) => {
                const f = e.features[0];
                if (!f) return;
                if (f.id !== hoveredId) setHovered(f.id);
                const index = tensionRef.current?.[f.properties.iso3];
                setHover({ name: f.properties.name, index, x: e.point.x, y: e.point.y });
            });
            map.on("mouseleave", "countries-fill", () => {
                setHovered(null);
                setHover(null);
            });
            map.on("click", (e) => {
                const [hit] = map.queryRenderedFeatures(e.point, {
                    layers: [...ENTITY_LAYERS, "countries-fill"].filter(id => map.getLayer(id)),
                });
                if (!hit) return;
                if (hit.layer.id === "countries-fill") {
                    handlers.current.onCountrySelect(hit.properties.name);
                } else {
                    handlers.current.onEntitySelect({
                        kind: hit.layer.id === "military-aircraft" ? "aircraft" : "vessel",
                        ...hit.properties,
                    });
                }
            });
            for (const layer of ENTITY_LAYERS) {
                map.on("mouseenter", layer, () => { map.getCanvas().style.cursor = "pointer"; });
                map.on("mouseleave", layer, () => { map.getCanvas().style.cursor = ""; });
            }

            setReady(true);
        });

        return () => {
            disposed = true;
            map.remove();
            mapRef.current = null;
        };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        if (!ready || !tension) return;
        for (const f of WORLD.features) {
            const index = tension[f.properties.iso3];
            map.setFeatureState(
                { source: "countries", id: f.id },
                { index: index >= MIN_DISPLAYED_INDEX ? index : 0 },
            );
        }
    }, [ready, tension]);

    useEffect(() => {
        const map = mapRef.current;
        const id = ID_BY_NAME.get(selectedCountry);
        if (!ready || id === undefined) return;
        map.setFeatureState({ source: "countries", id }, { selected: true });
        return () => map.setFeatureState({ source: "countries", id }, { selected: false });
    }, [ready, selectedCountry]);

    useEffect(() => {
        const map = mapRef.current;
        if (!ready) return;
        map.getSource("military").setData(aircraft ?? EMPTY);
        map.setLayoutProperty("military-aircraft", "visibility", showAircraft ? "visible" : "none");
    }, [ready, aircraft, showAircraft]);

    useEffect(() => {
        const map = mapRef.current;
        if (!ready) return;
        map.getSource("naval").setData(vessels ?? EMPTY);
        map.setLayoutProperty("naval-vessels", "visibility", showNaval ? "visible" : "none");
    }, [ready, vessels, showNaval]);

    const hoverLevel = hover?.index != null ? tensionLevel(hover.index) : null;

    return (
        <div className="relative size-full">
            <div ref={containerRef} className="size-full" aria-label="World map of tension index and live traffic" role="region" />
            {hover && (
                <div
                    className="pointer-events-none absolute z-20 rounded-md border border-line bg-surface/95 px-2.5 py-1.5 shadow-lg shadow-black/40"
                    style={{ left: hover.x + 14, top: hover.y + 14 }}
                >
                    <p className="text-sm font-medium text-fg">{hover.name}</p>
                    <p className="font-mono text-xs text-fg-muted tabular-nums">
                        {hover.index != null
                            ? `Index ${hover.index.toFixed(1)}${hoverLevel ? ` · ${hoverLevel.label}` : ""}`
                            : "No index"}
                    </p>
                </div>
            )}
        </div>
    );
}

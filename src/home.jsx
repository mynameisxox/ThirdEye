import { useRef, useState } from 'react';
import Header from './header.jsx';
import MapView from './components/map.jsx';
import TensionLegend from './components/tensionLegend.jsx';
import NewsTracker from './components/newsTracker.jsx';
import ModuleToolbar from './components/moduleToolBar.jsx';
import EntityCard from './components/entityCard.jsx';
import LiveModule from './components/modules/liveModule.jsx';
import StatsModule from './components/modules/statsModule.jsx';
import CameraModule from './components/modules/cameraModule.jsx';
import ComingSoon from './components/modules/comingSoonModule.jsx';
import { usePolling } from './hooks/usePolling.js';
import { useNow } from './hooks/useNow.js';
import { getJSON } from './utils/api.js';
import { fetchAircraft, fetchVessels } from './utils/feeds.js';

const MIN_NEWS_WIDTH = 300;
const MAX_NEWS_WIDTH = 640;
const DEFAULT_NEWS_WIDTH = 420;
const KEY_STEP = 24;

const PANELS = {
    live:   LiveModule,
    camera: CameraModule,
    stats:  StatsModule,
    alerts: ComingSoon,
};

const clampWidth = (w) => Math.min(MAX_NEWS_WIDTH, Math.max(MIN_NEWS_WIDTH, w));

function NewsResizer({ width, onChange }) {
    const drag = useRef(null);

    const onPointerDown = (e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, width };
    };
    const onPointerMove = (e) => {
        if (drag.current) onChange(clampWidth(drag.current.width + drag.current.x - e.clientX));
    };
    const onPointerUp = () => {
        drag.current = null;
    };
    const onKeyDown = (e) => {
        const delta = { ArrowLeft: KEY_STEP, ArrowRight: -KEY_STEP }[e.key];
        if (e.key === "Home") onChange(MAX_NEWS_WIDTH);
        else if (e.key === "End") onChange(MIN_NEWS_WIDTH);
        else if (delta) onChange(clampWidth(width + delta));
        else return;
        e.preventDefault();
    };

    return (
        <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize news panel"
            aria-valuemin={MIN_NEWS_WIDTH}
            aria-valuemax={MAX_NEWS_WIDTH}
            aria-valuenow={width}
            tabIndex={0}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
            className="group relative z-30 hidden w-px shrink-0 cursor-col-resize touch-none bg-line lg:block focus-visible:outline-offset-0"
        >
            <span className="absolute inset-y-0 -inset-x-1.5 transition-colors duration-150 group-hover:bg-accent/30" aria-hidden="true" />
        </div>
    );
}

export default function Home() {
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [period, setPeriod] = useState("1d");
    const [layers, setLayers] = useState({ aircraft: false, naval: false });
    const [panel, setPanel] = useState(null);
    const [entity, setEntity] = useState(null);
    const [newsWidth, setNewsWidth] = useState(DEFAULT_NEWS_WIDTH);
    const now = useNow(15000);

    const tensionPath = `/final_index/average?period=${period}`;
    const tension = usePolling(tensionPath, signal => getJSON(tensionPath, { signal }), { interval: 15 * 60 * 1000 });
    const aircraft = usePolling("aircraft", fetchAircraft, { interval: 15_000, enabled: layers.aircraft });
    const naval = usePolling("naval", fetchVessels, { interval: 30_000, enabled: layers.naval });

    const layerStatus = {
        aircraft: { count: aircraft.data?.collection.features.length, loading: aircraft.loading, error: aircraft.error },
        naval:    { count: naval.data?.collection.features.length, loading: naval.loading, error: naval.error },
    };

    const entityFeed = entity?.kind === "aircraft" ? aircraft : naval;
    const entityVisible = entity && layers[entity.kind === "aircraft" ? "aircraft" : "naval"];
    const liveEntity = entityVisible
        ? { ...entity, ...entityFeed.data?.collection.features.find(f => f.properties.id === entity.id)?.properties }
        : null;

    const toggleLayer = (id) => setLayers(l => ({ ...l, [id]: !l[id] }));
    const togglePanel = (id) => setPanel(p => (p === id ? null : id));
    const closePanel = () => {
        const trigger = document.querySelector(`[data-panel-trigger="${panel}"]`);
        setPanel(null);
        requestAnimationFrame(() => trigger?.focus());
    };

    const Panel = panel ? PANELS[panel] : null;

    return (
        <div className="flex h-svh flex-col overflow-hidden bg-canvas">
            <Header />
            <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <div className="relative min-h-0 flex-1 overflow-hidden">
                    <MapView
                        tension={tension.data}
                        aircraft={aircraft.data?.collection}
                        vessels={naval.data?.collection}
                        showAircraft={layers.aircraft}
                        showNaval={layers.naval}
                        selectedCountry={selectedCountry}
                        onCountrySelect={setSelectedCountry}
                        onEntitySelect={setEntity}
                    />
                    <ModuleToolbar
                        layers={layers}
                        layerStatus={layerStatus}
                        onToggleLayer={toggleLayer}
                        activePanel={panel}
                        onTogglePanel={togglePanel}
                    />
                    <div className="absolute start-3 bottom-3 z-20">
                        <TensionLegend
                            period={period}
                            onPeriodChange={setPeriod}
                            status={tension}
                            now={now}
                            showAircraft={layers.aircraft}
                            showNaval={layers.naval}
                        />
                    </div>
                    {liveEntity && <EntityCard entity={liveEntity} onClose={() => setEntity(null)} />}
                    {Panel && <Panel selectedCountry={selectedCountry} onClose={closePanel} />}
                </div>
                <NewsResizer width={newsWidth} onChange={setNewsWidth} />
                <aside
                    aria-label="News"
                    style={{ "--news-width": `${newsWidth}px` }}
                    className="h-[42svh] shrink-0 border-t border-line lg:h-auto lg:w-(--news-width) lg:border-t-0"
                >
                    <NewsTracker selectedCountry={selectedCountry} onCountryChange={setSelectedCountry} />
                </aside>
            </main>
        </div>
    );
}

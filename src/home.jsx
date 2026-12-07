import { useState, useEffect, useRef, useCallback } from 'react';
import Header from './header.jsx';
import MapComponent from './components/map.jsx';
import PeriodSelector from './components/periodSelector.jsx';
import NewsTracker from './components/newsTracker.jsx';
import ModuleToolbar from './components/moduleToolBar.jsx';

const MIN_NEWS_WIDTH     = 280;
const MAX_NEWS_WIDTH     = 560;
const DEFAULT_NEWS_WIDTH = 400;
const KEYBOARD_STEP      = 24;

const clampWidth = (w) => Math.min(MAX_NEWS_WIDTH, Math.max(MIN_NEWS_WIDTH, w));

export default function Home() {
    const [selectedCountry, setSelectedCountry] = useState(null);
    const [period, setPeriod]                   = useState("1d");
    const [tick, setTick]                       = useState(0);
    const [newsWidth, setNewsWidth]             = useState(DEFAULT_NEWS_WIDTH);
    const [aircraftActive, setAircraftActive]   = useState(false);
    const [navalActive, setNavalActive]         = useState(false);
    const [navalLoading, setNavalLoading]       = useState(false);
    const [indexFailed, setIndexFailed]         = useState(false);
    const drag = useRef(null);

    const handleNavalToggle = useCallback((v) => {
        setNavalActive(v);
        if (!v) setNavalLoading(false);
    }, []);

    useEffect(() => {
        const interval = setInterval(() => setTick(t => t + 1), 15 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    const onSeparatorDown = (e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, width: newsWidth };
    };
    const onSeparatorMove = (e) => {
        if (!drag.current) return;
        setNewsWidth(clampWidth(drag.current.width + drag.current.x - e.clientX));
    };
    const onSeparatorUp = () => {
        drag.current = null;
    };
    const onSeparatorKey = (e) => {
        const delta = { ArrowLeft: KEYBOARD_STEP, ArrowRight: -KEYBOARD_STEP }[e.key];
        if (delta) {
            e.preventDefault();
            setNewsWidth(w => clampWidth(w + delta));
        }
        if (e.key === "Home") setNewsWidth(MAX_NEWS_WIDTH);
        if (e.key === "End") setNewsWidth(MIN_NEWS_WIDTH);
    };

    return (
        <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
            <Header selectedCountry={selectedCountry} onClearCountry={() => setSelectedCountry(null)} />
            <main className="flex min-h-0 flex-1 flex-col md:flex-row" style={{ "--news-width": `${newsWidth}px` }}>
                <div className="relative h-[55%] shrink-0 overflow-hidden md:h-auto md:flex-1">
                    <ModuleToolbar
                        selectedCountry={selectedCountry}
                        aircraftActive={aircraftActive}
                        navalActive={navalActive}
                        onAircraftToggle={setAircraftActive}
                        onNavalToggle={handleNavalToggle}
                        navalLoading={navalLoading}
                    />
                    <div className="absolute start-3 bottom-3 z-20">
                        <PeriodSelector period={period} onChange={setPeriod} failed={indexFailed} onRetry={() => setTick(t => t + 1)} />
                    </div>
                    <MapComponent
                        onCountryClick={setSelectedCountry}
                        onIndexError={setIndexFailed}
                        selectedCountry={selectedCountry}
                        period={period}
                        tick={tick}
                        aircraftActive={aircraftActive}
                        navalActive={navalActive}
                        onNavalLoading={setNavalLoading}
                    />
                </div>
                <div
                    role="separator"
                    aria-label="Resize news panel"
                    aria-orientation="vertical"
                    aria-valuemin={MIN_NEWS_WIDTH}
                    aria-valuemax={MAX_NEWS_WIDTH}
                    aria-valuenow={newsWidth}
                    tabIndex={0}
                    onPointerDown={onSeparatorDown}
                    onPointerMove={onSeparatorMove}
                    onPointerUp={onSeparatorUp}
                    onPointerCancel={onSeparatorUp}
                    onKeyDown={onSeparatorKey}
                    className="group relative z-30 hidden w-px shrink-0 cursor-col-resize touch-none bg-line outline-offset-0 md:block"
                >
                    <span aria-hidden="true" className="absolute inset-y-0 -start-1.5 -end-1.5" />
                    <span aria-hidden="true" className="absolute inset-y-0 -start-px -end-px opacity-0 transition-opacity duration-150 group-hover:bg-line-strong group-hover:opacity-100" />
                </div>
                <aside aria-label="News" className="min-h-0 flex-1 border-t border-line md:w-(--news-width) md:flex-none md:border-t-0">
                    <NewsTracker selectedCountry={selectedCountry} onClearCountry={() => setSelectedCountry(null)} />
                </aside>
            </main>
        </div>
    );
}

import { Segmented } from "./ui.jsx";
import { TENSION_LEVELS } from "../utils/tension.js";

const PERIODS = [
    { value: "15min", label: "15m", title: "Last 15 minutes" },
    { value: "1h", label: "1h", title: "Last hour" },
    { value: "1d", label: "1d", title: "Last 24 hours" },
    { value: "1w", label: "1w", title: "Last 7 days" },
];

const LEGEND = [...TENSION_LEVELS].reverse();

export default function PeriodSelector({ period, onChange, failed, onRetry }) {
    return (
        <section aria-labelledby="tension-title" className="w-64 rounded-xl bg-raised p-3 shadow-raised">
            <div className="flex items-center justify-between gap-3">
                <h2 id="tension-title" className="text-ui font-semibold whitespace-nowrap text-fg">Tension index</h2>
                <Segmented label="Period" options={PERIODS} value={period} onChange={onChange} size="sm" />
            </div>
            <ol aria-label="Legend" className="mt-3 grid grid-cols-4 gap-0.5">
                {LEGEND.map((level, i) => {
                    const next = LEGEND[i + 1];
                    return (
                        <li key={level.min} className="flex flex-col gap-1.5">
                            <span
                                aria-hidden="true"
                                className={`h-1.5 ${i === 0 ? "rounded-s-full" : ""} ${next ? "" : "rounded-e-full"}`}
                                style={{ background: level.color }}
                            />
                            <span aria-hidden="true" className="text-caption text-fg-subtle">
                                <span className="tabular text-fg-muted">{next ? level.min : `${level.min}+`}</span>
                                <span className="block truncate">{level.label}</span>
                            </span>
                            <span className="sr-only">
                                {level.label}: {next ? `${level.min} to ${next.min - 1}` : `${level.min} and above`}
                            </span>
                        </li>
                    );
                })}
            </ol>
            <div className={failed ? "mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5 text-caption" : "contents"}>
                <p role="status" className="text-danger">{failed ? "Unable to load the index" : ""}</p>
                {failed ? (
                    <button type="button" onClick={onRetry} className="press rounded-md px-1.5 py-0.5 font-medium text-fg hover:bg-hover">
                        Try again
                    </button>
                ) : null}
            </div>
        </section>
    );
}

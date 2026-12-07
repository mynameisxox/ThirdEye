import { LoaderCircle } from "lucide-react";

export function IconButton({ label, onClick, children, className = "", ...props }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            onClick={onClick}
            className={`press grid size-7 shrink-0 place-items-center rounded-lg text-fg-muted hover:bg-hover hover:text-fg ${className}`}
            {...props}
        >
            {children}
        </button>
    );
}

export function Segmented({ label, options, value, onChange, size = "md" }) {
    const height = size === "sm" ? "h-6" : "h-7";
    return (
        <div role="group" aria-label={label} className="flex shrink-0 rounded-lg bg-ink/[0.05] p-0.5">
            {options.map((option) => {
                const active = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        title={option.title}
                        onClick={() => onChange(option.value)}
                        className={`press ${height} min-w-8 rounded-md px-2 text-caption font-medium tabular ${
                            active ? "bg-raised text-fg shadow-raised" : "text-fg-subtle hover:text-fg"
                        }`}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

export function Spinner({ className = "size-3.5" }) {
    return <LoaderCircle aria-hidden="true" className={`animate-spin-slow ${className}`} />;
}

export function EmptyState({ title, body, busy, action }) {
    return (
        <div className="grid h-full place-items-center p-8">
            <div className="max-w-xs text-center">
                {busy ? <Spinner className="mx-auto mb-3 size-5 text-fg-subtle" /> : null}
                <p className="text-body font-semibold text-balance text-fg">{title}</p>
                {body ? <p className="mt-1 text-ui text-pretty text-fg-subtle">{body}</p> : null}
                {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
            </div>
        </div>
    );
}

export function Button({ children, onClick, icon: Icon }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="press flex h-7 items-center gap-1.5 rounded-lg bg-ink/[0.07] px-2.5 text-ui font-medium text-fg hover:bg-ink/[0.11]"
        >
            {Icon ? <Icon aria-hidden="true" className="size-3.5" strokeWidth={2} /> : null}
            {children}
        </button>
    );
}

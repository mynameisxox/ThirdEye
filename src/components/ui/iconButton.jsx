export default function IconButton({ label, icon: Icon, iconSize = 16, className = "", ...props }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={`inline-flex size-8 shrink-0 items-center justify-center rounded-md text-fg-muted transition-colors duration-150 hover:bg-white/5 hover:text-fg ${className}`}
            {...props}
        >
            <Icon size={iconSize} strokeWidth={1.75} aria-hidden="true" />
        </button>
    );
}

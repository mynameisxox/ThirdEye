const ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ESCAPES[c]);
}

export function popupHTML({ title, subtitle, rows }) {
    const items = rows
        .map(([label, value]) => `<dt class="text-fg-subtle">${escape(label)}</dt><dd class="tabular text-fg">${escape(value)}</dd>`)
        .join("");
    return `
        <div class="min-w-48 p-3 pe-9 font-sans text-caption">
            <p class="text-ui font-semibold text-fg">${escape(title)}</p>
            ${subtitle ? `<p class="text-fg-muted">${escape(subtitle)}</p>` : ""}
            <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">${items}</dl>
        </div>
    `;
}

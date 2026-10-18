export const API_URL = import.meta.env.VITE_API_URL;

export async function getJSON(path, { signal } = {}) {
    const res = await fetch(`${API_URL}${path}`, { signal });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res.json();
}

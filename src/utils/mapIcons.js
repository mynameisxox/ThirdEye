const PIXEL_RATIO = 2;

const shapes = {
    plane: (color) => `
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24">
            <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
                fill="${color}" stroke="#050506" stroke-width="0.75" stroke-linejoin="round"/>
        </svg>`,
    ship: (color) => `
        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 20 20">
            <polygon points="10,2 14,10 13,15 10,14 7,15 6,10" fill="${color}" stroke="#050506" stroke-width="0.9" stroke-linejoin="round"/>
            <circle cx="10" cy="9.5" r="1.4" fill="#050506" opacity="0.55"/>
        </svg>`,
};

export const MAP_ICONS = {
    "plane":           shapes.plane("#ffba00"),
    "plane-stale":     shapes.plane("#8b8b94"),
    "ship-military":   shapes.ship("#4ab8e8"),
    "ship-enforcement": shapes.ship("#a78bfa"),
};

function loadImage(svg) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    });
}

export async function registerMapIcons(map) {
    const entries = await Promise.all(
        Object.entries(MAP_ICONS).map(async ([id, svg]) => [id, await loadImage(svg)]),
    );
    for (const [id, img] of entries) {
        if (!map.hasImage(id)) map.addImage(id, img, { pixelRatio: PIXEL_RATIO });
    }
}

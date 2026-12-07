export function autoplayParam() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return reduce ? "autoplay=0" : "autoplay=1";
}

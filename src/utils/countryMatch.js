import { nameToIso3 } from "./iso3Converter.jsx";

const EXTRA_TERMS = {
    "United States of America": { names: ["United States", "America", "American"], codes: ["US", "U.S.", "USA"] },
    "United Kingdom":           { names: ["Britain", "British", "England"], codes: ["UK", "U.K."] },
    "Russia":                   { names: ["Russian", "Kremlin", "Moscow"], codes: [] },
    "Ukraine":                  { names: ["Ukrainian", "Kyiv"], codes: [] },
    "Israel":                   { names: ["Israeli"], codes: ["IDF"] },
    "China":                    { names: ["Chinese", "Beijing"], codes: ["PRC"] },
    "Iran":                     { names: ["Iranian", "Tehran"], codes: [] },
    "North Korea":              { names: ["Pyongyang"], codes: ["DPRK"] },
};

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const cache = new Map();

function patterns(country) {
    if (!cache.has(country)) {
        const extra = EXTRA_TERMS[country] ?? { names: [], codes: [] };
        const iso3 = nameToIso3(country);
        const names = [country, ...extra.names].map(escape).join("|");
        const codes = [...(iso3 ? [iso3] : []), ...extra.codes].map(escape).join("|");
        cache.set(country, {
            names: new RegExp(`\\b(?:${names})\\b`, "i"),
            codes: codes ? new RegExp(`(?:^|[^A-Za-z])(?:${codes})(?![A-Za-z])`) : null,
        });
    }
    return cache.get(country);
}

export function mentionsCountry(text, country) {
    if (!country) return true;
    const { names, codes } = patterns(country);
    return names.test(text) || Boolean(codes?.test(text));
}

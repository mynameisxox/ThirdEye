const MILITARY_AIRCRAFT = {
    // Fighters
    F14: "Grumman F-14 Tomcat",
    F15: "McDonnell Douglas F-15 Eagle",
    F16: "General Dynamics F-16 Fighting Falcon",
    F18: "McDonnell Douglas F/A-18 Hornet",
    F22: "Lockheed Martin F-22 Raptor",
    F35: "Lockheed Martin F-35 Lightning II",
    F4: "McDonnell Douglas F-4 Phantom II",
    F5: "Northrop F-5 Tiger",
    F104: "Lockheed F-104 Starfighter",
    F111: "General Dynamics F-111 Aardvark",

    // Russian fighters
    MIG21: "Mikoyan-Gurevich MiG-21",
    MIG23: "Mikoyan-Gurevich MiG-23",
    MIG29: "Mikoyan-Gurevich MiG-29",
    MIG31: "Mikoyan-Gurevich MiG-31 Foxhound",
    SU24: "Sukhoi Su-24",
    SU25: "Sukhoi Su-25",
    SU27: "Sukhoi Su-27",
    SU30: "Sukhoi Su-30",
    SU33: "Sukhoi Su-33",
    SU34: "Sukhoi Su-34",
    SU35: "Sukhoi Su-35",
    SU57: "Sukhoi Su-57",

    // European fighters
    M2K: "Dassault Mirage 2000",
    MIR2: "Dassault Mirage 2000",
    RAFA: "Dassault Rafale",
    RFL: "Dassault Rafale",
    EUFI: "Eurofighter Typhoon",
    TYPH: "Eurofighter Typhoon",
    JAS39: "Saab JAS 39 Gripen",
    GRIP: "Saab JAS 39 Gripen",

    // Bombers
    B1: "Rockwell B-1B Lancer",
    B2: "Northrop B-2 Spirit",
    B52: "Boeing B-52 Stratofortress",
    TU95: "Tupolev Tu-95 Bear",
    TU160: "Tupolev Tu-160 Blackjack",

    // Tankers
    KC10: "McDonnell Douglas KC-10 Extender",
    KC135: "Boeing KC-135 Stratotanker",
    KC46: "Boeing KC-46 Pegasus",
    A330MRTT: "Airbus A330 MRTT",

    // Transport
    C17: "Boeing C-17 Globemaster III",
    C130: "Lockheed C-130 Hercules",
    C5: "Lockheed C-5 Galaxy",
    C2: "Grumman C-2 Greyhound",
    C27: "Leonardo C-27J Spartan",
    A400: "Airbus A400M Atlas",
    IL76: "Ilyushin Il-76",

    // Surveillance
    E3: "Boeing E-3 Sentry AWACS",
    E8: "Northrop Grumman E-8 JSTARS",
    E2: "Northrop Grumman E-2 Hawkeye",
    P3: "Lockheed P-3 Orion",
    P8: "Boeing P-8 Poseidon",
    RC135: "Boeing RC-135 Rivet Joint",
    EP3: "Lockheed EP-3 Aries",
    U2: "Lockheed U-2 Dragon Lady",

    // Drones
    MQ1: "General Atomics MQ-1 Predator",
    MQ9: "General Atomics MQ-9 Reaper",
    RQ4: "Northrop Grumman RQ-4 Global Hawk",
    RQ170: "Lockheed Martin RQ-170 Sentinel",

    // ICAO type designators reported by ADS-B
    K35R: "Boeing KC-135R Stratotanker",
    E3TF: "Boeing E-3 Sentry AWACS",
    E3CF: "Boeing E-3 Sentry AWACS",
    R135: "Boeing RC-135",
    RFAL: "Dassault Rafale",
    C30J: "Lockheed Martin C-130J Super Hercules",
    C5M:  "Lockheed C-5M Super Galaxy",
    V22:  "Bell Boeing V-22 Osprey",
    H47:  "Boeing CH-47 Chinook",
    H60:  "Sikorsky H-60 Black Hawk",
    EH10: "AgustaWestland AW101",
    PC21: "Pilatus PC-21",
};

export function getAircraftName(type, description) {
    if (!type) return description || "Unknown aircraft";
    return MILITARY_AIRCRAFT[type.toUpperCase()] || description || type.toUpperCase();
}

# SEP Performance Calculator

iPad-first single-engine piston aircraft performance calculator for Finnish aerodromes.

The AFM / POH source register, aircraft-manual section/page citations, runway-correction references, data provenance and limitations are collected on the [References & sources page](references.html).

## Current build
- Searchable provisional aerodrome directory (82 Finnish entries; not a guarantee of current operational availability).
- AFM calibration cases for the supplied DV20 Katana 100 Rev 1 and DA40 D Rev 8 manuals.
- DA40 D take-off 50 ft chart interpolation and separate LDG-flaps / Flaps-UP landing interpolation using digitised AFM datasets.
- DV20 Katana 100 has a sparse four-stage Figure 5.6 take-off nomogram digitisation and an independent landing reference/altitude-increment model. Its take-off output is calibrated to the single printed AFM worked example; tailwind traces are not digitised. DV20 surface choices are paved, dry short-cut grass (+25% take-off roll), and soft/deep grass over 10 cm (up to +40%; calculator uses the AFM upper-limit case on ground roll. The resulting ground-roll increase is also carried into the 50 ft total distance, with the airborne segment unchanged.
- DA40 D take-off ground roll remains a provisional estimate; Flaps-UP landing uses independent Rev 8 nomogram traces and explicit transfer-range checks.
- DA40 D dry-grass corrections add the extra ground-roll metres to the 50 ft obstacle distance for both take-off and landing; the airborne segment is unchanged.
- Supported aircraft-specific runway-surface corrections only where explicitly encoded. C150H dry grass follows the 1968 Model 150 manual: +7% of the 50 ft total distance added to both take-off ground run and total, and +20% of the 50 ft total added to both landing ground roll and total.
- Finnish AIP declared-distance lookup includes 89 reduced/intersection take-off positions across 19 aerodromes. Reduced positions are separate from full runway ends and unavailable for landing.
- Read-only TORA, TODA, ASDA and LDA values with AIP source and effective date.
- Missing runway records remain unavailable; physical runway dimensions are never substituted.
- Live AviationWeather.gov METAR panel with automatic OAT and estimated pressure-altitude import; published AIP AD 2.12 true runway bearings calculate headwind, tailwind and crosswind components where verified bearings are available. Live retrieval requires the Vercel serverless deployment described in `DEPLOYMENT.md`.

- DA40 NG Rev 4 has separate three-axis take-off, normal LDG landing, and abnormal T/O/UP landing table interpolation from its own AFM. It enforces the standard 1,280 kg take-off / 1,216 kg landing limits unless the corresponding AFM MÄM is selected, and applies NG-specific runway corrections. The AFM wind percentages already incorporate the stated 50% headwind / 150% tailwind effects, so no additional wind-component multiplier is applied.

## Runway data coverage
`data/runways.json` now contains 291 runway-end / reduced-position records across 84 Finnish ICAO identifiers, including declared-distance coverage for 81 of the 82 aerodromes in the provisional directory. It is **not a complete Finnish AIP dataset**. Nine additional aerodromes have full runway-end distances from AIP AD 2.13: Jyväskylä, Kemi-Tornio, Kittilä, Mariehamn, Mikkeli, Oulu, Savonlinna, Seinäjoki and Vaasa. The full dataset includes 89 reduced/intersection take-off positions at 20 aerodromes, including 67 newly transcribed positions for Halli, Helsinki-Vantaa, Ivalo, Joensuu, Kajaani, Kokkola-Pietarsaari, Kuusamo, Kuopio, Pori, Rovaniemi and Utti. These positions are kept separate from full runway ends and excluded from landing selection. Pudasjärvi (EFPU) and Pyhäsalmi (EFPY) have only LDA published in the current AIRAC 007/2026 issue; their TORA/TODA/ASDA values remain blank. Vaala (EFVL) has an 800 m gravel runway in AD 2.12 but AD 2.13 distances are NIL, so no declared-distance values are inferred. Oripää (EFOP) and Vampula (EFVP) retain clearly labelled physical-runway-length proxies, not verified declared distances. Finnish AIP is primary; Lentopaikat.fi is used only as a clearly labelled secondary fallback where appropriate. Where neither source provides declared distances, the fields remain blank.

Every record must retain its official AIP source and effective date. Do not copy stale AIP values forward as current without checking the current issue and amendments. Check AIP SUP and NOTAM before use.

## Important operational limits
This is a performance-testing prototype, not approved operational flight-planning or dispatch software. DA40 D chart interpolation is limited to the applicable AFM chart axes and digitised transfer-curve coverage; unsupported inputs are rejected rather than extrapolated. The Flaps-UP traces are sampled at 5°C OAT, 50 kg mass and 5 kt wind intervals, with the headwind transfer calibrated against the two Rev 8 worked examples. The 10 kt worked examples are calibration points rather than independent validation. The ISA/MSL, 1,150 kg reference table is reproduced within 2 m, but no ±10 m accuracy guarantee is established for other conditions. DA40 D take-off ground roll remains a provisional approximation, not an AFM graph readout. The app does not model all runway conditions, aircraft condition, obstacle environments, NOTAM restrictions, or operational factors. Users must verify all calculations against the current approved AFM, supplements, current AIP and NOTAM. Margins are arithmetic comparisons only, not a runway suitability decision.

DA40 NG is modelled from the supplied Rev 4 AFM Chapter 5 take-off and landing tables; confirm the aircraft's installed MÄM status before selecting an increased mass limit. The NG implementation does not model every performance section or every aircraft-specific configuration. Do not transfer data between variants. The Cessna 150H model is limited to the published 1,600 lb reference mass. Its only numerical runway-surface option is dry grass; wet/soft surfaces and grass-length bands are not specified by the 1968 manual.

## Data layout
- `data/airports.json.zlib.b64`: provisional aerodrome directory.
- `data/runways.json`: sourced declared-distance subset.
- `data/aircraft/performance-tests.json`: AFM example vectors and explicitly supported corrections.
- `tests/dv20-katana-100.test.cjs`: DV20 take-off example, landing-altitude and unsupported-condition regression checks.
- `tests/c150h-surfaces.test.cjs`: C150H POH dry-grass formulas for take-off and landing, plus rejection of unsupported surface choices.
- `tests/da40ng-r4.test.cjs`: DA40 NG Rev 4 table interpolation, mass/configuration limits and runway correction regression checks.
- `tests/finland-only-references.test.cjs`: Finland-only aerodrome/runway data and references-page source-register checks.
- `tests/finnish-aip-runways.test.cjs`: AIP full and reduced declared-distance entries, current EFPU/EFPY values and landing-selector restrictions.
- `data/aircraft/da40d-afm-curves.js`: DA40 D digitised chart curves, including the independent Rev 8 Flaps-UP landing datasets.
- `PERFORMANCE_TESTING.md`: exact test vectors and validation boundaries.
- `DEPLOYMENT.md`: deployment guidance.

## Live weather deployment
The app requests decoded METAR JSON for the selected Finnish ICAO aerodrome through `api/weather.js`. GitHub Pages remains a static fallback and cannot execute this serverless route; deploy the repository to Vercel to enable live METAR. OAT is imported directly, pressure altitude is estimated from station elevation and QNH, and headwind/tailwind plus crosswind are calculated where a verified AIP true runway bearing is available. The signed headwind/tailwind value feeds the AFM input unless manually overridden.

## Remaining work
1. Extract and verify every AD 2.13 declared-distance table from the currently effective Finnish AIP.
2. Reconcile this intersection dataset against each subsequent AIP amendment and applicable AIP SUP / NOTAM.
3. Add a repeatable AIP update/import process and validate the dataset against amendments and NOTAM.
4. Independently audit the inherited take-off and LDG-flaps curve digitisation against the exact Rev 8 charts and retain chart-specific regression tests.

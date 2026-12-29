# Nordic Flight Performance

iPad-first aircraft performance calibration prototype for Finnish and Swedish aerodromes.

## Current build
- Searchable provisional aerodrome directory (224 entries; not a guarantee of current operational availability).
- AFM calibration cases for the supplied DV20 Katana 100 Rev 1 and DA40 D Rev 8 manuals.
- Exact AFM reference-case calculations only. No arbitrary-condition chart interpolation.
- Supported AFM runway-surface and slope corrections only where explicitly encoded.
- AIP declared-distance lookup for a verified subset of Swedish aerodromes, including selected published take-off intersection positions.
- Read-only TORA, TODA, ASDA and LDA values with AIP source and effective date.
- Missing runway records remain unavailable; physical runway dimensions are never substituted.
- No flight-record/log functionality and no live weather in the current UI.

## Runway data coverage
`data/runways.json` is **not a complete Finland/Sweden AIP dataset**. It contains verified AIP declared-distance records for a subset of Swedish aerodromes, plus clearly labelled physical-runway-length proxies for Oripää (EFOP) and Vampula (EFVP). The aerodrome directory is broader than runway-data coverage. Finland and the remaining Swedish aerodromes still require extraction and verification from their currently effective national AIPs. Intersection distances are available only where explicitly included in the data; they are take-off-only and do not provide LDA.

Every record must retain its official AIP source and effective date. Do not copy stale AIP values forward as current without checking the current issue and amendments. Check AIP SUP and NOTAM before use.

## Important operational limits
This is a performance-testing prototype, not approved operational flight-planning or dispatch software. It does not derive distances for arbitrary pressure altitude, temperature, mass and wind. It does not model all runway conditions, aircraft condition, obstacle environments, NOTAM restrictions, or operational factors. Users must verify all calculations against the current approved AFM, supplements, current AIP and NOTAM. Margins are arithmetic comparisons only, not a runway suitability decision.

DA40 NG and Cessna 150H are not modelled; do not transfer data between aircraft variants.

## Data layout
- `data/airports.json.zlib.b64`: provisional aerodrome directory.
- `data/runways.json`: sourced declared-distance subset.
- `data/aircraft/performance-tests.json`: AFM example vectors and explicitly supported corrections.
- `PERFORMANCE_TESTING.md`: exact test vectors and validation boundaries.
- `DEPLOYMENT.md`: deployment guidance.

## Remaining work
1. Extract and verify every AD 2.13 declared-distance table from the currently effective Finnish and Swedish AIPs.
2. Add all published reduced/intersection take-off distances and keep them distinct from full-runway distances.
3. Add a repeatable AIP update/import process and validate the dataset against amendments and NOTAM.
4. Digitise AFM performance graphs and independently validate any interpolation engine before operational consideration.

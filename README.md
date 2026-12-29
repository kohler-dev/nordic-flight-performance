# Nordic Flight Performance

iPad-first aircraft performance planning and planned-vs-actual flight log for Finnish and Swedish aerodromes.

## Current prototype
The initial standalone HTML prototype is available in this repository as `nordic_flight_performance_v2.html` once uploaded. It includes a searchable Finland/Sweden aerodrome directory seed, METAR/TAF lookup links, flight-record fields, local browser storage and JSON export.

## Safety boundary
Development prototype only. Not approved operational flight-planning or dispatch software. Always verify current AFM/POH and supplements, AIP, NOTAM, runway condition, declared distances, aerodrome status/access and weather from official sources. The performance engine is not validated for arbitrary flight conditions.

## Planned data layout
- `data/airports.json`: airport identity and directory provenance.
- `data/runways.json`: runway ends, TORA, TODA, ASDA, LDA, surface, source, effective date and verification status. Keep empty until reconciled against official sources.
- `data/aircraft/`: independent performance data for each exact aircraft variant and AFM revision.
- `src/`: interface and calculation modules.
- `api/`: server-side weather proxy with observation timestamps and stale-data handling.

## Data priorities
1. Reconcile Finnish and Swedish aerodrome lists against current national AIPs.
2. Populate runway declared distances from official AIP AD 2 / aerodrome operator sources.
3. Add a server-side METAR/TAF integration; do not expose credentials in client code.
4. Digitise AFM chart data with page references, valid ranges and test cases.
5. Add planned-vs-actual comparisons and exportable flight records.

OurAirports may be used for discovery/cross-checking, not as authoritative declared runway distances. AviationWeather.gov is the intended METAR/TAF data source.

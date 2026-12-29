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


## Integration status (29 Dec 2026)

- Live METAR/TAF proxy: implemented in `api/weather.js`; deploy on Vercel (or another host with an equivalent serverless route) before the UI can call it. AviationWeather.gov documents worldwide METAR/TAF products and disallows cross-origin browser requests, so the app uses a same-origin server-side proxy.
- Aerodrome directory: 224-entry provisional seed (82 Finland, 142 Sweden), loaded from `data/airports.json.zlib.b64`. It includes smaller fields such as EFOP and EFVP. This seed is not yet reconciled with the currently effective AIPs.
- Current official AIP portals: Finland currently effective issue 24 Dec 2026; Sweden currently effective issue 26 Nov 2026. Reconcile all directory entries and runway data against those editions and NOTAM before treating the dataset as current.
- Runway data: schema only; no runway records are populated. Never infer TORA/TODA/ASDA/LDA from physical runway dimensions.

See [DEPLOYMENT.md](DEPLOYMENT.md) for deployment steps and interpretation limits.

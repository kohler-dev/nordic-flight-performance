# Nordic Flight Performance

iPad-first aircraft performance test bench and planned-vs-actual flight log for Finnish and Swedish aerodromes.

## Current build
- Searchable provisional Finland/Sweden aerodrome index (224 entries, including smaller fields).
- AFM test bench for the exact supplied DV20 Katana 100 Rev 1 and DA40 D Rev 8 manuals.
- Built-in exact AFM example points for validating chart-reading and correction workflows.
- Manual AFM chart-output entry; no unapproved interpolation or extrapolation.
- AFM-specified dry-grass and exact 2% slope corrections where supported.
- Numeric TORA/TODA/LDA margins, without a pass/fail or dispatch decision.
- Planned-versus-actual flight log, local browser storage and JSON export.
- Weather integration is intentionally not exposed in the current UI; the proxy is retained for a later phase.

## Important limits
This is a performance-testing prototype, not approved operational flight-planning or dispatch software. It does not derive distances from arbitrary pressure altitude, temperature, mass and wind. Users must read the appropriate output from the current approved AFM chart and enter it. Runway declared distances must be entered from current official sources. The app does not infer TORA/TODA/ASDA/LDA from physical runway dimensions.

DA40 NG and Cessna 150H are placeholders only; no performance model is enabled for those variants.

## Data layout
- `data/airports.json.zlib.b64`: provisional aerodrome directory seed.
- `data/runways.json`: runway-data schema, no verified runway records yet.
- `data/aircraft/performance-tests.json`: AFM example vectors and explicitly supported corrections.
- `api/weather.js`: dormant server-side weather proxy reserved for later integration.
- `PERFORMANCE_TESTING.md`: exact test vectors, workflow and interpretation boundaries.
- `DEPLOYMENT.md`: deployment guidance.

## Next validation work
1. Test the built-in vectors against the same AFM revisions.
2. Reconcile airport and runway data against currently effective national AIPs.
3. Add official runway-end declared distances with source and effective date.
4. Only after chart digitisation and independent validation, consider automated chart interpolation.
5. Add live METAR/TAF later.

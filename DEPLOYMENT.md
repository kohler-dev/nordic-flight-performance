# SEP Performance Calculator — deployment

## Live METAR deployment

The calculator includes a Vercel serverless function at `api/weather.js`. It proxies the AviationWeather.gov METAR API because that provider does not allow browser cross-origin requests. The static calculator alone cannot call the provider directly.

To enable live METAR:

1. Sign in to [Vercel](https://vercel.com/) and import `kohler-dev/nordic-flight-performance` from GitHub.
2. Select the repository root as the project root and the **Other** framework preset.
3. Select the **Other** framework preset. Keep the output directory at the repository root (`.`); no frontend build command is needed. The small `package.json` only marks the API function as a native JavaScript module.
4. Deploy the project.
5. Open the Vercel deployment URL and select a Finnish aerodrome. The calculator will request its latest METAR from `/api/weather?icao=EFHK`.

Vercel will redeploy when changes are pushed to the connected branch. No API key or environment variable is required for AviationWeather.gov.

## GitHub Pages fallback

GitHub Pages can continue serving the static calculator, but it does not execute `api/weather.js`. On the GitHub Pages URL, the calculator and manual weather inputs remain usable, while the live METAR panel explains that a serverless deployment is required. Use the Vercel URL for live weather.

## Weather integration behaviour

- Latest available METAR is requested when a Finnish aerodrome is selected; manual refresh is available.
- The proxy queries the AviationWeather.gov decoded JSON endpoint, limits the query to one ICAO code and the previous three hours, and caches the result briefly.
- OAT is populated from the reported temperature.
- Pressure altitude is estimated from the provider's station elevation and QNH using the standard-atmosphere approximation. Check the inputs and current approved performance source before use.
- Wind direction, speed and gust are displayed, but the headwind/tailwind runway component remains a manual entry. The app does not infer a magnetic/true heading conversion.
- Manual OAT and pressure-altitude edits are preserved during refresh. **Apply METAR** deliberately reapplies the reported values.
- The observation timestamp and age are shown; reports older than 90 minutes are marked stale.

A METAR is an observation, not a forecast or a guarantee of conditions at take-off or landing time. METAR availability, observation age, AIP, NOTAM and actual runway conditions must be checked independently.

## Local development

Serve the repository root with a local server that supports Vercel-style API routes (for example, Vercel CLI with `vercel dev`). Opening `index.html` as a `file://` URL is not supported because the browser restricts local data fetches.

## Operational safety

This prototype is for software testing and familiarisation only. It is not approved operational flight-planning or dispatch software. Use the current approved AFM/POH for the individual aircraft, confirm modifications and equipment, and check current AIP, AIP SUP, NOTAM and actual runway condition information.

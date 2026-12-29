# Deployment and weather integration

## Weather proxy
The UI calls `/api/weather?icao=EFHK&type=metar` or `type=taf`. The Vercel Node serverless function in `api/weather.js` validates Finnish EFxx and Swedish ESxx ICAO identifiers, calls the AviationWeather.gov Data API, limits the METAR query to the latest three hours, and returns the raw report with a retrieval timestamp. CDN caching is 60 seconds.

The browser cannot call the provider directly because AviationWeather.gov documents that cross-origin resource sharing is not permitted. Keep the proxy same-origin. The provider documents worldwide METAR and TAF coverage, rate limits, and 204 responses when no data is available.

## Deploy
1. Import this GitHub repository into Vercel.
2. Use the repository root as the project root and the default static build (no build command required).
3. Deploy. Vercel detects `api/weather.js` as a serverless function.
4. Open the deployed app and test EFHK / METAR and EFOP / METAR. Some aerodromes do not have a weather-reporting station; a no-report response is expected in that case.
5. Check the function logs and provider status if requests fail.

GitHub Pages alone will serve the HTML but will not run the Node API function. Use a host that supports the Vercel function convention or port the function to that host's serverless runtime.

## Interpretation
The METAR observation age label is a UI freshness hint only. The 90-minute "old report" warning is not an aviation validity threshold and does not establish suitability for flight. Raw METAR/TAF is preserved in each saved flight record together with provider retrieval timestamps. Always obtain the required current official briefing and NOTAM.

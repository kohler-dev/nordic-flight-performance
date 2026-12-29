# SEP Performance Calculator — deployment

## Static performance-test build (no live weather required)

The calculator (`index.html`) and its companion [References & sources page](references.html) use relative paths and can run as a static site. To publish it with GitHub Pages:

1. Open the repository: https://github.com/kohler-dev/nordic-flight-performance
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then Save.
5. Wait for the Pages deployment to finish. Open the URL shown in Settings → Pages.

The app reads the aerodrome directory and AFM test vectors as static files. It does not need the weather API route or serverless hosting for the current test build. Weather is intentionally absent from the UI.

## Future weather integration
`api/weather.js` is retained as a dormant server-side proxy for later. GitHub Pages does not execute this function. When weather is reintroduced, deploy the project on Vercel or another serverless host and re-enable the weather UI against the same-origin proxy.

## Local development
Serve the repository root with any static HTTP server. Do not open `index.html` as a `file://` URL because browsers restrict local fetches of the directory and aircraft JSON files.

## Operational safety
This prototype is for software testing and familiarisation only. It is not approved operational flight-planning or dispatch software. Use current approved aircraft manuals, supplements, current AIP, NOTAM and actual runway condition information.

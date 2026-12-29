// Vercel serverless proxy for the AviationWeather.gov Data API.
export default async function handler(req, res) {
  if (req.method && req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const icao = String(req.query?.icao || '').trim().toUpperCase();
  if (!/^EF[A-Z0-9]{2}$/.test(icao)) {
    return res.status(400).json({ error: 'Use a Finnish EFxx ICAO aerodrome code.' });
  }

  const url = new URL('https://aviationweather.gov/api/data/metar');
  url.searchParams.set('ids', icao);
  url.searchParams.set('format', 'json');
  url.searchParams.set('hours', '3');

  try {
    const upstream = await fetch(url.toString(), {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'NordicFlightPerformance/1.0 (METAR lookup)'
      },
      signal: AbortSignal.timeout(12000)
    });

    if (upstream.status === 204) {
      return res.status(404).json({ error: 'No METAR is available for ' + icao + ' in the provider look-back window.' });
    }
    if (!upstream.ok) {
      return res.status(502).json({ error: 'AviationWeather.gov returned HTTP ' + upstream.status + '.' });
    }

    const body = await upstream.json();
    const reports = Array.isArray(body) ? body : [body];
    const observation = reports
      .filter(report => report && report.icaoId === icao && Number.isFinite(Number(report.obsTime)))
      .sort((a, b) => Number(b.obsTime) - Number(a.obsTime))[0];

    if (!observation) {
      return res.status(404).json({ error: 'No recent METAR observation found for ' + icao + '.' });
    }

    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=30');
    res.setHeader('X-Weather-Provider', 'AviationWeather.gov');
    return res.status(200).json({
      icao,
      source: 'AviationWeather.gov Data API',
      fetchedAt: new Date().toISOString(),
      observation
    });
  } catch (error) {
    return res.status(504).json({ error: 'Weather provider timed out or could not be reached.' });
  }
}

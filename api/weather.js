// Vercel serverless proxy for AviationWeather.gov Data API.
export default async function handler(req, res) {
  const icao = String(req.query.icao || '').toUpperCase();
  const type = String(req.query.type || 'metar').toLowerCase();
  if (!/^(EF|ES)[A-Z0-9]{2}$/.test(icao)) return res.status(400).json({ error: 'Use a Finnish EFxx or Swedish ESxx ICAO code.' });
  if (!['metar', 'taf'].includes(type)) return res.status(400).json({ error: 'type must be metar or taf.' });
  const url = new URL('https://aviationweather.gov/api/site/' + type);
  url.searchParams.set('ids', icao); url.searchParams.set('format', 'raw');
  if (type === 'metar') url.searchParams.set('hours', '3');
  try {
    const upstream = await fetch(url, { headers: { 'User-Agent': 'NordicFlightPerformance/0.1' }, signal: AbortSignal.timeout(10000) });
    const report = upstream.status === 204 ? '' : await upstream.text();
    if (!upstream.ok && upstream.status !== 204) return res.status(502).json({ error: 'Weather provider error.', providerStatus: upstream.status });
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=30');
    return res.status(200).json({ icao, type, source: 'AviationWeather.gov Data API', fetchedAt: new Date().toISOString(), providerStatus: upstream.status, report: report.trim() });
  } catch (error) { return res.status(504).json({ error: 'Weather provider timed out or could not be reached.' }); }
}
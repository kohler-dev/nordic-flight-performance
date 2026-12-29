// Vercel Function: same-origin proxy for AviationWeather.gov METAR data.
export async function GET(request) {
  const requestUrl = new URL(request.url);
  const icao = String(requestUrl.searchParams.get('icao') || '').trim().toUpperCase();

  if (!/^EF[A-Z0-9]{2}$/.test(icao)) {
    return Response.json({ error: 'Use a Finnish EFxx ICAO aerodrome code.' }, { status: 400 });
  }

  const providerUrl = new URL('https://aviationweather.gov/api/data/metar');
  providerUrl.searchParams.set('ids', icao);
  providerUrl.searchParams.set('format', 'json');
  providerUrl.searchParams.set('hours', '3');

  try {
    const upstream = await fetch(providerUrl.toString(), {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'NordicFlightPerformance/1.0 (METAR lookup)'
      },
      signal: AbortSignal.timeout(12000)
    });

    if (upstream.status === 204) {
      return Response.json(
        { error: 'No METAR is available for ' + icao + ' in the provider look-back window.' },
        { status: 404 }
      );
    }
    if (!upstream.ok) {
      return Response.json(
        { error: 'AviationWeather.gov returned HTTP ' + upstream.status + '.' },
        { status: 502 }
      );
    }

    const body = await upstream.json();
    const reports = Array.isArray(body) ? body : [body];
    const observation = reports
      .filter(report => report && report.icaoId === icao && Number.isFinite(Number(report.obsTime)))
      .sort((a, b) => Number(b.obsTime) - Number(a.obsTime))[0];

    if (!observation) {
      return Response.json(
        { error: 'No recent METAR observation found for ' + icao + '.' },
        { status: 404 }
      );
    }

    return Response.json({
      icao,
      source: 'AviationWeather.gov Data API',
      fetchedAt: new Date().toISOString(),
      observation
    }, {
      headers: {
        'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=30',
        'X-Weather-Provider': 'AviationWeather.gov'
      }
    });
  } catch (error) {
    return Response.json(
      { error: 'Weather provider timed out or could not be reached.' },
      { status: 504 }
    );
  }
}

// Replaces the AI-search prospecting entirely (2026-08-04, per Shane's direction
// to use Outscraper only). Outscraper pulls real Google Maps listing data
// directly, so there's no AI reasoning needed to judge "does this business have
// a website," Google's own listing data already answers that. Far faster
// (~10 seconds for 50+ businesses vs ~5 minutes for a handful via AI search)
// and far cheaper (this basic search has billed $0.00 in testing, well within
// free tier). Phone number comes through directly in the same call, no
// separate contact lookup needed. Email is not available through this endpoint.

export async function outscraperSearch(city, state, category) {
  const apiKey = process.env.OUTSCRAPER_API_KEY;
  if (!apiKey) throw new Error('OUTSCRAPER_API_KEY not set in .env');

  const query = `${category} in ${city}, ${state}`;
  const url = new URL('https://api.app.outscraper.com/maps/search-v3');
  url.searchParams.set('query', query);
  url.searchParams.set('limit', '100');
  url.searchParams.set('async', 'false');

  const response = await fetch(url, {
    headers: { 'X-API-KEY': apiKey },
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    throw new Error(`Outscraper request failed: ${response.status} ${await response.text()}`);
  }

  const body = await response.json();
  const results = body.data?.[0] || [];

  // Same candidate shape the rest of the pipeline already expects, so this
  // slots into daily-pipeline.mjs without changing anything downstream.
  return results.map((r) => ({
    business_name: r.name,
    location_hint: `${r.city || city}, ${r.state_code || state}`,
    has_website: Boolean(r.website),
    website_notes: r.website ? `Has a website: ${r.website}` : 'No website listed on Google Maps.',
    is_good_prospect: !r.website,
    reason: r.website ? 'Already has a website.' : `No website, ${r.reviews ?? 0} real reviews on Google.`,
    phone: r.phone || '',
    email: '', // not available through this endpoint
    reviews: r.reviews ?? 0,
  }));
}

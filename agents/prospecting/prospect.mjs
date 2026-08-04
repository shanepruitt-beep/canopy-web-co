import Anthropic from '@anthropic-ai/sdk';

const prospectSchema = {
  type: 'object',
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          business_name: { type: 'string' },
          location_hint: { type: 'string', description: 'City/area this business appears to serve, from what was found' },
          has_website: { type: 'boolean', description: 'True if they have their own real website, not just a Facebook page or directory listing' },
          website_notes: { type: 'string', description: 'What was actually found: no site, Facebook only, an outdated-looking site, a solid modern site, etc.' },
          is_good_prospect: { type: 'boolean', description: 'True if no website or a weak one (a real target). False if they already have a solid modern site (skip them).' },
          reason: { type: 'string', description: 'Short reason for the is_good_prospect call.' },
          phone: { type: 'string', description: 'Phone number if it showed up naturally in what was already found (Google Business Profile, Facebook, a directory listing). Empty string if none was seen, never worth a dedicated extra search for this alone.' },
          email: { type: 'string', description: 'Email address if it showed up naturally in what was already found (an About/contact section on Facebook or Google Business Profile). Empty string if none was seen, never worth a dedicated extra search for this alone.' },
        },
        required: ['business_name', 'location_hint', 'has_website', 'website_notes', 'is_good_prospect', 'reason', 'phone', 'email'],
        additionalProperties: false,
      },
    },
  },
  required: ['candidates'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You are finding potential clients for a web design agency that targets small local businesses with no website or a weak one. You'll be told which category of business to search for in a given city, could be any small local trade or service business.

Search for that category of business in the given city. For each one you find, note what you actually see: do they have their own real website, just a Facebook page, just a directory listing (Yelp, Angi, Google Business Profile with no linked site), or nothing findable online at all. Also note a phone number and email address if you happen to see either while looking (a Google Business Profile, Facebook page, or directory listing usually shows a phone; an email tends to show up in a Facebook About/contact section), but don't spend extra searches hunting for either specifically, this pass is about finding businesses and their web presence, not a deep contact-info search.

Prioritize small, independently run operations over larger regional chains or franchises, those are worse cold outreach targets, they usually already have marketing. Also prioritize businesses that show real signs of an established, active operation (real customer reviews, a real address, a real phone number) over ones with barely any online presence at all, a business with proven demand but no website is a much better prospect than one that might not really be active.

Only include businesses you actually found through search. Never invent a business name, a phone number, an email address, or guess at their website status, if you can't tell, say so in website_notes rather than assuming either way. Leave phone or email empty rather than guessing.

Mark is_good_prospect true only for businesses with no website or a genuinely weak one (outdated, broken, just a Facebook page). Mark it false for anyone who already has a solid modern site, they're not a fit for this pitch.`;

export async function findProspects(city, state, category = 'tree service') {
  // A firm timeout with only 1 retry (down from the SDK default of 2) bounds the
  // worst case at ~16 minutes instead of the ~60 minutes a slow city could hit
  // with the default maxRetries=2 combined with a long timeout. Overnight testing
  // 2026-08-02 showed real cities hanging up to 88 minutes before failing, this
  // caps that hard. See also: fewer search iterations below, for the same reason.
  const client = new Anthropic({ timeout: 8 * 60 * 1000, maxRetries: 1 });

  const response = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 8192,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 5 }],
    messages: [
      {
        role: 'user',
        content: `Find ${category} businesses in ${city}, ${state}. Search thoroughly, then write up everything you found in plain text notes.`,
      },
    ],
  });

  if (response.stop_reason === 'pause_turn') {
    throw new Error('Search hit the server-side iteration limit before finishing. Not yet handled, needs a follow-up request to resume.');
  }

  const findings = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n\n');

  if (!findings.trim()) {
    throw new Error('No findings were produced, the search may not have found anything.');
  }

  // Structuring is a separate call fed only the plain-text findings above, not the raw
  // search tool_use/tool_result blocks from the first call, those can carry many KB of
  // web page snippets per search and cost real money to resend for no benefit here.
  const followUp = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 8192,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    output_config: {
      format: {
        type: 'json_schema',
        schema: prospectSchema,
      },
    },
    messages: [
      {
        role: 'user',
        content: `Here are research findings on ${category} businesses in ${city}, ${state}:\n\n${findings}\n\nCompile everything found above into the structured format. Only include businesses actually found through search.`,
      },
    ],
  });

  const textBlock = followUp.content.find((b) => b.type === 'text');
  if (!textBlock) {
    throw new Error(`No text block in follow-up response, stop_reason: ${followUp.stop_reason}`);
  }
  if (followUp.stop_reason === 'max_tokens') {
    throw new Error(`Follow-up response hit the token cap before finishing (${city}, ${state} likely has more businesses than the cap allows), output is truncated and can't be parsed.`);
  }
  return JSON.parse(textBlock.text).candidates;
}

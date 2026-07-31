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
        },
        required: ['business_name', 'location_hint', 'has_website', 'website_notes', 'is_good_prospect', 'reason'],
        additionalProperties: false,
      },
    },
  },
  required: ['candidates'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You are finding potential clients for a web design agency that targets small tree removal and storm damage tree service companies with no website or a weak one.

Search for tree service companies in the given city. For each one you find, note what you actually see: do they have their own real website, just a Facebook page, just a directory listing (Yelp, Angi, Google Business Profile with no linked site), or nothing findable online at all.

Prioritize small, independently run operations over larger regional chains or franchises, those are worse cold outreach targets, they usually already have marketing.

Only include businesses you actually found through search. Never invent a business name, and never guess at their website status, if you can't tell, say so in website_notes rather than assuming either way.

Mark is_good_prospect true only for businesses with no website or a genuinely weak one (outdated, broken, just a Facebook page). Mark it false for anyone who already has a solid modern site, they're not a fit for this pitch.`;

export async function findProspects(city, state) {
  const client = new Anthropic();

  const response = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 8 }],
    messages: [
      {
        role: 'user',
        content: `Find tree service companies in ${city}, ${state}. Search thoroughly, then compile a structured list of what you found.`,
      },
    ],
  });

  if (response.stop_reason === 'pause_turn') {
    throw new Error('Search hit the server-side iteration limit before finishing. Not yet handled, needs a follow-up request to resume.');
  }

  // Web search runs as tool use, so the final structured answer needs a follow-up
  // request once Claude is done searching, asking it to format everything it found.
  const followUp = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    output_config: {
      format: {
        type: 'json_schema',
        schema: prospectSchema,
      },
    },
    messages: [
      {
        role: 'user',
        content: `Find tree service companies in ${city}, ${state}. Search thoroughly, then compile a structured list of what you found.`,
      },
      { role: 'assistant', content: response.content },
      {
        role: 'user',
        content: 'Now compile everything you found into the structured format. Only include businesses you actually found through search above.',
      },
    ],
  });

  const textBlock = followUp.content.find((b) => b.type === 'text');
  if (!textBlock) {
    throw new Error(`No text block in follow-up response, stop_reason: ${followUp.stop_reason}`);
  }
  return JSON.parse(textBlock.text).candidates;
}

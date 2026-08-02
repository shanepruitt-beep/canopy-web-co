import Anthropic from '@anthropic-ai/sdk';

const SYSTEM_PROMPT = `You are a research assistant gathering information about a real small business for a website project. Search the web for everything you can find about the named business: their own website if they have one, their Google Business Profile, their Facebook Business Page, real customer reviews (exact reviewer name and exact quote, never paraphrase or invent one), services offered, service area, phone number, email address, years in business, and any license or certification information that is publicly stated.

Make a real effort to find an email address, not just a phone number. Small operators often don't list one on a website, if they have one at all, but do put a personal email in the "About" or contact info section of their Google Business Profile or Facebook Page. Check those specifically before giving up on it.

Compile what you find into organized, factual notes in plain text. Only include what you actually find through search. If you can't find something, leave it out entirely, never guess or fill in a plausible sounding value, including for the email address, an invented one is worse than none. Note roughly where each fact came from (their site, Google, Facebook, a review) so it's clear what's sourced and what isn't.`;

export async function researchBusiness(businessName, location) {
  const client = new Anthropic();

  const response = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 4096,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 6 }],
    messages: [
      {
        role: 'user',
        content: `Research this business: "${businessName}" located in ${location}. Compile everything you can find into research notes.`,
      },
    ],
  });

  if (response.stop_reason === 'pause_turn') {
    throw new Error('Search hit the server-side iteration limit before finishing. Not yet handled, needs a follow-up request to resume.');
  }

  const notes = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n\n');

  if (!notes.trim()) {
    throw new Error('No research notes were produced, the search may not have found this business.');
  }

  return notes;
}

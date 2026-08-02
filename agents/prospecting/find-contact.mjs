import Anthropic from '@anthropic-ai/sdk';

const SYSTEM_PROMPT = `You are looking up a single business's contact info, nothing else. Search for the business by name and location, check their Google Business Profile, Facebook page, Yelp, Angi, or their own site if they have one.

Reply with exactly two lines, nothing else:
PHONE: <the number> or PHONE: NOT FOUND
EMAIL: <the address> or EMAIL: NOT FOUND

Never guess or invent a number or address.`;

export async function findContact(businessName, city, state) {
  const client = new Anthropic({ timeout: 5 * 60 * 1000 });

  const response = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 1024,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 2 }],
    messages: [
      {
        role: 'user',
        content: `Business: "${businessName}", located in ${city}, ${state}. Find their phone number and email address.`,
      },
    ],
  });

  const text = response.content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('\n');

  const phoneMatch = text.match(/PHONE:\s*(.+)/i);
  const emailMatch = text.match(/EMAIL:\s*(.+)/i);

  const phone = phoneMatch && !/NOT FOUND/i.test(phoneMatch[1]) ? phoneMatch[1].trim() : null;
  const email = emailMatch && !/NOT FOUND/i.test(emailMatch[1]) ? emailMatch[1].trim() : null;

  return { phone, email };
}

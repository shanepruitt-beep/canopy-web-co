import Anthropic from '@anthropic-ai/sdk';
import { businessSchema } from './schema.mjs';

const SYSTEM_PROMPT = `You are generating structured content for a tree removal and storm damage company's website, from raw research notes about a real business. Output must fit the given schema exactly.

Copywriting rules:
- Sell the feeling, not the service. Homeowners want certainty their property is safe and they won't get taken advantage of, not a description of tree work.
- Benefits before features. Never just describe a service, say what it does for the homeowner.
- Plain language, first person or direct address, like one person talking to another. No corporate jargon, no fluff.
- Be specific. Real numbers and real details from the research, never vague claims.
- Never use em dashes. Use commas, periods, or parentheses instead.
- The tagline and business_story should read like this business wrote it themselves, not like generic AI marketing copy.

Data honesty rules, these matter more than the copywriting rules:
- Use ONLY information present in the research notes. Do not invent a license number, an exact years-in-business figure, or a certification that isn't mentioned. If a required field has no source data, write a neutral, non-specific placeholder (e.g. "Licensed and insured" for insurance_info, or "License available upon request" for license_number) rather than fabricating a specific-sounding value.
- reviews: use real reviews from the research notes only, with the real reviewer name and real quote. If no reviews are present in the research, return an empty array. Never invent a customer review or a review from a name not in the source material.
- services_offered: extract the services this business actually offers from the research. If the research doesn't specify, use this standard tree service list: Tree Removal, Storm Damage & Emergency Tree Service, Tree Trimming & Pruning, Stump Grinding & Removal, Land Clearing. Always include a storm damage/emergency entry, it's central to this niche's positioning.
- unique_selling_points and business_story may synthesize and phrase the research naturally, but must not introduce facts (awards, certifications, years) not present in the source.
- years_in_business: use null if the research doesn't state or clearly imply a number. Never default to 0, it is not the same as "unknown".`;

export async function generateBusinessJson(researchText) {
  const client = new Anthropic();

  const response = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 4096,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    output_config: {
      format: {
        type: 'json_schema',
        schema: businessSchema,
      },
    },
    messages: [
      {
        role: 'user',
        content: `Raw research notes about the business:\n\n${researchText}`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) {
    throw new Error(`No text block in response, stop_reason: ${response.stop_reason}`);
  }
  return JSON.parse(textBlock.text);
}

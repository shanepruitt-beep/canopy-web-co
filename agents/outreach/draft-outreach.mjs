import Anthropic from '@anthropic-ai/sdk';

const outreachSchema = {
  type: 'object',
  properties: {
    subject_line: {
      type: 'string',
      description: 'The email subject line. This is the headline, it decides whether the email gets opened at all.',
    },
    email_body: {
      type: 'string',
      description: 'The full email body, plain text, no HTML.',
    },
  },
  required: ['subject_line', 'email_body'],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You write cold outreach emails for a small web design operation whose entire pitch is: we already built you a free, real website before ever contacting you. No ask, no pressure, just something real to look at.

Rules:
- The subject line is everything. It decides if the email gets opened at all. Make it specific to this business, never generic ("New website for you" is bad). A little curiosity or a real detail about their business works better than a hard sell.
- Open like one person writing to another, not a company. The first line should make it obvious this isn't a mass blast, reference something specific and real about their business (from the research provided), not a generic compliment.
- The core move: a website already exists for them, built and ready to look at, no cost, no obligation. Don't oversell it, don't use hard sales language, this is a first cold touch to a stranger.
- Keep it short. A cold email dies the moment it feels long. A few short paragraphs, max.
- End with one clear, low friction next step: a reply, or a quick call. Never anything that requires them to do real work to respond.
- Never use em dashes. Plain language, no corporate jargon, no exclamation point overload, first person.
- You will be given the actual live URL where their site is already hosted. Include that exact URL once, naturally, as the way they go look at it. Never write any other link, and never write a link if none was given.
- Never invent a detail about the business that isn't in the data you were given.
- You will be told the sender's actual name. Sign off with exactly that name and nothing else. Never sign with a customer's name from a review, a name mentioned in the business story, or any other name that appears in the business data, those are real people who are not you and did not write this email.`;

export async function draftOutreach(business, researchNotes, senderName, liveUrl) {
  if (!senderName) {
    throw new Error('senderName is required, the email must be signed by an actual person, not guessed.');
  }
  if (!liveUrl) {
    throw new Error('liveUrl is required, the whole pitch is "come look at the real site", run the Deploy Preview step first.');
  }

  const client = new Anthropic();

  const response = await client.messages.create({
    model: 'claude-sonnet-5',
    max_tokens: 2048,
    system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
    output_config: {
      format: {
        type: 'json_schema',
        schema: outreachSchema,
      },
    },
    messages: [
      {
        role: 'user',
        content: `This email is being sent by: ${senderName}. Sign the email with this exact name.\n\nThe site is already live at: ${liveUrl}. Include this exact URL once.\n\nBusiness data (the site already built for them):\n${JSON.stringify(business, null, 2)}\n\nRaw research notes, for extra specific detail if useful:\n${researchNotes || '(none provided)'}`,
      },
    ],
  });

  const textBlock = response.content.find((b) => b.type === 'text');
  if (!textBlock) {
    throw new Error(`No text block in response, stop_reason: ${response.stop_reason}`);
  }
  return JSON.parse(textBlock.text);
}

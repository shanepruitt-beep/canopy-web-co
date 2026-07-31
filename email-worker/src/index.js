// Cloudflare Email Worker, triggered by incoming mail to replies@canopywebco.com
// (configured via Cloudflare Email Routing). Stores each reply in the REPLIES KV
// namespace so a separate agent can read it and draft a response, no auto-reply
// or forwarding happens here, this is capture only.

function streamToText(readable) {
  return new Response(readable).text();
}

export default {
  async email(message, env, ctx) {
    const from = message.from;
    const to = message.to;
    const subject = message.headers.get('subject') || '(no subject)';
    const body = await streamToText(message.raw);

    const key = `reply:${new Date().toISOString()}:${crypto.randomUUID()}`;
    await env.REPLIES.put(
      key,
      JSON.stringify({
        from,
        to,
        subject,
        raw_body: body,
        received_at: new Date().toISOString(),
        processed: false,
      }),
    );
  },
};

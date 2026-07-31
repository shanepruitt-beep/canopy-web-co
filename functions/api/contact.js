// Cloudflare Pages Function, handles POST /api/contact from the site's lead form.
// Stores the submission in the LEADS KV namespace (see wrangler.toml) so it doesn't
// just vanish. Photo uploads are not stored yet, that would need R2 (object storage),
// a separate piece not built yet, known limitation, not an oversight.

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const formData = await request.formData();

    const lead = {
      name: formData.get('name') || '',
      phone: formData.get('phone') || '',
      email: formData.get('email') || '',
      address: formData.get('address') || '',
      service: formData.get('service') || '',
      emergency: formData.get('emergency') === 'on',
      message: formData.get('message') || '',
      submitted_at: new Date().toISOString(),
    };

    if (!lead.name || !lead.phone) {
      return new Response('Name and phone are required.', { status: 400 });
    }

    const key = `lead:${lead.submitted_at}:${crypto.randomUUID()}`;
    await env.LEADS.put(key, JSON.stringify(lead));

    const redirectUrl = new URL('/contact', request.url);
    redirectUrl.searchParams.set('submitted', 'true');
    return Response.redirect(redirectUrl.toString(), 303);
  } catch (err) {
    return new Response('Something went wrong submitting the form. Please call instead.', { status: 500 });
  }
}

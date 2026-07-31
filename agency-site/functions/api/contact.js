// Cloudflare Pages Function, handles POST /api/contact from Canopy Web Co.'s own contact
// form (a business reaching out directly, separate from the automated outreach pipeline).
// Stores the submission in the AGENCY_LEADS KV namespace.

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const formData = await request.formData();

    const lead = {
      name: formData.get('name') || '',
      business_name: formData.get('business_name') || '',
      email: formData.get('email') || '',
      phone: formData.get('phone') || '',
      message: formData.get('message') || '',
      submitted_at: new Date().toISOString(),
    };

    if (!lead.name || !lead.business_name || !lead.email) {
      return new Response('Name, business name, and email are required.', { status: 400 });
    }

    const key = `lead:${lead.submitted_at}:${crypto.randomUUID()}`;
    await env.AGENCY_LEADS.put(key, JSON.stringify(lead));

    const redirectUrl = new URL('/contact', request.url);
    redirectUrl.searchParams.set('submitted', 'true');
    return Response.redirect(redirectUrl.toString(), 303);
  } catch (err) {
    return new Response('Something went wrong submitting the form. Please try again.', { status: 500 });
  }
}

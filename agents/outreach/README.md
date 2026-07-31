# Outreach Agent

Drafts the actual cold email you'd send to a business, using the site already built for them and the research behind it. Does not send anything, that's the human review gate: it writes a draft to a file for you to read, edit if needed, and send yourself.

## Files

- `draft-outreach.mjs` — calls Claude with the copywriting rules (subject line is everything, specific over generic, no fabricated details, include the one real live URL and nothing else as a link) and returns a subject line + email body.
- `generate-outreach.mjs` — the command you run: looks up a business by slug (matching the filename in `data/generated/`), pulls its live preview URL from the CRM, drafts the email, saves it, and prints it to the terminal.

## Usage

```
node agents/outreach/generate-outreach.mjs <slug>
```

Requires the Deploy Preview step to have run first (`node agents/onboarding/deploy-preview.mjs <slug>`), the whole pitch of this email is "come look at the real site", so it needs a real link. The slug is the filename (minus `.json`) in `data/generated/`, the same slug the Website Generation and Research agents already use. If research notes exist for that slug too (`data/research/<slug>.txt`), they're used for extra specific detail.

Saves the draft to `data/outreach/<slug>.txt`.

## Why no send step yet

This is intentional, not a missing feature. Per the architecture in the vault (`AI Website Agency Workflow`), a human reviews every generated site and drafted outreach before anything goes out, at least until the pipeline has a track record. Automated sending is a later decision, not a default.

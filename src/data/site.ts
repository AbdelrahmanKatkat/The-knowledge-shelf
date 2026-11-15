/**
 * Site settings.
 *
 * FORM_ENDPOINT turns on sending book requests and notes by email. Leave it empty until you're ready.
 * Works with any service that accepts a JSON POST and forwards it to your inbox, e.g.
 *   Web3Forms:  https://api.web3forms.com/submit   (also set FORM_ACCESS_KEY; the key is public by design)
 *   Formspree:  https://formspree.io/f/<your-form-id>
 * Your email address never appears in this repo: you register it with the form service.
 */
export const FORM_ENDPOINT = '';
export const FORM_ACCESS_KEY = '';

export async function sendForm(subject: string, fields: Record<string, string>) {
  if (!FORM_ENDPOINT) throw new Error('Sending is not set up yet');
  const res = await fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ subject, ...(FORM_ACCESS_KEY ? { access_key: FORM_ACCESS_KEY } : {}), ...fields }),
  });
  if (!res.ok) throw new Error(`Send failed (${res.status})`);
}

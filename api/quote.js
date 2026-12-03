/**
 * POST /api/quote — Vercel serverless function behind the project enquiry form.
 * Validates the enquiry and emails it via Resend (https://resend.com).
 *
 * Environment variables (Vercel → Project → Settings → Environment Variables):
 *   RESEND_API_KEY    required. Resend API key.
 *   QUOTE_TO_EMAIL    optional. Inbox that receives enquiries (default xavier@xmbuilds.com).
 *   QUOTE_FROM_EMAIL  optional. Sender, on a domain verified in Resend,
 *                     e.g. "XM Builds Website <website@xmbuilds.com>".
 *                     Default is Resend's test sender, which can only deliver
 *                     to the email address the Resend account was created with.
 */

const ROLES = ['Homeowner', 'General Contractor', 'Property Manager / Real Estate Investor'];
const TYPES = ['New Construction', 'Renovation or Remodeling', 'General Contracting', 'Something Else'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isPhone = (v) => v.replace(/\D/g, '').length >= 10 && /^[\d\s()+.-]+$/.test(v);

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = null;
    }
  }
  if (!body || typeof body !== 'object') return res.status(400).json({ error: 'Invalid request' });

  // honeypot: real visitors never see or fill this field
  if (clean(body.website, 200)) return res.status(200).json({ ok: true });

  const role = clean(body.role, 100);
  const name = clean(body.name, 120);
  const contact = clean(body.contact, 160);
  const projectType = clean(body.projectType, 100);
  const details = clean(body.details, 5000);

  const contactIsEmail = EMAIL_RE.test(contact);
  if (!ROLES.includes(role) || !TYPES.includes(projectType) || !name || (!contactIsEmail && !isPhone(contact))) {
    return res.status(400).json({ error: 'Please check the form and try again.' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[quote] RESEND_API_KEY is not set');
    return res.status(500).json({ error: 'Email is not configured' });
  }

  const rows = [
    ['Who', role],
    ['Name', name],
    [contactIsEmail ? 'Email' : 'Phone', contact],
    ['Project type', projectType],
  ];
  const text = [...rows.map(([k, v]) => `${k}: ${v}`), '', 'Project details:', details || '(none given)'].join('\n');
  const html = `
    <h2 style="font-family:sans-serif;margin:0 0 16px">New project enquiry</h2>
    <table style="font-family:sans-serif;font-size:15px;border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#666">${esc(k)}</td><td style="padding:4px 0"><strong>${esc(v)}</strong></td></tr>`).join('')}
    </table>
    <h3 style="font-family:sans-serif;margin:24px 0 8px">Project details</h3>
    <p style="font-family:sans-serif;font-size:15px;white-space:pre-wrap;margin:0">${esc(details || '(none given)')}</p>`;

  const email = {
    from: process.env.QUOTE_FROM_EMAIL || 'XM Builds Website <onboarding@resend.dev>',
    to: [process.env.QUOTE_TO_EMAIL || 'xavier@xmbuilds.com'],
    subject: `New enquiry: ${projectType} (${name})`,
    text,
    html,
  };
  // hitting Reply in the inbox goes straight to the customer
  if (contactIsEmail) email.reply_to = contact;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(email),
    });
    if (!r.ok) {
      console.error('[quote] Resend error', r.status, await r.text());
      return res.status(502).json({ error: 'Could not send' });
    }
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[quote] send failed', err);
    return res.status(502).json({ error: 'Could not send' });
  }
}

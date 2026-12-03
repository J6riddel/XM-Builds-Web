/**
 * Project enquiry form (#quote). Validates, then either POSTs JSON to
 * quoteForm.endpoint or, while no endpoint is set, opens a pre-filled email.
 */
import { quoteForm, closing } from '../config.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isPhone = (v) => v.replace(/\D/g, '').length >= 10 && /^[\d\s()+.-]+$/.test(v);

export function initQuoteForm(root = document) {
  const wrap = root.querySelector('#quote');
  const form = wrap?.querySelector('.qf');
  if (!form) return;
  const status = form.querySelector('.qf-status');
  const submit = form.querySelector('[type="submit"]');
  const done = wrap.querySelector('.qf-done');

  const fail = (msg, field) => {
    status.textContent = msg;
    status.classList.add('is-error');
    field?.focus();
  };

  // clear the error as soon as the visitor starts fixing things
  form.addEventListener('input', () => {
    status.textContent = '';
    status.classList.remove('is-error');
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const name = (data.name || '').trim();
    const contact = (data.contact || '').trim();

    if (!data.role) return fail('Please tell us who you are.', form.querySelector('[name="role"]'));
    if (!name) return fail('Please add your name.', form.elements.name);
    if (!EMAIL_RE.test(contact) && !isPhone(contact)) {
      form.elements.contact.setAttribute('aria-invalid', 'true');
      return fail('Please add a valid phone number or email.', form.elements.contact);
    }
    if (!data.projectType) return fail('Please choose a project type.', form.querySelector('[name="projectType"]'));

    const payload = {
      role: data.role,
      name,
      contact,
      contactType: EMAIL_RE.test(contact) ? 'email' : 'phone',
      projectType: data.projectType,
      details: (data.details || '').trim(),
      website: data.website || '', // spam honeypot, normally empty
    };

    if (!quoteForm.endpoint) {
      const to = closing.columns[1].lines[1];
      const subject = `Project enquiry: ${payload.projectType} (${payload.name})`;
      const body = [
        `Who: ${payload.role}`,
        `Name: ${payload.name}`,
        `Phone / email: ${payload.contact}`,
        `Project type: ${payload.projectType}`,
        '',
        payload.details || '(no details given)',
      ].join('\n');
      location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      return;
    }

    submit.disabled = true;
    status.classList.remove('is-error');
    status.textContent = 'Sending…';
    try {
      const res = await fetch(quoteForm.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      form.hidden = true;
      done.hidden = false;
    } catch (err) {
      console.warn('[quote] submit failed', err);
      fail(`Something went wrong. Please call ${closing.columns[1].lines[0]} or email ${closing.columns[1].lines[1]}.`);
    } finally {
      submit.disabled = false;
    }
  });
}

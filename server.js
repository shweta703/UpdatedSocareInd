'use strict';

require('dotenv').config();

const express = require('express');
const nodemailer = require('nodemailer');

const PORT = Number(process.env.PORT) || 3000;
const MAIL_TO = process.env.MAIL_TO || 'societyscareforindigent@gmail.com';

const SUBJECT_LABELS = {
  volunteer: 'Volunteer Interest',
  donation: 'Donation Inquiry',
  visit: 'Visit Request',
  other: 'Other'
};

const ALLOWED_SUBJECTS = new Set(Object.keys(SUBJECT_LABELS));

function isValidEmail(s) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());
}

/** Prevent SMTP/header injection from names or pasted message content. */
function stripCrlf(s) {
  return String(s).replace(/[\r\n]/g, ' ');
}

const app = express();
app.use(express.json({ limit: '48kb' }));

/** Public frontend config (Web3Forms access key is designed for client-side use). */
app.get('/js/runtime-config.js', (_req, res) => {
  const web3formsAccessKey = process.env.WEB3FORMS_ACCESS_KEY || '';
  res.type('application/javascript');
  res.set('Cache-Control', 'no-store');
  res.send(
    `window.SOCARE_CONFIG=${JSON.stringify({ web3formsAccessKey })};`
  );
});

app.post('/api/contact', async (req, res) => {
  const raw = req.body || {};
  const name = stripCrlf(String(raw.name || '')).trim();
  const email = String(raw.email || '').trim().replace(/[\r\n]/g, '');
  const subjectKey = String(raw.subject || 'other').trim();
  const message = String(raw.message || '').trim();

  if (!name || name.length > 200) {
    return res.status(400).json({ error: 'Please enter a valid name (max 200 characters).' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (!ALLOWED_SUBJECTS.has(subjectKey)) {
    return res.status(400).json({ error: 'Please choose a valid subject.' });
  }
  if (message.length < 10) {
    return res.status(400).json({ error: 'Message must be at least 10 characters.' });
  }
  if (message.length > 5000) {
    return res.status(400).json({ error: 'Message is too long (max 5000 characters).' });
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (!smtpUser || !smtpPass) {
    console.error('Missing SMTP_USER or SMTP_PASS in environment.');
    return res.status(503).json({
      error: 'Contact form is not configured. Set SMTP credentials in a .env file on the server.'
    });
  }

  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = String(process.env.SMTP_SECURE || 'true').toLowerCase() !== 'false';

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user: smtpUser, pass: smtpPass }
  });

  const subjectLabel = SUBJECT_LABELS[subjectKey];
  const mailSubject = `[SoCare Website] ${subjectLabel}`;

  const textBody = [
    `New message from the website contact form`,
    ``,
    `Name: ${name}`,
    `Email: ${email}`,
    `Subject: ${subjectLabel}`,
    ``,
    message
  ].join('\n');

  const htmlBody = `
    <p><strong>New message</strong> from the SoCare website contact form.</p>
    <p><strong>Name:</strong> ${escapeHtml(name)}<br/>
    <strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a><br/>
    <strong>Subject:</strong> ${escapeHtml(subjectLabel)}</p>
    <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>
  `;

  try {
    await transporter.sendMail({
      from: `"SoCare Website" <${smtpUser}>`,
      to: MAIL_TO,
      replyTo: `${name} <${email}>`,
      subject: mailSubject,
      text: textBody,
      html: htmlBody
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('sendMail failed:', err.message);
    return res.status(502).json({
      error: 'Could not send your message. Please try again later or email us directly.'
    });
  }
});

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const root = __dirname;

/** Pretty URL aliases + legacy filename redirects (menu-aligned filenames are canonical). */
const PAGE_ALIASES = {
  '/about-socare-ind': '/about-socare-ind.html',
  '/programs-facilities': '/programs-facilities.html',
  '/mentor-young-minds': '/mentor-young-minds.html',
  '/how-you-can-help': '/how-you-can-help.html',
  '/about.html': '/about-socare-ind.html',
  '/programs.html': '/programs-facilities.html',
  '/challenges.html': '/mentor-young-minds.html',
  '/contact.html': '/how-you-can-help.html'
};

Object.entries(PAGE_ALIASES).forEach(([alias, target]) => {
  app.get(alias, (_req, res) => res.redirect(301, target));
});

app.use(express.static(root));

app.listen(PORT, () => {
  console.log(`SoCare site at http://localhost:${PORT}`);
  const key = process.env.WEB3FORMS_ACCESS_KEY;
  console.log(
    key
      ? 'Contact form: Web3Forms configured'
      : 'Contact form: set WEB3FORMS_ACCESS_KEY in .env'
  );
});

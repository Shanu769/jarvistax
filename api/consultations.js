import { head, put } from '@vercel/blob';
import { calculateEstimate, sheetSummary } from '../ui/tax-engine.mjs';
export const maxDuration = 60;

const services = new Set(['personal', 'business', 'cross', 'planning', 'notice', 'review', 'bookkeeping', 'foreign-reporting', 'indian-tax']);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

async function syncInquiryToSheet(record) {
  const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  const secret = process.env.GOOGLE_SHEET_WEBHOOK_SECRET;
  if (!url || !secret) throw new Error('Sheet webhook is not configured');
  const body = JSON.stringify({
    secret,
    submittedAt: record.created_at,
    firstName: record.firstName,
    lastName: record.lastName,
    email: record.email,
    phone: record.phone,
    service: record.service,
    situation: record.situation,
    message: record.message,
    plan: record.plan,
    submissionId: record.id,
  });
  let lastError;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body,
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error('Sheet webhook HTTP ' + response.status);
      const result = await response.json();
      if (!result?.ok) throw new Error('Sheet webhook did not confirm the request');
      return;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

export default async function consultation(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({error: 'Use POST'});
  }
  if (req.headers.origin && req.headers.origin !== 'https://' + req.headers.host) {
    return res.status(403).json({error: 'Invalid origin'});
  }
  if (!(req.headers['content-type'] || '').startsWith('application/json')) {
    return res.status(415).json({error: 'Use JSON'});
  }
  const payload = req.body;
  const name = typeof payload?.name === 'string' ? payload.name.trim() : '';
  const email = typeof payload?.email === 'string' ? payload.email.trim() : '';
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !services.has(payload?.service) || typeof payload?.token !== 'string' || !uuid.test(payload.token)) {
    return res.status(400).json({error: 'Invalid contact details'});
  }
  const optional = {};
  for (const [key, limit] of Object.entries({firstName:60,lastName:60,phone:30,situation:150,message:2000,plan:100})) {
    if (payload[key] !== undefined && (typeof payload[key] !== 'string' || payload[key].length > limit)) {
      return res.status(400).json({error:'Invalid inquiry field'});
    }
    optional[key] = payload[key]?.trim() || '';
  }
  if (payload.website) return res.status(400).json({error:'Unable to process request'});
  if (!optional.firstName || !optional.lastName || !optional.phone) return res.status(400).json({error:'Complete your name and phone number'});
  const phoneDigits = optional.phone.replace(/\D/g,'').length;
  if (!/^[+()0-9 .-]{7,30}$/.test(optional.phone) || phoneDigits < 7 || phoneDigits > 15) return res.status(400).json({error:'Check your phone number'});
  let estimator;
  if (payload.estimator !== undefined) {
    if (payload.estimatorConsent !== true || !optional.firstName || !optional.lastName || !optional.phone || optional.firstName.length + optional.lastName.length > 99) return res.status(400).json({error:'Complete your contact details and consent to share the estimate.'});
    try { estimator = calculateEstimate(payload.estimator); }
    catch (error) { return res.status(400).json({error:error.message}); }
    optional.message = sheetSummary(estimator);
    optional.situation = 'Tax estimator · 2026 · ' + estimator.input.mode;
    optional.plan = 'Tax estimator: ' + estimator.input.mode;
    if(payload.service !== 'planning') return res.status(400).json({error:'Invalid estimator service'});
  }
  const path = 'consultations/' + payload.token + '.json';
  const record = {...optional, ...(estimator ? {estimator,estimatorConsent:true} : {}), id: payload.token, name, email, service: payload.service, created_at: new Date().toISOString()};
  try {
    await put(path, JSON.stringify(record), {access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json'});
  } catch {
    // An interrupted response may be retried after storage already committed the first request.
    try { await head(path); } catch { return res.status(503).json({error: 'Unable to save request'}); }
  }
  try {
    await syncInquiryToSheet(record);
  } catch (error) {
    // Blob storage is already durable. Returning 503 lets the browser safely retry;
    // both storage targets use the submission UUID to prevent duplicate records.
    console.error('Inquiry sheet sync failed', {type:error?.name||'Error',reason:/^Sheet webhook HTTP \d+$/.test(error?.message)?error.message:error?.name==='TimeoutError'?'Sheet request timed out':'Sheet response was not confirmed'});
    return res.status(503).json({error: 'Request saved, but confirmation is still processing. Please retry.'});
  }
  return res.status(201).json({reference: 'JGA-' + payload.token.slice(0, 8).toUpperCase()});
}

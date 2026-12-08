import { head, put } from '@vercel/blob';

const services = new Set(['personal', 'business', 'cross', 'planning', 'notice', 'review', 'bookkeeping']);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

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
  if (optional.phone && (!/^[+()0-9 .-]{7,30}$/.test(optional.phone) || optional.phone.replace(/\D/g,'').length < 7 || optional.phone.replace(/\D/g,'').length > 15)) return res.status(400).json({error:'Check your phone number'});
  const path = 'consultations/' + payload.token + '.json';
  const record = {...optional, id: payload.token, name, email, service: payload.service, created_at: new Date().toISOString()};
  try {
    await put(path, JSON.stringify(record), {access: 'private', addRandomSuffix: false, allowOverwrite: false, contentType: 'application/json'});
  } catch {
    // An interrupted response may be retried after storage already committed the first request.
    try { await head(path); } catch { return res.status(503).json({error: 'Unable to save request'}); }
  }
  return res.status(201).json({reference: 'JGA-' + payload.token.slice(0, 8).toUpperCase()});
}

// Best-effort request limits for public endpoints. Counts live in one server instance, so this slows
// abuse but does not replace a Vercel Firewall rule. Requests without a client address are not counted.
const buckets = new Map();
const MAX_KEYS = 10000;

function clientAddress(req) {
  const h = req.headers || {};
  return String(h['x-vercel-forwarded-for'] || h['x-real-ip'] || h['x-forwarded-for'] || '').split(',')[0].trim();
}

// Returns true when the request may continue. Otherwise it has already answered with 429.
function allow(req, res, name, { max, windowMs }, now = Date.now()) {
  const address = clientAddress(req);
  if (!address) return true;
  const key = name + '|' + address;
  let entry = buckets.get(key);
  if (!entry || now - entry.start >= entry.windowMs) {
    if (buckets.size >= MAX_KEYS) {
      for (const [k, v] of buckets) if (now - v.start >= v.windowMs) buckets.delete(k);
      if (buckets.size >= MAX_KEYS) buckets.delete(buckets.keys().next().value);
    }
    entry = { start: now, windowMs, count: 0 };
    buckets.set(key, entry);
  }
  entry.count++;
  if (entry.count <= max) return true;
  res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.start + windowMs - now) / 1000))));
  res.setHeader('Cache-Control', 'no-store');
  res.status(429).json({ error: 'Too many requests. Wait a moment and try again.' });
  return false;
}

module.exports = { allow, clientAddress, reset: () => buckets.clear() };

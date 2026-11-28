const crypto = require('crypto');

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Signing secret: ADMIN_TOKEN_SECRET if set, otherwise derived from secrets the
// server already has. Changing ADMIN_PASSWORD therefore logs out every session.
function getSecret() {
  if (process.env.ADMIN_TOKEN_SECRET) return process.env.ADMIN_TOKEN_SECRET;
  const parts = [process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, process.env.SUPABASE_KEY];
  if (parts.some(p => !p)) return null;
  return crypto.createHash('sha256').update(parts.join('|')).digest('hex');
}

function sign(payload, secret) {
  return crypto.createHmac('sha256', secret).update(payload).digest('base64url');
}

function safeEqual(a, b) {
  const ab = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

function issueToken() {
  const secret = getSecret();
  if (!secret) throw new Error('Admin auth is not configured');
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

function verifyToken(token) {
  const secret = getSecret();
  if (!secret || typeof token !== 'string') return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig || !safeEqual(sig, sign(payload, secret))) return false;
  try {
    const { role, exp } = JSON.parse(Buffer.from(payload, 'base64url').toString());
    return role === 'admin' && typeof exp === 'number' && exp > Date.now();
  } catch {
    return false;
  }
}

function isAdminRequest(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') && verifyToken(header.slice(7));
}

function checkCredentials(email, password) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) return false;
  return safeEqual(email?.trim() || '', adminEmail) && safeEqual(password?.trim() || '', adminPassword);
}

const authMiddleware = (req, res, next) => {
  // Destructive actions (POST, PUT, DELETE)
  if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
    // Comment actions are open to visitors; ownership/admin is checked in the controllers.
    if (req.path.includes('/comments')) return next();
    if (!isAdminRequest(req)) {
      return res.status(403).json({ error: 'Unauthorized: Admin access required' });
    }
  }
  next();
};

module.exports = authMiddleware;
module.exports.issueToken = issueToken;
module.exports.isAdminRequest = isAdminRequest;
module.exports.checkCredentials = checkCredentials;

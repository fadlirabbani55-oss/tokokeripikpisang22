import crypto from 'node:crypto';

const ALLOWED_OWNER_EMAIL = 'fadlirabbani55@gmail.com';
const SESSION_COOKIE_NAME = 'salee_owner_session';

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      result[key] = val;
    }
  });
  return result;
}

function verifySession(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || payload.email !== ALLOWED_OWNER_EMAIL || payload.role !== 'admin') return null;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ authenticated: false, error: 'Method not allowed' });
  }

  const secret = process.env.ADMIN_SESSION_SECRET || process.env.PASSWORD_ADMIN || process.env.OWNER_PASSWORD || 'admin123';
  const cookies = parseCookies(req.headers.cookie || '');
  const payload = verifySession(cookies[SESSION_COOKIE_NAME], secret);

  if (!payload) {
    return res.status(401).json({ authenticated: false });
  }

  return res.status(200).json({
    authenticated: true,
    user: {
      id: 'usr-admin-owner',
      email: ALLOWED_OWNER_EMAIL,
      full_name: 'Owner Keripik Pisang Salee',
      phone: '',
      role: 'admin',
      localAdminVerified: true,
    },
  });
}

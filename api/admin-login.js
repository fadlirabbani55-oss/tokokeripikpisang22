import crypto from 'node:crypto';

const ALLOWED_OWNER_EMAIL = 'fadlirabbani55@gmail.com';
const SESSION_COOKIE_NAME = 'salee_owner_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 jam

function signSession(payload, secret) {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const configuredEmail = (process.env.EMAIL_ADMIN || process.env.OWNER_EMAIL || ALLOWED_OWNER_EMAIL)
    .trim()
    .toLowerCase();
  const adminPassword = process.env.PASSWORD_ADMIN || process.env.OWNER_PASSWORD || '';

  if (!adminPassword) {
    return res.status(503).json({
      ok: false,
      error: 'PASSWORD_ADMIN belum dikonfigurasi di Environment Variables Vercel.',
    });
  }

  const { email, password } = req.body || {};
  const inputEmail = String(email || '').trim().toLowerCase();
  const inputPassword = String(password || '');

  // Hanya satu email resmi yang diperbolehkan mengakses Dashboard Admin
  if (inputEmail !== ALLOWED_OWNER_EMAIL || inputEmail !== configuredEmail) {
    return res.status(403).json({
      ok: false,
      error: 'Akses ditolak. Hanya akun Owner resmi yang dapat masuk ke Dashboard Admin.',
    });
  }

  if (!safeEqual(inputPassword, adminPassword)) {
    return res.status(401).json({
      ok: false,
      error: 'Email atau password Owner salah.',
    });
  }

  const secret = process.env.ADMIN_SESSION_SECRET || adminPassword;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = signSession({ email: ALLOWED_OWNER_EMAIL, role: 'admin', exp }, secret);

  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${token}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isProd) cookieParts.push('Secure');

  res.setHeader('Set-Cookie', cookieParts.join('; '));
  return res.status(200).json({
    ok: true,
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

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { JWT_AUDIENCE, JWT_ISSUER } from '../middlewares/auth.middleware.js';
import User from '../models/User.js';

const SALT_ROUNDS = 12;
const TOKEN_COOKIE_NAME = 'token';
const OAUTH_STATE_COOKIE = 'oauth_state';
const OAUTH_VERIFIER_COOKIE = 'oauth_verifier';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const TEN_MINUTES_MS = 10 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

// Valid bcrypt hash used for constant-time comparison when user does not exist
const DUMMY_BCRYPT_HASH =
  '$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW';

function isProductionEnv() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

function getCookieOptions(maxAge = SEVEN_DAYS_MS, path = '/') {
  const isProd = isProductionEnv();
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    maxAge,
    path,
  };
}

function getOAuthUrls() {
  const isProd = isProductionEnv();
  const defaultClient = isProd
    ? 'https://client-nine-nu-73.vercel.app'
    : 'http://localhost:5173';
  const defaultServer = isProd
    ? 'https://campushare-ruddy.vercel.app'
    : 'http://localhost:5000';

  const clientUrl = (
    process.env.CLIENT_URL?.split(',')[0] || defaultClient
  )
    .trim()
    .replace(/\/+$/, '');
  const serverUrl = (process.env.SERVER_URL || defaultServer)
    .trim()
    .replace(/\/+$/, '');

  return { clientUrl, serverUrl };
}

function signAccessToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    const err = new Error('Server JWT_SECRET is not properly configured.');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tv: user.tokenVersion ?? 0,
    },
    secret,
    {
      algorithm: 'HS256',
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider,
    createdAt: user.createdAt,
  };
}

function timingSafeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Public registration strictly assigns 'student' role (never trusts client role)
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'student',
      authProvider: 'local',
    });

    const token = signAccessToken(user);
    res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

    return res.status(201).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select(
      '+passwordHash +failedLoginAttempts +lockUntil +tokenVersion'
    );

    if (!user || user.authProvider !== 'local' || !user.passwordHash) {
      // Constant-time dummy compare to mitigate user enumeration via timing
      await bcrypt.compare(password, DUMMY_BCRYPT_HASH);
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
      return res.status(429).json({
        success: false,
        message:
          'Account temporarily locked due to too many failed attempts. Please try again in 15 minutes.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      const attempts = (user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = attempts;
      if (attempts >= MAX_LOGIN_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      }
      await user.save();

      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.failedLoginAttempts > 0 || user.lockUntil) {
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      await user.save();
    }

    const token = signAccessToken(user);
    res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (err) {
    return next(err);
  }
}

export async function logout(req, res) {
  const token = req.cookies?.[TOKEN_COOKIE_NAME];
  const secret = process.env.JWT_SECRET;

  // Revoke existing session server-side by bumping tokenVersion when valid
  if (token && secret) {
    try {
      const decoded = jwt.verify(token, secret, {
        algorithms: ['HS256'],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
      if (decoded?.sub) {
        await User.findByIdAndUpdate(decoded.sub, {
          $inc: { tokenVersion: 1 },
        });
      }
    } catch {
      // Ignore expired/invalid token on logout and still clear cookie
    }
  }

  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie(TOKEN_COOKIE_NAME, clearOptions);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

export function getAuthProviders(req, res) {
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );

  return res.status(200).json({
    success: true,
    providers: {
      local: true,
      google: googleEnabled,
    },
  });
}

/**
 * Initiates Google OAuth 2.0 Authorization Code flow with PKCE (S256) and CSRF state cookie.
 */
export function googleAuthStart(req, res) {
  const { clientUrl, serverUrl } = getOAuthUrls();
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!googleClientId || !googleClientSecret) {
    return res.redirect(`${clientUrl}/login?error=oauth_not_configured`);
  }

  const state = crypto.randomBytes(32).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto
    .createHash('sha256')
    .update(codeVerifier)
    .digest('base64url');

  const oauthCookieOpts = getCookieOptions(TEN_MINUTES_MS, '/api/auth/google');
  res.cookie(OAUTH_STATE_COOKIE, state, oauthCookieOpts);
  res.cookie(OAUTH_VERIFIER_COOKIE, codeVerifier, oauthCookieOpts);

  const params = new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: `${serverUrl}/api/auth/google/callback`,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  return res.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}

/**
 * Handles Google OAuth 2.0 callback:
 * - Verifies CSRF state cookie via timingSafeEqual
 * - Exchanges code + PKCE code_verifier for tokens
 * - Requires email_verified === true from Google OIDC userinfo
 * - Preserves existing admin/student role or creates a new 'student' user
 * - Issues HttpOnly HS256 JWT cookie and redirects strictly to CLIENT_URL
 */
export async function googleAuthCallback(req, res) {
  const { clientUrl, serverUrl } = getOAuthUrls();
  const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  const { maxAge: _m, ...clearOAuthOpts } = getCookieOptions(
    TEN_MINUTES_MS,
    '/api/auth/google'
  );
  const cookieState = req.cookies?.[OAUTH_STATE_COOKIE];
  const codeVerifier = req.cookies?.[OAUTH_VERIFIER_COOKIE];

  res.clearCookie(OAUTH_STATE_COOKIE, clearOAuthOpts);
  res.clearCookie(OAUTH_VERIFIER_COOKIE, clearOAuthOpts);

  const { code, state, error: oauthError } = req.query;

  if (
    oauthError ||
    !code ||
    !state ||
    !cookieState ||
    !codeVerifier ||
    !googleClientId ||
    !googleClientSecret ||
    !timingSafeEqualString(String(state), String(cookieState))
  ) {
    return res.redirect(`${clientUrl}/login?error=oauth_failed`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: googleClientId,
        client_secret: googleClientSecret,
        redirect_uri: `${serverUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
        code_verifier: String(codeVerifier),
      }),
    });

    if (!tokenRes.ok) {
      return res.redirect(`${clientUrl}/login?error=oauth_token_error`);
    }

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return res.redirect(`${clientUrl}/login?error=oauth_token_error`);
    }

    const userInfoRes = await fetch(
      'https://openidconnect.googleapis.com/v1/userinfo',
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    if (!userInfoRes.ok) {
      return res.redirect(`${clientUrl}/login?error=oauth_profile_error`);
    }

    const profile = await userInfoRes.json();
    if (!profile?.email || profile.email_verified !== true || !profile.sub) {
      return res.redirect(`${clientUrl}/login?error=oauth_unverified_email`);
    }

    const normalizedEmail = String(profile.email).trim().toLowerCase();
    const displayName =
      String(profile.name || normalizedEmail.split('@')[0])
        .trim()
        .slice(0, 80) || 'CampusHire User';

    let user = await User.findOne({
      $or: [{ googleId: String(profile.sub) }, { email: normalizedEmail }],
    }).select('+tokenVersion +googleId');

    if (!user) {
      user = await User.create({
        name: displayName,
        email: normalizedEmail,
        role: 'student',
        authProvider: 'google',
        googleId: String(profile.sub),
      });
    } else {
      let dirty = false;
      if (!user.googleId) {
        user.googleId = String(profile.sub);
        dirty = true;
      }
      if (user.failedLoginAttempts > 0 || user.lockUntil) {
        user.failedLoginAttempts = 0;
        user.lockUntil = null;
        dirty = true;
      }
      if (dirty) {
        await user.save();
      }
    }

    const jwtToken = signAccessToken(user);
    res.cookie(TOKEN_COOKIE_NAME, jwtToken, getCookieOptions());

    return res.redirect(`${clientUrl}/oauth/callback`);
  } catch {
    return res.redirect(`${clientUrl}/login?error=oauth_failed`);
  }
}

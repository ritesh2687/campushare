import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const JWT_ISSUER = 'campushire-api';
export const JWT_AUDIENCE = 'campushire-client';

/**
 * Verifies HS256 JWT strictly from HttpOnly req.cookies.token.
 * Never falls back to Authorization headers or localStorage.
 */
export async function verifyToken(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in.',
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    return res.status(500).json({
      success: false,
      message: 'Server authentication is not properly configured.',
    });
  }

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });

    const user = await User.findById(decoded.sub)
      .select('+tokenVersion -passwordHash')
      .lean();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Session invalid. User no longer exists.',
      });
    }

    if (
      typeof decoded.tv === 'number' &&
      typeof user.tokenVersion === 'number' &&
      decoded.tv !== user.tokenVersion
    ) {
      return res.status(401).json({
        success: false,
        message: 'Session has been revoked. Please sign in again.',
      });
    }

    const { tokenVersion: _tv, ...safeUser } = user;
    req.user = safeUser;
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

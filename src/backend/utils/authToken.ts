import jwt from 'jsonwebtoken';

// Simple JWT wrapper for session tokens
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const TOKEN_TTL_SECONDS = 60 * 60 * 24; // 24h

export interface AuthTokenPayload {
  sid: string;
  sub: string; // userId
}

export const signSessionToken = (sessionId: string, userId: string): string => {
  return jwt.sign({ sid: sessionId, sub: userId }, JWT_SECRET, {
    expiresIn: TOKEN_TTL_SECONDS,
    algorithm: 'HS256'
  });
};

export const verifyAuthToken = (token: string): AuthTokenPayload => {
  const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
  if (!decoded || typeof decoded !== 'object' || !decoded.sid || !decoded.sub) {
    throw new Error('Invalid token payload');
  }
  return { sid: String(decoded.sid), sub: String(decoded.sub) };
};

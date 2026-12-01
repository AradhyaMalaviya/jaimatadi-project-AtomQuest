import { createHmac } from 'node:crypto';
import jwt from 'jsonwebtoken';
import ms from 'ms';
import { env } from '../config/env';

export interface TokenPayload {
  userId: string;
  sessionHash: string;
}

export const sessionSeconds = Math.floor(ms(env.JWT_REFRESH_EXPIRES_IN) / 1000);

export const hashSessionToken = (token: string) =>
  createHmac('sha256', env.JWT_REFRESH_SECRET).update(token).digest('hex');

export const issueAccessToken = (session: { userId: string; tokenHash: string }) =>
  jwt.sign({ userId: session.userId, sessionHash: session.tokenHash }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });

export const verifyAccessToken = (token: string): TokenPayload => {
  const claims = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  if (typeof claims === 'string' || typeof claims.userId !== 'string' ||
      typeof claims.sessionHash !== 'string' || !/^[a-f0-9]{64}$/.test(claims.sessionHash)) {
    throw new Error('Invalid access token claims');
  }
  return { userId: claims.userId, sessionHash: claims.sessionHash };
};

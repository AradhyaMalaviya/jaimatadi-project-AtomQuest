import { createHash, randomBytes } from 'node:crypto';
import { ConfidentialClientApplication, ResponseMode } from '@azure/msal-node';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { env } from '../config/env';
import { MOCK_USERS } from '../config/mockUsers';
import { prisma } from '../db/client';
import { hashSessionToken, issueAccessToken, sessionSeconds } from '../services/authService';
import { ensureMockUsers, userProfile } from '../services/userService';

const mockEnabled = env.NODE_ENV === 'development';
const tenant = env.AZURE_TENANT_ID?.toLowerCase();
const redirectUri = env.AZURE_REDIRECT_URI;
const ssoClient = env.AZURE_CLIENT_ID && tenant && env.AZURE_CLIENT_SECRET && redirectUri
  ? new ConfidentialClientApplication({
    auth: {
      clientId: env.AZURE_CLIENT_ID,
      authority: 'https://login.microsoftonline.com/' + tenant,
      clientSecret: env.AZURE_CLIENT_SECRET,
    },
  })
  : null;
const frontendOrigin = env.ALLOWED_ORIGINS[0];
const authCookies = { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'lax' as const };
const refreshCookie = { ...authCookies, path: '/api/auth' };
const flowCookie = { ...authCookies, path: '/api/auth/callback/sso', signed: true };
const flowSchema = z.object({ state: z.string(), verifier: z.string(), nonce: z.string() });
const callbackSchema = z.object({ code: z.string().min(1), state: z.string().min(1) });
const claimsSchema = z.object({ tid: z.string().uuid(), oid: z.string().uuid(), nonce: z.string() });

const sendSession = async (reply: FastifyReply, userId: string, previousToken?: string) => {
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const session = await prisma.$transaction(async tx => {
    await tx.authSession.deleteMany({
      where: {
        OR: [
          { userId, expiresAt: { lte: now } },
          ...(previousToken ? [{ tokenHash: hashSessionToken(previousToken) }] : []),
        ],
      },
    });
    return tx.authSession.create({ data: {
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(now.getTime() + sessionSeconds * 1000),
      userId,
    } });
  });
  reply.setCookie('atomquest_session', token, { ...refreshCookie, maxAge: sessionSeconds });
  return issueAccessToken(session);
};

export default async function authRoutes(fastify: FastifyInstance) {
  fastify.addHook('onRequest', async (_request, reply) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('Referrer-Policy', 'no-referrer');
  });

  fastify.get('/options', async () => ({
    success: true,
    data: { ssoEnabled: !!ssoClient, mockUsers: mockEnabled ? MOCK_USERS : [] },
  }));

  fastify.get('/users', async () => ({ success: true, data: mockEnabled ? MOCK_USERS : [] }));

  fastify.get('/login/sso', async (request, reply) => {
    if (!ssoClient || !redirectUri) return reply.code(404).send({ success: false, message: 'SSO is unavailable' });
    const flow = {
      state: randomBytes(32).toString('base64url'),
      verifier: randomBytes(32).toString('base64url'),
      nonce: randomBytes(32).toString('base64url'),
    };
    try {
      const url = await ssoClient.getAuthCodeUrl({
        scopes: [],
        redirectUri,
        responseMode: ResponseMode.QUERY,
        state: flow.state,
        nonce: flow.nonce,
        codeChallenge: createHash('sha256').update(flow.verifier).digest('base64url'),
        codeChallengeMethod: 'S256',
      });
      reply.setCookie('atomquest_sso', Buffer.from(JSON.stringify(flow)).toString('base64url'), {
        ...flowCookie,
        maxAge: 600,
      });
      return reply.redirect(url);
    } catch {
      request.log.warn('Entra sign-in initiation failed');
      return reply.redirect(frontendOrigin + '/?signin=failed');
    }
  });

  fastify.get('/callback/sso', async (request, reply) => {
    if (!ssoClient || !redirectUri) return reply.code(404).send({ success: false, message: 'SSO is unavailable' });
    const failure = () => reply.redirect(frontendOrigin + '/?signin=failed');
    const query = callbackSchema.safeParse(request.query);
    const cookie = request.unsignCookie(request.cookies.atomquest_sso ?? '');
    reply.clearCookie('atomquest_sso', flowCookie);
    if (!query.success || !cookie.valid || !cookie.value) return failure();

    try {
      const flow = flowSchema.parse(JSON.parse(Buffer.from(cookie.value, 'base64url').toString('utf8')));
      if (query.data.state !== flow.state) return failure();
      const response = await ssoClient.acquireTokenByCode({
        code: query.data.code,
        scopes: [],
        redirectUri,
        codeVerifier: flow.verifier,
      });
      const claims = claimsSchema.safeParse(response?.idTokenClaims);
      if (!claims.success || claims.data.tid.toLowerCase() !== tenant || claims.data.nonce !== flow.nonce) return failure();

      const user = await prisma.user.findUnique({
        where: { entraObjectId: claims.data.oid.toLowerCase() },
        select: userProfile,
      });
      if (!user) return failure();

      await sendSession(reply, user.id, request.cookies.atomquest_session);
      return reply.redirect(frontendOrigin + '/dashboard');
    } catch {
      request.log.warn('Entra sign-in callback failed');
      return failure();
    }
  });

  fastify.post('/login', async (request, reply) => {
    if (!mockEnabled) return reply.code(404).send({ success: false, message: 'Mock login is unavailable' });
    const login = z.object({ userId: z.string() }).safeParse(request.body);
    if (!login.success || !MOCK_USERS.some(user => user.id === login.data.userId)) {
      return reply.code(401).send({ success: false, message: 'Demo user not found' });
    }

    await ensureMockUsers();
    const user = await prisma.user.findUniqueOrThrow({ where: { id: login.data.userId }, select: userProfile });
    const accessToken = await sendSession(reply, user.id, request.cookies.atomquest_session);
    return { success: true, data: { user, accessToken } };
  });

  fastify.post('/refresh', async (request, reply) => {
    if (request.headers.origin && !env.ALLOWED_ORIGINS.includes(request.headers.origin)) {
      return reply.code(403).send({ success: false, message: 'Origin is not allowed' });
    }
    const token = request.cookies.atomquest_session;
    const session = token && await prisma.authSession.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: { user: { select: userProfile } },
    });
    if (!session || session.expiresAt <= new Date()) {
      reply.clearCookie('atomquest_session', refreshCookie);
      return reply.code(401).send({ success: false, message: 'Session expired' });
    }
    return { success: true, data: { user: session.user, accessToken: issueAccessToken(session) } };
  });

  fastify.post('/logout', async (request, reply) => {
    if (request.headers.origin && !env.ALLOWED_ORIGINS.includes(request.headers.origin)) {
      return reply.code(403).send({ success: false, message: 'Origin is not allowed' });
    }
    const token = request.cookies.atomquest_session;
    if (token) await prisma.authSession.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
    reply.clearCookie('atomquest_session', refreshCookie);
    return { success: true };
  });
}

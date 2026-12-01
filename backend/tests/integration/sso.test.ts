import { createHash, randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { buildApp } from '../../src/app';
import { prisma } from '../../src/db/client';

const entra = vi.hoisted(() => {
  process.env.AZURE_TENANT_ID = '7efa1616-846a-4084-bc8d-14cb3ebd483c';
  process.env.AZURE_CLIENT_ID = 'ab146485-3c06-4c20-b314-a8abe431c4c9';
  process.env.AZURE_CLIENT_SECRET = 'sso-test-only';
  process.env.AZURE_REDIRECT_URI = 'http://localhost:3001/api/auth/callback/sso';
  return {
    authorize: vi.fn(async (parameters: Record<string, string>) => {
      const query = new URLSearchParams({ state: parameters.state, nonce: parameters.nonce });
      return 'https://login.example.test/authorize?' + query;
    }),
    acquire: vi.fn(),
  };
});

vi.mock('@azure/msal-node', () => ({
  ConfidentialClientApplication: class {
    getAuthCodeUrl = entra.authorize;
    acquireTokenByCode = entra.acquire;
  },
  ResponseMode: { QUERY: 'query' },
}));

const objectId = randomUUID();
const userId = 'entra-' + objectId;
let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(async () => {
  app = await buildApp();
  await prisma.user.create({
    data: { id: userId, name: 'SSO Pilot User', email: objectId + '@example.test', entraObjectId: objectId },
  });
});

afterAll(async () => {
  await app?.close();
  await prisma.$disconnect();
});

const startSignIn = async () => {
  const response = await app.inject({ url: '/api/auth/login/sso' });
  expect(response.statusCode).toBe(302);
  const query = new URL(response.headers.location as string).searchParams;
  return {
    cookie: String(response.headers['set-cookie']).split(';')[0],
    state: query.get('state') as string,
    nonce: query.get('nonce') as string,
  };
};

it('rejects a callback that does not match the initiating sign-in session', async () => {
  const flow = await startSignIn();
  const response = await app.inject({
    url: '/api/auth/callback/sso?code=test-code&state=' + randomUUID(),
    headers: { cookie: flow.cookie },
  });
  expect(response.headers.location).toContain('signin=failed');
  expect(entra.acquire).not.toHaveBeenCalled();
});

it('checks PKCE and provisioned identity and restores access via the session cookie', async () => {
  const flow = await startSignIn();
  entra.acquire.mockResolvedValueOnce({
    idTokenClaims: { tid: process.env.AZURE_TENANT_ID, oid: objectId, nonce: flow.nonce },
  });
  const response = await app.inject({
    url: '/api/auth/callback/sso?code=test-code&state=' + flow.state,
    headers: { cookie: flow.cookie },
  });
  expect(response.headers.location).toMatch(/\/dashboard$/);
  const codeVerifier = entra.acquire.mock.lastCall?.[0].codeVerifier;
  const challenge = createHash('sha256').update(codeVerifier).digest('base64url');
  expect(entra.authorize.mock.lastCall?.[0].codeChallenge).toBe(challenge);

  const cookieHeaders = [response.headers['set-cookie'] ?? []].flat();
  const session = cookieHeaders.find(header => header.startsWith('atomquest_session='));
  expect(session).toContain('HttpOnly');
  const refresh = await app.inject({
    method: 'POST', url: '/api/auth/refresh', headers: { cookie: session?.split(';')[0] },
  });
  expect(refresh.json().data.user.id).toBe(userId);
});

it('rejects an authenticated Entra account with no provisioned object ID', async () => {
  const flow = await startSignIn();
  entra.acquire.mockResolvedValueOnce({
    idTokenClaims: { tid: process.env.AZURE_TENANT_ID, oid: randomUUID(), nonce: flow.nonce },
    account: { username: objectId + '@example.test' },
  });
  const response = await app.inject({
    url: '/api/auth/callback/sso?code=test-code&state=' + flow.state,
    headers: { cookie: flow.cookie },
  });
  expect(response.headers.location).toContain('signin=failed');
  expect(String(response.headers['set-cookie'])).not.toContain('atomquest_session=');
});

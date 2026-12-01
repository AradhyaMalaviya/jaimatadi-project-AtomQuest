import { FastifyRequest, FastifyReply } from 'fastify';
import { verifyAccessToken } from '../services/authService';
import { prisma } from '../db/client';

export const authMiddleware = async (request: FastifyRequest, reply: FastifyReply) => {
  reply.header('Cache-Control', 'no-store');
  const token = request.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return reply.status(401).send({ success: false, message: 'Unauthorized: Missing token' });

  let claims;
  try {
    claims = verifyAccessToken(token);
  } catch {
    return reply.status(401).send({ success: false, message: 'Unauthorized: Invalid token' });
  }

  const session = await prisma.authSession.findUnique({
    where: { tokenHash: claims.sessionHash },
    select: { userId: true, expiresAt: true, user: { select: { role: true } } },
  });
  if (!session || session.userId !== claims.userId || session.expiresAt <= new Date()) {
    return reply.status(401).send({ success: false, message: 'Unauthorized: Session expired' });
  }
  (request as any).user = { userId: session.userId, role: session.user.role };
};

export const requireRole = (roles: string[]) => {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = (request as any).user;
    if (!user || !roles.includes(user.role)) {
      return reply.status(403).send({ success: false, message: 'Forbidden: Insufficient permissions' });
    }
  };
};

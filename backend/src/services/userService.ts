import { prisma } from '../db/client';
import { Role } from '@prisma/client';
import { MOCK_USERS } from '../config/mockUsers';

export const userProfile = {
  id: true, name: true, email: true, role: true, department: true, managerId: true,
} as const;

export const ensureMockUsers = async () => {
  const byId = new Map(MOCK_USERS.map(user => [user.id, user]));
  const depth = (id: string): number => {
    const managerId = byId.get(id)?.managerId;
    return managerId ? 1 + depth(managerId) : 0;
  };
  const ordered = [...MOCK_USERS].sort((a, b) => depth(a.id) - depth(b.id));
  await prisma.$transaction(ordered.map(user => {
    const data = { ...user, role: user.role as Role };
    return prisma.user.upsert({ where: { id: user.id }, create: data, update: {} });
  }));
};

export const userService = {
  async getById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: userProfile,
    });
  },

  async getReports(managerId: string) {
    return prisma.user.findMany({
      where: { managerId },
      select: userProfile,
    });
  },

  async getOrganizationHierarchy() {
    return prisma.user.findMany({
      select: userProfile,
    });
  },
};

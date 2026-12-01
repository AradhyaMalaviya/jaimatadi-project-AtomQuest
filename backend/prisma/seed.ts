import { prisma } from '../src/db/client';
import { env } from '../src/config/env';
import { ensureMockUsers } from '../src/services/userService';

async function main() {
  if (env.NODE_ENV !== 'development') throw new Error('Demo seed is available only in development');
  await ensureMockUsers();
  console.log('Seeded the AtomQuest demo users.');
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

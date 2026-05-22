import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Demo accounts, one per role. Passwords are intentionally simple and
// printed below — this is a demonstration dataset, never use this pattern
// with real credentials. Run operational data generation (npm run
// data:generate) separately; this script only seeds identity/admin data so
// it can be re-run safely without touching the synthetic business data.
const DEMO_USERS = [
  { email: 'superadmin@textileops.demo', fullName: 'Lakshya Chopra', role: 'SUPER_ADMIN' },
  { email: 'admin@textileops.demo', fullName: 'Plant Admin', role: 'ADMIN' },
  { email: 'analyst@textileops.demo', fullName: 'Data Analyst', role: 'ANALYST' },
  { email: 'manager@textileops.demo', fullName: 'Operations Manager', role: 'MANAGER' },
  { email: 'operator@textileops.demo', fullName: 'Line Operator', role: 'OPERATOR' },
  { email: 'viewer@textileops.demo', fullName: 'Executive Viewer', role: 'VIEWER' },
];
const DEMO_PASSWORD = 'Demo@12345';

async function main() {
  console.log('Seeding demo user accounts...\n');
  for (const u of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { email: u.email, fullName: u.fullName, role: u.role, passwordHash },
    });
    console.log(`  ${u.role.padEnd(12)} ${u.email}`);
  }
  console.log(`\nAll demo accounts share the password: ${DEMO_PASSWORD}`);
  console.log('Change or remove these before any non-demo deployment.\n');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

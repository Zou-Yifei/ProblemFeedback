const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();

  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log('Users already exist, skipping seed.');
    await prisma.$disconnect();
    return;
  }

  const hashed = await bcrypt.hash('z111a=z111a', 10);
  await prisma.user.create({ data: { username: 'admin', password: hashed, role: 'admin' } });
  console.log('Created admin (admin/z111a=z111a)');

  const leaderHashed = await bcrypt.hash('leader123', 10);
  await prisma.user.create({ data: { username: 'leader1', password: leaderHashed, role: 'leader', displayName: 'Leader One' } });
  console.log('Created leader1 (leader1/leader123)');

  const empHashed = await bcrypt.hash('emp123', 10);
  await prisma.user.create({ data: { username: 'emp1', password: empHashed, role: 'employee', displayName: 'Employee One' } });
  console.log('Created emp1 (emp1/emp123)');

  await prisma.$disconnect();
}

main().catch(e => { console.error(e); process.exit(1); });

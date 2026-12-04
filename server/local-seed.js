const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();

  const users = [
    { username: 'admin', password: 'z111a=z111a', role: 'admin', displayName: '本地管理员' },
    { username: 'leader', password: 'leader123', role: 'leader', displayName: '本地组长' },
    { username: 'user', password: 'user123', role: 'employee', displayName: '本地员工' },
  ];

  for (const u of users) {
    const hashed = await bcrypt.hash(u.password, 10);
    const existing = await prisma.user.findUnique({ where: { username: u.username } });
    if (existing) {
      await prisma.user.update({
        where: { username: u.username },
        data: { password: hashed, role: u.role, displayName: u.displayName },
      });
      console.log(`Updated ${u.username}`);
    } else {
      await prisma.user.create({
        data: { username: u.username, password: hashed, role: u.role, displayName: u.displayName },
      });
      console.log(`Created ${u.username}`);
    }
  }

  await prisma.$disconnect();
  console.log('');
  console.log('Local accounts ready:');
  console.log('  admin  / z111a=z111a  (admin)');
  console.log('  leader / leader123     (leader)');
  console.log('  user   / user123       (employee)');
}

main().catch((e) => { console.error(e); process.exit(1); });

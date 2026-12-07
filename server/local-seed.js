const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();

  // 清空旧测试数据与旧账号，重建干净的本地账号体系
  await prisma.activity.deleteMany();
  await prisma.issue.deleteMany();
  await prisma.user.deleteMany();

  const users = [
    { username: 'admin', password: 'z111a=z111a', role: 'admin', displayName: '本地管理员' },
    { username: 'leader', password: 'leader123', role: 'leader', displayName: '组长-甲' },
    { username: 'leader2', password: 'leader123', role: 'leader', displayName: '组长-乙' },
    { username: 'user', password: 'user123', role: 'employee', displayName: '员工-甲' },
    { username: 'user2', password: 'user123', role: 'employee', displayName: '员工-乙' },
  ];

  for (const u of users) {
    const hashed = await bcrypt.hash(u.password, 10);
    await prisma.user.create({
      data: { username: u.username, password: hashed, role: u.role, displayName: u.displayName },
    });
    console.log(`Created ${u.username} (${u.role})`);
  }

  await prisma.$disconnect();
  console.log('');
  console.log('Local accounts ready:');
  console.log('  admin   / z111a=z111a  (admin)');
  console.log('  leader  / leader123     (leader)');
  console.log('  leader2 / leader123     (leader)');
  console.log('  user    / user123       (employee)');
  console.log('  user2   / user123       (employee)');
}

main().catch((e) => { console.error(e); process.exit(1); });

import prisma from '../db';
import { searchAllUsers } from '../auth/ldap';

export async function syncLdapUsers(): Promise<{ added: number; updated: number; removed: number }> {
  const ldapUsers = await searchAllUsers();
  const ldapUsernames = new Set(ldapUsers.map((u) => u.username));

  let added = 0;
  let updated = 0;
  let removed = 0;

  for (const ldapUser of ldapUsers) {
    const existing = await prisma.user.findUnique({ where: { username: ldapUser.username } });
    if (existing) {
      let needsUpdate = false;
      const data: Record<string, string | null> = {};
      if (ldapUser.displayName && existing.displayName !== ldapUser.displayName) {
        data.displayName = ldapUser.displayName;
        needsUpdate = true;
      }
      if (ldapUser.department && existing.department !== ldapUser.department) {
        data.department = ldapUser.department;
        needsUpdate = true;
      }
      if (needsUpdate) {
        await prisma.user.update({ where: { username: ldapUser.username }, data });
        updated++;
      }
    } else {
      await prisma.user.create({
        data: {
          username: ldapUser.username,
          password: '',
          role: 'employee',
          displayName: ldapUser.displayName || null,
          department: ldapUser.department || null,
        },
      });
      added++;
    }
  }

  const dbUsers = await prisma.user.findMany({
    where: { role: { not: 'admin' } },
    select: { id: true, username: true },
  });

  for (const dbUser of dbUsers) {
    if (!ldapUsernames.has(dbUser.username)) {
      await prisma.user.delete({ where: { id: dbUser.id } });
      removed++;
    }
  }

  console.log(`LDAP sync complete: +${added} added, ~${updated} updated, -${removed} removed`);
  return { added, updated, removed };
}

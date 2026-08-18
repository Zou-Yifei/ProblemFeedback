import ldap from 'ldapjs';

function cleanLdapUrl(raw: string): string {
  let u = raw.trim()
    .replace(/^["'`\uFEFF]+|["'`\uFEFF]+$/g, '')
    .replace(/\uFF1A/g, ':')
    .replace(/\uFF0F/g, '/')
    .replace(/\u3000/g, ' ')
    .replace(/\s+/g, '');
  const m = u.match(/^(ldaps?):\/\/([\d.]+):(\d+)/i);
  if (m) {
    u = `${m[1].toLowerCase()}://${m[2]}:${m[3]}`;
  }
  return u;
}

const LDAP_URL = cleanLdapUrl(process.env.LDAP_URL || 'ldap://172.27.0.223:389');
const LDAP_BIND_DN = process.env.LDAP_BIND_DN || 'ar914@acae.com';
const LDAP_BIND_PASSWORD = process.env.LDAP_BIND_PASSWORD || 'ab123=ab123';
const LDAP_SEARCH_BASE = process.env.LDAP_SEARCH_BASE || 'ou=acae,ou=zz,dc=acae,dc=com';
const LDAP_SYNC_BASE = process.env.LDAP_SYNC_BASE || 'OU=试验验证一部,OU=商发制造,OU=acae,OU=ZZ,DC=acae,DC=com';
const LDAP_TIMEOUT = parseInt(process.env.LDAP_TIMEOUT || '8000', 10);

function escapeFilter(value: string): string {
  return value.replace(/[*()\\\0]/g, '\\$&');
}

function createClient(): ldap.Client {
  const client = ldap.createClient({ url: LDAP_URL });
  client.on('error', () => {});
  return client;
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise.then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

function bindClient(client: ldap.Client, dn: string, password: string): Promise<void> {
  return new Promise((resolve, reject) => {
    client.bind(dn, password, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

interface LdapUser {
  dn: string;
  displayName?: string;
}

function searchUser(client: ldap.Client, username: string): Promise<LdapUser[]> {
  return new Promise((resolve, reject) => {
    const opts: ldap.SearchOptions = {
      filter: `(&(objectClass=organizationalPerson)(cn=${escapeFilter(username)}))`,
      scope: 'sub',
      attributes: ['dn', 'displayName'],
    };

    const users: LdapUser[] = [];

    client.search(LDAP_SEARCH_BASE, opts, (err, res) => {
      if (err) {
        reject(err);
        return;
      }
      res.on('searchEntry', (entry) => {
        if (entry.objectName) {
          const displayName = entry.attributes.find((a) => a.type === 'displayName')?.vals?.[0] as string | undefined;
          users.push({ dn: entry.objectName, displayName });
        }
      });
      res.on('error', reject);
      res.on('end', () => {
        resolve(users);
      });
    });
  });
}

export interface LdapSyncUser {
  username: string;
  dn: string;
  displayName?: string;
  department?: string;
}

export async function searchAllUsers(): Promise<LdapSyncUser[]> {
  const client = createClient();

  try {
    await withTimeout(bindClient(client, LDAP_BIND_DN, LDAP_BIND_PASSWORD), LDAP_TIMEOUT, 'LDAP sync bind');

    return await withTimeout(
      new Promise<LdapSyncUser[]>((resolve, reject) => {
        const opts: ldap.SearchOptions = {
          filter: `(objectClass=organizationalPerson)`,
          scope: 'sub',
          attributes: ['dn', 'cn', 'displayName'],
        };

        const users: LdapSyncUser[] = [];

        client.search(LDAP_SYNC_BASE, opts, (err, res) => {
          if (err) {
            reject(err);
            return;
          }
          res.on('searchEntry', (entry) => {
            const username = entry.attributes.find((a) => a.type === 'cn')?.vals?.[0] as string | undefined;
            const displayName = entry.attributes.find((a) => a.type === 'displayName')?.vals?.[0] as string | undefined;
            const dn = entry.objectName || '';
            const ouMatch = dn.match(/OU=([^,]+)/i);
            const department = ouMatch ? ouMatch[1] : undefined;
            if (username && entry.objectName) {
              users.push({ username, dn: entry.objectName, displayName, department });
            }
          });
          res.on('error', reject);
          res.on('end', () => {
            resolve(users);
          });
        });
      }),
      LDAP_TIMEOUT,
      'LDAP sync search'
    );
  } finally {
    client.destroy();
  }
}

export async function ldapAuthenticate(username: string, password: string): Promise<{ ok: boolean; displayName?: string } | null> {
  const client = createClient();

  try {
    await withTimeout(bindClient(client, LDAP_BIND_DN, LDAP_BIND_PASSWORD), LDAP_TIMEOUT, 'LDAP bind');

    const users = await withTimeout(searchUser(client, username), LDAP_TIMEOUT, 'LDAP search');

    if (users.length === 1) {
      const userDn = users[0].dn;
      const displayName = users[0].displayName;

      await withTimeout(bindClient(client, userDn, password), LDAP_TIMEOUT, 'LDAP user auth');
      return { ok: true, displayName };
    } else if (users.length === 0) {
      return null;
    } else {
      throw new Error('Too many LDAP entries returned');
    }
  } finally {
    client.destroy();
  }
}
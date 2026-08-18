import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../db';
import { authMiddleware, JWT_SECRET, AuthRequest } from '../middleware/auth';
import { ldapAuthenticate } from '../auth/ldap';
import { syncLdapUsers } from '../services/sync';

const router = Router();

function issueToken(user: { id: number; username: string; role: string }) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { username } });

    if (username === 'admin') {
      if (!user) {
        res.status(401).json({ error: 'Invalid username or password' });
        return;
      }
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        res.status(401).json({ error: 'Invalid username or password' });
        return;
      }
      const token = issueToken(user);
      res.json({ token, user: { id: user.id, username: user.username, role: user.role, displayName: user.displayName } });
      return;
    }

    let ldapResult: { ok: boolean; displayName?: string } | null = null;
    try {
      ldapResult = await ldapAuthenticate(username, password);
    } catch (err: any) {
      console.error('LDAP error:', err.message);
      res.status(401).json({ error: 'LDAP authentication failed' });
      return;
    }

    if (!ldapResult || !ldapResult.ok) {
      res.status(401).json({ error: 'Invalid username or password' });
      return;
    }

    if (user) {
      const token = issueToken(user);
      res.json({ token, user: { id: user.id, username: user.username, role: user.role, displayName: user.displayName || ldapResult.displayName || null } });
      return;
    }

    const newUser = await prisma.user.create({
      data: {
        username,
        password: '',
        role: 'employee',
        displayName: ldapResult.displayName || null,
      },
    });

    const token = issueToken(newUser);
    res.json({ token, user: { id: newUser.id, username: newUser.username, role: newUser.role, displayName: newUser.displayName } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/register', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { username, password, role } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      res.status(409).json({ error: 'Username already exists' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username, password: hashedPassword, role: role || 'employee' },
    });

    res.status(201).json({ message: 'User registered', user: { id: user.id, username: user.username, role: user.role } });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ id: user.id, username: user.username, role: user.role, displayName: user.displayName });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/init', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }

    const force = req.query.force === 'true' || req.body?.force === true;

    if (force) {
      await prisma.activity.deleteMany();
      await prisma.issue.deleteMany();
      await prisma.user.deleteMany();
    } else {
      const count = await prisma.user.count();
      if (count > 0) {
        res.json({ message: 'Users already initialized', count });
        return;
      }
    }

    const hashedPassword = await bcrypt.hash('z111a=z111a', 10);
    await prisma.user.createMany({
      data: [
        { username: 'admin', password: hashedPassword, role: 'admin' },
      ],
    });

    res.json({ message: 'Default admin created', users: ['admin (admin)'] });
  } catch (error) {
    console.error('Init users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/users', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, role: true, displayName: true, department: true, createdAt: true },
      orderBy: { id: 'asc' },
    });
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/users/:id/role', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    const { role } = req.body;

    if (!role || !['leader', 'employee'].includes(role)) {
      res.status(400).json({ error: 'Role must be leader or employee' });
      return;
    }

    if (id === req.user!.id) {
      res.status(400).json({ error: 'Cannot change your own role' });
      return;
    }

    const user = await prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, username: true, role: true },
    });

    res.json(user);
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    console.error('Update role error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/users', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }

    const { username, password, role } = req.body;
    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required' });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) {
      res.status(409).json({ error: 'Username already exists' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username, password: hashedPassword, role: role || 'employee' },
      select: { id: true, username: true, role: true },
    });

    res.status(201).json(user);
  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/users/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }

    const id = parseInt(req.params.id, 10);
    if (id === req.user!.id) {
      res.status(400).json({ error: 'Cannot delete yourself' });
      return;
    }

    await prisma.user.delete({ where: { id } });
    res.json({ message: 'User deleted' });
  } catch (error: unknown) {
    const err = error as { code?: string };
    if (err.code === 'P2025') {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/sync-ldap', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    if (req.user!.role !== 'admin') {
      res.status(403).json({ error: 'Admin permission required' });
      return;
    }

    const result = await syncLdapUsers();
    res.json({ message: 'LDAP sync complete', ...result });
  } catch (error) {
    console.error('LDAP sync error:', error);
    res.status(500).json({ error: 'LDAP sync failed' });
  }
});

export default router;